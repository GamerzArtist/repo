"""Enabled Chromium regression for the offline EnochEvilClone prototype."""
from datetime import datetime, timezone, timedelta
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlparse
import json, os
from playwright.sync_api import sync_playwright, expect

ROOT=Path(__file__).resolve().parent
BASE=os.getenv("ENOCH_PREVIEW_URL",(ROOT/"index.html").as_uri())
FIXED=datetime(2026,12,6,4,11,tzinfo=timezone.utc)
EXE=os.getenv("CHROMIUM_PATH")
ARGS=["--disable-background-networking"]
if EXE=="/tmp/chromium": ARGS.extend(["--disable-gpu","--single-process","--no-zygote"])
FAIL=[]; PASSED=[]

def case(label, fn):
    try:
        fn()
        PASSED.append(label)
        print("PASS",label,flush=True)
    except Exception as e:
        FAIL.append({"case":label,"detail":str(e)})
        print("FAIL",label,str(e),flush=True)

def nav(page,key):
    page.locator(f'[data-view="{key}"]').click()

def command(page,value):
    q=page.locator("#command-input")
    q.fill(value); q.press("Enter")

def getstate(page):
    return page.evaluate("JSON.parse(localStorage.getItem(NotchCore.STORAGE_KEY))")

def context(p,folder,w=1440,h=900,motion="reduce"):
    return p.chromium.launch_persistent_context(folder,executable_path=EXE,args=ARGS,viewport={"width":w,"height":h},timezone_id="Asia/Kolkata",reduced_motion=motion)

def visit(page,t=FIXED):
    page.clock.install(time=t)
    page.goto(BASE,wait_until="load")

def focus_reopen(p):
    with TemporaryDirectory() as d:
        c=context(p,d);page=c.pages[0];visit(page)
        nav(page,"controls");page.locator("#focus-toggle").click()
        expected=getstate(page)["focusUntil"]
        c.close()
        c=context(p,d);page=c.pages[0];visit(page,FIXED+timedelta(minutes=24,seconds=59))
        nav(page,"controls")
        expect(page.locator("#focus-toggle")).to_have_attribute("aria-pressed","true")
        assert getstate(page)["focusUntil"]==expected
        page.clock.fast_forward(2200)
        expect(page.locator("#notice")).to_contain_text("Focus complete")
        nav(page,"controls")
        expect(page.locator("#focus-toggle")).to_have_attribute("aria-pressed","false")
        assert getstate(page)["focusUntil"] is None
        c.close()

def restart_reminder(p):
    with TemporaryDirectory() as d:
        c=context(p,d);page=c.pages[0];visit(page)
        nav(page,"command");command(page,"remind me in ten seconds to stretch after reopen")
        nav(page,"tasks");page.locator("#task-input").fill("Persisted check");page.locator("#task-input").press("Enter")
        c.close()
        c=context(p,d);page=c.pages[0];visit(page,FIXED+timedelta(seconds=20))
        expect(page.locator("#reminder-alert-text")).to_have_text("stretch after reopen")
        assert getstate(page)["reminders"][0]["fired"] is True
        nav(page,"tasks");expect(page.get_by_text("Persisted check",exact=True)).to_be_visible()
        c.close()
        c=context(p,d);page=c.pages[0];visit(page,FIXED+timedelta(seconds=60))
        expect(page.locator("#reminder-alert-text")).to_have_text("stretch after reopen")
        page.locator("#reminder-dismiss").click()
        expect(page.locator("#reminder-alert")).not_to_be_visible()
        nav(page,"tasks");expect(page.locator("#reminder-list")).to_contain_text("Done")
        assert len(getstate(page)["reminders"])==1
        c.close()

