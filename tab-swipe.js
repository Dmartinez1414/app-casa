(()=>{
const order=["inicio","tareas","casa","compra","deseos","calendario"];
let gesture=null, animation=null;
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function reset(g,animate=true){if(!g?.view)return;const v=g.view;v.style.removeProperty('transform');v.style.removeProperty('will-change');if(animate&&g.offset&&!reduced()&&v.animate)animation=v.animate([{transform:'translateX('+g.offset+'px)'},{transform:'translateX(0)'}],{duration:220,easing:'cubic-bezier(.2,.8,.2,1)'})}
const blocked='dialog,input,textarea,select,button,a,[contenteditable],.task-swipe,.cal-grid,.cal-controls,.sheet-grip,[data-no-tab-swipe]';
function modal(){return !!document.querySelector('dialog[open]')}
document.addEventListener('touchstart',e=>{
 reset(gesture,false);gesture=null;animation?.cancel();
 if(e.touches.length!==1||modal()||!e.target.closest('#appContent .view.active')||e.target.closest(blocked))return;
 const t=e.touches[0];if(t.clientX<24||t.clientX>window.innerWidth-24)return;
 for(let el=e.target;el&&el!==document.body;el=el.parentElement){if(el.scrollWidth>el.clientWidth+4&&/auto|scroll/.test(getComputedStyle(el).overflowX))return}
 gesture={x:t.clientX,y:t.clientY,id:t.identifier,section:document.querySelector('.view.active')?.id,view:document.querySelector('.view.active'),offset:0,locked:false,time:performance.now()};
},{passive:true});
document.addEventListener('touchmove',e=>{if(!gesture)return;if(e.touches.length!==1||modal()){reset(gesture);gesture=null;return}const t=e.touches[0],g=gesture,dx=t.clientX-g.x,dy=t.clientY-g.y;if(!g.locked){if(Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)){gesture=null;return}if(Math.abs(dx)<12||Math.abs(dx)<Math.abs(dy)*1.5)return;g.locked=true}if(e.cancelable)e.preventDefault();const next=order[order.indexOf(g.section)+(dx<0?1:-1)];g.offset=reduced()?0:Math.sign(dx)*Math.min(Math.abs(dx)*(next?0.55:0.18),window.innerWidth*.45);g.view.style.willChange='transform';g.view.style.transform='translateX('+g.offset+'px)'},{passive:false});
document.addEventListener('touchcancel',()=>{reset(gesture);gesture=null},{passive:true});
document.addEventListener('touchend',e=>{
 const g=gesture;gesture=null;if(!g)return;if(modal()||document.querySelector('.view.active')?.id!==g.section){reset(g,false);return;}
 const t=Array.from(e.changedTouches).find(t=>t.identifier===g.id);if(!t){reset(g);return;}
 const dx=t.clientX-g.x,dy=t.clientY-g.y;if(!g.locked||Math.abs(dx)<(performance.now()-g.time<260?45:70)||Math.abs(dx)<Math.abs(dy)*1.6){reset(g);return;}
 const i=order.indexOf(g.section),next=order[i+(dx<0?1:-1)];if(i<0||!next){reset(g);return;}
 reset(g,false);showSection(next);
 const view=document.getElementById(next);if(view&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&view.animate)animation=view.animate([{opacity:.85,transform:'translateX('+(dx<0?1:-1)*Math.min(window.innerWidth*.22,80)+'px)'},{opacity:1,transform:'translateX(0)'}],{duration:260,easing:'cubic-bezier(.22,.75,.25,1)'});
},{passive:true});
})();