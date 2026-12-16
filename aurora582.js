(()=>{
 const root=document.documentElement,$=id=>document.getElementById(id),app=$('appContent'),banner=$('auroraBanner')
 const host=!!window.omniaHost,biometric=app.querySelector(':scope > button.primary-button')
 const back=document.createElement('a')
 back.href=host?'/#hoy':'https://omnia-aurora-dm-581.orangecrown15.chatgpt.site/#hoy'
 back.textContent='‹ OMNIA';back.className='omniaBack'
 app.querySelector('.topbar').prepend(back)
 const sky=$('auroraSky'),height=$('auroraHeight'),sync=$('auroraSync'),media=matchMedia('(prefers-color-scheme: dark)')
 let remote=null,ctx=null,seq=0
 function key(){return 'aurora582:'+ctx.user}
 function reset(){
 sky.selectedIndex=height.selectedIndex=0;sync.checked=host;remote=null
 }
 function load(){
 ctx=sdContext;reset()
 try{if(ctx){const x=JSON.parse(localStorage.getItem(key()));if(x){sky.value=x.sky;height.value=x.height;sync.checked=!!x.sync}}}catch{}
 paint();pull()
 }
 function save(){
 if(ctx)try{localStorage.setItem(key(),JSON.stringify({sky:sky.value,height:height.value,sync:sync.checked}))}catch{$('sdThemeStatus').textContent='Cambio temporal en este dispositivo.'}
 paint();pull()
 }
 async function pull(){
 const id=++seq
 if(!ctx||!sync.checked||root.dataset.sdInterface!=='aurora')return
 const {data,error}=await ctx.sb.from('omnia_profiles').select('sky:prefs->>sky,mode:prefs->>mode,palette:prefs->>palette,name:prefs->>name').eq('user_id',ctx.user).maybeSingle()
 if(id!==seq||ctx!==sdContext)return
 remote=error?null:data
 $('auroraState').textContent=remote?'Preferencias de OMNIA aplicadas. Desmarca la casilla para elegir colores, modo y paisaje aquí.':'Sin perfil disponible. Se usa la apariencia local.'
 paint()
 }
 function paint(){
 const active=root.dataset.sdInterface==='aurora',r=active&&sync.checked?remote:null
 if(biometric){
  if(active&&biometric.parentNode===app)$('sdThemeDialog').append(biometric)
  if(!active&&biometric.parentNode!==app)app.prepend(biometric)
 }
 $('auroraOptions').hidden=!active
 $('sdPopColor').closest('label').hidden=root.dataset.sdInterface!=='pop'
 back.hidden=!host&&!active
 sky.disabled=!!r
 for(const field of [sky,$('sdPalette'),$('sdMode')])field.closest('label').hidden=!!r
 $('sdPalette').disabled=$('sdMode').disabled=!!r
 $('auroraState').hidden=!sync.checked
 const mode=r?.mode||$('sdMode').value
 root.dataset.sdMode=mode==='Sistema'||mode==='system'?(media.matches?'dark':'light'):mode==='Oscuro'||mode==='dark'?'dark':'light'
 root.dataset.auroraColor=r?.palette||''
 root.dataset.sdPalette=r?'original':$('sdPalette').value
 const now=new Date(),h=now.getHours(),night=h<6||h>=21
 root.dataset.auroraSky=({'Día':'morning','Atardecer':'sunset','Noche':'night'})[r?.sky||sky.value]||(night?'night':h<16?'morning':'sunset')
 const section=app.dataset.section||'inicio'
 banner.hidden=!active||height.value==='Oculta'
 root.dataset.auroraSize=height.value
 const title={inicio:(night?'Buenas noches':h<14?'Buenos días':'Buenas tardes')+', '+(r?.name||document.querySelector('[data-owner="Yo"]')?.textContent.trim()||'equipo'),tareas:'Nuestras tareas',compra:'La compra',casa:'Nuestra casa',deseos:'Deseos y viajes',calendario:'Agenda'}
 banner.firstElementChild.textContent=title[section]||'SinDramas'
 banner.lastElementChild.textContent=section==='inicio'?now.toLocaleDateString('es',{weekday:'long',day:'numeric',month:'long'}):''
 }
 for(const el of [sky,height,sync])el.onchange=save
 window.addEventListener('sd-style',()=>{paint();pull()})
 window.addEventListener('sd-reset-aurora',()=>{reset();sync.checked=false;save()})
 window.addEventListener('sd-context',load)
 window.addEventListener('pageshow',e=>{if(e.persisted&&host)location.reload()})
 window.addEventListener('sd-section',paint)
 media.addEventListener('change',paint)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){paint();pull()}})
 setInterval(()=>{if(ctx&&!document.hidden)paint()},60000)
 function ready(){
 if(!sdContext||app.hidden)return
 paint()
 if(!host)return
 const dest=location.hash.slice(1)
 const section=({task:'tareas',item:'compra',tareas:'tareas',compra:'compra',calendario:'calendario',deseos:'deseos'})[dest]
 if(!section)return
 history.replaceState(null,'',location.pathname)
 showSection(section)
 if(dest==='task'||dest==='item')$(section).querySelector('.entry-fab').click()
 }
 new MutationObserver(ready).observe(app,{attributes:true,attributeFilter:['hidden']})
 load();ready()
})()
