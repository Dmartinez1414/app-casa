const {test,expect}=require("@playwright/test");
test("shared design tokens and task and shopping sheets",async({page})=>{
 await page.route("**/*",route=>new URL(route.request().url()).origin==="http://127.0.0.1:8765"?route.continue():route.abort());
 await page.goto("/");
 await expect.poll(()=>page.locator(".auth-app-icon").evaluate(img=>img.naturalWidth)).toBeGreaterThan(0);
 await page.evaluate(()=>{document.getElementById("authScreen").hidden=true;document.getElementById("appContent").hidden=false;});
 expect(await page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue("--sd-control-height").trim())).toBe("44px");
 for(const [section,dialog] of [["tareas","taskFormDialog"],["compra","shoppingFormDialog"]]){
 await page.locator('.mobile-nav [data-section="'+section+'"]').click();
 await page.evaluate(id=>document.getElementById(id).showModal(),dialog);
 const sheet=page.locator("#"+dialog);await expect(sheet).toBeVisible();
 const close=sheet.getByRole("button",{name:"Cerrar",exact:true});
 expect((await close.boundingBox()).height).toBeGreaterThanOrEqual(44);
 const field=sheet.locator('input:not([type=hidden]):not([type=checkbox])').first();
 await expect(field).toHaveCSS("border-top-left-radius","14px");
 await close.click();await expect(sheet).not.toBeVisible();
 }
});