def expiry_edit(p):
    with TemporaryDirectory() as d:
        c=context(p,d);page=c.pages[0];visit(page)
        nav(page,"command");command(page,"remind me in five seconds to stretch")
        nav(page,"tasks");task=page.locator("#task-input");task.fill("Unsubmitted text")
        page.clock.fast_forward(5500)
        assert task.is_visible() and task.evaluate("el=>document.activeElement===el"),"Reminder forced the user out of an active Planner field"
        assert task.input_value()=="Unsubmitted text"
        expect(page.locator("#reminder-alert-text")).to_have_text("stretch")
        c.close()

def collapsed_due(p):
    with TemporaryDirectory() as d:
        c=context(p,d,390,600);page=c.pages[0];visit(page)
        nav(page,"command");command(page,"remind me in one second to stand")
        page.keyboard.press("Escape")
        expect(page.locator("#notch-toggle")).to_have_attribute("aria-expanded","false")
        page.clock.fast_forward(1400)
        expect(page.locator("#reminder-alert-text")).to_have_text("stand")
        expect(page.locator("#notch-toggle")).to_have_attribute("aria-expanded","true")
        c.close()

def snooze_queue(p):
    with TemporaryDirectory() as d:
        c=context(p,d,320,568);page=c.pages[0];visit(page)
        nav(page,"command")
        command(page,"remind me in five seconds to send the draft")
        command(page,"remind me in 6 seconds to stand up")
        page.clock.fast_forward(7000)
        expect(page.locator("#reminder-alert-count")).to_have_text("1 of 2 reminders")
        expect(page.locator("#reminder-alert-text")).to_have_text("send the draft")
        assert page.locator("#reminder-alert").evaluate("e=>e.scrollWidth<=e.clientWidth")
        if os.environ.get("ENOCH_ALERT_SCREEN"):page.screenshot(path=os.environ["ENOCH_ALERT_SCREEN"],animations="disabled")
        page.locator("#reminder-snooze").click()
        expect(page.locator("#reminder-alert-text")).to_have_text("stand up")
        page.locator("#reminder-dismiss").click()
        expect(page.locator("#reminder-alert")).to_be_hidden()
        expect(page.locator('nav [aria-pressed="true"]')).to_be_focused()
        page.clock.fast_forward(301000)
        expect(page.locator("#reminder-alert-text")).to_have_text("send the draft")
        page.reload()
        expect(page.locator("#reminder-alert-text")).to_have_text("send the draft")
        page.locator("#reminder-dismiss").click()
        page.reload()
        expect(page.locator("#reminder-alert")).to_be_hidden()
        c.close()

def keyboard_transitions(p):
    with TemporaryDirectory() as d:
        c=context(p,d,320,568,"no-preference");page=c.pages[0];visit(page)
        toggle=page.locator("#notch-toggle")
        toggle.focus()
        for _ in range(5):
            page.keyboard.press("Escape")
            expect(toggle).to_have_attribute("aria-expanded","false")
            assert toggle.evaluate("e=>e===document.activeElement")
            page.keyboard.press("Enter")
            expect(toggle).to_have_attribute("aria-expanded","true")
        for key in ("settings","tasks","controls","command","brief"):
            nav(page,key)
            assert page.locator("[data-panel]:visible").count()==1
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        nav(page,"command");command(page,"open Spotify")
        expect(page.locator("dialog")).to_be_visible();page.keyboard.press("Escape")
        expect(page.locator("dialog")).not_to_be_visible()
        expect(toggle).to_have_attribute("aria-expanded","true")
        c.close()

