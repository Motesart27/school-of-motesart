"""Acceptance checks for the registration boundary.

What these checks hold the wizard to:

  RB  Step 1 is the account boundary. A blank or invalid submission stays on
      step 1 with focus on the first field that needs fixing. Steps 2–7 open
      only after the server confirms the account exists.
  PS  Nothing is selected for the visitor. Only choices the visitor made appear.
  WS  If the Way You Learn save does not succeed, the visitor is told and does
      not reach the dashboard.
  KB  The whole flow works from a keyboard, with focus always visible and placed.
  TT  On a phone-sized touch screen every control is at least 44 x 44 CSS px,
      nothing overlaps and nothing scrolls sideways.
  ISO The run never left the isolated environment.

Each check runs in a real Chromium against the compiled bundle and the real
backend code with an in-memory datastore (see conftest.py). A check passes on
observed behaviour only: what the page shows, what was requested, and what the
datastore holds afterwards.
"""
from __future__ import annotations

import json
import re

import pytest
from playwright.sync_api import expect

from conftest import FRONT, open_context

EMAIL = "learner@example.com"
NAME = "Syn Learner"
PASSWORD = "synthetic-pass-1"
ACCENT = "rgb(217, 70, 239)"
CREATE = re.compile(r"Create account|Continue", re.I)
MIN_TARGET = 44

SELECTED_JS = """
(sel) => Array.from(document.querySelectorAll(sel)).filter(el => {
  if (el.querySelector('input:checked')) return true;
  if (el.getAttribute('aria-pressed') === 'true' || el.getAttribute('aria-checked') === 'true') return true;
  return getComputedStyle(el).borderTopColor === '%s';
}).map(el => el.innerText.split('\\n').map(t => t.trim()).filter(t => /[A-Za-z]/.test(t))[0] || 'selected')
""" % ACCENT

ACTIVE_JS = """() => { const a = document.activeElement;
  return a ? {tag: a.tagName, id: a.id || '', placeholder: a.getAttribute('placeholder') || '',
              text: (a.innerText || '').trim().slice(0, 40), type: a.getAttribute('type') || ''} : {tag: ''}; }"""


# ── helpers ──────────────────────────────────────────────────────────────────
def open_register(page):
    page.goto(FRONT + "/register")
    expect(page.get_by_text("Set up your profile")).to_be_visible()


def expect_step(page, number: int):
    expect(page.get_by_text(re.compile(rf"^Step {number} of 7$", re.I)).first).to_be_visible()


def first_name(page):
    return page.get_by_placeholder("John", exact=True)


def last_name(page):
    return page.get_by_placeholder("Doe", exact=True)


def email_field(page):
    return page.get_by_placeholder("you@email.com", exact=True)


def password_field(page):
    return page.get_by_placeholder("Create a password", exact=False)


def fill_profile(page, first="Syn", last="Learner", email=EMAIL, password=PASSWORD):
    first_name(page).fill(first)
    last_name(page).fill(last)
    email_field(page).fill(email)
    password_field(page).fill(password)


def submit_profile(page):
    page.get_by_role("button", name=CREATE).first.click()


def create_account(page, fake):
    fake.enroll(EMAIL, NAME)
    open_register(page)
    fill_profile(page)
    submit_profile(page)
    expect_step(page, 2)


def pill(page, number: int, name: str):
    return page.get_by_text(re.compile(rf"^{number} · {name}$", re.I)).first


def open_step(page, number: int, name: str):
    pill(page, number, name).click()
    expect_step(page, number)


def token(page):
    return page.evaluate("localStorage.getItem('som_token')")


def path(page):
    return page.evaluate("location.pathname")


def alert_text(page) -> str:
    return " ".join(t.strip() for t in page.get_by_role("alert").all_inner_texts()).strip()


def tab_until(page, predicate_js: str, limit: int = 80):
    for _ in range(limit):
        page.keyboard.press("Tab")
        if page.evaluate(predicate_js):
            return
    raise AssertionError(f"keyboard never reached: {predicate_js}")


@pytest.fixture
def desktop(browser, backend, fake):
    context, net = open_context(browser, backend, "desktop")
    page = context.new_page()
    page.set_default_timeout(8000)
    yield page, net, fake
    context.close()


