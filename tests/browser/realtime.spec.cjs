const {test,expect}=require("@playwright/test");
async function setup(page){
 await page.route("**/*",route=>new URL(route.request().url()).origin==="http://127.0.0.1:8765"?route.continue():route.abort());
 await page.goto("/");
 await page.evaluate(async()=>{
 document.getElementById("authScreen").hidden=true;document.getElementById("appContent").hidden=false;
 window.rt={rows:{},reads:0,removed:0,signals:0};
 const channel={on(type,filter,fn){rt.receive=fn;return this},subscribe(fn){rt.status=fn;return this}};
 const sb={channel(topic,options){rt.topic=topic;rt.private=options.config.private;return channel},removeChannel(){rt.removed++;return Promise.resolve()},from(table){const q={select(){return this},eq(){return this},order(){return this},or(){return this},in(){return this},gte(){return this},lte(){return this},then(resolve){rt.reads++;const result={data:structuredClone(rt.rows[table]||[]),error:null};if(rt.hold&&table==="sd_tasks"){rt.hold=false;return new Promise(r=>rt.release=()=>r(result)).then(resolve)}return Promise.resolve(result).then(resolve)}};return q}};
 sdContext={home:"test-home",user:"test-user",sb};window.addEventListener("sd-remote-changed",()=>rt.signals++);sdLiveStart(sdContext);
 });
}
async function ready(page){await page.evaluate(()=>rt.status("SUBSCRIBED"));await expect.poll(()=>page.evaluate(()=>rt.signals)).toBe(1);await expect.poll(()=>page.evaluate(()=>sdLoading)).toBe(false)}
test("private subscription and remote updates in two isolated sessions",async({page,browser})=>{
 const other=await browser.newContext();try{const second=await other.newPage();await setup(page);await setup(second);await ready(page);await ready(second);
 expect(await page.evaluate(()=>[rt.topic,rt.private])).toEqual(["sd-home:test-home",true]);
 for(const p of [page,second])await p.evaluate(()=>{rt.rows.sd_tasks=[{id:"t",title:"Tarea remota",due_date:todayString(),category:"Planes",repeat_rule:"none",is_done:false}];rt.rows.sd_shopping_items=[{id:"s",name:"Compra remota",quantity:"1",is_done:false}];rt.receive({payload:{table:"sd_tasks"}});rt.receive({payload:{table:"sd_shopping_items"}})});
 for(const p of [page,second]){await expect.poll(()=>p.evaluate(()=>tasks.map(t=>t.title))).toEqual(["Tarea remota"]);await expect.poll(()=>p.evaluate(()=>shopping.map(t=>t.name))).toEqual(["Compra remota"]);expect(await p.evaluate(()=>rt.signals)).toBe(2)}
 }finally{await other.close()}
});
test("channel error and resubscription recover current state",async({page})=>{
 await setup(page);await ready(page);await page.evaluate(()=>rt.status("CHANNEL_ERROR"));expect(await page.evaluate(()=>sdLive)).toBe(false);
 await page.evaluate(()=>{rt.rows.sd_shopping_items=[{id:"s",name:"Recuperado",quantity:"1"}];rt.status("SUBSCRIBED")});
 await expect.poll(()=>page.evaluate(()=>shopping.map(t=>t.name))).toEqual(["Recuperado"]);expect(await page.evaluate(()=>sdLive)).toBe(true);
});
test("online event refreshes even without realtime",async({page})=>{
 await setup(page);await page.evaluate(()=>{rt.status("CHANNEL_ERROR");rt.rows.sd_tasks=[{id:"t",title:"Reconectado",due_date:todayString()}];window.dispatchEvent(new Event("online"))});
 await expect.poll(()=>page.evaluate(()=>tasks.map(t=>t.title))).toEqual(["Reconectado"]);
});
test("stale response discarded after remote invalidation",async({page})=>{
 await setup(page);await ready(page);await page.evaluate(()=>{rt.hold=true;void sdRefresh()});await expect.poll(()=>page.evaluate(()=>typeof rt.release)).toBe("function");
 await page.evaluate(()=>{rt.rows.sd_tasks=[{id:"t",title:"Nuevo",due_date:todayString()}];rt.receive({});rt.release()});
 await expect.poll(()=>page.evaluate(()=>tasks.map(t=>t.title))).toEqual(["Nuevo"]);
});
test("logout removes channel and ignores late signals",async({page})=>{
 await setup(page);await ready(page);await page.evaluate(()=>{rt.receive({});window.sdDisconnect();rt.receive({});rt.status("SUBSCRIBED")});
 await page.waitForTimeout(400);expect(await page.evaluate(()=>({removed:rt.removed,live:sdLive,signals:rt.signals,context:sdContext}))).toEqual({removed:1,live:false,signals:1,context:null});
});
