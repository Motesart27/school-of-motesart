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

## SESSION — December 2–3, 2026: Registration boundary repair (BRANCH ONLY — PROTECTED FILE)
Branch `fix/som-registration-boundary-20261202`, from `main` at `e686198`, open as **draft PR #8**. **Not merged. Production not deployed** (Netlify production is still `e686198`, published Dec 1). Netlify built its usual preview for the PR; it talks to the production backend, so do not register a real student through it. Source: Kimi's ROUTE_TO_CLAUDE handoff for MYA update #44 (SOM Phase 1A), forwarded by Denarius with the instruction to complete it. MYA update #44 and its 26-check ledger were **not available** to this session; the work covers the five defects the handoff describes.

**Approval still needed before merge:** this edits the protected `src/pages/Registration.jsx` and changes what registration looks like and when the account is created. No mockup was approved first; before/after screenshots from the isolated run are the preview. Founder approval of the edit and the screens is required. Codex review and MYA acceptance are pending.

### What changed (one file)
- Step 1 is a form and the account boundary. Blank or invalid → stays on step 1, focus on the first field that needs fixing, each field says what it needs.
- The account is created when step 1 is submitted. Steps 2–7 are closed until the server confirms it; step 1 is closed afterwards. A reload mid-setup resumes after step 1.
- Nothing is selected for the visitor (instrument, experience, three assessment answers, role, avatar). Confirm shows only what was entered.
- A failed Way You Learn save (HTTP error, no connection, or a 200 that stored nothing) keeps the visitor on Confirm with a message and "Try again". No dashboard.
- Keyboard and touch: radio inputs inside labels, pills are buttons, labels tied to fields, visible focus, 44 px controls on touch screens.
- The register request now sends name, email and password only. No dependency added.

### Evidence (`qa/registration_boundary/`)
- Isolated environment: the compiled bundle in real Chromium, the real backend code (`main` `ca36aeb`) in-process, in-memory stand-in for Airtable, synthetic accounts. Nothing reaches production or Airtable.
- `probe_defects.py`: all five defects observed on `main`, none on the branch, desktop and phone (`evidence/probe-*.json`).
- `test_registration_boundary.py`: 87 checks. Branch: 87 passed in each of 5 runs. `main`: 8 passed in both recorded runs (9, then 8; one check varies by timing).
- Re-verified Dec 3 from a clean clone of GitHub: PR head `d67b955` (same `src/` tree as `230bbc4`) builds and passes 87 of 87; the defect probe on that build matches the recorded one.
- `npm run build`: PASS on the branch.
- **Not verified:** production, the live Airtable base, a real phone, a screen reader's speech.

### Known, not changed here
- The backend stores none of the role, music, assessment or avatar answers, and creates every account as a student whatever role is picked (`evidence/backend-truth-main-ca36aeb.json`).
- The Way You Learn step still scores and shows a learning-style label ("Visual learner"); the September ruling retired that. The retirement commits are not on origin.
- Merges with open PRs #2, #3 and #5 conflict in `Registration.jsx`; #3 and #5 also conflict in this handoff file, where each appends a session section (checked with `git merge-tree`, Dec 3). When PR #3 lands, its emailed-code step belongs on step 1, where the account is now created.
- If a student's `Student Instruments` name has no matching `Students` row, their Way You Learn save cannot succeed, and with this change they are held on Confirm. Check the links before release.

### Returned Dec 3 (nothing below is accepted yet)
- Return for MYA and Codex: project doc `claude/SOM_PHASE1A_UPDATE44_CLAUDE_RETURN_2026-12-03.md`, with an evidence zip handed to the founder.
- Workload view (claude.ai artifact, private to the founder): "SOM Phase 1A Workload". It shows 5 defective and 21 evidence-pending checks as relayed, 0 reviewed by Codex, 0 accepted by MYA.
- Still open: the 26-check ledger was never supplied, so the other 21 checks are untouched; no ADHDrun start, branch or test environment was named by MYA; no real phone; founder approval, Codex review and MYA acceptance are all pending.

### Dec 3, second pass: PR #8 against EA01–EA26 (read-only; no application code changed, no test run)
- MYA's Dec 3 dispatch supplied the Phase 1A package with EA01–EA26. The line above saying the ledger was never supplied is superseded.
- One result per requirement: 4 met on this draft and tested in isolation (EA01, EA03, EA10, EA21); 6 partly met (EA02, EA05, EA06, EA07, EA12, EA22); 4 not met or not built (EA04, EA08, EA09, EA11); 8 depend on other draft PRs (EA13–EA20); 4 not done (EA23–EA26). Accepted by MYA: 0. Independently re-run: 0.
- Nine corrections specified, none built: one password rule; avatar titles only; Way You Learn completeness and wording; the role step; storing onboarding answers; saved progress and resume; the emailed code on step 1; fit with PRs #2, #3 and #5; a new student's home content.
- Read from code, not run: against backend PR #39's emailed-code registration this branch's step 1 cannot finish; PR #5 does not contain PR #3's latest commit.
- Files: project doc `claude/SOM_PHASE1A_EA01-EA26_RECONCILIATION_2026-12-03.md`; results as CSV and JSON; nine screen proposals for Jean (a claude.ai design canvas and a PDF); the workload view updated. This handoff file is the only file changed on the branch in this pass.
- Next: MYA names the scope and the isolated test environment; Jean decides the screens; then the backend PRs, #2 and #3 land, this branch is rebased with the corrections, and every check is run again there. Still a draft. No merge, no deploy.