@pytest.fixture
def phone(browser, backend, fake):
    context, net = open_context(browser, backend, "phone")
    page = context.new_page()
    page.set_default_timeout(8000)
    yield page, net, fake
    context.close()


# ── RB: the registration boundary ────────────────────────────────────────────
def test_rb01_blank_submission_stays_on_step_1(session):
    page, net, fake = session
    open_register(page)
    submit_profile(page)
    page.wait_for_timeout(400)
    expect_step(page, 1)
    assert net.calls("POST", r"/auth/register$") == []
    assert fake.rows("Users") == {}
    assert token(page) is None


def test_rb02_blank_submission_focuses_first_field_and_explains_each(session):
    page, net, fake = session
    open_register(page)
    submit_profile(page)
    expect(first_name(page)).to_be_focused()
    for field in (first_name(page), last_name(page), email_field(page), password_field(page)):
        expect(field).to_have_attribute("aria-invalid", "true")
        described_by = field.get_attribute("aria-describedby")
        assert described_by, "the field has no message tied to it"
        message = page.locator(f"[id='{described_by}']")
        expect(message).to_be_visible()
        assert message.inner_text().strip()


@pytest.mark.parametrize(
    "values, expected",
    [
        (dict(last=""), "last"),
        (dict(email=""), "email"),
        (dict(email="not-an-email"), "email"),
        (dict(email="two@@example.com"), "email"),
        (dict(password=""), "password"),
        (dict(password="12345"), "password"),
        (dict(first="   "), "first"),
        (dict(last="", password="123"), "last"),          # two problems: focus goes to the first one
    ],
    ids=["last-name-blank", "email-blank", "email-not-an-address", "email-malformed", "password-blank",
         "password-too-short", "first-name-spaces-only", "two-problems-first-wins"],
)
def test_rb03_invalid_submission_stays_and_focuses_first_invalid_field(session, values, expected):
    page, net, fake = session
    fake.enroll(EMAIL, NAME)
    open_register(page)
    fill_profile(page, **values)
    submit_profile(page)
    page.wait_for_timeout(300)
    expect_step(page, 1)
    target = {"first": first_name, "last": last_name, "email": email_field, "password": password_field}[expected](page)
    expect(target).to_be_focused()
    expect(target).to_have_attribute("aria-invalid", "true")
    assert net.calls("POST", r"/auth/register$") == []
    assert fake.rows("Users") == {}


def test_rb04_fixing_a_field_clears_its_message(session):
    page, net, fake = session
    open_register(page)
    submit_profile(page)
    expect(first_name(page)).to_have_attribute("aria-invalid", "true")
    first_name(page).fill("Syn")
    expect(first_name(page)).not_to_have_attribute("aria-invalid", "true")
    expect(last_name(page)).to_have_attribute("aria-invalid", "true")      # the others still need fixing


def test_rb05_later_steps_cannot_be_opened_before_the_account_exists(session):
    page, net, fake = session
    open_register(page)
    for number, name in ((2, "Role"), (3, "Music"), (4, "WYL"), (5, "Assessment"), (6, "Avatar"), (7, "Confirm")):
        control = pill(page, number, name)
        expect(control).to_be_disabled()
        control.click(force=True)
        page.wait_for_timeout(120)
        expect_step(page, 1)
    fill_profile(page, email="")                 # a filled-in but invalid form does not open them either
    submit_profile(page)
    pill(page, 4, "WYL").click(force=True)
    expect_step(page, 1)
    assert fake.rows("Users") == {}


def test_rb06_email_that_is_not_enrolled_stays_on_step_1(session):
    page, net, fake = session
    open_register(page)                          # nobody is enrolled in the datastore
    fill_profile(page)
    submit_profile(page)
    expect(email_field(page)).to_be_focused()
    expect(email_field(page)).to_have_attribute("aria-invalid", "true")
    expect(page.get_by_text("No student record found for this email", exact=False)).to_be_visible()
    expect_step(page, 1)
    assert [c[2] for c in net.calls("POST", r"/auth/register$")] == [404]
    assert token(page) is None and fake.rows("Users") == {}
    expect(pill(page, 4, "WYL")).to_be_disabled()


