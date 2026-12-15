const {test,expect}=require("@playwright/test");
test.beforeEach(async({page})=>{
 await page.route("**/*",route=>{const u=new URL(route.request().url());return u.origin==="http://127.0.0.1:8765"?route.continue():route.abort()});
 await page.goto("/");
});
async function openFixture(page){
 await page.evaluate(()=>{
 document.getElementById("authScreen").hidden=true;
 document.getElementById("appContent").hidden=false;
 tasks=[{id:"fixture-task",title:"Preparar maleta ficticia",date:todayString(),owner:"Ambos",assignedId:null,category:"Planes",repeat:"Ninguna",done:false,tripId:"fixture-trip",tripTitle:"Roma"}];
 shopping=[{id:"fixture-product",name:"Leche ficticia",quantity:"2",owner:"Ambos",done:false}];
 renderAll();
 });
}
test("login form loads without external network",async({page})=>{
 await expect(page.locator("#authForm")).toBeVisible();
 await expect(page.locator("#authEmail")).toBeVisible();
});
test("six navigation views and visible dock icons",async({page})=>{
 await openFixture(page);
 for(const id of ["inicio","tareas","casa","compra","calendario","deseos"]){
 const nav=page.locator('.mobile-nav [data-section="'+id+'"]');
 await expect(nav.locator(".v48-dock-icon")).toBeVisible();
 await nav.click();
 await expect(page.locator("#"+id)).toHaveClass(/active/);
 }
});
test("task editor opens from list and retains fixture data",async({page})=>{
 await openFixture(page);
 await page.locator('.mobile-nav [data-section="tareas"]').click();
 await page.locator('#tasksList [data-edit-task="fixture-task"]').click();
 await expect(page.locator("#taskFormDialog")).toBeVisible();
 await expect(page.locator("#taskTitle")).toHaveValue("Preparar maleta ficticia");
 await page.locator('#taskFormDialog').getByRole('button',{name:'Cerrar',exact:true}).click();
 await expect(page.locator("#taskFormDialog")).not.toBeVisible();
});
test("shopping list and add sheet",async({page})=>{
 await openFixture(page);
 await page.locator('.mobile-nav [data-section="compra"]').click();
 await expect(page.locator("#shoppingList")).toContainText("Leche ficticia");
 await page.locator('#compra [data-open-entry="shoppingForm"]:visible').first().click();
 await expect(page.locator("#shoppingFormDialog")).toBeVisible();
});
test("calendar marker and task disappear together after shared state deletion",async({page})=>{
 await openFixture(page);
 await page.locator('.mobile-nav [data-section="calendario"]').click();
 await page.evaluate(()=>{const q={select(){return this},eq(){return this},or(){return this},in(){return this},gte(){return this},lte(){return this},order(){return this},then(resolve){return Promise.resolve({data:[],error:null}).then(resolve)}};sdContext={home:"fixture",user:"fixture",sb:{from:()=>q}};window.dispatchEvent(new Event("sd-context"));window.sdRenderCalendarTasks()});
 const today=page.locator('#calGrid [aria-current="date"]');
 await expect(today.locator(".cal-dots i")).toHaveCount(1);
 await today.click();
 await expect(page.locator("#calDayDialog")).toContainText("Preparar maleta ficticia");
 await page.evaluate(()=>{tasks=SDCore.patchTasks(tasks,"fixture-task","delete",{});renderAll();window.dispatchEvent(new Event("sd-tasks-refreshed"));});

 await expect(today.locator(".cal-dots i")).toHaveCount(0);
 await expect(page.locator("#calDayDialog")).not.toContainText("Preparar maleta ficticia");
});
