"""Fixtures for the registration acceptance checks.

A real Chromium loads the compiled frontend. Every request the page makes is
intercepted before it leaves the browser:

  * the app's own origin        -> files from the Vite build (SOM_FRONTEND_DIST)
  * the backend's hostname      -> the real backend code, in this process,
                                   with an in-memory stand-in for Airtable
  * Google Fonts (optional)     -> local font files (SOM_QA_FONTS_DIR)
  * anything else               -> refused and recorded

So the checks exercise the exact bundle that would be deployed, and no request
can reach production, Airtable, or any third party.
"""
from __future__ import annotations

import mimetypes
import os
import re
import sys
from pathlib import Path
from urllib.parse import unquote, urlsplit

import pytest
from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parent))
import isolated_backend  # noqa: E402

FRONT = "https://school.example.test"
BACK = "deployable-python-codebase-som-production.up.railway.app"   # the hostname compiled into the bundle

VIEWPORTS = {
    "desktop": dict(viewport={"width": 1280, "height": 800}),
    "phone": dict(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, device_scale_factor=2),
}

FONT_FILES = {
    "DM Sans": ("dm-sans", "dm-sans-latin-{w}-normal.woff2", (400, 500, 600, 700, 800)),
    "Outfit": ("outfit", "outfit-latin-{w}-normal.woff2", (600, 700, 800)),
    "Syne": ("syne", "syne-latin-{w}-normal.woff2", (400, 600, 700, 800)),
}


def _dist() -> Path:
    dist = Path(os.environ.get("SOM_FRONTEND_DIST", "")).resolve()
    if not (dist / "index.html").is_file():
        raise pytest.UsageError("Set SOM_FRONTEND_DIST to a Vite build of the frontend (the folder with index.html).")
    return dist


@pytest.fixture(scope="session")
def backend():
    backend_dir = os.environ.get("SOM_BACKEND_DIR")
    if not backend_dir:
        raise pytest.UsageError("Set SOM_BACKEND_DIR to the backend checkout's motesart-backend folder.")
    client, fake = isolated_backend.load(backend_dir)
    return client, fake


@pytest.fixture
def fake(backend):
    _, store = backend
    store.reset()
    return store


@pytest.fixture(scope="session")
def browser():
    with sync_playwright() as playwright:
        instance = playwright.chromium.launch(
            executable_path=os.getenv("SOM_CHROMIUM") or None,
            args=["--no-sandbox", "--disable-dev-shm-usage"],
        )
        yield instance
        instance.close()


class Net:
    """What the page asked for, and switches the checks use to make a call fail."""

    def __init__(self) -> None:
        self.api: list[tuple[str, str, int]] = []   # (method, path, status) answered by the backend
        self.refused: list[str] = []                # hosts outside the isolated environment
        self.drop: list[re.Pattern] = []            # backend paths to cut at the network level
        self.hold: list[re.Pattern] = []            # backend paths to leave unanswered

    def calls(self, method: str, pattern: str) -> list[tuple[str, str, int]]:
        rx = re.compile(pattern)
        return [c for c in self.api if c[0] == method and rx.search(c[1])]


def _fonts_css() -> str:
    rules = []
    for family, (_, pattern, weights) in FONT_FILES.items():
        for w in weights:
            rules.append(
                "@font-face{font-family:'%s';font-style:normal;font-weight:%d;font-display:block;"
                "src:url(https://fonts.gstatic.com/local/%s) format('woff2');}" % (family, w, pattern.format(w=w))
            )
    return "\n".join(rules)


def _font_path(name: str) -> Path | None:
    root = os.environ.get("SOM_QA_FONTS_DIR")
    if not root:
        return None
    for _, (package, pattern, weights) in FONT_FILES.items():
        if name in {pattern.format(w=w) for w in weights}:
            candidate = Path(root) / "node_modules" / "@fontsource" / package / "files" / name
            return candidate if candidate.is_file() else None
    return None


def open_context(browser, backend, size: str):
    client, _ = backend
    dist = _dist()
    net = Net()
    context = browser.new_context(service_workers="block", **VIEWPORTS[size])
    front_host = urlsplit(FRONT).hostname

    def dispatch(route):
        req = route.request
        url = urlsplit(req.url)

        if url.hostname == BACK:
            cors = {
                "access-control-allow-origin": FRONT,
                "access-control-allow-headers": "content-type, authorization",
                "access-control-allow-methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
            }
            if req.method == "OPTIONS":
                route.fulfill(status=204, headers=cors)
                return
            if any(rx.search(url.path) for rx in net.hold):
                return                                  # never answered: the request stays pending
            if any(rx.search(url.path) for rx in net.drop):
                net.api.append((req.method, url.path, 0))
                route.abort("connectionfailed")
                return
            target = url.path + ("?" + url.query if url.query else "")
            result = client.request(
                req.method, target, content=req.post_data,
                headers={k: v for k, v in req.headers.items() if k in ("authorization", "content-type")},
            )
            net.api.append((req.method, url.path, result.status_code))
            route.fulfill(status=result.status_code, body=result.content,
                          headers={**cors, "content-type": "application/json"})
            return

        if url.hostname == front_host:
            if url.path.startswith("/api/"):            # Netlify proxy paths: nothing behind them here
                route.fulfill(status=404, body='{"detail":"Not Found"}', content_type="application/json")
                return
            asset = (dist / unquote(url.path).lstrip("/")).resolve()   # file names in the build may contain spaces
            if not asset.is_relative_to(dist):
                route.abort()
                return
            if not asset.is_file():
                asset = dist / "index.html"
            route.fulfill(path=str(asset), content_type=mimetypes.guess_type(asset)[0] or "application/octet-stream")
            return

        if url.hostname == "fonts.googleapis.com" and os.environ.get("SOM_QA_FONTS_DIR"):
            route.fulfill(status=200, body=_fonts_css(), content_type="text/css")
            return
        if url.hostname == "fonts.gstatic.com" and url.path.startswith("/local/"):
            font = _font_path(url.path.rsplit("/", 1)[-1])
            if font:
                route.fulfill(path=str(font), content_type="font/woff2",
                              headers={"access-control-allow-origin": "*"})
                return

        net.refused.append(url.hostname or req.url)
        route.abort()

    context.route("**/*", dispatch)
    return context, net


@pytest.fixture(params=list(VIEWPORTS))
def size(request):
    return request.param


@pytest.fixture
def session(browser, backend, fake, size):
    """(page, net, fake) for one viewport, with a clean datastore."""
    context, net = open_context(browser, backend, size)
    page = context.new_page()
    page.set_default_timeout(8000)
    yield page, net, fake
    context.close()


def capture(page, path: str) -> None:
    """Full-height screenshot that keeps the emulated device.

    Playwright's ``full_page=True`` re-lays the page out without touch emulation,
    which hides touch-only styles. Growing the viewport to the page height and
    taking an ordinary screenshot shows what the device shows.
    """
    original = page.viewport_size
    height = page.evaluate("Math.max(document.documentElement.scrollHeight, document.body.scrollHeight)")
    page.set_viewport_size({"width": original["width"], "height": max(height, original["height"])})
    page.mouse.move(1, 1)                       # no hover highlight left over from the last click
    page.wait_for_timeout(150)
    page.screenshot(path=path)
    page.set_viewport_size(original)
