"""Observe the five reported registration defects on a compiled frontend.

This script asserts nothing. It drives the same steps on whatever build
SOM_FRONTEND_DIST points at and writes down what the page did, so the same
probe produces the "before" record on main and the "after" record on a
candidate branch.

    SOM_FRONTEND_DIST=<dist> SOM_BACKEND_DIR=<backend>/motesart-backend \
        python probe_defects.py --label main --out evidence/main
"""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

from playwright.sync_api import sync_playwright

import conftest
import isolated_backend

ACCENT = "rgb(217, 70, 239)"
PRIMARY = re.compile(r"Continue|Create account", re.I)
EMAIL = "probe.learner@example.com"
PASSWORD = "synthetic-pass-1"

SELECTED_JS = """
(sel) => Array.from(document.querySelectorAll(sel)).filter(el => {
  if (el.querySelector('input:checked')) return true;
  if (el.getAttribute('aria-pressed') === 'true' || el.getAttribute('aria-checked') === 'true') return true;
  return getComputedStyle(el).borderTopColor === '%s';
}).map(el => el.innerText.split('\\n').map(t => t.trim()).filter(t => /[A-Za-z]/.test(t))[0] || 'selected')
""" % ACCENT


def step_text(page) -> str:
    # text_content, not inner_text: the indicator is upper-cased by CSS only.
    return page.get_by_text(re.compile(r"^Step \d of 7$", re.I)).first.text_content().strip()


def active_element(page) -> dict:
    return page.evaluate(
        """() => { const a = document.activeElement; if (!a) return {tag: null};
        return {tag: a.tagName, id: a.id || null, placeholder: a.getAttribute('placeholder'),
                type: a.getAttribute('type'), ariaInvalid: a.getAttribute('aria-invalid')}; }"""
    )


def fill_profile(page) -> None:
    page.get_by_placeholder("John", exact=True).fill("Probe")
    page.get_by_placeholder("Doe", exact=True).fill("Learner")
    page.get_by_placeholder("you@email.com", exact=True).fill(EMAIL)
    page.get_by_placeholder("Create a password", exact=False).fill(PASSWORD)


def primary(page):
    return page.get_by_role("button", name=PRIMARY).first


def goto_step(page, number: int, limit: int = 8) -> str:
    """Press the primary button until the wizard shows the wanted step (or stops moving)."""
    for _ in range(limit):
        now = step_text(page)
        if now == f"Step {number} of 7":
            break
        primary(page).click()
        page.wait_for_timeout(350)
        if step_text(page) == now:
            break
    return step_text(page)


