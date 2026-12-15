const {test}=require("node:test");
const assert=require("node:assert/strict");
const C=require("../core-state.js");
const owner=()=> "Ambos";
const t={id:"a",title:"Preparar maleta",date:"2026-12-15",tripTitle:"Roma",done:false};
test("create, edit date, complete, delete and restore share one projection",()=>{
 let rows=[t];assert.equal(C.agendaTasks(rows,owner).length,1);
 rows=[{...t,date:"2026-12-16"}];assert.equal(C.agendaTasks(rows,owner)[0].day,"2026-12-16");
 rows=C.patchTasks(rows,"a","update",{is_done:true});assert.equal(C.agendaTasks(rows,owner).length,0);
 rows=C.patchTasks(rows,"a","delete",{});assert.equal(rows.length,0);
 rows=[t];assert.equal(C.agendaTasks(rows,owner).length,1);
});
test("stale task projections removed, independent same-title event preserved",()=>{
 const events=[{id:"old",taskId:"a"},{id:"event",title:t.title}];
 assert.deepEqual(C.mergeAgenda(events,[],owner),[events[1]]);
 assert.equal(C.mergeAgenda(events,[t],owner).length,2);
});
test("date range and undated tasks",()=>assert.equal(C.agendaTasks([t,{...t,date:"9999-12-31"}],owner,"2026-12-16","2026-12-20").length,0));
test("mutation must confirm exactly one row",()=>{
 assert.throws(()=>C.confirmed({data:[]}));assert.throws(()=>C.confirmed({data:[{},{}]}));assert.throws(()=>C.confirmed({error:Error("offline")}));
 assert.equal(C.confirmed({data:[{id:"a"}]}).id,"a");
});