def test_rb07_email_that_already_has_an_account_stays_on_step_1(session):
    page, net, fake = session
    fake.enroll(EMAIL, NAME)
    fake.add("Users", {"User Email": EMAIL, "Student / User Name": NAME, "Password Hash": "x", "Role": "Student"})
    open_register(page)
    fill_profile(page)
    submit_profile(page)
    expect(email_field(page)).to_be_focused()
    expect(page.get_by_text("An account with this email already exists")).to_be_visible()
    expect_step(page, 1)
    assert token(page) is None and len(fake.rows("Users")) == 1


def test_rb08_server_error_while_creating_the_account_stays_on_step_1(session):
    page, net, fake = session
    fake.enroll(EMAIL, NAME)
    fake.fail[("POST", "Users")] = 500
    open_register(page)
    fill_profile(page)
    submit_profile(page)
    expect(page.get_by_role("alert")).to_be_visible()
    assert "create your account" in alert_text(page)
    expect_step(page, 1)
    assert token(page) is None and fake.rows("Users") == {}
    expect(pill(page, 2, "Role")).to_be_disabled()


def test_rb09_no_connection_while_creating_the_account_stays_on_step_1(session):
    page, net, fake = session
    fake.enroll(EMAIL, NAME)
    net.drop.append(re.compile(r"/auth/register$"))
    open_register(page)
    fill_profile(page)
    submit_profile(page)
    expect(page.get_by_role("alert")).to_be_visible()
    assert "not created" in alert_text(page)
    expect_step(page, 1)
    assert token(page) is None and fake.rows("Users") == {}
    expect(pill(page, 4, "WYL")).to_be_disabled()


def test_rb10_valid_submission_creates_the_account_then_opens_the_later_steps(session):
    page, net, fake = session
    create_account(page, fake)
    assert [c[2] for c in net.calls("POST", r"/auth/register$")] == [200]
    users = fake.rows("Users")
    assert len(users) == 1
    (user_id, row), = users.items()
    assert row["User Email"] == EMAIL and row["Student / User Name"] == NAME
    assert PASSWORD not in json.dumps(row), "the password must never be stored as typed"
    assert [r.get("User Record ID") for r in fake.rows("Student Instruments").values()] == [user_id]
    assert token(page)
    assert page.evaluate("JSON.parse(localStorage.getItem('som_user')).id") == user_id
    for number, name in ((4, "WYL"), (5, "Assessment"), (6, "Avatar")):
        expect(pill(page, number, name)).to_be_enabled()
        open_step(page, number, name)


def test_rb11_pressing_twice_creates_one_account(session):
    page, net, fake = session
    fake.enroll(EMAIL, NAME)
    open_register(page)
    fill_profile(page)
    page.get_by_role("button", name=CREATE).first.dblclick()
    expect_step(page, 2)
    page.wait_for_timeout(400)
    assert len(net.calls("POST", r"/auth/register$")) == 1
    assert len(fake.rows("Users")) == 1


def test_rb12_while_the_account_request_is_unanswered_nothing_opens(session):
    page, net, fake = session
    fake.enroll(EMAIL, NAME)
    net.hold.append(re.compile(r"/auth/register$"))
    open_register(page)
    fill_profile(page)
    submit_profile(page)
    button = page.get_by_role("button", name=re.compile(r"Creating account", re.I))
    expect(button).to_be_disabled()
    expect_step(page, 1)
    expect(pill(page, 4, "WYL")).to_be_disabled()
    assert token(page) is None


def test_rb13_step_1_cannot_be_reopened_once_the_account_exists(session):
    page, net, fake = session
    create_account(page, fake)
    expect(pill(page, 1, "Profile")).to_be_disabled()
    expect(page.get_by_role("button", name=re.compile(r"Back"))).to_have_count(0)     # step 2 has nowhere to go back to
    pill(page, 1, "Profile").click(force=True)
    expect_step(page, 2)
    assert len(net.calls("POST", r"/auth/register$")) == 1


def test_rb14_reloading_mid_setup_resumes_after_the_account_step(session):
    page, net, fake = session
    create_account(page, fake)
    page.reload()
    expect_step(page, 2)
    expect(page.get_by_text("Choose your role")).to_be_visible()
    assert token(page)
    assert len(fake.rows("Users")) == 1


