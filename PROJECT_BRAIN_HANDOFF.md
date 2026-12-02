# SOM PROJECT BRAIN — HANDOFF
Last Updated: May 23, 2026 | Bundle: index-DfXy9PFK.js

## TWO-LANE ARCHITECTURE (LOCKED)

### Lane 1 — Gate UI (proof / mastery / ownership)
- /practice/C_MAJOR_GATE_FIND_HOME → FindHomeGate.jsx → L00_find_home.json
- /practice/C_MAJOR_GATE_SKIP_TOGETHER → SkipAndTogetherGate.jsx → L01_skip_and_together.json
- /practice/C_MAJOR_GATE_0 → MajorScalePatternGate.jsx (Gate 2, preserved)
- Purpose: 9-step proof loop, ownership gate, sessionStorage completion, homework launch

### Lane 2 — Practice Live Cockpit (conversational teaching)
- /practice-live?concept=find-home → T_FIND_HOME (cfa6321)
- /practice-live?concept=skip-and-together → T_SKIP_AND_TOGETHER (cfa6321)
- /practice-live?concept=half-step → T_HALF_STEP (existing)
- /practice-live?concept=whole-step → T_WHOLE_STEP (existing)
- Purpose: live Motesart AI conversation, voice, visual cockpit, real-time coaching
- Motesart answers lesson questions and redirects off-topic back to lesson warmly

### Lane 3 — GamePage (homework reinforcement)
- /game?mode=academic&concept=find_home&assignment_id=gate0_find_home&level=1
- /game?mode=academic&concept=find_together&assignment_id=gate1_find_together&level=1
- Purpose: Find the Note ear training, Academic mode locked by assignment_id

## LAST 5 COMMITS
- cfa6321: feat(practice-live): add Find Home and Skip Together concept scripts
- 2dcee33: docs: session handoff — Gate 1 Skip & Together live, curriculum brain nodes
- ef53c61: feat(gate1): add Skip and Together gate UI
- 21a13d5: fix(curriculum): normalize L01 proof questions to gate_steps schema
- 9622e97: feat(curriculum): add streams schema to lesson brain — L00 v1.1, L01

## CURRICULUM BRAIN NODES
- L00_find_home.json v1.1 — 32/32 audit, streams: ear LIVE, timing PLANNED
- L01_skip_and_together.json v1.0 — 42/42 audit, streams: ear PLANNED, timing PLANNED
- L00_major_scale_pattern.json — Gate 2, preserved, language update pending

## CURRENT STATUS
- Gate 0 Find Home: DEPLOYED_NOT_SHIPPED (mobile verification pending)
- Gate 1 Skip & Together: DEPLOYED_NOT_SHIPPED (mobile verification pending)
- Practice Live find-home: LIVE (cfa6321)
- Practice Live skip-and-together: LIVE (cfa6321)
- Pattern Mind Gate 2: PRESERVED at /practice/C_MAJOR_GATE_0

## WHAT'S NEEDED NEXT (Ordered)
1. Mobile verification — iPhone 390x844 and 430x932
   - /practice/C_MAJOR_GATE_FIND_HOME
   - /practice/C_MAJOR_GATE_SKIP_TOGETHER
   - /practice-live?concept=find-home (logged in as Jordan Rivers test student)
2. Verify find_together concept recognized in GamePage Academic mode
3. Gate 2 re-thread — Pattern Mind language update (skip/together leads, W-W-H as music-world name)
4. Wire Rhythm Racer as second homework engine (timing streams PLANNED_NOT_WIRED)
5. Verify SOM_Mastery_Ledger Airtable table before any evidence writes
6. Add VITE_MOTESART_CLAUDE_KEY to Netlify env vars

## SOM BRAIN FORMULA (locked)
- Motesart language → trains memory
- Find the Note → trains ear
- Rhythm Racer → trains timing
- Gate quizzes → trains understanding
- Live practice → trains muscle memory
- Motesart Converter → turns real songs into number-system practice
- T.A.M.i → reads all streams, routes forward, tracks perfect reps

