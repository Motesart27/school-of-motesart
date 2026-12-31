"""Validate the catalog, stamp a build, or check the published game assets."""
import argparse
from datetime import timezone, datetime
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import time
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://school-of-motesart.netlify.app"
REGISTER = Path("games/release-manifest.json")
RECEIPT = Path("games/release-build.json")


def sha(data):
    return hashlib.sha256(data).hexdigest()


def require(condition, message):
    if not condition:
        raise ValueError(message)


def catalog():
    register = json.loads((ROOT / "public" / REGISTER).read_bytes())
    games = register["games"]
    ids = {game["id"] for game in games}
    dashboard = (ROOT / "src/pages/GamesDashboard.jsx").read_text()
    router = (ROOT / "src/App.jsx").read_text()
    cards = set(re.findall(r"\bid:\s*['\"]([\w-]+)['\"]", dashboard))
    require(ids == cards | {"find-the-note"} and len(ids) == len(games), "Catalog and release register disagree")
    require(register["cadence"] in {"daily", "weekly", "monthly"}, "Invalid games cadence")
    if register["cadence"] in {"weekly", "monthly"}:
        decision = register.get("weeklyDecision", {})
        require(decision.get("myaRecord"), "Weekly cadence requires the curriculum and Game acceptance decision")
        accepted = decision.get("games", {})
        for game in games:
            if game["status"] in {"released", "internal-playtest"}:
                evidence = accepted.get(game["id"], {})
                require(evidence.get("gameReview") and evidence.get("curriculumReview"),
                        "Missing Game or curriculum review for " + game["title"])
    if register["cadence"] == "monthly":
        require(register.get("monthlyDecision", {}).get("myaRecord"), "Monthly cadence requires the later stability decision")
    for game in games:
        require(game["status"] in {"released", "internal-playtest", "coming-soon"}, "Unknown release state")
        if game["status"] != "released":
            require("route" not in game and "asset" not in game, "Unreleased game lists a student launch")
            continue
        route = re.escape(game["route"])
        direct_route = re.search(rf'<Route\s+path="{route}"[^\n]*<{game["component"]}\b', router)
        if game["id"] == "find-the-note" and not direct_route:
            # The existing game stays behind Auth, except an explicitly
            # unsaved, PR-14-only preview of the simple game.
            guard = (ROOT / "src/game/findTheNote/academicAccess.js").read_text()
            game_source = (ROOT / "src/pages/GamePage.jsx").read_text()
            require('<Route path="/game" element={<FindTheNoteRoute />} />' in router
                    and 'canPlayPreviewWithoutLogin(window.location.hostname, search, hash)' in router
                    and '<ProtectedRoute><GamePage /></ProtectedRoute>' in router,
                    "Find the Note preview must retain protected production routing")
            require("hostname !== 'deploy-preview-14--school-of-motesart.netlify.app'" in guard
                    and "return isIndependentNotePractice(search, hash)" in guard
                    and "entries[0][0] === 'mode'" in guard
                    and "const academicSong = ''" in game_source
                    and "if (previewOnly || sessionLogged || mode === 'academic') return" in game_source
                    and 'const hasCurriculum = isHomeworkSession && !previewOnly' in game_source,
                    "Find the Note new-person preview must be host-bound, without Academic content, and unable to save")
        else:
            require(direct_route, "Wrong game route for " + game["title"])
        require(f"navigate('{game['route']}')" in dashboard and (ROOT / game["source"]).is_file(), "Missing dashboard launch or source")
        if "asset" in game:
            contents = (ROOT / "public" / game["asset"].lstrip("/")).read_bytes()
            require(sha(contents) == game["sha256"], "Wrong source game asset for " + game["title"])
    for path, digest in register.get("supportAssets", {}).items():
        require(path.startswith("/games/") and ".." not in path, "Invalid game support asset")
        require(sha((ROOT / "public" / path.lstrip("/")).read_bytes()) == digest, "Wrong source file: " + path)
    return register


