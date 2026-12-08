from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from datetime import datetime, timezone
import json, os, re
def luma(hex_):
 vals=[int(hex_[i:i+2],16)/255 for i in (0,2,4)]
 lin=[x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in vals]
 return sum(a*b for a,b in zip(lin,[.2126,.7152,.0722]))
def ratio(a,b):
 hi,lo=sorted((luma(a),luma(b)),reverse=True)
 return round((hi+.05)/(lo+.05),2)
pairs={"main text":("1d1d1f","ffffff",4.5),"secondary text":("515154","ffffff",4.5),"demo action":("ffffff","0065ce",4.5),"island detail":("acacb0","000000",4.5),"Mac action":("a5d0ff","002b58",4.5),"iOS action":("64d2ff","1a3948",4.5),"island focus":("6eb5ff","000000",3)}
contrast={k:ratio(a,b) for k,(a,b,_min) in pairs.items()}
assert all(contrast[k]>=v[2] for k,v in pairs.items()),contrast
root=Path(__file__).resolve().parent
dest=root/"evidence"
dest.mkdir(exist_ok=True)
url=(root/"site/index.html").as_uri()
data=[]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--disable-gpu"])
 for width,height,reduce in [(1440,980,False),(768,900,False),(390,844,True),(320,750,True)]:
  page=browser.new_page(viewport={"width":width,"height":height},reduced_motion="reduce" if reduce else "no-preference")
  errors=[]
  page.on("pageerror",lambda e:errors.append(str(e)))
  page.clock.install(time=datetime(2026,12,7,15,tzinfo=timezone.utc))
  page.goto(url)
  expect(page.locator("#toggle")).to_have_attribute("aria-expanded","false")
  assert page.locator("#intro").evaluate("el=>getComputedStyle(el).outlineStyle")=="none"
  if width==1440:page.screenshot(path=dest/"Enoch-Desktop-Idle.png",full_page=True,animations="disabled")
  page.keyboard.press("Tab")
  expect(page.get_by_role("link",name="Skip to content")).to_be_focused()
  page.keyboard.press("Enter")
  expect(page.locator("#main")).to_be_focused()
  assert page.locator("#main").evaluate("el=>getComputedStyle(el).outlineStyle")=="none"
  assert page.locator("#intro").evaluate("el=>getComputedStyle(el).outlineWidth")=="3px"
  assert page.locator("#intro").evaluate("el=>{const r=el.getBoundingClientRect();return r.left>=8 && r.right+8<=innerWidth}")
  if width==1440:page.screenshot(path=dest/"Enoch-Desktop-Skip-Focus.png",full_page=True,animations="disabled")
  page.locator("#toggle").evaluate("el=>{el.click();el.click();el.click();el.click()}")
  expect(page.locator("#toggle")).to_have_attribute("aria-expanded","false")
  expect(page.locator("#panel")).to_be_hidden()
  expect(page.get_by_role("link",name="Source",exact=True)).to_be_visible()
  page.locator("#try-live").click()
  expect(page.locator("#toggle")).to_be_focused()
  expect(page.locator("#panel")).to_be_visible()
  page.keyboard.press("Escape")
  expect(page.locator("#compare")).not_to_have_attribute("open","")
  expect(page.get_by_role("group",name="Platform preview")).not_to_be_visible()
  expect(page.get_by_role("link",name="Try it live")).to_have_attribute("href","#demo")
  expect(page.get_by_text("No signed Mac installer is available yet.")).to_be_visible()
  for name,route in [("Support","./support/"),("Privacy","./privacy/"),("Licenses","./licenses/"),("Community","./community/"),("Terms","./terms/")]:
   expect(page.get_by_role("navigation",name="Project resources").get_by_role("link",name=name)).to_have_attribute("href",route)
  page.locator("#timer").click()
  expect(page.locator("#toggle")).to_be_focused()
  expect(page.locator("#toggle")).to_have_attribute("aria-expanded","true")
  expect(page.get_by_role("timer")).to_have_text("0:25")
  page.keyboard.press("Tab")
  expect(page.get_by_role("button",name="Pause")).to_be_focused()
  page.keyboard.press("Space")
  expect(page.get_by_text("Focus session paused")).to_be_visible()
  page.clock.fast_forward(6000)
  expect(page.get_by_role("timer")).to_have_text("0:25")
  page.keyboard.press("Space")
  page.clock.fast_forward(4000)
  expect(page.get_by_role("timer")).to_have_text("0:21")
  expect(page.locator(".stage")).to_have_attribute("data-timer","running")
  assert .15<float(page.locator(".stage").evaluate("el=>el.style.getPropertyValue('--progress')"))<.18
  expect(page.get_by_role("status")).to_have_text("Focus timer started.")
  page.get_by_text("Preview layout",exact=True).click()
  platform=page.get_by_role("group",name="Platform preview")
  choose=platform.get_by_role("button",name="Auto")
  if width<=680: expect(platform).to_have_attribute("data-full-width","true")
  expect(choose).to_have_attribute("aria-pressed","true")
  choose.focus()
  page.keyboard.press("ArrowRight")
  expect(platform.get_by_role("button",name="macOS")).to_be_focused()
  expect(platform.get_by_role("button",name="macOS")).to_have_attribute("aria-pressed","true")
  expect(page.locator("#demo")).to_have_attribute("data-platform","mac")
  page.keyboard.press("End")
  expect(platform.get_by_role("button",name="iOS")).to_be_focused()
  expect(page.locator("#demo")).to_have_attribute("data-platform","ios")
  expect(page.locator("#toggle")).to_have_attribute("aria-expanded","true")
  expect(page.get_by_role("timer")).to_have_text("0:21")
  page.keyboard.press("Home")
  expect(choose).to_have_attribute("aria-pressed","true")
  expect(page.locator("#demo")).to_have_attribute("data-platform","ios" if width<=600 else "mac")
  page.get_by_text("Preview layout",exact=True).click()
  page.locator("#primary").focus()

  page.keyboard.press("Escape")
  expect(page.locator("#panel")).to_be_hidden()
  expect(page.locator("#toggle")).to_be_focused()
  page.locator("#reminder").click()
  expect(page.get_by_role("heading",name="Review the draft")).to_be_visible()
  switch=page.get_by_role("button",name="Open focus timer")
  expect(switch).to_be_visible()
  switch.click()
  expect(page.get_by_role("button",name="Pause")).to_be_visible()
  open_reminder=page.get_by_role("button",name="Open pending reminder")
  expect(open_reminder).to_be_visible()
  open_reminder.press("Enter")
  expect(page.get_by_role("heading",name="Review the draft")).to_be_visible()
  expect(page.locator("#toggle")).to_be_focused()
  page.wait_for_function("(expected) => getComputedStyle(document.querySelector('#island')).borderTopLeftRadius===expected", arg=("42px" if width<=600 else "29px"))
  geometry=page.locator("#island").evaluate("el=>{const s=getComputedStyle(el); return {width:el.getBoundingClientRect().width,radius:s.borderTopLeftRadius,bg:s.backgroundColor}}")
  assert geometry["bg"]=="rgb(0, 0, 0)"
  assert geometry["radius"]==("42px" if width<=600 else "29px"), geometry
  align=page.evaluate("""() => {
   const left=id=>document.getElementById(id).getBoundingClientRect().left;
   const css=id=>getComputedStyle(document.getElementById(id));
   return {title:left('panel-title')-left('island'),action:left('primary')-left('island'),
    summary:parseFloat(css('toggle').paddingLeft), type:css('panel-title').fontSize,
    actionHeight:document.getElementById('primary').getBoundingClientRect().height};
  }""")
  rail=20 if width<=600 else 21
  assert all(abs(align[k]-rail)<1 for k in ('title','action','summary')),align
  assert align['type']==('17px' if width<=600 else '13px'),align
  assert align['actionHeight']>=44,align
  if width in [1440,390]:
   page.evaluate("window.scrollTo(0,0)")
   page.wait_for_function("window.scrollY===0")
   page.screenshot(path=dest/("Enoch-Desktop.png" if width==1440 else "Enoch-Mobile.png"),full_page=True,animations="disabled")
  page.locator("#primary").click()
  expect(page.locator("#panel")).to_be_hidden()
  expect(page.locator("#toggle")).to_be_focused()
  page.locator("#toggle").click()
  page.locator("#primary").focus()
  expect(page.locator("#primary")).to_have_text("Pause")
  page.clock.fast_forward(6000)
  expect(page.locator("#primary")).to_be_focused()
  expect(page.locator("#primary")).to_have_text("Pause")
  expect(page.get_by_role("status")).to_contain_text("ready again")
  expect(page.get_by_role("button",name="Open pending reminder")).to_be_visible()
  assert page.locator("#alternate").evaluate("el=>el.getBoundingClientRect().height")>=44
  page.get_by_role("button",name="Open pending reminder").press("Enter")
  expect(page.get_by_role("button",name="Dismiss",exact=True)).to_be_visible()
  page.get_by_role("button",name="Dismiss",exact=True).click()
  expect(page.locator("#panel")).to_be_hidden()
  expect(page.locator("#alternate")).to_be_hidden()
  page.locator("#toggle").click()
  page.clock.fast_forward(30000)
  expect(page.get_by_role("heading",name="Focus session complete")).to_be_visible()
  assert page.evaluate("document.documentElement.scrollWidth===innerWidth"), width
  assert page.locator("button:visible").evaluate_all("els=>els.every(e=>e.getBoundingClientRect().height>=44)"),width
  if reduce:
   assert page.locator("#island").evaluate("el=>getComputedStyle(el).transitionDuration")== "0s"
   assert page.locator(".scene-progress i").evaluate("el=>getComputedStyle(el).transitionDuration")== "0s"
  # Much larger text must not conceal controls or create horizontal scrolling.
  large_text=page.add_style_tag(content="html{font-size:200%!important}")
  assert page.evaluate("document.documentElement.scrollWidth===innerWidth"), f"large text x{width}"
  page.emulate_media(forced_colors="active")
  expect(page.locator("#demo-title")).to_have_text("Live demo")
  expect(page.locator("#primary")).to_be_visible()
  assert page.locator("#timer").evaluate("el=>getComputedStyle(el).borderTopWidth")=="1px"
  assert page.locator(".scene-progress").evaluate("el=>getComputedStyle(el).borderTopWidth")=="1px"
  assert page.locator(".scene-progress i").evaluate("el=>getComputedStyle(el).backgroundColor!==getComputedStyle(el.parentElement).backgroundColor")
  assert not errors,errors
  data.append([width,"pass",{"reduced-motion":reduce,"expanded":geometry,"alignment":align}])
  page.emulate_media(forced_colors="none")
  large_text.evaluate("el=>el.remove()")
  page.get_by_role("button",name="Try a day").press("Enter")
  expect(page.get_by_role("heading",name="One thing to start")).to_be_visible()
  page.get_by_role("button",name="Jump to 10:30").press("Enter")
  expect(page.locator("#panel")).to_be_hidden()
  expect(page.locator("#toggle")).to_have_accessible_name("Expand demo: Due soon")
  expect(page.locator("#readout")).to_have_text("11:00")
  expect(page.locator("#toggle")).to_be_focused()
  if width in [390,1440]:
   page.screenshot(path=dest/f"Enoch-Day-Due-{width}.png",full_page=True,animations="disabled")
  page.locator("#toggle").press("Enter")
  expect(page.get_by_role("heading",name="Review the launch draft")).to_be_visible()
  page.get_by_role("button",name="Mark done").press("Enter")
  expect(page.get_by_role("heading",name="You’re clear")).to_be_visible()
  page.get_by_role("button",name="End demo").press("Enter")
  expect(page.locator("#panel")).to_be_hidden()
  assert not errors,errors
  page.close()
 page=browser.new_page(java_script_enabled=False,viewport={"width":390,"height":844})
 page.goto(url)
 expect(page.get_by_text("The live demo needs JavaScript.",exact=False)).to_be_visible()
 expect(page.get_by_role("link",name="Source setup",exact=False)).to_be_visible()
 expect(page.get_by_role("button")).to_have_count(0)
 page.close()
 browser.close()
print(json.dumps({"viewports":data,"noscript":"pass","contrast_ratios":contrast,"scope":"Chromium, scripted interaction and visual layout; not a manual assistive-tech audit."},indent=2))
