"""Isolated backend for registration acceptance checks.

Loads the REAL FastAPI application from a checkout of the backend repository
and replaces only its outbound HTTP client with an in-memory stand-in for
Airtable. Nothing in this module can reach a real datastore:

  * every outbound request the backend makes goes through ``IsolatedAsyncClient``
  * requests for the Airtable REST API are answered from ``FakeAirtable``
  * requests for any other host are refused and recorded in ``fake.refused``

Synthetic records only. No real student, account, token or key is used.
"""
from __future__ import annotations

import importlib
import os
import re
import sys
from pathlib import Path
from urllib.parse import unquote, urlsplit

import httpx

# Synthetic values. They exist only inside the test process.
SYNTHETIC_ENV = {
    "JWT_SECRET": "synthetic-isolated-registration-checks-only",
    "AIRTABLE_BASE_ID": "appISOLATEDCHECKS",
    "AIRTABLE_PAT": "synthetic-not-a-credential",
    "MASTER_LOGIN_EMAIL": "isolated-admin@example.invalid",
    "MASTER_LOGIN_PASSWORD": "synthetic-isolated-admin-value",
}

AIRTABLE_HOST = "api.airtable.com"


class FakeAirtable:
    """Just enough of the Airtable REST API for the registration routes."""

    def __init__(self) -> None:
        self.reset()

    # ── state ────────────────────────────────────────────────────────────
    def reset(self) -> None:
        self.tables: dict[str, dict[str, dict]] = {}
        self.calls: list[tuple[str, str]] = []       # (method, table)
        self.writes: list[tuple[str, str, str]] = []  # (method, table, record id)
        self.refused: list[str] = []                  # non-Airtable hosts the backend tried
        self.unsupported: list[str] = []              # formulas this stand-in could not answer
        self.fail: dict[tuple[str, str], int] = {}    # (method, table) -> HTTP status to return
        self._seq = 0

    def _new_id(self) -> str:
        self._seq += 1
        return "rec" + f"{self._seq:014d}"

    def add(self, table: str, fields: dict) -> str:
        rid = self._new_id()
        self.tables.setdefault(table, {})[rid] = dict(fields)
        return rid

    def rows(self, table: str) -> dict[str, dict]:
        return self.tables.setdefault(table, {})

    # ── fixtures used by the checks ──────────────────────────────────────
    def enroll(self, email: str, name: str = "Synthetic Learner", with_student_row: bool = True) -> str:
        """An enrolled learner: the record the registration gate looks for."""
        sid = self.add("Student Instruments", {"Email": email, "Student Name": name, "Instrument": "Piano", "Level": "1"})
        if with_student_row:
            self.add("Students", {"Students Name": name})
        return sid

    # ── formula matching (only the formulas the registration code sends) ──
    def _match(self, table: str, formula: str) -> list[tuple[str, dict]]:
        rows = list(self.rows(table).items())
        f = formula.strip()

        m = re.fullmatch(r"LOWER\(\{(.+?)\}\)\s*=\s*LOWER\('(.*)'\)", f)
        if m:
            field, value = m[1], m[2].lower()
            return [(i, r) for i, r in rows if str(r.get(field, "")).lower() == value]

        m = re.fullmatch(r"RECORD_ID\(\)\s*=\s*'(.*)'", f)
        if m:
            return [(i, r) for i, r in rows if i == m[1]]

        m = re.fullmatch(r"\{(.+?)\}\s*=\s*'(.*)'", f)
        if m:
            field, value = m[1], m[2]
            return [(i, r) for i, r in rows if str(r.get(field, "")) == value]

        m = re.fullmatch(r"FIND\('(.*)',\s*ARRAYJOIN\(\{(.+?)\}\)\)", f)
        if m:
            needle, field = m[1], m[2]
            out = []
            for i, r in rows:
                value = r.get(field, [])
                joined = ",".join(value) if isinstance(value, list) else str(value)
                if needle in joined:
                    out.append((i, r))
            return out

        self.unsupported.append(f"{table}: {f}")
        return []

    # ── request handling ─────────────────────────────────────────────────
    def handle(self, method: str, url: str, params: dict | None, body: dict | None) -> "FakeResponse":
        parts = urlsplit(url)
        if parts.hostname != AIRTABLE_HOST:
            self.refused.append(f"{method} {parts.scheme}://{parts.hostname}")
            raise httpx.ConnectError("isolated checks: outbound network is disabled")

        segments = [unquote(s) for s in parts.path.split("/") if s]   # v0 / base / table [/ record]
        table = segments[2] if len(segments) > 2 else ""
        record_id = segments[3] if len(segments) > 3 else ""
        self.calls.append((method, table))

        forced = self.fail.get((method, table))
        if forced:
            return FakeResponse(forced, {"error": {"type": "ISOLATED_FORCED_FAILURE"}}, method, url)

        if method == "GET" and record_id:
            row = self.rows(table).get(record_id)
            if row is None:
                return FakeResponse(404, {"error": "NOT_FOUND"}, method, url)
            return FakeResponse(200, {"id": record_id, "fields": dict(row)}, method, url)

        if method == "GET":
            formula = (params or {}).get("filterByFormula")
            found = self._match(table, formula) if formula else list(self.rows(table).items())
            return FakeResponse(200, {"records": [{"id": i, "fields": dict(r)} for i, r in found]}, method, url)

        if method == "POST":
            rid = self.add(table, (body or {}).get("fields", {}))
            self.writes.append((method, table, rid))
            return FakeResponse(200, {"id": rid, "fields": dict(self.rows(table)[rid])}, method, url)

        if method == "PATCH":
            row = self.rows(table).get(record_id)
            if row is None:
                return FakeResponse(404, {"error": "NOT_FOUND"}, method, url)
            row.update((body or {}).get("fields", {}))
            self.writes.append((method, table, record_id))
            return FakeResponse(200, {"id": record_id, "fields": dict(row)}, method, url)

        if method == "DELETE":
            existed = self.rows(table).pop(record_id, None) is not None
            self.writes.append((method, table, record_id))
            return FakeResponse(200 if existed else 404, {"deleted": existed, "id": record_id}, method, url)

        return FakeResponse(405, {"error": "METHOD_NOT_ALLOWED"}, method, url)