def test_rb15_account_request_carries_only_what_the_visitor_typed(session):
    page, net, fake = session
    fake.enroll(EMAIL, NAME)
    bodies = []
    page.on("request", lambda r: bodies.append(r.post_data_json)
            if r.method == "POST" and r.url.endswith("/auth/register") else None)
    open_register(page)
    fill_profile(page)
    submit_profile(page)
    expect_step(page, 2)
    assert len(bodies) == 1
    assert bodies[0] == {"name": NAME, "email": EMAIL, "password": PASSWORD}


# ── PS: nothing is selected for the visitor ──────────────────────────────────
def test_ps01_role_step_opens_with_nothing_selected(session):
    page, net, fake = session
    create_account(page, fake)
    expect(page.get_by_text("Choose your role")).to_be_visible()
    assert page.evaluate(SELECTED_JS, ".reg-role-card") == []


def test_ps02_music_step_opens_with_nothing_selected(session):
    page, net, fake = session
    create_account(page, fake)
    open_step(page, 3, "Music")
    assert page.locator("select").first.input_value() == ""
    assert page.evaluate(SELECTED_JS, ".reg-chip") == []
    assert page.get_by_placeholder("e.g. R&B, Classical, Pop").input_value() == ""
    assert page.get_by_placeholder("e.g. Moonlight Sonata").input_value() == ""


def test_ps03_assessment_step_opens_with_nothing_selected(session):
    page, net, fake = session
    create_account(page, fake)
    open_step(page, 5, "Assessment")
    assert page.evaluate(SELECTED_JS, ".reg-chip") == []


def test_ps04_avatar_and_wyl_steps_open_with_nothing_selected(session):
    page, net, fake = session
    create_account(page, fake)
    open_step(page, 6, "Avatar")
    assert page.evaluate(SELECTED_JS, ".reg-avatar-card") == []
    open_step(page, 4, "WYL")
    assert page.evaluate(SELECTED_JS, ".reg-wyl-opt") == []
    expect(page.get_by_text("0 / 10 answered")).to_be_visible()


def test_ps05_confirm_shows_no_answer_the_visitor_did_not_give(session):
    page, net, fake = session
    create_account(page, fake)
    open_step(page, 7, "Confirm")
    body = page.locator("body").inner_text()
    for never_chosen in ("Piano", "Beginner", "Less than 6 months", "With some difficulty", "Just for fun",
                         "Zara", "👩🏾", "learner ·"):
        assert never_chosen not in body, f"'{never_chosen}' is shown but was never chosen"
    card = page.get_by_text(EMAIL).locator("xpath=ancestor::div[2]")
    assert "Student" not in card.inner_text(), "a role is shown but none was chosen"
    assert body.count("Not answered (optional)") == 2
    expect(page.get_by_text("Not completed (optional)")).to_be_visible()


def test_ps06_confirm_shows_exactly_what_the_visitor_chose(session):
    page, net, fake = session
    create_account(page, fake)
    page.get_by_text("Parent", exact=True).click()
    open_step(page, 3, "Music")
    page.get_by_placeholder("e.g. R&B, Classical, Pop").fill("Gospel")
    page.locator("select").first.select_option("Guitar")
    page.get_by_text("Intermediate", exact=True).click()
    open_step(page, 5, "Assessment")
    expect(page.get_by_text("How long have you been learning Guitar?")).to_be_visible()
    page.get_by_text("2+ years", exact=True).click()
    page.get_by_text("Comfortably", exact=True).click()
    page.get_by_text("Perform or take exams", exact=True).click()
    open_step(page, 6, "Avatar")
    page.get_by_text("Kai", exact=True).click()
    assert page.evaluate(SELECTED_JS, ".reg-avatar-card") == ["Kai"]
    open_step(page, 7, "Confirm")
    body = page.locator("body").inner_text()
    for chosen in ("Parent", "Guitar", "Intermediate", "Gospel", "2+ years", "Comfortably", "Perform or take exams", "👦🏻"):
        assert chosen in body, f"'{chosen}' was chosen but is not shown"
    for not_chosen in ("Piano", "Beginner", "Less than 6 months", "Just for fun", "Not answered"):
        assert not_chosen not in body


