const {test,expect}=require("@playwright/test");
test("native viewport layer and reduced motion",async({page})=>{
 await page.route("**/*",r=>new URL(r.request().url()).origin==="http://127.0.0.1:8765"?r.continue():r.abort());
 await page.emulateMedia({reducedMotion:"reduce"});await page.goto("/");
 await expect.poll(()=>page.evaluate(()=>parseFloat(document.documentElement.style.getPropertyValue("--sd-visible-height")))).toBeGreaterThan(0);
 await expect(page.locator("#appContent")).not.toHaveClass(/sd-keyboard-open/);
 await expect(page.locator(".v50-dock-indicator")).toHaveCSS("transition-duration","0s");
});