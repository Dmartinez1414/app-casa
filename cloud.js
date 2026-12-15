let sdLastSnapshot="",sdPlanSnapshot="",sdPendingRefresh=false;
let sdRevision=0;
let sdChannel=null,sdLive=false,sdSignalTimer=null;
function sdLiveStop(){clearTimeout(sdSignalTimer);sdLive=false;if(sdChannel&&sdContext)void sdContext.sb.removeChannel(sdChannel);sdChannel=null;}
function sdLiveStart(ctx){try{const channel=ctx.sb.channel('sd-home:'+ctx.home,{config:{private:true}});sdChannel=channel;const signal=()=>{if(ctx!==sdContext||channel!==sdChannel)return;sdRevision++;clearTimeout(sdSignalTimer);sdSignalTimer=setTimeout(()=>{if(ctx!==sdContext||document.hidden)return;window.dispatchEvent(new Event('sd-data-changed'));window.dispatchEvent(new Event('sd-remote-changed'));},250);};channel.on('broadcast',{event:'changed'},signal).subscribe(status=>{if(ctx!==sdContext||channel!==sdChannel)return;sdLive=status==='SUBSCRIBED';if(sdLive)signal();});}catch(e){sdLive=false;}}
window.addEventListener('online',()=>{if(sdContext){sdRefresh();window.dispatchEvent(new Event('sd-remote-changed'));}});
let sdContext=null, sdTimer=null, sdBusy=false, sdLoading=false;
const repeatCodes={Ninguna:"none",Diaria:"daily",Semanal:"weekly",Mensual:"monthly",Anual:"yearly"};
const repeatLabels=Object.fromEntries(Object.entries(repeatCodes).map(([k,v])=>[v,k]));
function sdStatus(msg){document.getElementById("sdStatus").textContent=msg;if(msg){const d=document.querySelector("dialog[open] .entry-error");if(d)d.textContent=msg;}}
function assignment(id){const v=document.getElementById(id).value;return {assignment_type:v==="Ambos"?"shared":"individual",assigned_to_user_id:v==="Ambos"?null:v};}
function sdOwner(row,ctx){return row.assigned_to_user_id ? (row.assigned_to_user_id===ctx.user?"Yo":"Mi pareja"):"Ambos";}
async function sdRefresh(){
 const ctx=sdContext;if(!ctx||document.hidden)return;if(sdLoading){sdPendingRefresh=true;return;}
 sdLoading=true;const revision=sdRevision;
 try{
 const [t,s]=await Promise.all(["sd_tasks","sd_shopping_items"].map(table=>ctx.sb.from(table).select(table==="sd_tasks"?"id,title,trip_id,calendar_event_id,description,assigned_to_user_id,category,due_date,repeat_rule,is_done,sd_calendar_events!sd_task_event_home_fk(title),sd_trips!sd_task_trip_home_fk(destination)":"id,name,quantity,assigned_to_user_id,is_done").eq("household_id",ctx.home).order("created_at")));
 if(ctx!==sdContext)return;
 if(revision!==sdRevision){sdPendingRefresh=true;return}
 if(t.error||s.error)throw t.error||s.error;
 tasks=t.data.map(x=>({id:x.id,title:x.title,tripId:x.trip_id,tripTitle:x.sd_trips?.destination||"",eventId:x.calendar_event_id,eventTitle:x.calendar_event_id?(x.sd_calendar_events?.title||x.description?.replace(/^Evento: /,"")||""):"",owner:sdOwner(x,ctx),assignedId:x.assigned_to_user_id,category:x.category,date:x.due_date||"9999-12-31",repeat:repeatLabels[x.repeat_rule]||"Ninguna",done:x.is_done}));
 shopping=s.data.map(x=>({id:x.id,name:x.name,quantity:x.quantity,assignedId:x.assigned_to_user_id,owner:sdOwner(x,ctx),done:x.is_done}));
 const snapshot=JSON.stringify([todayString(),tasks,shopping]);if(snapshot!==sdLastSnapshot&&!document.querySelector(".swipe-open")){sdLastSnapshot=snapshot;renderAll();window.dispatchEvent(new Event("sd-tasks-refreshed"));}sdStatus("");
 if(document.querySelector(".view.active")?.id==="inicio")await sdHomePlans(ctx);
 }catch(e){if(ctx===sdContext)sdStatus("Sin conexión o error de sincronización. Se reintentará.");}
 finally{sdLoading=false;if(sdPendingRefresh){sdPendingRefresh=false;queueMicrotask(sdRefresh);}}
}
async function sdWrite(table,action,data,id){
 const ctx=sdContext;if(!ctx||sdBusy){sdStatus("Espera a que termine la sincronización.");return false;}
 sdBusy=true;
 try{
 let backup=null;if(action==="delete"&&["sd_tasks","sd_shopping_items"].includes(table)){const old=await ctx.sb.from(table).select("*").eq("id",id).eq("household_id",ctx.home).single();if(old.error)throw old.error;backup=old.data;}
 let q=ctx.sb.from(table);
 if(action==="insert")q=q.insert({...data,household_id:ctx.home,created_by:ctx.user});
 else if(action==="update")q=q.update(data).eq("id",id).eq("household_id",ctx.home);
 else q=q.delete().eq("id",id).eq("household_id",ctx.home);
 const res=await q.select("id");SDCore.confirmed(res);sdRevision++;
 if(ctx!==sdContext)return false;if(table==="sd_tasks"){tasks=SDCore.patchTasks(tasks,id,action,data);renderAll();window.dispatchEvent(new Event("sd-tasks-refreshed"))}if(backup)sdUndo(ctx,table,backup);sdLastSnapshot="";sdPlanSnapshot="";await sdRefresh();window.dispatchEvent(new Event("sd-data-changed"));return ctx===sdContext;
 }catch(e){sdStatus("No se ha guardado: "+e.message);return false;}finally{sdBusy=false;}
}
window.sdDisconnect=()=>{clearInterval(sdTimer);sdLiveStop();sdContext=null;window.dispatchEvent(new Event("sd-context"));sdLastSnapshot="";sdPlanSnapshot="";sdPendingRefresh=false;document.querySelectorAll("dialog[open]").forEach(d=>d.close());tasks=[];shopping=[];renderAll();document.getElementById("homePlans").textContent="Cargando agenda…";sdStatus("");};
window.sdConnect=async(sb,session,household)=>{
 window.sdDisconnect();
 const ctx={sb,user:session.user.id,home:household.id};sdContext=ctx;window.dispatchEvent(new Event("sd-context"));
 const isDani=(session.user.email||"").split("@")[0].toLowerCase()==="danimartinez1414";
 const own=document.querySelector('.owner-segments [data-owner="Yo"]');
 const partner=document.querySelector('.owner-segments [data-owner="Mi pareja"]');
 if(own)own.textContent=isDani?"Dani":"Marta";
 if(partner)partner.textContent=isDani?"Marta":"Dani";
 setTaskOwner("all");

 const {data,error}=await sb.from("sd_household_members").select("user_id").eq("household_id",ctx.home);
 if(ctx!==sdContext)return;
 if(error)throw error;
 for(const id of ["taskOwner","productOwner"]){
 const el=document.getElementById(id);el.replaceChildren(new Option("Ambos","Ambos"),new Option(isDani?"Dani":"Marta",ctx.user));
 for(const m of data)if(m.user_id!==ctx.user)el.add(new Option(isDani?"Marta":"Dani",m.user_id));
 }
 document.getElementById("sdLogout").onclick=async()=>{const {error}=await sb.auth.signOut({scope:"local"});if(error)sdStatus(error.message);};
 await sdRefresh();if(ctx===sdContext){sdLiveStart(ctx);let ticks=0;sdTimer=setInterval(()=>{if(!sdLive||++ticks%8===0)sdRefresh()},15000);}
};

