from pathlib import Path
import hashlib,re,json
d=Path(__file__).parent
raw=(d.parent/'build336-verification/REC-FINISH-FIX-336/gps-integration-local.html').read_bytes()
assert hashlib.sha256(raw).hexdigest()=='0217ce0383e0aee03619111c6f072cc4ce7938ad50eeb06d87419eba583ebf90'
s=raw.decode();changes=[]
def rep(a,b,label):
 global s
 assert s.count(a)==1,(label,s.count(a))
 s=s.replace(a,b,1);changes.append(label)
i=s.index('</style>',s.index('/* GPS-TRACK-RECORDING-A:'))
s=s[:i]+(d/'hud.css').read_text()+'\n'+s[i:];changes.append('scoped theme and responsive HUD CSS')
rep('  <button id="gisMobileToolbarToggle" class="gis-mobile-toolbar-toggle"',(d/'hud.html').read_text()+'\n  <button id="gisMobileToolbarToggle" class="gis-mobile-toolbar-toggle"','HUD in original header')
rep('const APP_BUILD_ID = "GPS-TRACK-RECORDING-A-FIX5";','const APP_BUILD_ID = "GPS-TRACK-RECORDING-A-FIX5-HUD-LOCAL";','local experiment marker, no release number')
rep('const APP_BUILD_DETAIL = "REC: finalizzazione sempre accessibile dopo Stop.";','const APP_BUILD_DETAIL = "Prova locale HUD REC, timer e tema condiviso.";','local detail')
rep('   autoCenter:["Autocentro","Auto-center","Recentrage auto"],','''   hudSpeed:["Velocità","Speed","Vitesse"],
   hudTime:["Tempo REC","REC time","Temps REC"],
   hudTimeHint:["Tempo dall’avvio in questa pagina, pause incluse; non ricostruito dopo ricaricamento","Time since start on this page, pauses included; not reconstructed after reload","Temps depuis le démarrage sur cette page, pauses incluses"],
   hudTimeField:["Tempo campioni / Tempo REC mobile","Sample time / mobile REC time","Temps échantillons / temps REC mobile"],
   hudAltitude:["Quota GPS","GPS altitude","Altitude GPS"],
   hudAccuracy:["Precisione","Accuracy","Précision"],
   hudAuto:["Auto","Auto","Auto"],
   hudReturn:["Torna mappa","Back to map","Retour carte"],
   hudFinish:["Finalizza","Finish","Finaliser"],
   autoCenter:["Autocentro","Auto-center","Recentrage auto"],''','HUD localization')
rep('lastFollow=0,centerPending=false,followSuspended=false,statusKey=','lastFollow=0,centerPending=false,followSuspended=false,hudActive=false,hudFrame=0,hudHeight=0,hudReflow=false,recClock=null,statusKey=','session-only view and clock')
rep('     if(cell)cell.hidden=!fields.includes(key);','''     if(cell)cell.hidden=!fields.includes(key);
     const hc=document.querySelector('#gpsMobileHud [data-hud-field="'+key+'"]');if(hc)hc.hidden=!fields.includes(key);''','reuse existing field preference whitelist')
rep('''     if(cell)cell.hidden=!fields.includes(key);
     const hc=document.querySelector('#gpsMobileHud [data-hud-field="'+key+'"]');if(hc)hc.hidden=!fields.includes(key);
   }
 }
 function applyDock()''','''     if(cell)cell.hidden=!fields.includes(key);
     const hc=document.querySelector('#gpsMobileHud [data-hud-field="'+key+'"]');if(hc)hc.hidden=!fields.includes(key);
   }
   $("gpsHudMetrics").hidden=!["speed","elapsed","distance","altitude","accuracy","compass"].some(k=>fields.includes(k));
   if(hudActive)refreshHudGeometry();
 }
 function applyDock()''','HUD field mask and layout')
