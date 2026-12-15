(()=>{const app=document.getElementById("appContent"),viewport=window.visualViewport;if(!app||!viewport)return;
let queued=false;
function sync(){queued=false;const active=document.activeElement;const editing=!!active?.matches("textarea,input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]),[contenteditable=true]");const keyboard=editing&&viewport.scale===1&&window.innerHeight-viewport.height>120;app.classList.toggle("sd-keyboard-open",keyboard);document.documentElement.style.setProperty("--sd-visible-height",Math.round(viewport.height)+"px");}
function schedule(){if(!queued){queued=true;requestAnimationFrame(sync)}}
viewport.addEventListener("resize",schedule);window.addEventListener("resize",schedule);document.addEventListener("focusin",schedule);document.addEventListener("focusout",schedule);window.addEventListener("sd-context",schedule);schedule();
})();