def test_ps07_changing_an_answer_replaces_it(session):
    page, net, fake = session
    create_account(page, fake)
    open_step(page, 5, "Assessment")
    page.get_by_text("Just for fun", exact=True).click()
    page.get_by_text("Play for friends/family", exact=True).click()
    assert page.evaluate(SELECTED_JS, ".reg-chip") == ["Play for friends/family"]


# ── WS: the Way You Learn save ───────────────────────────────────────────────
def answer_one_wyl_question_and_open_confirm(page):
    open_step(page, 4, "WYL")
    page.get_by_text("Watch someone play it on video", exact=True).click()
    expect(page.get_by_text(re.compile(r"^1 / 10 answered"))).to_be_visible()
    open_step(page, 7, "Confirm")


def finish(page):
    page.get_by_role("button", name=re.compile(r"Finish Setup|Try again")).click()


def assert_not_saved_and_still_registering(page, fake):
    expect(page.get_by_role("alert")).to_be_visible()
    assert "not saved" in alert_text(page)
    page.wait_for_timeout(1200)                       # no late redirect either
    assert path(page) == "/register"
    expect_step(page, 7)
    assert not any("WYL" in row for row in fake.rows("Students").values())


def test_ws01_successful_save_reaches_the_dashboard(session):
    page, net, fake = session
    create_account(page, fake)
    answer_one_wyl_question_and_open_confirm(page)
    finish(page)
    page.wait_for_url("**/student")
    saves = net.calls("PUT", r"/wyl$")
    assert [c[2] for c in saves] == [200]
    stored = [json.loads(row["WYL"]) for row in fake.rows("Students").values() if "WYL" in row]
    assert len(stored) == 1 and stored[0]["dominant"] == "visual"


def test_ws02_server_error_is_shown_and_does_not_reach_the_dashboard(session):
    page, net, fake = session
    create_account(page, fake)
    fake.fail[("PATCH", "Students")] = 500
    answer_one_wyl_question_and_open_confirm(page)
    finish(page)
    assert_not_saved_and_still_registering(page, fake)
    assert [c[2] for c in net.calls("PUT", r"/wyl$")] == [500]


def test_ws03_a_200_that_stored_nothing_is_treated_as_not_saved(session):
    page, net, fake = session
    create_account(page, fake)
    fake.rows("Students").clear()                     # the backend now answers 200 {"status": "student_not_found"}
    answer_one_wyl_question_and_open_confirm(page)
    finish(page)
    assert_not_saved_and_still_registering(page, fake)
    assert [c[2] for c in net.calls("PUT", r"/wyl$")] == [200]


def test_ws04_no_connection_is_shown_and_does_not_reach_the_dashboard(session):
    page, net, fake = session
    create_account(page, fake)
    net.drop.append(re.compile(r"/wyl$"))
    answer_one_wyl_question_and_open_confirm(page)
    finish(page)
    assert_not_saved_and_still_registering(page, fake)


def test_ws05_trying_again_after_a_failure_saves_and_continues(session):
    page, net, fake = session
    create_account(page, fake)
    fake.fail[("PATCH", "Students")] = 500
    answer_one_wyl_question_and_open_confirm(page)
    finish(page)
    assert_not_saved_and_still_registering(page, fake)
    expect(page.get_by_role("alert")).to_be_focused()
    fake.fail.clear()
    page.get_by_role("button", name=re.compile(r"Try again")).click()
    page.wait_for_url("**/student")
    assert [c[2] for c in net.calls("PUT", r"/wyl$")] == [500, 200]
    assert any("WYL" in row for row in fake.rows("Students").values())


def test_ws06_with_no_answers_nothing_is_sent_and_setup_finishes(session):
    page, net, fake = session
    create_account(page, fake)
    open_step(page, 7, "Confirm")
    finish(page)
    page.wait_for_url("**/student")
    assert net.calls("PUT", r"/wyl$") == []
    assert not any("WYL" in row for row in fake.rows("Students").values())


def test_ws07_the_save_is_made_for_the_visitors_own_account(session):
    page, net, fake = session
    create_account(page, fake)
    (user_id,) = fake.rows("Users").keys()
    seen = []
    page.on("request", lambda r: seen.append((r.url, r.headers.get("authorization", "")))
            if r.method == "PUT" and r.url.endswith("/wyl") else None)
    answer_one_wyl_question_and_open_confirm(page)
    finish(page)
    page.wait_for_url("**/student")
    assert len(seen) == 1
    url, authorization = seen[0]
    assert url.endswith(f"/students/{user_id}/wyl")
    assert authorization == "Bearer " + token(page)


