/* Shared task projections and mutation validation. No network or DOM dependencies. */
(function(root){
"use strict";
function agendaTasks(tasks,owner,start="0000-01-01",end="9999-12-30"){
 return tasks.filter(t=>!t.done&&t.date&&t.date>=start&&t.date<=end&&t.date!=="9999-12-31").map(t=>({id:t.id,taskId:t.id,title:t.title,day:t.date,event_time:null,participant:owner(t),category:"Tareas",notes:t.tripTitle?"Preparativo · "+t.tripTitle:t.eventTitle?"Tarea · "+t.eventTitle:"Fecha límite"}));
}
function mergeAgenda(events,tasks,owner,start,end){
 return events.filter(e=>!e.taskId).concat(agendaTasks(tasks,owner,start,end));
}
function confirmed(result){
 if(result.error)throw result.error;
 if(!Array.isArray(result.data)||result.data.length!==1)throw Error("No se ha modificado exactamente un elemento");
 return result.data[0];
}
function patchTasks(tasks,id,action,data){
 if(action==="delete")return tasks.filter(t=>t.id!==id);
 if(action==="update"&&Object.hasOwn(data,"is_done"))return tasks.map(t=>t.id===id?{...t,done:data.is_done}:t);
 return tasks;
}
const api={agendaTasks,mergeAgenda,confirmed,patchTasks};
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.SDCore=api;
})(typeof globalThis!=="undefined"?globalThis:this);
