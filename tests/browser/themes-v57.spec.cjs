const {test,expect}=require("@playwright/test");
test("personal themes persist and isolate accounts",async({page})=>{
 await page.route("**/*",r=>new URL(r.request().url()).origin==="http://127.0.0.1:8765"?r.continue():r.abort());
 await page.goto("/");
 const account=async(user)=>page.evaluate(user=>{sdContext=user?{user}:null;window.dispatchEvent(new Event("sd-context"));document.getElementById("authScreen").hidden=true;document.getElementById("appContent").hidden=false},user);
 await account("theme-test-a");
 await page.locator("#sdThemeOpen").evaluate(b=>b.click());
 await page.locator("#sdPalette + .v51-choices button[data-value=ocean]").click();
 await page.locator("#sdMode + .v51-choices button[data-value=dark]").click();
 await expect(page.locator("html")).toHaveAttribute("data-sd-mode","dark");
 await expect(page.locator("html")).toHaveCSS("color-scheme","dark");
 const ratio=await page.evaluate(()=>{const s=getComputedStyle(document.documentElement);const lum=h=>{const a=h.trim().replace("#","").match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*a[0]+.7152*a[1]+.0722*a[2]};return (lum(s.getPropertyValue("--text"))+.05)/(lum(s.getPropertyValue("--surface"))+.05)});
 expect(ratio).toBeGreaterThanOrEqual(4.5);
 await page.reload();await account("theme-test-a");
 await expect(page.locator("html")).toHaveAttribute("data-sd-palette","ocean");
 await expect(page.locator("html")).toHaveAttribute("data-sd-mode","dark");
 await account("theme-test-b");await expect(page.locator("html")).toHaveAttribute("data-sd-palette","original");
 await account("theme-test-a");await page.locator("#sdThemeOpen").evaluate(b=>b.click());
 await page.locator("#sdMode + .v51-choices button[data-value=system]").click();await page.emulateMedia({colorScheme:"light"});
 await expect(page.locator("html")).toHaveAttribute("data-sd-mode","light");
 await page.emulateMedia({colorScheme:"dark"});await expect(page.locator("html")).toHaveAttribute("data-sd-mode","dark");
 await page.locator("#sdThemeReset").click();await expect(page.locator("html")).toHaveAttribute("data-sd-mode","light");
 await expect(page.locator("html")).toHaveAttribute("data-sd-palette","original");
 await account(null);await expect(page.locator("html")).toHaveAttribute("data-sd-palette","original");
});

test("task periods omit empty groups and respect owner filter",async({page})=>{
 await page.route("**/*",r=>new URL(r.request().url()).origin==="http://127.0.0.1:8765"?r.continue():r.abort());
 await page.goto("/");
 await page.evaluate(()=>{document.getElementById("authScreen").hidden=true;document.getElementById("appContent").hidden=false;showSection("tareas");tasks=[];setTaskOwner("all");});
 await expect(page.locator("#tasksList .task-period")).toHaveCount(0);
 await expect(page.locator("#tasksList")).toContainText("No hay tareas");
 await page.evaluate(()=>{tasks=[{id:"test-1",title:"Prueba hoy",date:todayString(),owner:"Dani",done:false,category:"General",repeat:"Ninguna"},{id:"test-2",title:"Prueba futura",date:dateOffset(15),owner:"Marta",done:false,category:"General",repeat:"Ninguna"}];renderTasks()});
 await expect(page.locator("#tasksList .task-period-title")).toHaveText(["Hoy","Más adelante"]);
 await page.evaluate(()=>setTaskOwner("Dani"));
 await expect(page.locator("#tasksList .task-period-title")).toHaveText(["Hoy"]);
});

test("theme icon has accessible target and separation from logout",async({page})=>{
 await page.route("**/*",r=>new URL(r.request().url()).origin==="http://127.0.0.1:8765"?r.continue():r.abort());
 await page.goto("/");
 await page.evaluate(()=>{document.getElementById("authScreen").hidden=true;document.getElementById("appContent").hidden=false;});
 const theme=page.getByRole("button",{name:"Personalizar apariencia"}),logout=page.locator("#sdLogout");
 await expect(theme).toBeVisible();
 const a=await theme.boundingBox(),b=await logout.boundingBox();
 expect(a.width).toBeGreaterThanOrEqual(44);expect(a.height).toBeGreaterThanOrEqual(44);
 expect(b.x-a.x-a.width).toBeGreaterThanOrEqual(11.9);
 expect(b.x+b.width).toBeLessThanOrEqual(await page.evaluate(()=>innerWidth));
 await theme.click();await expect(page.locator("#sdThemeDialog")).toBeVisible();
});

test("theme contrast on actual component surfaces",async({page})=>{
 await page.route("**/*",r=>new URL(r.request().url()).origin==="http://127.0.0.1:8765"?r.continue():r.abort());
 await page.goto("/");
 await page.evaluate(()=>{document.getElementById("authScreen").hidden=true;document.getElementById("appContent").hidden=false;});
 for(const palette of ["original","sage","sand","ocean","graphite","terracotta"])for(const mode of ["light","dark"]){
 const results=await page.evaluate(({palette,mode})=>{
 document.documentElement.dataset.sdPalette=palette;document.documentElement.dataset.sdMode=mode;
 const host=document.createElement("div");host.className="panel";host.innerHTML='<div class="v51-choices"><button aria-pressed="true">Opción</button></div><div class="saving-progress">Ahorro</div><div class="task-item"><div class="task-information"><small>Fecha</small></div></div>';document.body.append(host);
 const lum=c=>{const a=c.match(/[\d.]+/g).slice(0,3).map(Number).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*a[0]+.7152*a[1]+.0722*a[2]};
 const result=[...host.querySelectorAll("button,.saving-progress,small")].map(e=>{let b=e;while(b&&getComputedStyle(b).backgroundColor==="rgba(0, 0, 0, 0)")b=b.parentElement;const x=lum(getComputedStyle(e).color),y=lum(getComputedStyle(b).backgroundColor);return {label:e.textContent,ratio:(Math.max(x,y)+.05)/(Math.min(x,y)+.05)}});host.remove();return result;
 },{palette,mode});
 for(const r of results)expect(r.ratio,palette+" "+mode+" "+r.label).toBeGreaterThanOrEqual(4.5);
 }
});