rep(' function updateFollowUI(){',''' function mobileHudViewport(){
   return document.body.classList.contains("gis-mode")&&window.matchMedia("(max-width:768px), (max-width:1024px) and (max-height:600px) and (orientation:landscape)").matches;
 }
 function hudText(id,value){const e=$(id);if(e&&e.textContent!==value)e.textContent=value}
 function fitHudTime(){
   const box=$("gpsHudTime"),v=$("gpsHudTimeValue");
   if(!hudActive||!box||!v||!box.clientWidth)return;
   v.style.removeProperty("font-size");
   const width=v.getBoundingClientRect().width,available=box.clientWidth-1,base=parseFloat(getComputedStyle(v).fontSize);
   if(width>available&&available>0&&finite(base))v.style.fontSize=Math.floor(base*available/width*100)/100+"px";
 }
 function refreshHudGeometry(force=false){
   if(hudActive){
     const h=Math.ceil($("gpsMobileHud").parentElement.getBoundingClientRect().height);
     if(h>0&&h!==hudHeight){hudHeight=h;document.body.style.setProperty("--gps-rec-hud-height",h+"px");force=true}
     fitHudTime();
   }
   if(force)hudReflow=true;
   if(!hudReflow||hudFrame)return;
   hudFrame=requestAnimationFrame(()=>{
     hudFrame=0;
     if(document.hidden)return;
     const root=$("miniMap"),map=root?.querySelector(".tile-map");
     if(!map||mapToolsBusy()||map.classList.contains("dragging"))return;
     hudReflow=false;
     if(hudActive&&$("gpsFollow").checked&&fresh()&&centerOnFix(fresh(),false))return;
     try{refreshTileMapForTrackUi()}catch(_){}
   });
 }
 function setHud(active){
   if(hudActive===!!active)return;
   hudActive=!!active;$("gpsMobileHud").hidden=!hudActive;
   document.body.classList.toggle("gps-rec-hud",hudActive);
   document.body.classList.toggle("gps-rec-hud-details",hudActive&&$("gpsRecorderDialog").open);
   $("gpsHudReturn").hidden=!hudActive;$("gpsHudDetailsStats").hidden=!hudActive;
   if(!hudActive){document.body.style.removeProperty("--gps-rec-hud-height");hudHeight=0}
   refreshHudGeometry(true);
 }
 function dismissHudDetails(){
   closeStyle();setExportChooser(false);
   const d=$("gpsRecorderDialog");if(d.open){minimizeClosures++;d.close()}
   document.body.classList.remove("gps-rec-hud-details");
   if(hudActive)refreshHudGeometry(true);
   $("gpsHudOptions").setAttribute("aria-expanded","false");
 }
 function showHudDetails(settings){
   const d=$("gpsRecorderDialog");
   if(!d.open){const gis=document.body.classList.contains("gis-mode");d.setAttribute("aria-modal",gis?"false":"true");if(gis)d.show();else d.showModal()}
   document.body.classList.toggle("gps-rec-hud-details",hudActive&&d.open);
   if(hudActive)refreshHudGeometry(true);
   gisPanelApplyLayout(d,gpsRecorderPanelOpts());
   $("gpsRecorderSettings").hidden=!settings;$("gpsRecorderMain").hidden=settings;
   $("gpsRecorderConfigBtn").setAttribute("aria-expanded",String(settings));$("gpsRecorderBody").scrollTop=0;
   $("gpsHudOptions").setAttribute("aria-expanded",String(hudActive));
   gisPanelBringToFront(d);applyDock();refreshPanelScale();
 }
 function hudClockText(){
   if(!current||!recClock||recClock.id!==current.id)return "—";
   return duration(Math.max(0,(recClock.end??performance.now())-recClock.start));
 }
 function updateMobileHud(rec,m){
   const hud=$("gpsMobileHud"),act=$("gpsHudAction");if(!hud)return;
   hud.dataset.recState=rec?"recording":current?"paused":"idle";
   act.dataset.action=m==="stopped"?"details":rec?"pause":"start";
   act.disabled=m==="stopped"?false:rec?$("gpsPause").disabled:$("gpsStart").disabled;
   hudText("gpsHudAction",m==="stopped"?tr("hudFinish"):rec?tr("pause"):tr(m==="paused"?"resume":"start"));
   $("gpsHudStop").disabled=$("gpsStop").disabled;
   $("gpsHudFollow").disabled=$("gpsFollow").disabled;$("gpsHudFollow").setAttribute("aria-pressed",String($("gpsFollow").checked));
   $("gpsHudNorth").setAttribute("aria-pressed",String(nav.mode()==="north"));
   $("gpsHudAuto").setAttribute("aria-pressed",String(nav.mode()==="direction"));
   const details=hudActive&&$("gpsRecorderDialog").open;
   $("gpsHudOptions").setAttribute("aria-expanded",String(details));
   document.body.classList.toggle("gps-rec-hud-details",details);
   const fix=$("gpsFixQuality");$("gpsHudFix").dataset.quality=fix.dataset.quality;hudText("gpsHudFix",fix.textContent);
   for(const [a,b] of [["gpsHudSpeed","gpsStatSpeed"],["gpsHudDistance","gpsStatDistance"],["gpsHudAltitude","gpsStatAltitude"],["gpsHudAccuracy","gpsStatAccuracy"],["gpsHudCompass","gpsStatCompass"],["gpsHudSavedCount","gpsStatCount"],["gpsHudSampleTime","gpsStatTime"]])hudText(a,$(b).textContent);
   hudText("gpsHudTimeValue",hudClockText());
   hudText("gpsHudHint",$("gpsRecorderStatus").textContent+" · "+$("gpsOrientationStatus").textContent+" · "+$("gpsFollowHint").textContent);
   if(hudActive)refreshHudGeometry();
 }
 function updateFollowUI(){''','responsive view, clock, canonical controls')