def test_ws08_pressing_finish_twice_sends_one_save(session):
    page, net, fake = session
    create_account(page, fake)
    answer_one_wyl_question_and_open_confirm(page)
    page.get_by_role("button", name=re.compile(r"Finish Setup")).dblclick()
    page.wait_for_url("**/student")
    assert len(net.calls("PUT", r"/wyl$")) == 1


# ── KB: keyboard ─────────────────────────────────────────────────────────────
def test_kb01_account_step_works_from_the_keyboard(desktop):
    page, net, fake = desktop
    fake.enroll(EMAIL, NAME)
    open_register(page)
    tab_until(page, "document.activeElement.getAttribute('placeholder') === 'John'")
    page.keyboard.type("Syn")
    page.keyboard.press("Tab")
    page.keyboard.type("Learner")
    page.keyboard.press("Tab")
    page.keyboard.type(EMAIL)
    page.keyboard.press("Tab")
    page.keyboard.type(PASSWORD)
    page.keyboard.press("Enter")
    expect_step(page, 2)
    assert len(fake.rows("Users")) == 1


def test_kb02_enter_on_a_blank_form_moves_focus_to_the_first_field(desktop):
    page, net, fake = desktop
    open_register(page)
    tab_until(page, "document.activeElement.getAttribute('type') === 'password'")
    page.keyboard.press("Enter")
    expect(first_name(page)).to_be_focused()
    expect_step(page, 1)


def test_kb03_whole_setup_works_from_the_keyboard(desktop):
    page, net, fake = desktop
    create_account(page, fake)
    on_continue = "/^Continue/.test(document.activeElement.innerText || '')"
    heading_focused = "document.activeElement.tagName === 'H2'"

    assert page.evaluate(heading_focused), "focus was lost when step 2 opened"
    page.keyboard.press("Tab")                       # role group
    page.keyboard.press("Space")                     # Student
    page.keyboard.press("ArrowRight")                # Parent
    tab_until(page, on_continue)
    page.keyboard.press("Enter")
    expect_step(page, 3)
    assert page.evaluate(heading_focused), "focus was lost when step 3 opened"

    page.keyboard.press("Tab"); page.keyboard.type("Gospel")
    page.keyboard.press("Tab"); page.keyboard.type("Amazing Grace")
    page.keyboard.press("Tab"); page.keyboard.press("ArrowDown"); page.keyboard.press("ArrowDown")   # Guitar
    page.keyboard.press("Tab"); page.keyboard.press("Space"); page.keyboard.press("ArrowRight")      # Intermediate
    tab_until(page, on_continue)
    page.keyboard.press("Enter")
    expect_step(page, 4)

    page.keyboard.press("Tab"); page.keyboard.press("Space")                                         # question 1, first option
    tab_until(page, on_continue)
    page.keyboard.press("Enter")
    expect_step(page, 5)

    page.keyboard.press("Tab"); page.keyboard.press("Space"); page.keyboard.press("ArrowRight"); page.keyboard.press("ArrowRight")  # 2+ years
    page.keyboard.press("Tab"); page.keyboard.press("Space")                                         # Not at all
    page.keyboard.press("Tab"); page.keyboard.press("Space"); page.keyboard.press("ArrowRight")      # Play for friends/family
    tab_until(page, on_continue)
    page.keyboard.press("Enter")
    expect_step(page, 6)

    page.keyboard.press("Tab"); page.keyboard.press("Space"); page.keyboard.press("ArrowRight")      # Marco
    tab_until(page, on_continue)
    page.keyboard.press("Enter")
    expect_step(page, 7)

    body = page.locator("body").inner_text()
    for chosen in ("Parent", "Guitar", "Intermediate", "Gospel", "Amazing Grace", "2+ years", "Not at all",
                   "Play for friends/family", "👨🏽", "1/10 answered"):
        assert chosen in body, f"'{chosen}' was chosen from the keyboard but is not shown"
    tab_until(page, "/^Finish Setup/.test(document.activeElement.innerText || '')")
    page.keyboard.press("Enter")
    page.wait_for_url("**/student")
    assert any("WYL" in row for row in fake.rows("Students").values())


