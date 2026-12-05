rep('''    if(mode==="course"){
      if(!p||!f(p.heading)||p.heading<0||p.heading>=360||!f(p.speed)||p.speed<.5)return {ok:false,reason:"navWaitingCourse"};
      return {ok:true,bearing:p.heading,reason:"navCourseActive"};
    }
    const r=gpsNavMagneticToTrue(opts.compass(),p,Date.now(),opts.model);
    return r.ok?{...r,reason:"navCompassActive"}:r;''','''    const r=gpsNavMagneticToTrue(opts.compass(),p,Date.now(),opts.model);
    if(r.ok)return {...r,reason:"navCompassActive"};
    if(!p||!f(p.heading)||p.heading<0||p.heading>=360||!f(p.speed)||p.speed<.5)return {ok:false,reason:"navWaitingCourse"};
    return {ok:true,bearing:p.heading,reason:"navCourseActive"};''','orientation fallback without sensor auto-activation')
rep('if(!["north","course","compass"].includes(value)){north();return}','if(!["north","direction"].includes(value)){north();return}','orientation options')
rep('''  const w=Math.min(320,Math.max(220,innerWidth-16));
  return {key:"gpsRecorder",pad:8,minW:Math.min(260,w),maxW:Math.min(500,Math.max(220,innerWidth-16)),minH:190,defaultW:w,defaultH:Math.min(420,Math.max(190,innerHeight-120)),bodyMinH:90,bodyId:"gpsRecorderBody",headId:"gpsRecorderHead",closeId:"gpsRecorderCloseBtn",preferRight:true,topbarReserve:80};''','''  const pad=8, maxW=Math.max(1,Math.min(500,innerWidth-2*pad)), safeTop=gisPanelSafeTop({topbarReserve:80});
  const maxH=Math.max(1,innerHeight-Math.max(pad,safeTop)-pad);
  return {key:"gpsRecorder",pad,minW:Math.min(260,maxW),maxW,minH:Math.min(230,maxH),maxH,defaultW:Math.min(320,maxW),defaultH:Math.min(500,maxH),bodyMinH:0,bodyId:"gpsRecorderBody",headId:"gpsRecorderHead",closeId:"gpsRecorderMinBtn",preferRight:true,topbarReserve:80};''','viewport limits')
rep('   navOrientation:["Orientamento mappa","Map orientation","Orientation carte"],','''   scaleDown:["Riduci dimensioni e caratteri","Reduce panel and text size","Réduire le panneau et le texte"],
   scaleUp:["Aumenta dimensioni e caratteri","Increase panel and text size","Agrandir le panneau et le texte"],
   navDirection:["Direzione in alto","Direction up","Direction en haut"],
   fixIdle:["Posizione inattiva","Location inactive","Position inactive"],
   fixSearching:["Ricerca posizione","Acquiring location","Recherche de position"],
   fixUnavailable:["Posizione non disponibile","Location unavailable","Position indisponible"],
   fixStale:["Posizione non aggiornata","Location stale","Position non actualisée"],
   fixDenied:["Posizione: permesso negato","Location permission denied","Permission de position refusée"],
   fixGood:["Ottima","Excellent","Excellente"],
   fixFair:["Buona","Good","Bonne"],
   fixPoor:["Scarsa","Poor","Faible"],
   fixBad:["Molto scarsa","Very poor","Très faible"],
   navOrientation:["Orientamento mappa","Map orientation","Orientation carte"],''','translations')