window.addEventListener("focus",sdRefresh);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)sdRefresh();});

async function sdHomePlans(ctx){
 const el=document.getElementById("homePlans");
 const revision=sdRevision;const start=todayString(), endDate=new Date();endDate.setDate(endDate.getDate()+6);
 try{
 const data=await sdAgenda(ctx,start,localDateString(endDate));
 if(ctx!==sdContext||revision!==sdRevision)return;
 const snapshot=JSON.stringify([start,data]);if(snapshot===sdPlanSnapshot)return;sdPlanSnapshot=snapshot;el.replaceChildren();
 if(!data.length){el.textContent="No tenéis planes previstos para los próximos 7 días.";return;}
 for(const ev of data){const row=document.createElement("div");row.className="cal-event";row.style.borderLeftColor="#b49b85";const title=document.createElement("strong");title.textContent=ev.title;const detail=document.createElement("p");detail.style.fontSize="14px";detail.textContent=[ev.day===start?"Hoy":new Date(ev.day+"T12:00:00").toLocaleDateString("es-ES",{weekday:"long",day:"numeric",month:"short"}),ev.event_time?.slice(0,5),ev.participant,ev.category].filter(Boolean).join(" · ");row.append(title,detail);el.append(row);}
 }catch(e){if(ctx===sdContext){sdPlanSnapshot="";el.textContent="No se ha podido actualizar la agenda. Se reintentará.";}}
}