def test_kb04_every_keyboard_stop_shows_where_focus_is(desktop):
    page, net, fake = desktop
    indicator = """() => { const a = document.activeElement; if (!a || a === document.body) return null;
      const host = a.closest('.reg-choice') || a; const cs = getComputedStyle(host);
      const outlined = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2;
      const ringed = a.matches('input.reg-input, select.reg-input') && cs.boxShadow !== 'none';
      return {what: (host.innerText || a.getAttribute('placeholder') || a.id || a.tagName).trim().slice(0, 30),
              shown: outlined || ringed}; }"""
    missing = []

    def walk(stops: int):
        for _ in range(stops):
            page.keyboard.press("Tab")
            found = page.evaluate(indicator)
            if found and not found["shown"]:
                missing.append(found["what"])

    fake.enroll(EMAIL, NAME)
    open_register(page)
    walk(6)                                         # step 1: current pill, four fields, the button
    fill_profile(page)
    submit_profile(page)
    expect_step(page, 2)
    for number, name, stops in ((2, "Role", 3), (3, "Music", 7), (4, "WYL", 13), (5, "Assessment", 6),
                                (6, "Avatar", 4), (7, "Confirm", 3)):
        open_step(page, number, name)
        page.locator("h2").first.focus()
        walk(stops)
    assert missing == [], f"no visible focus on: {missing}"


def test_kb05_fields_and_groups_have_names_assistive_technology_can_read(desktop):
    page, net, fake = desktop
    open_register(page)
    for label, placeholder in (("First Name", "John"), ("Last Name", "Doe"), ("Email", "you@email.com")):
        expect(page.get_by_label(label, exact=False).first).to_have_attribute("placeholder", placeholder)
    expect(page.get_by_label("Password", exact=False).first).to_have_attribute("type", "password")
    create_account(page, fake)
    expect(page.get_by_role("radiogroup", name="Choose your role")).to_be_visible()
    expect(page.get_by_role("radio", name=re.compile("Parent"))).to_have_count(1)
    open_step(page, 3, "Music")
    expect(page.get_by_label("Primary Instrument")).to_be_visible()
    expect(page.get_by_role("radiogroup", name="Experience Level")).to_be_visible()
    open_step(page, 4, "WYL")
    assert page.get_by_role("radiogroup").count() == 10
    open_step(page, 5, "Assessment")
    expect(page.get_by_role("radiogroup", name="Can you read sheet music?")).to_be_visible()
    open_step(page, 6, "Avatar")
    expect(page.get_by_role("radiogroup", name="Choose your avatar")).to_be_visible()
    assert page.get_by_role("radio").count() == 12


def test_kb06_closed_steps_are_not_keyboard_stops(desktop):
    page, net, fake = desktop
    open_register(page)
    seen = []
    for _ in range(8):
        page.keyboard.press("Tab")
        seen.append(page.evaluate(ACTIVE_JS)["text"])
    assert not any(re.match(r"^[2-7] · ", text, re.I) for text in seen), seen


# ── TT: phone-sized touch screen ─────────────────────────────────────────────
CONTROLS_JS = """() => {
  const visible = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const clip = (el, r) => {            // only the part a finger can actually reach
    let box = {left: r.left, top: r.top, right: r.right, bottom: r.bottom};
    for (let p = el.parentElement; p; p = p.parentElement) {
      const o = getComputedStyle(p).overflowY;
      if (o === 'auto' || o === 'scroll') { const c = p.getBoundingClientRect();
        box = {left: Math.max(box.left, c.left), top: Math.max(box.top, c.top),
               right: Math.min(box.right, c.right), bottom: Math.min(box.bottom, c.bottom)}; }
    }
    return box; };
  return Array.from(document.querySelectorAll(
      'button:not([disabled]), input.reg-input, select, label.reg-choice, .reg-chip, .reg-wyl-opt, .reg-role-card, .reg-avatar-card, .reg-pill:not([disabled])'))
    .filter((el, i, all) => all.indexOf(el) === i && visible(el) && !el.disabled)
    .map(el => { const r = el.getBoundingClientRect(); const c = clip(el, r);
      return {name: (el.innerText || el.getAttribute('placeholder') || el.id || el.tagName).trim().split('\\n')[0].slice(0, 28),
              w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10,
              box: c, reachable: c.right - c.left > 1 && c.bottom - c.top > 1}; });
}"""