rep('frame=0,minimizing=false;','frame=0,minimizeClosures=0;','minimize lifecycle')
rep(''' function update(){
   if(!$("btnGpsRecorder"))return;''',''' function updateFixQuality(p,rec){
   let q="idle",message=tr("fixIdle");
   if(rec&&p){
     q=p.accuracy<=5?"good":p.accuracy<=15?"fair":p.accuracy<=50?"poor":"bad";
     message="± "+fmt(p.accuracy,1)+" m · "+tr({good:"fixGood",fair:"fixFair",poor:"fixPoor",bad:"fixBad"}[q]);
   }else if(rec){
     q=lastFix?"stale":"searching";message=tr(lastFix?"fixStale":"fixSearching");
   }else if(statusKey==="permission"){
     q="denied";message=tr("fixDenied");
   }else if(["timeout","fixError","unavailable"].includes(statusKey)){
     q="unavailable";message=tr("fixUnavailable");
   }
   $("gpsRecQuality").dataset.quality=q;
   const el=$("gpsFixQuality");el.dataset.quality=q;if(el.textContent!==message)el.textContent=message;
   const b=$("btnGpsRecorder"),label=tr("recMenu")+(rec?" · "+tr("recording"):current?" · "+tr(current.status==="stopped"?"stopped":"paused"):"")+" · "+message;
   if(b.getAttribute("aria-label")!==label)b.setAttribute("aria-label",label);
   b.title=label;
 }
 function exportAvailable(){return !busy&&!!current?.pointCount&&watch===null&&current.status!=="recording"}
 function setExportChooser(show,focus=false){
   const box=$("gpsExportChooser");show=!!show&&exportAvailable()&&!$("gpsRecorderMain").hidden;
   box.hidden=!show;$("gpsExport").setAttribute("aria-expanded",String(show));
   if(show){$("gpsExportFormat").focus({preventScroll:true});box.scrollIntoView({block:"nearest"});}
   else if(focus&&!$("gpsExport").disabled)$("gpsExport").focus({preventScroll:true});
 }
 function refreshPanelScale(){
   const d=$("gpsRecorderDialog");if(!d?.open)return;
   const r=d.getBoundingClientRect();if(!r.width||!r.height)return;
   const scale=String(Math.max(.8,Math.min(1.56,r.width/320)));
   if(d.style.getPropertyValue("--gps-ui-scale")!==scale)d.style.setProperty("--gps-ui-scale",scale);
   const o=gpsRecorderPanelOpts();
   const lo=Math.max(o.minW/r.width,o.minH/r.height),hi=Math.min(o.maxW/r.width,o.maxH/r.height);
   $("gpsRecorderScaleDown").disabled=lo>=.995;
   $("gpsRecorderScaleUp").disabled=hi<=1.005;
   gisPanelSyncBodySize(d,o);
 }
 function scalePanel(up){
   const d=$("gpsRecorderDialog");if(!d.open)return;
   const r=d.getBoundingClientRect(),o=gpsRecorderPanelOpts();
   if(!r.width||!r.height)return;
   const lo=Math.max(o.minW/r.width,o.minH/r.height),hi=Math.min(o.maxW/r.width,o.maxH/r.height);
   if(lo>hi)return;
   const k=Math.max(lo,Math.min(hi,up?1.1:1/1.1));if(Math.abs(k-1)<.005)return;
   const rect=gisPanelClampRect({left:r.left,top:r.top,w:r.width*k,h:r.height*k},o);
   gisPanelSetLayout(o.key,{...rect,touched:true},o);gisPanelApplyLayout(d,o);
   refreshPanelScale();scheduleSaveUiState();
 }
 function toggleSettings(){
   const x=$("gpsRecorderSettings"),show=x.hidden;
   setExportChooser(false);x.hidden=!show;$("gpsRecorderMain").hidden=show;
   $("gpsRecorderConfigBtn").setAttribute("aria-expanded",String(show));
   $("gpsRecorderBody").scrollTop=0;refreshPanelScale();
 }
 function update(){
   if(!$("btnGpsRecorder"))return;''','panel controls and accuracy state')
rep('''   const b=$("btnGpsRecorder");b.dataset.gpsState=rec?"recording":current?"paused":"idle";b.textContent=rec?"● REC":current?"Ⅱ REC":"REC";b.setAttribute("aria-label",tr("recMenu")+(rec?" · "+tr("recording"):""));b.setAttribute("aria-pressed",String($("gpsRecorderDialog").open));''','''   const b=$("btnGpsRecorder"),stateName=rec?"recording":current?"paused":"idle";
   if(b.dataset.gpsState!==stateName)b.dataset.gpsState=stateName;
   const mark=$("gpsRecMark"),glyph=rec?"●":"Ⅱ";if(mark.textContent!==glyph)mark.textContent=glyph;
   b.setAttribute("aria-pressed",String($("gpsRecorderDialog").open));''','stable recording indicator')
