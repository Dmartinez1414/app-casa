const {test,expect}=require("@playwright/test");
test("V58 interface preferences and shared navigation",async({page})=>{
 await page.route("**/*",r=>new URL(r.request().url()).origin==="http://127.0.0.1:8765"?r.continue():r.abort());
 await page.goto("/");
 const account=async(user)=>page.evaluate(user=>{sdContext={user};window.dispatchEvent(new Event("sd-context"));document.getElementById("authScreen").hidden=true;document.getElementById("appContent").hidden=false},user);
 await account("v58-a");
 for(const ui of ["native","apple","editorial","modular","pop"]){
 await page.locator("#sdThemeOpen").evaluate(b=>b.click());
 await page.locator("#sdInterface + .v51-choices button[data-value="+ui+"]").click();
 await expect(page.locator("html")).toHaveAttribute("data-sd-interface",ui);
 await page.locator("#sdThemeClose").click();
 for(const section of ["inicio","tareas","casa","compra","deseos","calendario"]){
 await page.evaluate(s=>showSection(s),section);
 await expect(page.locator("#"+section)).toBeVisible();
 await page.locator("#"+section).evaluate(async el=>{await Promise.all(el.getAnimations().map(a=>a.finished.catch(()=>{})));});
 await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),{message:ui+" "+section+" settled horizontal overflow"}).toBeLessThanOrEqual(2);
 }
 }
 await page.reload();await account("v58-a");await expect(page.locator("html")).toHaveAttribute("data-sd-interface","pop");
 await account("v58-b");await expect(page.locator("html")).toHaveAttribute("data-sd-interface","native");
 await account("v58-a");await page.locator("#sdThemeOpen").evaluate(b=>b.click());await page.locator("#sdThemeReset").click();await expect(page.locator("html")).toHaveAttribute("data-sd-interface","native");
});
test("V58 all interface palette mode combinations retain readable primary text",async({page})=>{
 await page.route("**/*",r=>new URL(r.request().url()).origin==="http://127.0.0.1:8765"?r.continue():r.abort());await page.goto("/");
 const results=await page.evaluate(()=>{
 document.getElementById("authScreen").hidden=true;document.getElementById("appContent").hidden=false;showSection("inicio");
 const root=document.documentElement,out=[];
 const lum=c=>{const a=c.match(/[\d.]+/g).slice(0,3).map(Number).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*a[0]+.7152*a[1]+.0722*a[2]};
 for(const ui of ["native","apple","editorial","modular","pop"])for(const palette of ["original","sage","sand","ocean","graphite","terracotta"])for(const mode of ["light","dark"])for(const popColor of ui==="pop"?["multi","palette"]:["multi"]){
 Object.assign(root.dataset,{sdInterface:ui,sdPalette:palette,sdMode:mode,sdPopColor:popColor});
 const el=document.querySelector("#inicio .page-heading h2");let b=el;while(b&&getComputedStyle(b).backgroundColor==="rgba(0, 0, 0, 0)")b=b.parentElement;
 const x=lum(getComputedStyle(el).color),y=lum(getComputedStyle(b).backgroundColor);
 out.push({name:[ui,palette,mode,popColor].join(" "),ratio:(Math.max(x,y)+.05)/(Math.min(x,y)+.05)});
 }return out;
 });
 for(const r of results)expect(r.ratio,r.name).toBeGreaterThanOrEqual(3);
});
