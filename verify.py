"""Offline UI regression test. Requires Playwright and a Chromium executable."""
from pathlib import Path
from datetime import datetime,timezone
from PIL import Image
from playwright.sync_api import sync_playwright, expect
import os, json
root=Path(__file__).resolve().parent
shot=root/"evidence"
shot.mkdir(exist_ok=True)
base=os.environ.get("ENOCH_PREVIEW_URL",(root/"index.html").as_uri())
def nav(page, name):
    page.locator('[data-view="'+name+'"]').click()
def cmd(page, text):
    page.locator("#command-input").fill(text)
    page.locator("#command-input").press("Enter")
with sync_playwright() as p:
    exe=os.environ.get("CHROMIUM_PATH")
    b=p.chromium.launch(executable_path=exe,args=['--disable-gpu','--single-process','--no-zygote'] if exe=="/tmp/chromium" else [])
    # One context allows local persistence tests; explicitly clear at setup only.
    ctx=b.new_context(viewport={'width':1440,'height':900},locale='en-US',timezone_id="Asia/Kolkata",reduced_motion='reduce')
    page=ctx.new_page()
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.clock.install(time=datetime(2026,12,6,4,11,tzinfo=timezone.utc))
    page.goto(base)
    expect(page.locator("#brief-list li")).to_have_count(3)
    expect(page.locator("#greeting")).to_have_text("Good morning.")
    geom=page.locator("#notch").bounding_box()
    assert geom["width"]==500 and geom["x"]==470,geom
    page.screenshot(path=shot/"Desktop.png")
    page.locator("#notch-toggle").click()
    expect(page.locator("#surface")).not_to_be_visible()
    collapsed=page.locator("#notch").bounding_box()
    assert collapsed["width"]==204 and collapsed["height"]==39,collapsed
    page.screenshot(path=shot/"Collapsed.png")
    page.locator("#notch-toggle").press("Enter")
    expect(page.locator("#surface")).to_be_visible()
    nav(page,"tasks")
    page.locator("#task-input").fill("Check Whole")
    page.locator("#task-input").press("Enter")
    expect(page.get_by_text("Check Whole",exact=True)).to_be_visible()
    page.get_by_role("checkbox",name="Check Whole").check()
    page.locator("#target-input").fill("Revisions")
    page.locator("#target-goal").fill("4")
    page.locator("#target-goal").press("Enter")
    page.get_by_role("button",name="Count one Revisions").click()
    expect(page.locator("#target-list li").filter(has_text="Revisions")).to_contain_text("1 / 4")
    nav(page,"controls")
    page.locator("#focus-toggle").click()
    expect(page.locator("#focus-state")).to_have_text("25:00")
    page.locator("#mute-toggle").click()
    expect(page.locator("#mute-toggle")).to_have_attribute("aria-pressed","true")
    page.screenshot(path=shot/"Controls.png")
    nav(page,"settings")
    page.locator("#name-input").fill("Rook")
    page.locator("#name-input").press("Enter")
    page.get_by_role("button",name="Orbit",exact=True).click()
    expect(page.locator("#notch")).to_have_attribute("data-character","orbit")
    nav(page,"command")
    cmd(page,"Hey Rook, plus one Revisions")
    expect(page.locator("#command-output")).to_have_text("Revisions: 2 of 4.")
    cmd(page,"open Spotify")
    expect(page.locator("dialog")).to_be_visible()
    assert len(ctx.pages)==1
    page.screenshot(path=shot/"Consent.png")
    page.locator("#deny").click()
    assert len(ctx.pages)==1
    expect(page.locator("#command-output")).to_contain_text("Nothing opened")
    page.evaluate("window.open = (...args) => {window.qaApprovedOpen=args; return null}")
    cmd(page,"open Spotify")
    page.locator("#allow").click()
    assert page.evaluate("window.qaApprovedOpen[0]")=="https://open.spotify.com/"
    expect(page.locator("#command-output")).to_contain_text("Spotify approved")
    cmd(page,"run a shell command")
    expect(page.locator("#command-output")).to_contain_text("Try")
    cmd(page,"remind me in one second to stretch")
    page.clock.fast_forward(1500)
    expect(page.locator("#notice")).to_contain_text("stretch")
    page.reload()
    expect(page.locator("#assistant-name")).to_have_text("Rook")
    expect(page.locator("#notch")).to_have_attribute("data-character","orbit")
    expect(page.locator("#notice")).not_to_be_visible()
    nav(page,"tasks")
    expect(page.get_by_role("checkbox",name="Check Whole")).to_be_checked()
    expect(page.locator("#target-list li").filter(has_text="Revisions")).to_contain_text("2 / 4")
    expect(page.locator("#reminder-list li")).to_contain_text("Done")
    nav(page,"controls")
    expect(page.locator("#focus-toggle")).to_have_attribute("aria-pressed","true")
    page.locator("#focus-toggle").click()
    expect(page.locator("#focus-toggle")).to_have_attribute("aria-pressed","false")
    ctx.clear_cookies()
    page.evaluate("localStorage.clear()")
    for width in [320,390]:
        page.set_viewport_size({"width":width,"height":844})
        page.reload()
        expect(page.locator("#brief-list li")).to_have_count(3)
        nav(page,"tasks")
        assert page.evaluate("document.documentElement.scrollWidth===innerWidth"),width
        expect(page.locator("#task-input")).to_be_visible()
        nav(page,"brief")
        if width==390:page.screenshot(path=shot/"Phone.png")
    assert not errors,errors
    b.close()
print(json.dumps({"status":"pass","viewports":[1440,390,320],"notch_expanded":geom,"notch_collapsed":collapsed,"verified":["keyboard open/close","planner add and complete","goal counting","focus","mute","rename & avatar","consent deny/approve with outbound URL mocked, and unknown command","reminder expiry, no repeated delivery after reload","reload persistence","no layout overflow and no page errors"]},indent=2))