rep('   $("gpsExport").disabled=busy||!current?.pointCount||rec;','   $("gpsExport").disabled=!exportAvailable();if(!exportAvailable()&&!$("gpsExportChooser").hidden)setExportChooser(false);','export availability')
rep('   const p=fresh(),c=sensors.readCompass();\n   $("gpsStatSpeed")','   const p=fresh(),c=sensors.readCompass();updateFixQuality(p,rec);\n   $("gpsStatSpeed")','accuracy rendering')
rep('if(!navigator.geolocation||!isSecureContext||document.hidden){msg("unavailable");return}','if(!navigator.geolocation||!isSecureContext||document.hidden){msg("unavailable");update();return}','unavailable status')
rep('   gisPanelBringToFront(d);update()\n }\n function minimize(){const d=$("gpsRecorderDialog");if(d.open){minimizing=true;d.close()}$("btnGpsRecorder").focus();update()}','   gisPanelBringToFront(d);refreshPanelScale();update()\n }\n function minimize(){const d=$("gpsRecorderDialog");setExportChooser(false);if(d.open){minimizeClosures++;d.close()}$("btnGpsRecorder").focus();update()}','minimize only')
rep('''   gisPanelAttachDrag(d,opts);gisPanelAttachResize(d,opts);gisPanelAttachBringToFront(d);
   const on=(id,fn)=>$(id).addEventListener("click",fn);
   on("btnGpsRecorder",open);on("gpsRecorderMinBtn",minimize);on("gpsRecorderCloseBtn",close);
   d.addEventListener("cancel",e=>{e.preventDefault();close()});
   d.addEventListener("close",()=>{if(minimizing)minimizing=false;else if(watch!==null)interrupt("closedPause");update()});
   on("gpsRecorderConfigBtn",()=>{const x=$("gpsRecorderSettings");x.hidden=!x.hidden;x.open=!x.hidden;$("gpsRecorderConfigBtn").setAttribute("aria-expanded",String(!x.hidden));gisPanelSyncBodySize(d,gpsRecorderPanelOpts())});''','''   const resizeEnd=()=>{if(d.open){gisPanelApplyLayout(d,gpsRecorderPanelOpts());refreshPanelScale();scheduleSaveUiState()}};
   gisPanelAttachDrag(d,opts);gisPanelAttachResize(d,{...opts,onResizeEnd:resizeEnd});gisPanelAttachBringToFront(d);
   if(typeof ResizeObserver==="function"){const observer=new ResizeObserver(()=>refreshPanelScale());observer.observe(d)}
   const on=(id,fn)=>$(id).addEventListener("click",fn);
   on("btnGpsRecorder",open);on("gpsRecorderMinBtn",minimize);
   d.addEventListener("cancel",e=>{e.preventDefault();close()});
   d.addEventListener("close",()=>{if(minimizeClosures>0)minimizeClosures--;else if(watch!==null)interrupt("closedPause");update()});
   on("gpsRecorderConfigBtn",toggleSettings);
   on("gpsRecorderScaleDown",()=>scalePanel(false));on("gpsRecorderScaleUp",()=>scalePanel(true));''','safe control listeners')
rep('   on("gpsExport",()=>void act(()=>exportDocument(current.id,$("gpsExportFormat").value),false,true));','''   on("gpsExport",()=>setExportChooser($("gpsExportChooser").hidden,true));
   on("gpsExportCancel",()=>setExportChooser(false,true));
   on("gpsExportConfirm",()=>{if(!exportAvailable()||$("gpsExportChooser").hidden)return;const id=current.id,format=$("gpsExportFormat").value;setExportChooser(false,true);void act(()=>exportDocument(id,format),false,true)});''','explicit export confirmation')
rep('if(d.open&&document.body.classList.contains("gis-mode"))gisPanelApplyLayout(d,gpsRecorderPanelOpts());drawSoon()','if(d.open){gisPanelApplyLayout(d,gpsRecorderPanelOpts());refreshPanelScale()}drawSoon()','responsive sizing')
rep('const APP_BUILD_ID = "GPS-TRACK-RECORDING-A";','const APP_BUILD_ID = "GPS-TRACK-RECORDING-A-FIX1";','build marker')
rep('const APP_BUILD_DETAIL = "Registrazione GPS esplicita, archivio locale e tracce estese.";','const APP_BUILD_DETAIL = "Pannello REC adattivo, qualità posizione e comandi espliciti.";','build detail')
rep('const APP_BUILD_NUM = 332;','const APP_BUILD_NUM = 333;','build number')
assert 'gpsRecorderCloseBtn' not in s
