
/* ==================================
   SINDRAMAS - FUNCIONAMIENTO
================================== */

const TASK_KEY = "sindramas_tasks";
const SHOP_KEY = "sindramas_shopping";

function dateOffset(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return localDateString(d);
}

function localDateString(d) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function loadData(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch (error) {
    return fallback;
  }
}

let tasks = [], shopping = [];

let activeOwner = "all";
function setTaskOwner(owner){activeOwner=owner;document.querySelectorAll("[data-owner]").forEach(b=>{const selected=b.dataset.owner===owner;b.classList.toggle("active",selected);b.setAttribute("aria-pressed",String(selected))});renderTasks()}
document.querySelectorAll("[data-owner]").forEach(b=>b.addEventListener("click",()=>setTaskOwner(b.dataset.owner)));



function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function todayString() {
  return dateOffset(0);
}

function taskStatus(task) {
  if (task.done) return "done";

  const today = todayString();
  const limit = dateOffset(7);

  if (task.date < today) return "overdue";
  if (task.date === today) return "today";
  if (task.date <= limit) return "week";

  return "later";
}

function statusLabel(status) {
  const labels = {
    overdue: "Vencida",
    today: "Hoy",
    week: "Próximamente",
    later: "Más adelante",
    done: "Completada"
  };
  return labels[status];
}

function dateLabel(date) {
  const d = new Date(date + "T12:00:00");
  return d.toLocaleDateString("es-ES", {
    day: "numeric",
    month: "short"
  });
}

/* Keep shared editors outside hidden navigation sections. */
for(const id of ["taskFormDialog","shoppingFormDialog"]){
 const dialog=document.getElementById(id);
 if(dialog)document.getElementById("appContent").append(dialog);
}
/* NAVEGACION */

const sdScrollPositions=new Map();
window.addEventListener('sd-context',()=>sdScrollPositions.clear());
function showSection(section, motionOffset) {
  const previous=document.querySelector('.view.active')?.id;
  const nextView=document.getElementById(section);
  const order=['inicio','tareas','casa','compra','deseos','calendario'];
  if(previous===section){window.dispatchEvent(new CustomEvent("sd-section",{detail:section}));return;}
  if(previous)sdScrollPositions.set(previous,window.scrollY);
  document.querySelectorAll(".view").forEach(view => {
    view.classList.toggle("active", view.id === section);
  });

  document.querySelectorAll(".nav-item").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.section === section
    );
  });

  window.scrollTo({ top: sdScrollPositions.get(section)||0, behavior: "instant" });
  document.querySelectorAll(".nav-item").forEach(b=>{if(b.dataset.section===section)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});
  window.dispatchEvent(new CustomEvent("sd-section",{detail:section}));
  if(previous&&document.documentElement.dataset.sdInterface!=="aurora"&&nextView?.animate&&!matchMedia("(prefers-reduced-motion: reduce)").matches){nextView.getAnimations().forEach(a=>a.cancel());const direction=order.indexOf(section)>order.indexOf(previous)?1:-1;nextView.animate([{opacity:.86,transform:`translate3d(${motionOffset??direction*24}px,0,0)`},{opacity:1,transform:"translate3d(0,0,0)"}],{duration:280,easing:"cubic-bezier(.22,1,.36,1)"});}

}

document.querySelectorAll("[data-section]").forEach(button => {
  button.addEventListener("click", () => {
    showSection(button.dataset.section);
  });
});

document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => {
    showSection(button.dataset.go);
    if(button.classList.contains("light-button") && button.dataset.go==="tareas"){setTaskOwner("Yo");}
  });
});

/* TAREAS */