document.addEventListener("close",()=>{if(sdContext)sdRefresh()},true);

window.addEventListener("sd-section",()=>sdRefresh());

function sdUndo(ctx,table,row){const box=document.createElement("div");box.setAttribute("role","status");box.style.cssText="position:fixed;bottom:calc(90px + env(safe-area-inset-bottom));left:16px;right:16px;z-index:9999;background:#405846;color:white;padding:14px;border-radius:14px;display:flex;justify-content:space-between;align-items:center";box.append(document.createTextNode("Elemento eliminado"));const b=document.createElement("button");b.type="button";b.textContent="Deshacer";b.style.cssText="color:white;background:transparent;border:0;font-weight:bold;min-height:44px";box.append(b);document.body.append(box);const clear=()=>{clearTimeout(timer);box.remove();window.removeEventListener("sd-context",clear)};const timer=setTimeout(clear,10000);window.addEventListener("sd-context",clear);b.onclick=async()=>{if(ctx!==sdContext)return clear();b.disabled=true;const {error}=await ctx.sb.from(table).insert(row);if(error){sdStatus("No se pudo recuperar: "+error.message);b.disabled=false;return}clear();sdLastSnapshot="";await sdRefresh();window.dispatchEvent(new Event("sd-data-changed"))}}
async function sdAgenda(ctx,start,end){const [a,b,c]=await Promise.all([ctx.sb.from("sd_calendar_events").select("id,day,title,event_time,participant,category,notes,annual").eq("household_id",ctx.home).or("annual.eq.true,and(day.gte."+start+",day.lte."+end+")"),ctx.sb.from("sd_trips").select("id,destination,start_day,end_day").eq("household_id",ctx.home).or("and(start_day.gte."+start+",start_day.lte."+end+"),and(end_day.gte."+start+",end_day.lte."+end+")"),ctx.sb.from("sd_trip_items").select("id,title,kind,start_at,end_at").eq("household_id",ctx.home).in("kind",["transport","stay","booking","itinerary"]).or("and(start_at.gte."+start+"T00:00:00,start_at.lt."+end+"T23:59:59),and(end_at.gte."+start+"T00:00:00,end_at.lt."+end+"T23:59:59)")]);if(a.error||b.error||c.error)throw a.error||b.error||c.error;const out=[];const inside=d=>d&&d>=start&&d<=end;for(const e of a.data){if(!e.annual){if(inside(e.day))out.push(e);continue}for(let y=Number(start.slice(0,4));y<=Number(end.slice(0,4));y++){let day=y+e.day.slice(4);if(day.endsWith("-02-29")&&new Date(y,1,29).getMonth()!==1)day=y+"-02-28";if(inside(day)&&day>=e.day)out.push({...e,day,originalDay:e.day})}}const push=(id,title,d,time)=>{if(inside(d))out.push({id,title,day:d,event_time:time,participant:"Ambos",category:"Viajes",virtual:true,notes:"Gestionar desde Deseos · Viajes"})};for(const t of b.data){push(t.id+"-start","Viaje: "+t.destination,t.start_day);if(t.end_day!==t.start_day)push(t.id+"-end","Regreso: "+t.destination,t.end_day)}for(const x of c.data){push(x.id+"-start",x.title,x.start_at?.slice(0,10),x.start_at?.slice(11,16));if(x.end_at&&x.end_at.slice(0,10)!==x.start_at?.slice(0,10))push(x.id+"-end","Fin: "+x.title,x.end_at.slice(0,10),x.end_at.slice(11,16))}return out.sort((a,b)=>a.day.localeCompare(b.day)||(a.event_time||"").localeCompare(b.event_time||"")||a.id.localeCompare(b.id))}

window.addEventListener("sd-data-changed",()=>{sdRevision++;sdLastSnapshot="";sdPlanSnapshot="";sdRefresh()});