## ARCHITECTURE LAWS (locked)
- Gate teaches. GamePage reinforces. GamePage logs.
- JSON is the lesson. React is only the renderer.
- Do NOT delete FindHomeGate.jsx or SkipAndTogetherGate.jsx
- Do NOT replace Gate UI with Practice Live
- Gate UI = proof. Practice Live = teaching. Both are needed.
- Constitution v1.1 governs all student-facing language

## PROTECTED FILES
- Registration.jsx, auth.py, GamePage.jsx
- MajorScalePatternGate.jsx — preserved as Gate 2 (Article XV)
- FindHomeGate.jsx — Gate Lane 1, do not delete
- SkipAndTogetherGate.jsx — Gate Lane 1, do not delete
- WYLPracticeLive.jsx — Practice Live cockpit, surgical edits only
- lessonDataLoader.js — supports v1+v2 schemas
- L00_find_home.json, L01_skip_and_together.json — audited, do not modify without amendment

## BASELINES
- Bundle: index-DfXy9PFK.js
- AIRTABLE_BASE_ID: appTN4wNd5Kgbqdwl
- MOTESART_ENGINE: 23fb225
- MOTESART_PERSONALITY: 05ae905
- SOM backend: https://deployable-python-codebase-som-production.up.railway.app
- TTS backend: https://protective-flow-production.up.railway.app
- Netlify site ID: 68b307a9-ef37-4298-9e72-805381200e1c

## DOCTRINE DOCUMENTS (all in repo)
- motesart_constitution.md — build process, protected files, approval discipline
- docs/MOTESART_LANGUAGE_CONSTITUTION_v1_1.md — student language, gate order, teaching voice
- docs/MOTESART_VOICE_BIBLE.md — school-safe culturally responsive voice
- docs/SOM_ADAPTIVE_MUSIC_INTELLIGENCE_STRATEGY.md — adaptive strategy

## SESSION START PROTOCOL (next session)
0. Confirm active model. Run /status to check the active model. SOM default is
   Sonnet (set in .claude/settings.json). The "Opus Plan" subscription header is
   NOT the active model. Stay on Sonnet for routine work. Escalate to Opus 4.8
   only for the tasks listed in the Model Escalation Matrix (see CLAUDE.md), then
   return to Sonnet. Do not force Opus every session.
1. Read PROJECT_BRAIN_HANDOFF.md (this file)
2. Read docs/MOTESART_LANGUAGE_CONSTITUTION_v1_1.md
3. Read motesart_constitution.md
4. Never claim a tool is unavailable without checking
5. Visual approval before any code
6. One feature per session