def invalid_and_network(p):
    with TemporaryDirectory() as d:
        c=context(p,d);page=c.pages[0]; requests=[]; errors=[];popups=[]
        c.on("request",lambda req:requests.append(req.url) if urlparse(req.url).scheme in ("http","https") and not req.url.startswith(BASE.rsplit("/",1)[0]+"/") else None)
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.on("popup",lambda p:popups.append(p.url))
        c.route("**/*",lambda route:route.abort() if urlparse(route.request.url).scheme in ("http","https") and not (BASE.startswith(("http://","https://")) and route.request.url.startswith(BASE.rsplit("/",1)[0]+"/")) else route.continue_())
        visit(page)
        nav(page,"tasks");page.locator("#task-input").fill("  ");page.locator("#task-input").press("Enter")
        expect(page.locator("#task-list li")).to_have_count(3)
        page.locator("#target-input").fill("Invalid");page.locator("#target-goal").fill("0");page.locator("#target-goal").press("Enter")
        assert "Invalid" not in page.locator("#target-list").inner_text()
        nav(page,"command")
        for q in ("set a timer for zero seconds","remind me in 0 seconds to stretch","open https://example.test","send my list somewhere"):
            command(page,q);expect(page.locator("#command-output")).to_contain_text("Try")
        command(page,"open Spotify");expect(page.locator("dialog")).to_be_visible();assert not popups
        page.keyboard.press("Escape");assert not requests and not popups and not errors, (requests,popups,errors)
        c.close()

def mic_race(p):
    with TemporaryDirectory() as d:
        c=context(p,d);page=c.pages[0]
        page.add_init_script("""window.qaMic={created:0,started:0,aborted:0,checks:[]}; class MockSpeechRecognition {
          static available(){return new Promise(resolve=>window.qaMic.checks.push(resolve));}
          constructor(){window.qaMic.created++;}
          start(){window.qaMic.started++; this.onstart?.();}
          abort(){window.qaMic.aborted++; this.onend?.();}
        }; window.SpeechRecognition=MockSpeechRecognition;""")
        visit(page)
        nav(page,"command")
        page.locator("#voice-toggle").click()
        page.locator("#voice-toggle").click()
        # Two taps express one start and one cancel. Resolving a stale browser
        # capability check must not start a microphone session after cancel.
        page.evaluate("window.qaMic.checks.forEach(r=>r('available'))")
        stats=page.evaluate("({created:window.qaMic.created,started:window.qaMic.started,aborted:window.qaMic.aborted})")
        assert stats["started"]==stats["aborted"],f"Rapid start/cancel left a live microphone: {stats}"
        c.close()

def useful_commands(p):
    with TemporaryDirectory() as d:
        c=context(p,d);page=c.pages[0];visit(page)
        nav(page,"command")
        command(page,"add task Submit photos tomorrow at 09:30")
        t=next(x for x in getstate(page)["tasks"] if x["text"]=="Submit photos")
        assert t.get("due")==int((FIXED+timedelta(days=1,minutes=-11)).timestamp()*1000),t
        command(page,"what should I work on next?")
        expect(page.locator("#command-output")).to_contain_text("Submit photos")
        command(page,"start focus for 10 minutes")
        nav(page,"controls")
        expect(page.locator("#focus-toggle")).to_have_attribute("aria-pressed","true")
        expect(page.locator("#focus-state")).to_have_text("10:00")
        nav(page,"command");command(page,"stop focus")
        nav(page,"controls");expect(page.locator("#focus-toggle")).to_have_attribute("aria-pressed","false")
        assert getstate(page)["focusUntil"] is None
        c.close()

if __name__=="__main__":
    with sync_playwright() as p:
        for label,fn in (("focus across first-window close/relaunch and expiry",focus_reopen),("reminder, tasks, one-time fire across browser restarts",restart_reminder),("reminder leaves current editing and focus intact",expiry_edit),("collapsed notch reopens for due reminder",collapsed_due),("queue, snooze, dismiss and restart at 320px",snooze_queue),("rapid keyboard transitions and 320px navigation",keyboard_transitions),("invalid input and no unapproved outgoing network",invalid_and_network),("mocked on-device mic double-tap cancels pending start",mic_race),("due-date capture, next-task recommendation and focus commands",useful_commands)):
            case(label, lambda fn=fn: fn(p))
    print(json.dumps({"passes":PASSED,"failures":FAIL},indent=2),flush=True)
    raise SystemExit(bool(FAIL))