def each_step(page, fake):
    """Yield (step name, page) with the step open, starting at the account step."""
    fake.enroll(EMAIL, NAME)
    open_register(page)
    yield "1 Profile"
    fill_profile(page)
    submit_profile(page)
    expect_step(page, 2)
    yield "2 Role"
    for number, name in ((3, "Music"), (4, "WYL"), (5, "Assessment"), (6, "Avatar"), (7, "Confirm")):
        open_step(page, number, name)
        yield f"{number} {name}"


def test_tt01_every_control_is_at_least_44_by_44(phone):
    page, net, fake = phone
    too_small = []
    measured = 0
    for step in each_step(page, fake):
        assert page.evaluate("matchMedia('(pointer: coarse)').matches") is True
        for control in page.evaluate(CONTROLS_JS):
            measured += 1
            if control["w"] < MIN_TARGET or control["h"] < MIN_TARGET:
                too_small.append(f"{step}: '{control['name']}' {control['w']}x{control['h']}")
    assert measured > 80
    assert too_small == [], too_small


def test_tt02_no_step_scrolls_sideways(phone):
    page, net, fake = phone
    wide = []
    for step in each_step(page, fake):
        overflow = page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
        if overflow > 0:
            wide.append(f"{step}: {overflow}px")
    assert wide == [], wide


def test_tt03_controls_do_not_overlap(phone):
    page, net, fake = phone
    overlaps = []
    for step in each_step(page, fake):
        boxes = [c for c in page.evaluate(CONTROLS_JS) if c["reachable"]]
        for i, a in enumerate(boxes):
            for b in boxes[i + 1:]:
                w = min(a["box"]["right"], b["box"]["right"]) - max(a["box"]["left"], b["box"]["left"])
                h = min(a["box"]["bottom"], b["box"]["bottom"]) - max(a["box"]["top"], b["box"]["top"])
                if w > 1 and h > 1:
                    overlaps.append(f"{step}: '{a['name']}' and '{b['name']}'")
    assert overlaps == [], overlaps


def test_tt04_taps_select_answers(phone):
    page, net, fake = phone
    create_account(page, fake)
    page.get_by_text("Student", exact=True).tap()
    assert page.evaluate(SELECTED_JS, ".reg-role-card") == ["Student"]
    pill(page, 5, "Assessment").tap()
    expect_step(page, 5)
    page.get_by_text("Comfortably", exact=True).tap()
    assert page.evaluate(SELECTED_JS, ".reg-chip") == ["Comfortably"]
    pill(page, 4, "WYL").tap()
    expect_step(page, 4)
    page.get_by_text("Hearing them count it aloud", exact=True).tap()
    expect(page.get_by_text(re.compile(r"^1 / 10 answered"))).to_be_visible()


def test_tt05_blank_submission_on_a_phone_scrolls_the_first_field_into_view(phone):
    page, net, fake = phone
    open_register(page)
    submit_profile(page)
    expect(first_name(page)).to_be_focused()
    expect(first_name(page)).to_be_in_viewport()


# ── ISO: the run stayed inside the isolated environment ──────────────────────
def test_iso01_a_complete_run_reaches_nothing_outside_the_isolated_environment(session):
    page, net, fake = session
    create_account(page, fake)
    answer_one_wyl_question_and_open_confirm(page)
    # Third-party hosts the registration pages ask for (fonts, a chart script in index.html)
    # are refused by the harness; anything else being asked for would be a surprise.
    outside = set(net.refused) - {"cdn.jsdelivr.net", "fonts.googleapis.com", "fonts.gstatic.com"}
    assert outside == set(), f"the registration pages tried to reach: {outside}"
    finish(page)
    page.wait_for_url("**/student")
    page.wait_for_timeout(800)
    assert fake.refused == [], f"the backend tried to reach: {fake.refused}"
    assert {method for method, _, _ in net.api} <= {"GET", "POST", "PUT"}
    assert [c[2] for c in net.calls("POST", r"/auth/register$")] == [200]