def run(label: str, out: Path) -> dict:
    out.mkdir(parents=True, exist_ok=True)
    import os

    client, fake = isolated_backend.load(os.environ["SOM_BACKEND_DIR"])
    record: dict = {"build": label, "viewports": {}}

    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("SOM_CHROMIUM") or None,
                                     args=["--no-sandbox", "--disable-dev-shm-usage"])
        for size in conftest.VIEWPORTS:
            obs: dict = {}

            def fresh():
                fake.reset()
                fake.enroll(EMAIL, "Probe Learner")
                context, net = conftest.open_context(browser, (client, fake), size)
                page = context.new_page()
                page.set_default_timeout(8000)
                page.goto(conftest.FRONT + "/register")
                page.get_by_text("Set up your profile").wait_for()
                return context, net, page

            # 1 + 2 — blank submission: where does the visitor end up, and where is focus?
            context, net, page = fresh()
            conftest.capture(page, str(out / f"{size}-01-step1-first-view.png"))
            primary(page).click()
            page.wait_for_timeout(400)
            obs["d1_blank_submit"] = {
                "step_after": step_text(page),
                "account_request_sent": bool(net.calls("POST", r"/auth/register$")),
                "accounts_in_datastore": len(fake.rows("Users")),
            }
            obs["d2_focus_after_blank_submit"] = {
                "active_element": active_element(page),
                "fields_marked_invalid": page.locator("[aria-invalid='true']").count(),
                "alerts_visible": [t.strip() for t in page.get_by_role("alert").all_inner_texts() if t.strip()],
            }
            conftest.capture(page, str(out / f"{size}-02-after-blank-submit.png"))
            context.close()

            # 3 — can the later steps be opened before an account exists?
            context, net, page = fresh()
            reached = {}
            for number, name in ((4, "WYL"), (5, "Assessment"), (6, "Avatar")):
                page.goto(conftest.FRONT + "/register")
                page.get_by_text("Set up your profile").wait_for()
                pill = page.get_by_text(re.compile(rf"^{number} · {name}$", re.I)).first
                try:
                    pill.click(timeout=1500, force=True)
                except Exception:
                    pass
                page.wait_for_timeout(250)
                reached[name] = step_text(page)
            page.goto(conftest.FRONT + "/register")
            page.get_by_text("Set up your profile").wait_for()
            furthest = goto_step(page, 7)
            obs["d3_steps_before_account"] = {
                "step_shown_after_clicking_pill": reached,
                "furthest_step_with_blank_form": furthest,
                "accounts_in_datastore": len(fake.rows("Users")),
                "token_in_browser": page.evaluate("localStorage.getItem('som_token')") is not None,
            }
            conftest.capture(page, str(out / f"{size}-03-furthest-step-without-account.png"))
            context.close()

            # 4 — what is already selected when the visitor first sees each step?
            context, net, page = fresh()
            fill_profile(page)
            primary(page).click()
            page.wait_for_timeout(600)
            first_view = {"account_exists_when_steps_open": len(fake.rows("Users")) == 1}
            goto_step(page, 2)
            first_view["role"] = page.evaluate(SELECTED_JS, ".reg-role-card")
            conftest.capture(page, str(out / f"{size}-04a-role-first-view.png"))
            goto_step(page, 3)
            first_view["instrument_value"] = page.locator("select").first.input_value()
            first_view["experience"] = page.evaluate(SELECTED_JS, ".reg-chip")
            conftest.capture(page, str(out / f"{size}-04b-music-first-view.png"))
            goto_step(page, 4)
            first_view["wyl"] = page.evaluate(SELECTED_JS, ".reg-wyl-opt")
            conftest.capture(page, str(out / f"{size}-04x-wyl-first-view.png"))
            goto_step(page, 5)
            first_view["assessment"] = page.evaluate(SELECTED_JS, ".reg-chip")
            conftest.capture(page, str(out / f"{size}-04c-assessment-first-view.png"))
            goto_step(page, 6)
            first_view["avatar"] = page.evaluate(SELECTED_JS, ".reg-avatar-card")
            conftest.capture(page, str(out / f"{size}-04d-avatar-first-view.png"))
            goto_step(page, 7)
            first_view["confirm_text"] = [
                line.strip() for line in page.locator("body").inner_text().split("\n")
                if line.strip() and not re.match(r"^\d · ", line.strip())
            ][-12:]
            conftest.capture(page, str(out / f"{size}-04e-confirm-nothing-chosen.png"))
            obs["d4_first_view_selections"] = first_view
            context.close()

            # 5 — the learning-profile save fails: does the visitor still land on the dashboard?
            outcomes = {}
            for case in ("server_error_500", "reported_not_saved_200"):
                context, net, page = fresh()
                if case == "server_error_500":
                    fake.fail[("PATCH", "Students")] = 500
                else:
                    fake.rows("Students").clear()          # the backend answers 200 {"status": "student_not_found"}
                fill_profile(page)
                primary(page).click()
                page.wait_for_timeout(600)
                goto_step(page, 4)
                page.get_by_text("Watch someone play it on video", exact=True).click()
                goto_step(page, 7)
                page.get_by_role("button", name=re.compile(r"Finish Setup")).click()
                page.wait_for_timeout(1500)
                path = page.evaluate("location.pathname")
                outcomes[case] = {
                    "save_requests": [(m, s) for m, p, s in net.api if p.endswith("/wyl")],
                    "saved_in_datastore": any("WYL" in row for row in fake.rows("Students").values()),
                    "page_after_finish": path,
                    "left_registration": path != "/register",
                    "alerts_visible": [t.strip() for t in page.get_by_role("alert").all_inner_texts() if t.strip()],
                }
                conftest.capture(page, str(out / f"{size}-05-{case}.png"))
                context.close()
            obs["d5_wyl_save_failure"] = outcomes

            record["viewports"][size] = obs
        browser.close()

    record["isolation"] = {"backend_outbound_refused": fake.refused, "formulas_not_answered": fake.unsupported}
    (out / "probe.json").write_text(json.dumps(record, indent=2))
    return record


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--label", required=True)
    parser.add_argument("--out", required=True)
    args = parser.parse_args()
    print(json.dumps(run(args.label, Path(args.out)), indent=2))
