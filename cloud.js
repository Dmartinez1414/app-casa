let sdLastSnapshot="",sdPlanSnapshot="",sdPendingRefresh=false;
let sdContext=null, sdTimer=null, sdBusy=false, sdLoading=false;
const repeatCodes={Ninguna:"none",Diaria:"daily",Semanal:"weekly",Mensual:"monthly",Anual:"yearly"};
const repeatLabels=Object.fromEntries(Object.entries(repeatCodes).map(([k,v])=>[v,k]));
function sdStatus(msg){document.getElementById("sdStatus").textContent=msg;if(msg){const d=document.querySelector("dialog[open] .entry-error");if(d)d.textContent=msg;}}
function assignment(id){const v=document.getElementById(id).value;return {assignment_type:v==="Ambos"?"shared":"individual",assigned_to_user_id:v==="Ambos"?null:v};}
function sdOwner(row,ctx){return row.assigned_to_user_id ? (row.assigned_to_user_id===ctx.user?"Yo":"Mi pareja"):"Ambos";}
async function sdRefresh(){
 const ctx=sdContext;if(!ctx||document.hidden)return;if(sdLoading){sdPendingRefresh=true;return;}
 sdLoading=true;
 try{
 const [t,s]=await Promise.all(["sd_tasks","sd_shopping_items"].map(table=>ctx.sb.from(table).select(table==="sd_tasks"?"id,title,trip_id,calendar_event_id,description,assigned_to_user_id,category,due_date,repeat_rule,is_done,sd_calendar_events!sd_task_event_home_fk(title),sd_trips!sd_task_trip_home_fk(destination)":"id,name,quantity,assigned_to_user_id,is_done").eq("household_id",ctx.home).order("created_at")));
 if(ctx!==sdContext)return;
 if(t.error||s.error)throw t.error||s.error;
 tasks=t.data.map(x=>({id:x.id,title:x.title,tripId:x.trip_id,tripTitle:x.sd_trips?.destination||"",eventId:x.calendar_event_id,eventTitle:x.calendar_event_id?(x.sd_calendar_events?.title||x.description?.replace(/^Evento: /,"")||""):"",owner:sdOwner(x,ctx),assignedId:x.assigned_to_user_id,category:x.category,date:x.due_date||"9999-12-31",repeat:repeatLabels[x.repeat_rule]||"Ninguna",done:x.is_done}));
 shopping=s.data.map(x=>({id:x.id,name:x.name,quantity:x.quantity,assignedId:x.assigned_to_user_id,owner:sdOwner(x,ctx),done:x.is_done}));
 const snapshot=JSON.stringify([todayString(),tasks,shopping]);if(snapshot!==sdLastSnapshot&&!document.querySelector("dialog[open]")&&!document.querySelector(".swipe-open")){sdLastSnapshot=snapshot;renderAll()}sdStatus("");
 if(document.querySelector(".view.active")?.id==="inicio")await sdHomePlans(ctx);
 }catch(e){if(ctx===sdContext)sdStatus("Sin conexión o error de sincronización. Se reintentará.");}
 finally{sdLoading=false;if(sdPendingRefresh){sdPendingRefresh=false;queueMicrotask(sdRefresh);}}
}
async function sdWrite(table,action,data,id){
 const ctx=sdContext;if(!ctx||sdBusy){sdStatus("Espera a que termine la sincronización.");return false;}
 sdBusy=true;
 try{
 let q=ctx.sb.from(table);
 if(action==="insert")q=q.insert({...data,household_id:ctx.home,created_by:ctx.user});
 else if(action==="update")q=q.update(data).eq("id",id).eq("household_id",ctx.home);
 else q=q.delete().eq("id",id).eq("household_id",ctx.home);
 const res=await q.select("id");if(res.error)throw res.error;
 if(!res.data.length)throw Error("No se ha modificado el elemento");
 if(ctx!==sdContext)return false;sdLastSnapshot="";if(ctx!==sdContext)return false;await sdRefresh();return ctx===sdContext;
 }catch(e){sdStatus("No se ha guardado: "+e.message);return false;}finally{sdBusy=false;}
}
window.sdDisconnect=()=>{clearInterval(sdTimer);sdContext=null;window.dispatchEvent(new Event("sd-context"));sdLastSnapshot="";sdPlanSnapshot="";sdPendingRefresh=false;document.querySelectorAll("dialog[open]").forEach(d=>d.close());tasks=[];shopping=[];renderAll();document.getElementById("homePlans").textContent="Cargando agenda…";sdStatus("");};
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
 const el=document.getElementById(id);el.replaceChildren(new Option("Ambos","Ambos"),new Option(id==="taskOwner"?(isDani?"Dani":"Marta"):"Yo",ctx.user));
 for(const m of data)if(m.user_id!==ctx.user)el.add(new Option(id==="taskOwner"?(isDani?"Marta":"Dani"):"Mi pareja",m.user_id));
 }
 document.getElementById("sdLogout").onclick=async()=>{const {error}=await sb.auth.signOut({scope:"local"});if(error)sdStatus(error.message);};
 await sdRefresh();if(ctx===sdContext)sdTimer=setInterval(sdRefresh,15000);
};

window.addEventListener("focus",sdRefresh);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)sdRefresh();});

async function sdHomePlans(ctx){
 const el=document.getElementById("homePlans");
 const start=todayString(), endDate=new Date();endDate.setDate(endDate.getDate()+6);
 try{
 const {data,error}=await ctx.sb.from("sd_calendar_events").select("day,title,event_time,participant,category").eq("household_id",ctx.home).gte("day",start).lte("day",localDateString(endDate)).order("day").order("event_time",{nullsFirst:true});
 if(ctx!==sdContext)return;if(error)throw error;
 const snapshot=JSON.stringify([start,data]);if(snapshot===sdPlanSnapshot)return;sdPlanSnapshot=snapshot;el.replaceChildren();
 if(!data.length){el.textContent="No tenéis planes previstos para los próximos 7 días.";return;}
 for(const ev of data){const row=document.createElement("div");row.className="cal-event";row.style.borderLeftColor="#b49b85";const title=document.createElement("strong");title.textContent=ev.title;const detail=document.createElement("p");detail.style.fontSize="14px";detail.textContent=[ev.day===start?"Hoy":new Date(ev.day+"T12:00:00").toLocaleDateString("es-ES",{weekday:"long",day:"numeric",month:"short"}),ev.event_time?.slice(0,5),ev.participant,ev.category].filter(Boolean).join(" · ");row.append(title,detail);el.append(row);}
 }catch(e){if(ctx===sdContext){sdPlanSnapshot="";el.textContent="No se ha podido actualizar la agenda. Se reintentará.";}}
}

document.addEventListener("close",()=>{if(sdContext)sdRefresh()},true);

window.addEventListener("sd-section",()=>sdRefresh());