def revision():
    rev = os.environ.get("COMMIT_REF") or os.environ.get("GITHUB_SHA") or subprocess.check_output(
        ["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip()
    require(re.fullmatch(r"[0-9a-f]{40}", rev), "Missing full build revision")
    return rev


def stamp():
    register = catalog()
    games = register["games"]
    dist = ROOT / "dist"
    index = (dist / "index.html").read_text()
    bundle = re.search(r'<script\b[^>]*\bsrc="(/assets/[^"]+\.js)"', index)
    require(bundle, "Built entry bundle missing")
    files = {bundle.group(1), "/" + REGISTER.as_posix()}
    for path, digest in register.get("supportAssets", {}).items():
        require(sha((dist / path.lstrip("/")).read_bytes()) == digest, "Wrong built support asset: " + path)
        files.add(path)
    for game in games:
        if game.get("asset"):
            path = game["asset"]
            require(sha((dist / path.lstrip("/")).read_bytes()) == game["sha256"], "Wrong built player")
            files.add(path)
    payload = {"commit": revision(), "assets": {p: sha((dist / p.lstrip("/")).read_bytes()) for p in sorted(files)}}
    (dist / RECEIPT).write_text(json.dumps(payload, indent=2) + "\n")
    print("Stamped", payload["commit"], "with", len(files), "published assets")


def read(path):
    with urlopen(Request(SITE + path, headers={"Cache-Control":"no-cache"}), timeout=25) as response:
        return response.read()


def verify_live():
    expected = revision()
    register = catalog()
    receipt = json.loads(read("/" + RECEIPT.as_posix()))
    require(receipt["commit"] == expected, "Netlify is serving a different commit")
    remote = read("/" + REGISTER.as_posix())
    require(remote == (ROOT / "public" / REGISTER).read_bytes(), "Published catalog differs")
    assets = receipt["assets"]
    require(assets["/" + REGISTER.as_posix()] == sha(remote), "Catalog checksum differs")
    bundle_paths = [p for p in assets if re.fullmatch(r"/assets/[\w.-]+\.js", p)]
    require(len(bundle_paths) == 1, "Missing or ambiguous entry bundle")
    bundle = bundle_paths[0]
    allowed = {bundle, "/" + REGISTER.as_posix()}
    for path, digest in register.get("supportAssets", {}).items():
        require(assets.get(path) == digest, "Wrong published support asset: " + path)
        allowed.add(path)
    for alias, target in register.get("bookmarks", {}).items():
        require(sha(read(alias)) == assets.get(target), "Old game bookmark is out of date: " + alias)
    for game in register["games"]:
        if game.get("route"):
            shell = read(game["route"]).decode()
            require(f'src="{bundle}"' in shell, "Route serves an outdated shell: " + game["route"])
        if game.get("asset"):
            allowed.add(game["asset"])
            require(assets[game["asset"]] == game["sha256"], "Published game asset is misidentified")
    require(set(assets) == allowed, "Build receipt file list differs")
    for path, digest in assets.items():
        require(sha(read(path)) == digest, "Published asset differs: " + path)
    print("Verified production commit", expected, "and", len(register["games"]), "catalog entries")


def due(cadence, today):
    return cadence == "daily" or cadence == "weekly" and today.weekday() == 4 or cadence == "monthly" and today.day == 1


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["validate", "stamp", "live", "due", "recover"])
    args = parser.parse_args()
    register = catalog()
    if args.action == "validate":
        print("Validated", len(register["games"]), "games")
    elif args.action == "stamp":
        stamp()
    elif args.action == "live":
        verify_live()
    elif args.action == "due":
        print(str(due(register["cadence"], datetime.now(timezone.utc).date())).lower())
    else:
        # The hook targets Netlify's authorized main branch. A delayed schedule
        # must never attempt to repair a different or superseded revision.
        hook = os.environ.get("SOM_GAME_MAIN_BUILD_HOOK", "")
        require(re.fullmatch(r"https://api\.netlify\.com/build_hooks/[A-Za-z0-9_-]+", hook), "No main build hook configured")
        head = subprocess.check_output(["git","ls-remote","origin","refs/heads/main"], cwd=ROOT, text=True).split()[0]
        require(head == revision(), "main advanced; let the current deployment finish")
        with urlopen(Request(hook, data=b"{}", method="POST", headers={"Content-Type":"application/json"}), timeout=25) as response:
            require(200 <= response.status < 300, "Netlify declined the build request")
        print("Requested one Netlify build of main")
        for _ in range(15):
            time.sleep(30)
            try:
                verify_live()
                return
            except (ValueError, KeyError, HTTPError, URLError, TimeoutError):
                pass
        raise ValueError("Netlify did not serve the verified build in the recovery window")


if __name__ == "__main__":
    try:
        main()
    except (ValueError, KeyError, HTTPError, URLError, TimeoutError, OSError) as exc:
        # Recovery errors can originate from a secret URL. Never print the URL.
        print("Game release check failed:", type(exc).__name__, str(exc) if isinstance(exc, (ValueError, KeyError)) else "", file=sys.stderr)
        sys.exit(1)
