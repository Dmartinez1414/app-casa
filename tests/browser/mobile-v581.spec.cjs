const {test,expect}=require("@playwright/test");
async function setup(page){
 await page.route("**/*",r=>new URL(r.request().url()).origin==="http://127.0.0.1:8765"?r.continue():r.abort());
 await page.emulateMedia({reducedMotion:"reduce"});await page.goto("/");
 await page.evaluate(()=>{document.getElementById("authScreen").hidden=true;document.getElementById("appContent").hidden=false;});
}
test("V58.1 task and shopping add remain fixed above dock after scrolling",async({page})=>{
 await setup(page);
 for(const ui of ["native","apple","editorial","modular","pop"]){
  for(const [section,dialog] of [["tareas","taskFormDialog"],["compra","shoppingFormDialog"]]){
   await page.evaluate(({ui,section})=>{document.documentElement.dataset.sdInterface=ui;showSection(section);const el=document.getElementById(section);let filler=el.querySelector(".test-filler");if(!filler){filler=document.createElement("div");filler.className="test-filler";filler.style.height="1500px";el.append(filler)}}, {ui,section});
   const fab=page.locator("#"+section+" .entry-fab");await expect(fab).toBeVisible();
   await expect(page.locator("#"+section+" .v50-header-add")).not.toBeVisible();
   const before=await fab.boundingBox();await page.evaluate(()=>window.scrollTo(0,800));
   await expect.poll(()=>page.evaluate(()=>scrollY)).toBeGreaterThan(500);
   const after=await fab.boundingBox(),dock=await page.locator(".mobile-nav").boundingBox();
   expect(Math.abs(after.y-before.y)).toBeLessThan(3);expect(after.y+after.height).toBeLessThanOrEqual(dock.y-5);
   expect(after.x+after.width).toBeLessThanOrEqual(await page.evaluate(()=>innerWidth));
   await fab.click();await expect(page.locator("#"+dialog)).toBeVisible();await page.evaluate(id=>document.getElementById(id).close(),dialog);
  }
 }
});
test("V58.1 keyboard inset and field visibility for static and dynamic sheets (simulated visual viewport)",async({page})=>{
 await setup(page);
 for(const id of ["taskFormDialog","shoppingFormDialog","sdThemeDialog","syntheticTravel"]){
  await page.evaluate(id=>{
   if(id==="taskFormDialog")showSection("tareas");if(id==="shoppingFormDialog")showSection("compra");
   let d=document.getElementById(id);
   if(!d){d=document.createElement("dialog");d.id=id;d.className="entry-dialog sd-travel-sheet";document.body.append(d)}
   const filler=document.createElement("div");filler.style.height="460px";d.append(filler);
   const field=document.createElement("textarea");field.id="keyboardProbe";field.style.height="60px";d.append(field);
   d.showModal();field.focus();
   Object.defineProperty(visualViewport,"height",{configurable:true,value:innerHeight-280});
   Object.defineProperty(visualViewport,"offsetTop",{configurable:true,value:24});
   visualViewport.dispatchEvent(new Event("resize"));
  },id);
  await expect(page.locator("html")).toHaveClass(/sd-vv-keyboard/);
  await expect.poll(()=>page.evaluate(()=>{const f=document.querySelector("#keyboardProbe"),d=f.closest("dialog"),rect=f.getBoundingClientRect(),box=d.getBoundingClientRect(),visibleBottom=visualViewport.offsetTop+visualViewport.height;return Math.max(rect.bottom-visibleBottom,box.bottom-visibleBottom,visualViewport.offsetTop-rect.top)})).toBeLessThanOrEqual(2);
  await page.evaluate(id=>{const d=document.getElementById(id);d.close();document.getElementById("keyboardProbe").remove();delete visualViewport.height;delete visualViewport.offsetTop;visualViewport.dispatchEvent(new Event("resize"))},id);
  await expect(page.locator("html")).not.toHaveClass(/sd-vv-keyboard/);
 }
});
