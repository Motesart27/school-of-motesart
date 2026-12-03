# Registration boundary — acceptance checks

Checks for the registration wizard (`src/pages/Registration.jsx`) covering the
five defects reported against it:

1. A blank or invalid step-1 submission moved the visitor on to step 2.
2. Focus did not move to the first field that needed fixing.
3. The Way You Learn, assessment and avatar steps could be opened before an account existed.
4. Music and assessment answers (and role and avatar) were already selected for the visitor.
5. A failed Way You Learn save was swallowed and the visitor landed on the dashboard.

## What runs

| File | Purpose |
|---|---|
| `test_registration_boundary.py` | 87 checks from 42 test functions (most run twice: desktop 1280×800, and phone 390×844 with touch). Pass/fail on observed behaviour. |
| `probe_defects.py` | Asserts nothing. Records what a build does for each of the five defects, with screenshots, so the same script gives the "before" and the "after". |
| `probe_backend_truth.py` | No browser. Records what the backend returns and stores for what the wizard collects (role, answers, the Way You Learn save). |
| `summarize_runs.py` | Turns pytest JUnit files into `evidence/acceptance-summary.json`, so counts are computed and not typed. |
| `conftest.py` | Real Chromium, the compiled bundle, and request interception. |
| `isolated_backend.py` | The real backend application with an in-memory stand-in for Airtable. |
| `evidence/` | Recorded output of the runs described in the pull request. |

## The environment is isolated

- The page is the **compiled Vite bundle**, unmodified — the same files a deploy would publish.
- Requests the bundle sends to the production backend hostname are intercepted
  **inside the browser** and answered by the **real backend code** running in
  the test process. They never reach the network.
- The backend's outbound HTTP client is replaced: Airtable calls are answered
  from memory; a call to any other host is refused and recorded.
- Any other host the page asks for (fonts, the chart script in `index.html`) is refused.
- Accounts and learners are synthetic (`@example.com`). No real student, account, token or key is used.

Nothing here touches production, Airtable, Netlify or Railway, and nothing here is a deploy.

## Run

```bash
# 1. a backend checkout and its dependencies
git clone https://github.com/Motesart27/Deployable-python-codebase-som backend
python -m venv .venv && . .venv/bin/activate
pip install -r backend/motesart-backend/requirements.txt pytest playwright
python -m playwright install chromium        # or set SOM_CHROMIUM to an installed Chrome

# 2. a build of the frontend revision under test
npm ci --include=optional --no-audit --no-fund && npm run build

# 3. the checks
export SOM_FRONTEND_DIST="$PWD/dist"
export SOM_BACKEND_DIR="$PWD/backend/motesart-backend"
cd qa/registration_boundary
python -m pytest -q test_registration_boundary.py
python probe_defects.py --label "<revision>" --out evidence/<name>
```

`SOM_QA_FONTS_DIR` (optional) points at a folder holding `node_modules/@fontsource/{dm-sans,outfit,syne}`
so screenshots use the real typefaces without contacting Google Fonts.

## Recorded on 2 and 3 December 2026

Frontend `main` at `e686198` and this branch at `230bbc4`, both against backend `main` at `ca36aeb`.

| | Checks | Passed in every run | Runs |
|---|---|---|---|
| `main` (production code) | 87 | 8 | 2 (9 passed, then 8) |
| this branch | 87 | 87 | 5, all identical |

The last run of each build was made from a clean clone of GitHub, not from the working copy the
change was written in: `main` at `e686198`, and the branch at the pull request head `d67b955`, whose
`src/` tree (`6418647d`) is identical to `230bbc4`. The defect probe was rerun on that clean build too
and observed the same as `evidence/probe-after-230bbc4.json` (`evidence/probe-after-d67b955-clean-clone.json`).

On `main` one Way You Learn check (`ws06 ... [phone]`) passed in one run and failed in the other,
because that code does not wait for the save. A check on `main` also fails when it depends on a step
that is itself broken, so the number failing is not a count of separate defects. The five defects themselves are in
`evidence/probe-before-main-e686198.json` and `evidence/probe-after-230bbc4.json`.

## What these checks do not prove

- Nothing about production, the live Airtable base, or a real phone.
- The datastore is a stand-in that answers only the formulas the registration
  routes send; field names come from the backend code, not from the live base.
- Screen-reader output was not listened to. Roles, names, focus order and
  focus visibility are checked; announcement wording is not.
- They are not the 26-check ledger referenced by MYA update #44. That ledger was
  not available when these were written.
