(()=>{
const order=["inicio","tareas","casa","compra","deseos","calendario"];
let gesture=null;
const blocked='dialog,input,textarea,select,button,a,[contenteditable],.task-swipe,.cal-grid,.cal-controls,.sheet-grip,[data-no-tab-swipe]';
function modal(){return !!document.querySelector('dialog[open]')}
document.addEventListener('touchstart',e=>{
 gesture=null;
 if(e.touches.length!==1||modal()||!e.target.closest('#appContent .view.active')||e.target.closest(blocked))return;
 const t=e.touches[0];if(t.clientX<24||t.clientX>window.innerWidth-24)return;
 for(let el=e.target;el&&el!==document.body;el=el.parentElement){if(el.scrollWidth>el.clientWidth+4&&/auto|scroll/.test(getComputedStyle(el).overflowX))return}
 gesture={x:t.clientX,y:t.clientY,id:t.identifier,section:document.querySelector('.view.active')?.id};
},{passive:true});
document.addEventListener('touchmove',e=>{if(!gesture)return;if(e.touches.length!==1){gesture=null;return}const t=e.touches[0];if(Math.abs(t.clientY-gesture.y)>24&&Math.abs(t.clientY-gesture.y)>Math.abs(t.clientX-gesture.x))gesture=null},{passive:true});
document.addEventListener('touchcancel',()=>gesture=null,{passive:true});
document.addEventListener('touchend',e=>{
 const g=gesture;gesture=null;if(!g||modal()||document.querySelector('.view.active')?.id!==g.section)return;
 const t=Array.from(e.changedTouches).find(t=>t.identifier===g.id);if(!t)return;
 const dx=t.clientX-g.x,dy=t.clientY-g.y;if(Math.abs(dx)<70||Math.abs(dx)<Math.abs(dy)*1.6)return;
 const i=order.indexOf(g.section),next=order[i+(dx<0?1:-1)];if(i<0||!next)return;
 showSection(next);
 const view=document.getElementById(next);if(view&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&view.animate)view.animate([{opacity:.65,transform:'translateX('+(dx<0?18:-18)+'px)'},{opacity:1,transform:'translateX(0)'}],{duration:180,easing:'ease-out'});
},{passive:true});
})();