(()=>{
const selector='dialog.entry-dialog,dialog#calDialog';
const snapshots=new WeakMap();
function snapshot(d){return Array.from(d.querySelectorAll('input,select,textarea')).map(x=>[x.value,x.checked,x.files?.length||0]).concat(Array.from(d.querySelectorAll('[aria-pressed]')).map(x=>x.getAttribute('aria-pressed'))).map(x=>JSON.stringify(x)).join('|')}
function prepare(d){if(!d.matches(selector)||!d.open||d.querySelector('.sheet-grip'))return;const grip=document.createElement('button');grip.type='button';grip.className='sheet-grip';grip.setAttribute('aria-label','Cerrar ventana');d.prepend(grip);snapshots.set(d,snapshot(d));let start=null,dy=0;
function dismiss(){if(!d.open||d.querySelector('button[type=submit]:disabled,.primary-button:disabled'))return;if(snapshot(d)!==snapshots.get(d)&&!confirm('¿Descartar los cambios sin guardar?'))return;d.dispatchEvent(new Event('cancel',{cancelable:true}));if(d.open)d.close()}
grip.addEventListener('click',()=>{if(!grip.dataset.dragged)dismiss()});
grip.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;start={x:e.clientX,y:e.clientY,id:e.pointerId};dy=0;delete grip.dataset.dragged;grip.setPointerCapture(e.pointerId);d.classList.add('sheet-dragging')});
grip.addEventListener('pointermove',e=>{if(!start||e.pointerId!==start.id)return;dy=Math.max(0,e.clientY-start.y);if(dy>8)grip.dataset.dragged='1';d.style.transform='translateY('+dy+'px)'});
function finish(e,cancelled){if(!start||e.pointerId!==start.id)return;const close=!cancelled&&dy>=85&&dy>Math.abs(e.clientX-start.x)*1.3;start=null;d.classList.remove('sheet-dragging');d.style.removeProperty('transform');if(close)dismiss();setTimeout(()=>delete grip.dataset.dragged,350)}
grip.addEventListener('pointerup',e=>finish(e,false));grip.addEventListener('pointercancel',e=>finish(e,true));d.addEventListener('close',()=>{grip.remove();d.style.removeProperty('transform');d.classList.remove('sheet-dragging')},{once:true})}
const observer=new MutationObserver(()=>document.querySelectorAll(selector).forEach(prepare));observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open']});document.querySelectorAll(selector).forEach(prepare);
})();