## SESSION — December 1, 2026: Sign-in, password reset, Google, profile choice (BRANCH ONLY)
Branch `feat/signin-reset-google-20261201`. **Not merged, not deployed to Netlify.** Mockups were approved by Denarius in chat before any file was touched (five screens: sign in, forgot password, check your email, new password, who's signing in).

**Pairs with backend PR #39** (`feat/auth-signin-security-20261201`, `Deployable-python-codebase-som`). This page is safe to ship before or after that backend: it asks `GET /auth/providers` and only shows what the backend says is switched on.

### Files
- `src/pages/Login.jsx` — visible Email/Password labels, Show/Hide password, "Forgot password?" link (also under a failed sign-in), Google's official button above the form, "Who's signing in?" picker when one email has several profiles. The old Google button that navigated to the non-existent `GET /auth/google` is gone.
- `src/pages/ForgotPassword.jsx` (new, route `/forgot-password`) — email form, then "Check your email". Same screen whether or not the email has an account.
- `src/pages/ResetPassword.jsx` (new, route `/reset-password?token=…`) — checks the link first; new password with Show/Hide and a live "at least 8 characters" check; expired/used link screen.
- `src/pages/authStyles.js` (new) — shared styles for the two new pages.
- `src/services/api.js` — `authProviders`, `googleSignIn`, `forgotPassword`, `validateResetToken`, `resetPassword`; `login` sends `profile_choice`; request errors keep the parsed body (`error.body`).
- `src/App.jsx` — two public routes.
- No protected file touched. **No new npm package.** Google's script (`accounts.google.com/gsi/client`) is loaded at runtime only when Google sign-in is switched on.

### Result
- `npm run build`: PASS.
- Browser run at 390×844 against local copies of the real backend, synthetic accounts, in-memory stand-in for Airtable: **32/32 checks passed** (new backend: sign-in incl. bcrypt account, show/hide, error + forgot link, profile picker both ways, forgot → email → new password → old password refused → link reuse refused, Google success / shared email / no account, Google script blocked; backend = current `main`: no Google or Forgot shown, Register-created account still signs in).
- **Not verified:** nothing has run against production. The real Google button and a real reset email have not been exercised (Google was stood in for; mail was recorded, not sent).

### Next
1. Review + merge backend PR #39 first (or this page simply shows today's email/password form).
2. Railway: `SMTP_*` for reset email, `GOOGLE_OAUTH_CLIENT_ID` for Google (authorised JavaScript origin = this Netlify site).
3. Netlify deploy per CLAUDE.md, then a live playthrough before calling it shipped.
4. Known cosmetic gap: `Login.jsx` and the new pages name the `Outfit` font, which `index.html` does not load (it loads DM Sans + Syne), so headings fall back. Left alone — changing the font link affects every page.

## SESSION — December 2, 2026: Review of commit 1437190, screens put back to the approved set (BRANCH ONLY)
Same branch, same draft PR #3. **Not merged, not deployed.** Commit `1437190` (another agent) was reviewed and partly reversed.

### Kept from 1437190
- Reset link token read from the URL fragment and removed from the address bar/history before the app renders.
- `api.js`: no session token sent on public sign-in calls; a 401 only signs the person out if the token it was sent with is still the stored one.
- **New npm dependency `chart.js` 4.4.1** (replaces the jsdelivr `<script>` in `index.html`, so no third-party script runs on the sign-in page). Called out here because CLAUDE.md requires it; `PracticeLogPage.jsx` now imports it.
- **Protected file `Registration.jsx` was edited in 1437190** (email verification step: code field, "Request a fresh code", button label). That screen change has **no approved mockup**. It is left exactly as 1437190 wrote it, pending Denarius's decision. Known wrong line in it: the password placeholder says "at least 15 characters"; the rule for students is 8 (two-line fix listed in PR #3).

### Reversed / corrected
- `Login.jsx` restored byte-for-byte to the approved version (`83d7f71`): tagline, Sign In / Register tabs and the footer had been removed without a mockup.
- `ForgotPassword.jsx`: approved wording restored; the "link works for N minutes" line now shows the lifetime the backend reports (`/auth/providers` → `password_reset.link_minutes`, default 30).
- `ResetPassword.jsx`: password visible by default again (approved screen: one field, no retype); minimum length comes from the backend per profile (`min_length`: 8 for student/parent, 15 for staff).
- `services/passwordPolicy.js`: fallback minimum 8 (was a hard-coded 15).
- `index.html`: `Referrer-Policy` `no-referrer` → `strict-origin-when-cross-origin`. Google's button needs the page origin; the reset token is never in a Referer because it lives in the fragment.

### Result
- `vite build`: PASS.
- Phone-size Chrome (390×844), real backend code in memory, synthetic accounts: **10/10 checks passed** (`scripts/test_signin_browser.py` in the backend repo) — reset end to end, approved screen intact, parent + child picker, staff + child refused, family inbox reset changes only the chosen profile, staff link asks for 15 characters, enrollment with a 6-digit emailed code, Google single profile and Google family picker.
- **Not verified:** nothing has run against production; the real Google button and a real email have not been exercised.

### Next
1. Denarius: approve or change the registration verification step (mockup in the sign-in canvas), then the two-line `Registration.jsx` fix.
2. Backend PR #39 must be at or after the commit that pins this frontend revision in `.github/workflows/signin-integration.yml`.