function taskHTML(task) {
  const status = taskStatus(task);

  return `
    <div class="task-swipe" data-task-row="${task.id}"><div class="task-item ${task.done ? "is-done" : ""}">
      <button class="check-button task-check-circle"
        data-toggle-task="${task.id}"
        aria-label="${task.done ? "Reabrir tarea" : "Completar tarea"}" aria-pressed="${task.done}">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4 4 10-10"/></svg>
      </button>

      <button type="button" class="task-information task-open" data-edit-task="${task.id}" aria-label="Editar ${escapeHTML(task.title)}">
        <strong>${escapeHTML(task.title)}</strong>
        <small>${escapeHTML(task.owner)} · ${dateLabel(task.date)}
          · ${escapeHTML(task.repeat)}${task.category?" · "+escapeHTML(task.category):""}</small>
        ${task.eventTitle?`<small class="task-event-origin">Calendario · ${escapeHTML(task.eventTitle)}</small>`:""}${task.tripTitle?`<small class="task-event-origin">Viaje: ${escapeHTML(task.tripTitle)}</small>`:""}
      </button>

      <span class="status ${status}">
        ${statusLabel(status)}
      </span>

      
    </div><button type="button" class="task-swipe-delete" data-delete-task="${task.id}" aria-label="Eliminar tarea" hidden>Eliminar</button></div>
  `;
}

function taskPeriod(t){return t.date<todayString()?"overdue":t.date===todayString()?"today":t.date<=dateOffset(7)?"week":"later"}
let editingTask=null;
function prepareTask(t=null){editingTask=t?.id||null;const f=document.getElementById("taskForm");f.reset();document.getElementById("taskFormHeading").textContent=t?"Editar tarea":"Crear tarea";f.querySelector("[type=submit]").textContent=t?"Guardar cambios":"Crear tarea";document.getElementById("taskTitle").value=t?.title||"";document.getElementById("taskDate").value=t?.date||todayString();document.getElementById("taskRepeat").value=t?.repeat||"Ninguna";const owner=document.getElementById("taskOwner");owner.value=t?.assignedId||"Ambos";document.getElementById("taskCategory").value=t?.category||"";document.getElementById("taskEditorDelete").hidden=!t;const origin=document.getElementById("taskCalendarOrigin");origin.hidden=!t?.eventId;origin.textContent=t?.eventId?"Ir al evento del calendario: "+(t.eventTitle||"Ver evento"):"";origin.dataset.eventId=t?.eventId||"";document.getElementById("taskCalendarError").hidden=true;renderTaskChoices();}
const taskCategories=["Hogar","Papeleo","Coche","Salud","Personal","Planes","Trabajo"];
function renderTaskChoices(){const owner=document.getElementById("taskOwner"),category=document.getElementById("taskCategory");for(const [id,items,field] of [["taskOwnerChoices",Array.from(owner.options).map(o=>[o.value,o.text]),owner],["taskCategoryChoices",taskCategories.map(x=>[x,x]),category]]){const el=document.getElementById(id);el.replaceChildren();for(const [value,label] of items){const b=document.createElement("button");b.type="button";b.textContent=label;b.setAttribute("aria-pressed",String(field.value===value));b.onclick=()=>{field.value=field===category&&field.value===value?"":value;renderTaskChoices()};el.append(b)}}}
document.getElementById("taskCalendarOrigin").onclick=async()=>{const b=document.getElementById("taskCalendarOrigin"),err=document.getElementById("taskCalendarError");b.disabled=true;err.hidden=true;try{await window.sdOpenCalendarEvent(b.dataset.eventId)}catch(e){err.textContent=e.message;err.hidden=false}finally{b.disabled=false}};
document.getElementById("taskEditorDelete").onclick=async()=>{const id=editingTask;if(!id||!confirm("¿Borrar esta tarea definitivamente para ambos?"))return;if(await sdWrite("sd_tasks","delete",{},id)){document.getElementById("taskFormDialog").close();editingTask=null}};
function renderTasks() {
 const list=document.getElementById("tasksList");
 const filtered=tasks.filter(t=>activeOwner==="all"||t.owner===activeOwner);
 const groups=[["overdue","Vencidas"],["today","Hoy"],["week","Próximos 7 días"],["later","Más adelante"]];
 list.innerHTML=groups.map(([kind,label])=>{
 const items=filtered.filter(t=>!t.done&&taskPeriod(t)===kind).sort((a,b)=>a.date.localeCompare(b.date));
 return items.length?'<section class="task-period"><h4 class="task-period-title '+kind+'">'+label+'</h4>'+items.map(taskHTML).join("")+'</section>':"";
 }).join("")+(filtered.some(t=>t.done)?'<details class="v51-completed"><summary>Completadas · '+filtered.filter(t=>t.done).length+'</summary>'+filtered.filter(t=>t.done).map(taskHTML).join("")+"</details>":"");

 if(!filtered.length)list.innerHTML='<div class="empty-state"><strong>No hay tareas</strong><p>No hay tareas para esta selección.</p></div>';
 renderHome();
}