rep('   if(hint.textContent!==text)hint.textContent=text;\n }\n function updateCompassUI','   if(hint.textContent!==text)hint.textContent=text;\n   $("gpsHudFollow").setAttribute("aria-pressed",String(f.checked));\n }\n function updateCompassUI','immediate follow feedback')
rep('   b.setAttribute("aria-pressed",String($("gpsRecorderDialog").open));','   b.setAttribute("aria-pressed",String($("gpsRecorderDialog").open||hudActive));','REC logical open')
rep('   msg(statusKey,statusExtra);amsg(archiveKey,archiveExtra);','   msg(statusKey,statusExtra);amsg(archiveKey,archiveExtra);updateMobileHud(rec,m);','HUD value mirror')
rep('if(document.hidden||!$("gpsRecorderDialog").open||reason==="hiddenPause")sensors.stop','if(document.hidden||(!$("gpsRecorderDialog").open&&!hudActive)||reason==="hiddenPause")sensors.stop','existing sensor lifecycle recognizes visible HUD')
rep('else watch=id}\n     catch(e){disarm("fixError");','else {watch=id;if(!recClock||recClock.id!==current.id)recClock={id:current.id,start:performance.now(),end:null}}}\n     catch(e){disarm("fixError");','clock starts after explicit watch acquisition')
rep('current=await j.stop(current.id,current.rev);if(!$("gpsRecorderSettings").hidden)toggleSettings();','current=await j.stop(current.id,current.rev);if(recClock?.id===current.id)recClock.end=performance.now();if(hudActive)showHudDetails(false);if(!$("gpsRecorderSettings").hidden)toggleSettings();','Stop freezes timer and shows finalization')
rep(''' function open(recenter=false){
   const d=$("gpsRecorderDialog");if(!d)return;
   if(!d.open){const gis=document.body.classList.contains("gis-mode");d.setAttribute("aria-modal",gis?"false":"true");if(gis)d.show();else d.showModal();gisPanelApplyLayout(d,gpsRecorderPanelOpts())}
   gisPanelBringToFront(d);refreshPanelScale();applyDock();enableCompassForRecorder();''',''' function open(recenter=false){
   const d=$("gpsRecorderDialog");if(!d)return;
   if(mobileHudViewport()){
     setHud(true);
     if(current?.status==="stopped")showHudDetails(false);else dismissHudDetails();
   }else{
     if(hudActive)setHud(false);
     if(!d.open){const gis=document.body.classList.contains("gis-mode");d.setAttribute("aria-modal",gis?"false":"true");if(gis)d.show();else d.showModal();gisPanelApplyLayout(d,gpsRecorderPanelOpts())}
     gisPanelBringToFront(d);refreshPanelScale();applyDock();
   }
   enableCompassForRecorder();''','mobile REC replaces header; desktop unchanged')
rep(' function minimize(){const d=$("gpsRecorderDialog");setExportChooser(false);closeStyle();if(d.open){minimizeClosures++;d.close()}if(watch===null)sensors.stop("inactive");$("btnGpsRecorder").focus();update()}',' function minimize(){dismissHudDetails();if(hudActive)setHud(false);if(watch===null)sensors.stop("inactive");$("btnGpsRecorder").focus();update()}','restore header without interrupting active recording')
rep(' function close(){closeStyle();sensors.stop("inactive");interrupt("closedPause");',' function close(){closeStyle();if(hudActive)setHud(false);sensors.stop("inactive");interrupt("closedPause");','cancel retains interruption semantics')
rep('   on("btnGpsRecorder",()=>{if(d.open)minimize();else open(true)});','''   on("btnGpsRecorder",()=>{if(d.open||hudActive)minimize();else open(true)});
   on("gpsHudToggle",minimize);
   on("gpsHudOptions",()=>{if(d.open){dismissHudDetails();update()}else{showHudDetails(current?.status!=="stopped");update()}});
   on("gpsHudReturn",()=>{dismissHudDetails();$("gpsHudOptions").focus();update()});
   on("gpsHudAction",()=>{const action=$("gpsHudAction").dataset.action;if(action==="pause")void pause();else if(action==="details"){showHudDetails(false);update()}else void start()});
   on("gpsHudStop",()=>void stop());
   on("gpsHudFollow",()=>{if(!$("gpsFollow").disabled)$("gpsFollow").click()});
   on("gpsHudNorth",()=>{nav.north();update()});
   on("gpsHudAuto",()=>{if(watch===null||current?.status!=="recording"){nav.north();msg("navStartRequired")}else{enableCompassForRecorder();nav.choose("direction")}update()});
   if(typeof ResizeObserver==="function"){const observer=new ResizeObserver(()=>{if(hudActive)refreshHudGeometry()});observer.observe($("gpsMobileHud").parentElement)}''','HUD actions reuse existing acquisition and finalization')
