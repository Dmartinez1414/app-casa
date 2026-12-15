const {test,expect}=require("@playwright/test");
test("native viewport layer and reduced motion",async({page})=>{
 await page.route("**/*",r=>new URL(r.request().url()).origin==="http://127.0.0.1:8765"?r.continue():r.abort());
 await page.emulateMedia({reducedMotion:"reduce"});await page.goto("/");
 await expect.poll(()=>page.evaluate(()=>parseFloat(document.documentElement.style.getPropertyValue("--sd-visible-height")))).toBeGreaterThan(0);
 await expect(page.locator("#appContent")).not.toHaveClass(/sd-keyboard-open/);
 await expect(page.locator(".v50-dock-indicator")).toHaveCSS("transition-duration","0s");
});
test("sheet grip closes clean form and is recreated on reopen",async({page})=>{
 await page.route("**/*",r=>new URL(r.request().url()).origin==="http://127.0.0.1:8765"?r.continue():r.abort());
 await page.goto("/");
 await page.evaluate(()=>{document.getElementById("authScreen").hidden=true;document.getElementById("appContent").hidden=false;showSection("tareas");});
 const dialog=page.locator("#taskFormDialog");
 for(let i=0;i<2;i++){
  await page.locator('#tareas [data-open-entry="taskForm"]:visible').first().click();
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(".sheet-grip")).toHaveCount(1);
  await dialog.locator(".sheet-grip").click();
  await expect(dialog).not.toBeVisible();
  await expect(dialog.locator(".sheet-grip")).toHaveCount(0);
 }
});