document.getElementById("taskForm").addEventListener("submit", async event => {
 event.preventDefault();
 const title = document.getElementById("taskTitle").value.trim();
 const due_date = document.getElementById("taskDate").value;
 const repeat_rule = repeatCodes[document.getElementById("taskRepeat").value];
 if (!title || !due_date) return;
 if(await sdWrite("sd_tasks",editingTask?"update":"insert",{title,due_date,repeat_rule,category:document.getElementById("taskCategory").value||"General",...assignment("taskOwner")},editingTask)){
 event.target.reset(); document.getElementById("taskDate").value=todayString(); document.getElementById("taskFormDialog").close();
 }
});
/* COMPRA */

const groceryRules=[["Fruta y verdura","manzana|platano|banana|pera|naranja|mandarina|limon|tomate|patata|cebolla|ajo|lechuga|zanahoria|calabacin|pimiento|brocoli|coliflor|aguacate|fresa|uva|pepino|espinaca|champiñon"],["Carne y pescado","pollo|pavo|ternera|cerdo|lomo|carne|salmon|merluza|atun|bacalao|sardina|gamba|jamon|chorizo|hamburguesa"],["Lácteos y huevos","leche|yogur|queso|huevo|kefir|mantequilla|nata"],["Panadería y cereales","pan|tostada|avena|muesli|cereal|harina|galleta"],["Despensa","arroz|pasta|macarron|espagueti|lenteja|garbanzo|alubia|aceite|sal|azucar|cafe|te|conserva|vinagre|especia"],["Congelados","congelado|helado"],["Bebidas","agua|zumo|refresco|cerveza|vino"],["Limpieza y hogar","detergente|lejia|lavavajillas|suavizante|papel|bayeta|estropajo|bolsa|limpiador"],["Higiene personal","champu|gel|dentifrico|desodorante|jabon|compresa"]];
function groceryCategory(name){const n=String(name||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();if(/\b(congelad[oa]s?|helados?)\b/.test(n))return "Congelados";for(const [cat,words] of groceryRules){if(words.split("|").some(w=>new RegExp("(^|[^a-z])"+w+"(?:s|es)?([^a-z]|$)").test(n)))return cat}return "Otros"}
function renderShopping() {
  const list = document.getElementById("shoppingList");
  const pending = shopping.filter(item => !item.done);
  const completed = shopping.filter(item => item.done);

  document.getElementById("shoppingTotal").textContent =
    pending.length + " pendientes";

  const items = [...pending, ...completed];
  document.getElementById("shoppingProgressText").textContent=completed.length+" de "+items.length+" comprados";
  const progress=document.getElementById("shoppingProgress");progress.max=items.length||1;progress.value=completed.length;

  if (items.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <span></span>
        <strong>¡Lista vacía!</strong>
        <p>Añade lo que necesitéis comprar.</p>
      </div>
    `;
    return;
  }

  list.innerHTML = [...groceryRules.map(x=>x[0]),"Otros"].map(cat=>{const group=items.filter(item=>groceryCategory(item.name)===cat);return group.length?'<section class="v50-grocery-group"><h4 class="grocery-heading">'+escapeHTML(cat)+'</h4>'+group.map(item => `
    <div class="task-swipe shopping-swipe"><div class="task-item ${item.done ? "is-done" : ""}">
      <button class="check-button task-check-circle"
        data-toggle-item="${item.id}"
        aria-label="${item.done ? "Volver a pendientes" : "Marcar comprado"}" aria-pressed="${item.done}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4 4 10-10"/></svg>
      </button>

      <button type="button" class="task-information task-open" data-edit-item="${item.id}">
        <strong>${escapeHTML(item.name)}</strong>
        <small>${escapeHTML(item.quantity)} · ${escapeHTML(item.owner)}</small>
      </button>

      <span class="status ${item.done ? "done" : "today"}">
        ${item.done ? "Comprado" : "Pendiente"}
      </span>

      </div><button type="button" class="task-swipe-delete" data-delete-item="${item.id}" aria-label="Eliminar producto" hidden>Eliminar</button></div>
  `).join("")+"</section>":""}).join("");
}

function previewGrocery(){const n=document.getElementById("productName").value;document.getElementById("groceryPreview").textContent=n.trim()?"Categoría automática: "+groceryCategory(n):""}document.getElementById("productName").addEventListener("input",previewGrocery);
let editingItem=null;
function prepareShopping(item=null){editingItem=item?.id||null;const f=document.getElementById("shoppingForm");f.reset();document.getElementById("shoppingFormHeading").textContent=item?"Editar producto":"Añadir producto";f.querySelector("[type=submit]").textContent=item?"Guardar cambios":"Añadir producto";document.getElementById("productName").value=item?.name||"";document.getElementById("productQuantity").value=item?.quantity||"";document.getElementById("productOwner").value=item?.assignedId||"Ambos";previewGrocery();}
document.getElementById("shoppingForm").addEventListener("submit", async event => {
 event.preventDefault();
 const name=document.getElementById("productName").value.trim();
 const quantity=document.getElementById("productQuantity").value.trim()||"1 unidad";
 if(name && await sdWrite("sd_shopping_items",editingItem?"update":"insert",{name,quantity,...assignment("productOwner")},editingItem)){event.target.reset();document.getElementById("shoppingFormDialog").close();}
});
document.querySelectorAll("[data-open-entry]").forEach(b=>b.onclick=()=>{if(b.dataset.openEntry==="taskForm")prepareTask();else if(b.dataset.openEntry==="shoppingForm")prepareShopping();const d=document.getElementById(b.dataset.openEntry+"Dialog");d.querySelector(".entry-error").textContent="";d.showModal()});
document.querySelectorAll("[data-close-entry]").forEach(b=>b.onclick=()=>document.getElementById(b.dataset.closeEntry+"Dialog").close());
document.querySelectorAll(".entry-dialog form").forEach(f=>f.addEventListener("submit",()=>{const d=f.closest("dialog");d.querySelector(".entry-error").textContent="";setTimeout(()=>{if(d.open && document.getElementById("sdStatus").textContent)d.querySelector(".entry-error").textContent=document.getElementById("sdStatus").textContent},1000)}));
/* CLICS EN LISTADOS */

document.addEventListener("click", async event => {
 const product=event.target.closest("[data-edit-item]");if(product){if(Date.now()<ignoreTaskTapUntil)return;const item=shopping.find(x=>x.id===product.dataset.editItem);if(item){prepareShopping(item);const d=document.getElementById("shoppingFormDialog");d.querySelector(".entry-error").textContent="";d.showModal()}return;}
 const edit=event.target.closest("[data-edit-task]");if(edit){if(Date.now()<ignoreTaskTapUntil)return;const t=tasks.find(x=>x.id===edit.dataset.editTask);if(t){prepareTask(t);document.getElementById("taskFormDialog").querySelector(".entry-error").textContent="";document.getElementById("taskFormDialog").showModal()}return;}
 for(const [attr,table,rows,del] of [["toggle-task","sd_tasks",tasks,false],["toggle-item","sd_shopping_items",shopping,false],["delete-task","sd_tasks",tasks,true],["delete-item","sd_shopping_items",shopping,true]]){
 const b=event.target.closest("[data-"+attr+"]"); if(!b) continue;
 const id=b.getAttribute("data-"+attr), row=rows.find(x=>x.id===id);
 if(!row) return;
 if(!del && Date.now()<ignoreTaskTapUntil)return;
 if(del && !confirm("¿Eliminar este elemento para ambos?")) return;
 if(del)document.querySelectorAll(".swipe-open").forEach(closeSwipe);await sdWrite(table,del?"delete":"update",{is_done:!row.done},id); return;
 }
});
/* Horizontal row swipe, separate from tab navigation */
let swipe=null,ignoreTaskTapUntil=0;
function closeSwipe(row){row.classList.remove("swipe-open");const b=row.querySelector(".task-swipe-delete");if(b)b.hidden=true}
function resetSwipe(){if(swipe){const item=swipe.row.querySelector(".task-item");if(item){item.style.removeProperty("transform");item.style.removeProperty("transition")}if(!swipe.row.classList.contains("swipe-open"))closeSwipe(swipe.row)}swipe=null}
document.addEventListener("touchstart",e=>{resetSwipe();const row=e.target.closest(".task-swipe");if(!row||e.target.closest(".task-swipe-delete")||e.touches.length!==1)return;const t=e.touches[0];swipe={row,x:t.clientX,y:t.clientY,open:row.classList.contains("swipe-open"),locked:false};},{passive:true});
document.addEventListener("touchmove",e=>{if(!swipe)return;const t=e.touches[0];if(e.touches.length!==1||!swipe.row.isConnected){resetSwipe();return}const dx=t.clientX-swipe.x,dy=t.clientY-swipe.y;if(!swipe.locked){if(Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)){resetSwipe();return}if(Math.abs(dx)<12||Math.abs(dx)<Math.abs(dy)*1.5)return;swipe.locked=true;document.querySelectorAll(".swipe-open").forEach(r=>{if(r!==swipe.row)closeSwipe(r)})}if(e.cancelable)e.preventDefault();const item=swipe.row.querySelector(".task-item"),b=swipe.row.querySelector(".task-swipe-delete");if(!item||!b)return;b.hidden=false;item.style.transition="none";item.style.transform="translateX("+Math.max(-88,Math.min(0,(swipe.open?-88:0)+dx))+"px)";},{passive:false});
document.addEventListener("touchend",e=>{if(!swipe)return;const {row,x,locked,open}=swipe;const dx=(e.changedTouches[0]?.clientX??x)-x;if(locked){ignoreTaskTapUntil=Date.now()+450;const b=row.querySelector(".task-swipe-delete");if(b&&((dx<-35)||(open&&dx<35))){row.classList.add("swipe-open");b.hidden=false}else closeSwipe(row)}resetSwipe()},{passive:true});
document.addEventListener("touchcancel",resetSwipe,{passive:true});
document.addEventListener("keydown",e=>{const row=e.target.closest(".task-swipe"),b=row?.querySelector(".task-swipe-delete");if(!b)return;if(e.key==="ArrowLeft"){e.preventDefault();document.querySelectorAll(".swipe-open").forEach(closeSwipe);b.hidden=false;row.classList.add("swipe-open");b.focus()}else if(e.key==="ArrowRight"||e.key==="Escape"){closeSwipe(row);row.querySelector(".task-open")?.focus()}});
document.addEventListener("click",e=>{if(!e.target.closest(".task-swipe"))document.querySelectorAll(".swipe-open").forEach(closeSwipe)});
/* DASHBOARD */

function renderHome() {
  const overdue = tasks.filter(task => taskStatus(task) === "overdue");
  const today = tasks.filter(task => taskStatus(task) === "today");
  const pendingShopping = shopping.filter(item => !item.done);
  const completed = tasks.filter(task => task.done);

  document.getElementById("overdueCount").textContent = overdue.length;
  document.getElementById("todayCount").textContent = today.length;
  document.getElementById("shoppingCount").textContent = pendingShopping.length;
  document.getElementById("completedCount").textContent = completed.length;

  const preview = document.getElementById("homeTasks");

  const sortByDate = (a,b) => a.date.localeCompare(b.date);
  const upcoming = tasks.filter(task => !task.done && task.date > todayString() && task.date <= dateOffset(3));
  const groups = [
    ["Vencidas", "overdue", tasks.filter(t=>taskPeriod(t)==="overdue")],
    ["Hoy", "today", tasks.filter(t=>taskPeriod(t)==="today")],
    ["Próximos 3 días", "upcoming", tasks.filter(t=>t.date>todayString()&&t.date<=dateOffset(3))]
  ];
  preview.innerHTML = groups.filter(([, , items]) => items.length).map(([label, kind, items]) =>
    '<div class="home-task-group"><h4 class="home-task-heading '+kind+'">'+label+' <span>'+items.length+'</span></h4>'+items.slice().sort(sortByDate).map(taskHTML).join("")+'</div>'
  ).join("") || '<div class="empty-state"><strong>No tenéis tareas vencidas ni previstas para hoy o los próximos 3 días.</strong></div>';
}

function renderAll() {
  renderTasks();
  renderShopping();
  renderHome();
}

/* FECHA Y ARRANQUE */

const now = new Date();

document.getElementById("currentDate").textContent =
  now.toLocaleDateString("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long"
  });

document.getElementById("taskDate").value = todayString();

renderAll();