rep('    window.addEventListener("resize",()=>{if(d.open){gisPanelApplyLayout(d,gpsRecorderPanelOpts());applyDock();refreshPanelScale()}drawSoon()});','''    window.addEventListener("resize",()=>{
      if(hudActive&&!mobileHudViewport()){setHud(false);if(!d.open)showHudDetails(false)}
      else if(!hudActive&&mobileHudViewport()&&d.open){setHud(true);if(current?.status!=="stopped")dismissHudDetails()}
      if(d.open){gisPanelApplyLayout(d,gpsRecorderPanelOpts());applyDock();refreshPanelScale()}
      if(hudActive)refreshHudGeometry(true);update();drawSoon()
    });''','responsive entry and exit preserve acquisition')
rep('setInterval(()=>{if(peerDirty)void syncPeer();if(d.open||watch!==null){update();nav.refresh();if(watch!==null)drawSoon()}},1000)','setInterval(()=>{if(peerDirty)void syncPeer();if(hudReflow)refreshHudGeometry();if(d.open||watch!==null||hudActive){update();nav.refresh();if(hudActive)updateMobileHud(watch!==null&&current?.ownedByCaller===true&&current.status==="recording",current?.status||"idle");if(watch!==null)drawSoon()}},1000)','HUD refresh without new sensor timer')
assert s.count('el?.closest("#gpsRecorderDialog,#gpsStyleDialog,#btnGpsRecorder")')==2
s=s.replace('el?.closest("#gpsRecorderDialog,#gpsStyleDialog,#btnGpsRecorder")','el?.closest("#gpsRecorderDialog,#gpsStyleDialog,#btnGpsRecorder,#gpsMobileHud")');changes.append('rotation guard recognizes only REC HUD controls')
rep('  <div class="gps-head-controls" data-no-drag>\n   <button type="button" id="gpsRecorderConfigBtn"','  <div class="gps-head-controls" data-no-drag>\n   <button type="button" id="gpsHudReturn" class="gps-head-control" hidden data-gps-i="hudReturn">Torna mappa</button>\n   <button type="button" id="gpsRecorderConfigBtn"','options return control')
rep('<input type="checkbox" id="gpsField_elapsed" checked><span data-gps-i="elapsed">Tempo campioni</span>','<input type="checkbox" id="gpsField_elapsed" checked><span data-gps-i="hudTimeField">Tempo campioni / Tempo REC mobile</span>','distinct timer label')
rep('    <label class="gps-check"><input id="gpsProjection"','    <div id="gpsHudDetailsStats" hidden><div><span data-gps-i="count">Punti salvati</span>: <output id="gpsHudSavedCount">0</output></div><div><span data-gps-i="elapsed">Tempo campioni</span>: <output id="gpsHudSampleTime">00:00:00</output></div></div>\n    <label class="gps-check"><input id="gpsProjection"','sample-only details')
out=d/'gps-integration-local.html'
assert not out.exists();out.write_bytes(s.encode())
end=s.rfind('\n</script>');init=s.rfind('document.addEventListener("DOMContentLoaded", init);',0,end)
start=[m for m in re.finditer(r'^<script(?: [^>\r\n]*)?>\r?$',s,re.M) if m.start()<init][-1]
(d/'main-check.js').write_text(s[start.end():end])
receipt={'scope':'Build336-derived local UI experiment, no release bump','baseSha256':hashlib.sha256(raw).hexdigest(),'experimentSha256':hashlib.sha256(out.read_bytes()).hexdigest(),'bytes':out.stat().st_size,'changes':changes}
(d/'BUILD-RECEIPT.json').write_text(json.dumps(receipt,indent=2,ensure_ascii=False)+'\n')
print(json.dumps(receipt,ensure_ascii=False))
