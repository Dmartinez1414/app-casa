/* V58.1 — visual viewport and focused-field visibility. */
(()=>{
 const root=document.documentElement,app=document.getElementById("appContent"),vv=window.visualViewport;
 if(!app)return;
 const mobile=()=>matchMedia("(max-width:700px)").matches;
 const set=(name,value)=>root.style.setProperty(name,Math.round(value)+"px");
 let pending=false,follow=0,previousHeight=0,previousTop=0,previousField=null;
 const editable=e=>e?.matches("textarea,input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=file]):not([readonly]),[contenteditable=true]");
 function reveal(d,field){
   if(!d.open||document.activeElement!==field)return;
   const box=d.getBoundingClientRect(),rect=field.getBoundingClientRect();
   const top=Math.max(box.top,vv?.offsetTop||0)+12,bottom=Math.min(box.bottom,(vv?.offsetTop||0)+(vv?.height||innerHeight))-16;
   if(rect.bottom>bottom)d.scrollTop+=rect.bottom-bottom;
   else if(rect.top<top)d.scrollTop-=top-rect.top;
 }
 function sync(){
   pending=false;
   const height=vv?.height||innerHeight,top=Math.max(0,vv?.offsetTop||0);
   const layout=Math.max(innerHeight,document.documentElement.clientHeight);
   const active=document.activeElement,field=editable(active)?active:null,d=field?.closest("dialog[open]");
   const keyboard=mobile()&&!!field&&Math.abs((vv?.scale||1)-1)<.05&&(layout-height>100);
   set("--sd-visible-height",height);set("--sd-vv-height",height);
   set("--sd-vv-inset",keyboard?Math.max(0,layout-top-height):0);
   root.classList.toggle("sd-vv-keyboard",keyboard);app.classList.toggle("sd-keyboard-open",keyboard);
   const dock=app.querySelector(".mobile-nav"),box=dock?.getBoundingClientRect();
   if(mobile()&&box?.height)set("--sd-fab-bottom",Math.max(12,layout-box.top+12));
   if(keyboard&&d&&(height!==previousHeight||top!==previousTop||field!==previousField)){
     reveal(d,field);clearTimeout(follow);follow=setTimeout(()=>reveal(d,field),180);
   }
   previousHeight=height;previousTop=top;previousField=field;
 }
 function schedule(){if(!pending){pending=true;requestAnimationFrame(sync)}}
 vv?.addEventListener("resize",schedule);vv?.addEventListener("scroll",schedule);
 window.addEventListener("resize",schedule);window.addEventListener("orientationchange",schedule);
 for(const event of ["focusin","focusout","close"])document.addEventListener(event,schedule,true);
 window.addEventListener("sd-section",schedule);window.addEventListener("sd-context",schedule);
 if(window.ResizeObserver){const dock=app.querySelector(".mobile-nav");if(dock)new ResizeObserver(schedule).observe(dock)}
 schedule();
})();