class FakeResponse:
    def __init__(self, status_code: int, payload: dict, method: str, url: str) -> None:
        self.status_code = status_code
        self._payload = payload
        self._request = httpx.Request(method, url)
        self.text = str(payload)

    def json(self) -> dict:
        return self._payload

    def raise_for_status(self) -> None:
        if self.status_code >= 400:
            raise httpx.HTTPStatusError(
                f"isolated stand-in returned {self.status_code}",
                request=self._request,
                response=httpx.Response(self.status_code, request=self._request),
            )


def _make_client_class(fake: FakeAirtable):
    class IsolatedAsyncClient:
        """Drop-in for httpx.AsyncClient. Never opens a socket."""

        def __init__(self, *args, **kwargs) -> None:
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *exc) -> bool:
            return False

        async def aclose(self) -> None:
            return None

        async def get(self, url, headers=None, params=None, **kw):
            return fake.handle("GET", str(url), params, None)

        async def post(self, url, headers=None, json=None, **kw):
            return fake.handle("POST", str(url), None, json)

        async def patch(self, url, headers=None, json=None, **kw):
            return fake.handle("PATCH", str(url), None, json)

        async def delete(self, url, headers=None, **kw):
            return fake.handle("DELETE", str(url), None, None)

        async def request(self, method, url, headers=None, params=None, json=None, **kw):
            return fake.handle(str(method).upper(), str(url), params, json)

    return IsolatedAsyncClient


def load(backend_dir: str | os.PathLike):
    """Import the real backend app with outbound HTTP replaced. Returns (TestClient, FakeAirtable)."""
    backend = Path(backend_dir).resolve()
    if not (backend / "app" / "main.py").is_file():
        raise RuntimeError(f"SOM_BACKEND_DIR must point at the backend's motesart-backend folder (got {backend})")

    os.environ.update(SYNTHETIC_ENV)
    # Anything that would let the app talk to a real service is removed from this process.
    for name in list(os.environ):
        if name.startswith(("ANTHROPIC_", "ELEVENLABS_", "DEEPGRAM_", "GOOGLE_", "SMTP_", "FINANCEMIND_")):
            os.environ.pop(name, None)

    fake = FakeAirtable()
    httpx.AsyncClient = _make_client_class(fake)   # the backend resolves httpx.AsyncClient at call time

    sys.path.insert(0, str(backend))
    main = importlib.import_module("app.main")

    from fastapi.testclient import TestClient

    return TestClient(main.app, raise_server_exceptions=False), fake
