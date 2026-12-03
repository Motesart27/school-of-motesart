"""What the backend actually does with what the registration wizard collects.

No browser. Calls the real backend application (in-memory datastore, synthetic
records) the way the wizard would and writes down what comes back and what is
stored. Asserts nothing: it is a record for reviewers, so claims about the
backend rest on a run and not on reading its code.

    SOM_BACKEND_DIR=<backend>/motesart-backend python probe_backend_truth.py --label main --out evidence/backend-truth-main.json
"""
from __future__ import annotations

import argparse
import json
import os

import isolated_backend

PASSWORD = "synthetic-pass-1"
WYL = {"visual": 100, "auditory": 0, "readwrite": 0, "kinesthetic": 0, "dominant": "visual"}


def run(label: str) -> dict:
    client, fake = isolated_backend.load(os.environ["SOM_BACKEND_DIR"])
    out: dict = {"backend": label, "observations": {}}
    obs = out["observations"]

    # 1 + 2 — a registration that carries everything the old wizard used to send
    fake.reset()
    fake.enroll("parent.probe@example.com", "Probe Parent")
    before = json.dumps(fake.tables, sort_keys=True)
    response = client.post("/auth/register", json={
        "name": "Probe Parent", "email": "parent.probe@example.com", "password": PASSWORD,
        "role": "Parent", "avatar": "Kai", "instrument": "Guitar", "genre": "Gospel", "song": "Amazing Grace",
        "experience": "Intermediate",
        "assessment": {"duration": "2+ years", "reading": "Comfortably", "goal": "Perform or take exams"},
        "wyl": WYL,
    })
    body = response.json()
    (user_id, user_row), = fake.rows("Users").items()
    stored = json.dumps(fake.tables, sort_keys=True)
    obs["role_sent_with_registration"] = {
        "sent": "Parent",
        "http_status": response.status_code,
        "role_in_response": body.get("user", {}).get("role"),
        "role_stored": user_row.get("Role"),
    }
    obs["answers_sent_with_registration"] = {
        "fields_stored_on_the_account": sorted(k for k in user_row if k != "Password Hash") + ["Password Hash (hashed)"],
        "password_stored_as_typed": PASSWORD in stored,
        "answer_found_anywhere_in_datastore": {
            value: value in stored for value in ("Kai", "Guitar", "Gospel", "Amazing Grace", "Intermediate",
                                                 "2+ years", "Comfortably", "Perform or take exams", "dominant")
        },
        "avatar_in_response_only": body.get("user", {}).get("avatar"),
        "tables_written": sorted({table for _, table, _ in fake.writes}),
        "datastore_changed": before != stored,
    }
    token = body.get("token")
    auth = {"Authorization": f"Bearer {token}"}

    # 3 — the learning-profile save, in the three situations the wizard can meet
    saved = client.put(f"/students/{user_id}/wyl", json=WYL, headers=auth)
    stored_wyl = [json.loads(r["WYL"]) for r in fake.rows("Students").values() if "WYL" in r]
    obs["wyl_save_when_everything_is_linked"] = {
        "http_status": saved.status_code, "status_in_body": saved.json().get("status"),
        "stored_keys": sorted(stored_wyl[0]) if stored_wyl else None,
    }
    fake.rows("Students").clear()
    not_stored = client.put(f"/students/{user_id}/wyl", json=WYL, headers=auth)
    obs["wyl_save_when_no_student_row_matches"] = {
        "http_status": not_stored.status_code,
        "status_in_body": not_stored.json().get("status") if not_stored.headers.get("content-type", "").startswith("application/json") else None,
        "detail": not_stored.json().get("detail") if not_stored.status_code >= 400 else None,
        "anything_stored": any("WYL" in r for r in fake.rows("Students").values()),
    }
    unauthenticated = client.put(f"/students/{user_id}/wyl", json=WYL)
    obs["wyl_save_without_signing_in"] = {"http_status": unauthenticated.status_code}

    # 4 — one signed-in learner saving over another learner's profile
    fake.reset()
    fake.enroll("first.probe@example.com", "Probe First")
    fake.enroll("second.probe@example.com", "Probe Second")
    first = client.post("/auth/register", json={"name": "Probe First", "email": "first.probe@example.com", "password": PASSWORD}).json()
    second = client.post("/auth/register", json={"name": "Probe Second", "email": "second.probe@example.com", "password": PASSWORD}).json()
    crossing = client.put(f"/students/{second['user']['id']}/wyl", json=WYL,
                          headers={"Authorization": f"Bearer {first['token']}"})
    victim_rows = [r for r in fake.rows("Students").values() if r.get("Students Name") == "Probe Second"]
    obs["one_learner_saving_over_another"] = {
        "http_status": crossing.status_code,
        "status_in_body": crossing.json().get("status") if crossing.status_code < 400 else None,
        "detail": crossing.json().get("detail") if crossing.status_code >= 400 else None,
        "other_learners_profile_changed": any("WYL" in r for r in victim_rows),
    }

    # 5 — the account just created can sign in
    login = client.post("/auth/login", json={"email": "first.probe@example.com", "password": PASSWORD})
    obs["sign_in_after_registration"] = {
        "http_status": login.status_code,
        "role": login.json().get("user", {}).get("role") if login.status_code == 200 else None,
    }

    out["isolation"] = {"backend_outbound_refused": fake.refused, "formulas_not_answered": fake.unsupported}
    return out


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--label", required=True)
    parser.add_argument("--out", required=True)
    args = parser.parse_args()
    result = run(args.label)
    with open(args.out, "w") as handle:
        json.dump(result, handle, indent=2)
    print(json.dumps(result, indent=2))
