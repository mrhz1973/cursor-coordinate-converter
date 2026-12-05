/* GPS recorder / extended archive integration. Local experiment, no auto GPS. */
function gpsRecorderPanelOpts(){
  const w=Math.min(320,Math.max(220,innerWidth-16));
  return {key:"gpsRecorder",pad:8,minW:Math.min(260,w),maxW:Math.min(500,Math.max(220,innerWidth-16)),minH:190,defaultW:w,defaultH:Math.min(420,Math.max(190,innerHeight-120)),bodyMinH:90,bodyId:"gpsRecorderBody",headId:"gpsRecorderHead",closeId:"gpsRecorderCloseBtn",preferRight:true,topbarReserve:80};
}
const tmarGpsIntegration=(()=>{
 const j=createGpsJournal(window),sensors=createRecorderSensors(window),$=id=>document.getElementById(id);
 const words={
 title:["REGISTRA TRACCIA GPS","RECORD GPS TRACK","ENREGISTRER TRACE GPS"],settings:["Impostazioni","Settings","Réglages"],minimize:["Riduci","Minimize","Réduire"],close:["Chiudi","Close","Fermer"],
 initial:["GPS inattivo","GPS inactive","GPS inactif"],speed:["Velocità GPS","GPS speed","Vitesse GPS"],distance:["Distanza","Distance","Distance"],elapsed:["Tempo campioni","Sample duration","Durée des points"],count:["Punti salvati","Saved points","Points enregistrés"],altitude:["Quota GPS (ellissoide)","GPS elevation (ellipsoid)","Altitude GPS (ellipsoïde)"],accuracy:["Precisione orizzontale","Horizontal accuracy","Précision horizontale"],course:["Rotta GPS (N vero)","GPS course (true N)","Cap GPS (N vrai)"],compass:["Bussola","Compass","Boussole"],
 start:["Avvia","Start","Démarrer"],resume:["Riprendi","Resume","Reprendre"],pause:["Pausa","Pause","Pause"],stop:["Stop","Stop","Arrêt"],enableCompass:["Bussola","Compass","Boussole"],recenter:["Ricentra","Recenter","Recentrer"],recover:["Recupera","Recover","Récupérer"],retry:["Riprova salvataggio","Retry write","Réessayer"],format:["Formato","Format","Format"],save:["Salva","Save","Enregistrer"],export:["Esporta","Export","Exporter"],discard:["Cancella","Discard","Effacer"],name:["Nome","Name","Nom"],sampling:["Campionamento","Sampling","Échantillonnage"],timeOnly:["Tempo","Time","Temps"],distanceOnly:["Distanza","Distance","Distance"],both:["Tempo E distanza","Time AND distance","Temps ET distance"],either:["Tempo O distanza","Time OR distance","Temps OU distance"],seconds:["Intervallo (s)","Interval (s)","Intervalle (s)"],metres:["Intervallo (m)","Interval (m)","Intervalle (m)"],maxAccuracy:["Precisione max (m)","Max accuracy (m)","Précision max (m)"],color:["Colore","Color","Couleur"],line:["Tipo linea","Line type","Type de ligne"],solid:["Continua","Solid","Continue"],dashed:["Tratteggiata","Dashed","Tirets"],dotted:["Puntinata","Dotted","Pointillée"],width:["Spessore (px)","Width (px)","Épaisseur (px)"],opacity:["Opacità (%)","Opacity (%)","Opacité (%)"],cursor:["Cursore","Cursor","Curseur"],arrow:["Freccia","Arrow","Flèche"],triangle:["Triangolo","Triangle","Triangle"],circle:["Cerchio","Circle","Cercle"],cursorSize:["Dimensione (px)","Size (px)","Taille (px)"],follow:["Segui posizione (solo offline forzato)","Follow position (forced offline only)","Suivre position (hors ligne forcé)"],
 orientationNote:["Nord in alto. Rotazione mappa e quota barometrica non qualificate.","North up. Map rotation and barometric altitude not qualified.","Nord en haut. Rotation et altitude barométrique non qualifiées."],savePrefs:["Memorizza impostazioni","Save settings","Mémoriser réglages"],foregroundNote:["Solo in primo piano. Nessun invio automatico della posizione.","Foreground only. No automatic position transmission.","Premier plan uniquement. Aucun envoi automatique de position."],
 archiveTitle:["Registrazioni GPS e tracce estese","GPS recordings and extended tracks","Traces GPS et étendues"],importExtended:["Importa GPX/KML/KMZ · 50.000","Import GPX/KML/KMZ · 50,000","Importer GPX/KML/KMZ · 50 000"],showSelected:["Mostra selezionate","Show selected","Afficher sélection"],hideSelected:["Nascondi selezionate","Hide selected","Masquer sélection"],backup:["Backup JSON","JSON backup","Sauvegarde JSON"],pointIndex:["Punto (1-based)","Point (1-based)","Point (indice 1)"],loadPoint:["Carica punto","Load point","Charger point"],applyPoint:["Applica coordinate al punto","Apply point coordinates","Appliquer coordonnées"],cancel:["Annulla","Cancel","Annuler"],show:["Mostra","Show","Afficher"],hide:["Nascondi","Hide","Masquer"],center:["Centra","Center","Centrer"],edit:["Modifica","Edit","Modifier"],remove:["Elimina","Delete","Supprimer"],empty:["Nessuna registrazione salvata.","No saved recordings.","Aucun enregistrement."],
 waiting:["In attesa di posizione","Waiting for position","En attente de position"],recording:["Registrazione attiva","Recording","Enregistrement"],paused:["Registrazione in pausa","Recording paused","En pause"],stopped:["Registrazione terminata","Recording stopped","Enregistrement arrêté"],saved:["Registrazione salvata","Recording saved","Trace enregistrée"],imported:["Importazione completata","Import complete","Import terminé"],prefSaved:["Impostazioni memorizzate","Settings saved","Réglages enregistrés"],unavailable:["GPS non disponibile nel browser","GPS unavailable in browser","GPS indisponible"],hiddenPause:["Pausa: pagina non visibile","Paused: page hidden","Pause : page masquée"],closedPause:["Pausa: pannello chiuso","Paused: panel closed","Pause : panneau fermé"],permission:["Permesso GPS negato","GPS permission denied","Permission GPS refusée"],fixError:["Posizione non disponibile","Position unavailable","Position indisponible"],timeout:["Attesa GPS scaduta","GPS timeout","Délai GPS dépassé"],cap:["Limite registrazione raggiunto","Recording limit reached","Limite atteinte"],writeError:["Scrittura non confermata. Riprova senza chiudere il browser.","Write unconfirmed. Retry before closing the browser.","Écriture non confirmée. Réessayer avant fermeture."],recoverQuestion:["Confermi recupero della sessione interrotta?","Confirm interrupted session recovery?","Confirmer récupération de session ?"],deleteQuestion:["Eliminare definitivamente questa traccia?","Permanently delete this track?","Supprimer définitivement cette trace ?"],discardQuestion:["Cancellare questa registrazione non salvata?","Discard unsaved recording?","Effacer cet enregistrement ?"],mixed:["File misto o geometrie non supportate: nessuna importazione. Usa il percorso GIS classico.","Mixed file or unsupported geometry: nothing imported. Use classic GIS importer.","Fichier mixte ou géométries non prises en charge : rien importé."],selectFirst:["Seleziona almeno una traccia","Select at least one track","Sélectionner une trace"],noFix:["Nessuna posizione recente","No fresh position","Aucune position récente"],loading:["Caricamento archivio…","Loading archive…","Chargement…"],followDisabled:["Inseguimento sospeso: serve offline forzato","Follow paused: forced offline required","Suivi suspendu : hors ligne forcé requis"],resetBusy:["Interrompi e salva la registrazione prima del reset.","Stop and save recording before reset.","Arrêter et enregistrer avant réinitialisation."],error:["Errore","Error","Erreur"],pointApplied:["Punto modificato nella copia di lavoro; salva per confermare.","Point edited in working copy; save to commit.","Point modifié dans la copie ; enregistrer pour confirmer."],recMenu:["Registra traccia GPS","Record GPS track","Enregistrer trace GPS"],exportCoverage:["Il formato selezionato non conserva tutti i metadati. JSON TMAR li conserva.","Selected format omits some metadata. TMAR JSON preserves it.","Le format choisi omet certaines métadonnées. JSON TMAR les conserve."],foreign:["Sessione di un'altra scheda o interrotta. Recupero esplicito necessario.","Interrupted or other-tab session. Explicit recovery required.","Session interrompue ou autre onglet. Récupération requise."],draftName:["Traccia GPS","GPS track","Trace GPS"]
 };
 const tr=k=>words[k]?.[state.lang==="en"?1:state.lang==="fr"?2:0]||k;
 const finite=v=>typeof v==="number"&&Number.isFinite(v);
 let ready=false,busy=false,resetting=false,current=null,activeSegments=[],rows=[],visibleDocs=new Map(),selected=new Set(),editing=null,watch=null,generation=0,pending=[],writing=null,writeFault=null,pauseRequest=null,lastFix=null,lastObserved=-1,lastWritten=null,lastFollow=0,statusKey="initial",statusExtra="",archiveKey="",archiveExtra="",refreshEpoch=0,channel=null,metres=0,elapsed=0,frame=0,minimizing=false;
 function syncLanguage(){
   document.querySelectorAll("[data-gps-i]").forEach(e=>e.textContent=tr(e.dataset.gpsI));
   document.querySelectorAll("[data-gps-aria]").forEach(e=>{const s=tr(e.dataset.gpsAria);e.setAttribute("aria-label",s);e.title=s});
   update();renderList();
 }
 function msg(k,x=""){statusKey=k;statusExtra=String(x||"");if($("gpsRecorderStatus"))$("gpsRecorderStatus").textContent=tr(k)+(statusExtra?" · "+statusExtra:"")}
 function amsg(k,x=""){archiveKey=k;archiveExtra=String(x||"");if($("gpsArchiveStatus"))$("gpsArchiveStatus").textContent=k?tr(k)+(archiveExtra?" · "+archiveExtra:""):""}
 function error(e,archive=false){(archive?amsg:msg)("error",String(e?.code||e?.message||"UNKNOWN").slice(0,180))}
 const fmt=(v,n=1)=>finite(v)?v.toLocaleString(state.lang==="en"?"en":state.lang==="fr"?"fr":"it",{maximumFractionDigits:n}):"—";
 function num(id){const v=$(id).valueAsNumber;if(!finite(v))throw Error("INVALID_NUMBER: "+id);return v}
 function config(){return {name:$("gpsName").value.trim(),sampling:{mode:$("gpsMode").value,seconds:num("gpsSeconds"),metres:num("gpsMetres"),accuracy:$("gpsAccuracy").value===""?null:num("gpsAccuracy")},style:{color:$("gpsColor").value,lineStyle:$("gpsLine").value,width:num("gpsWidth"),opacity:num("gpsOpacity")/100,cursor:$("gpsCursor").value,cursorSize:num("gpsCursorSize")}}}
 function applyConfig(c){if(!c)return;const s=c.sampling,t=c.style;for(const [id,v] of Object.entries({gpsName:c.name,gpsMode:s.mode,gpsSeconds:s.seconds,gpsMetres:s.metres,gpsAccuracy:s.accuracy??"",gpsColor:t.color,gpsLine:t.lineStyle,gpsWidth:t.width,gpsOpacity:t.opacity*100,gpsCursor:t.cursor,gpsCursorSize:t.cursorSize}))$(id).value=String(v)}
 function defaultConfig(){return {name:tr("draftName"),sampling:{mode:"and",seconds:5,metres:5,accuracy:null},style:{color:"#ef4444",lineStyle:"solid",width:3,opacity:.9,cursor:"arrow",cursorSize:24}}}
 function dist(a,b){const k=Math.PI/180,h=Math.sin((b.lat-a.lat)*k/2)**2+Math.cos(a.lat*k)*Math.cos(b.lat*k)*Math.sin((b.lon-a.lon)*k/2)**2;return 6371000*2*Math.asin(Math.sqrt(Math.max(0,Math.min(1,h))))}
 function committed(seg,p){const a=activeSegments[seg]||(activeSegments[seg]=[]);if(a.length){metres+=dist(a.at(-1),p);elapsed+=Math.max(0,p.ts-a.at(-1).ts)}a.push(p)}
 function readDraft(d){activeSegments=[];metres=elapsed=0;if(d)for(const x of d.samples)committed(x.segment,x.fix);lastObserved=d?.samples.at(-1)?.fix.ts??-1;lastWritten=null}
 function duration(ms){const s=Math.max(0,Math.floor(ms/1000));return [Math.floor(s/3600),Math.floor(s%3600/60),s%60].map(x=>String(x).padStart(2,"0")).join(":")}
 function fresh(){return lastFix&&Date.now()-lastFix.ts>=-1000&&Date.now()-lastFix.ts<=20000?lastFix:null}
 function update(){
   if(!$("btnGpsRecorder"))return;
   const m=current?.status||"idle",own=!!current?.ownedByCaller,rec=m==="recording"&&own&&watch!==null;
   const b=$("btnGpsRecorder");b.dataset.gpsState=rec?"recording":current?"paused":"idle";b.textContent=rec?"● REC":current?"Ⅱ REC":"REC";b.setAttribute("aria-label",tr("recMenu")+(rec?" · "+tr("recording"):""));b.setAttribute("aria-pressed",String($("gpsRecorderDialog").open));
   $("gpsStart").textContent=tr(m==="paused"?"resume":"start");$("gpsStart").disabled=!ready||busy||resetting||!!writeFault||!["idle","paused"].includes(m);
   $("gpsPause").disabled=busy||!rec;$("gpsStop").disabled=busy||!!writeFault||!(rec||m==="paused");
   $("gpsSave").disabled=busy||m!=="stopped"||!current?.pointCount||!!pending.length;
   $("gpsDiscard").disabled=busy||!["paused","stopped"].includes(m)||!!pending.length;
   $("gpsExport").disabled=busy||!current?.pointCount||rec;
   $("gpsRecover").hidden=m!=="recording"||own;$("gpsRecover").disabled=busy;
   $("gpsRetry").hidden=!writeFault;$("gpsRetry").disabled=busy;
   $("gpsCompassEnable").disabled=!ready||!$("gpsRecorderDialog").open||busy;$("gpsRecenter").disabled=!fresh();
   for(const id of ["gpsName","gpsMode","gpsSeconds","gpsMetres","gpsAccuracy","gpsColor","gpsLine","gpsWidth","gpsOpacity","gpsCursor","gpsCursorSize","gpsSavePrefs"])$(id).disabled=busy||!!current;
   $("gpsFollow").disabled=!state.forceOffline;if(!state.forceOffline)$("gpsFollow").checked=false;
   const p=fresh(),c=sensors.readCompass();
   $("gpsStatSpeed").textContent=p&&finite(p.speed)?fmt(p.speed*3.6)+" km/h":"—";
   $("gpsStatDistance").textContent=metres>=1000?fmt(metres/1000,2)+" km":fmt(metres,0)+" m";$("gpsStatTime").textContent=duration(elapsed);$("gpsStatCount").textContent=fmt(current?.pointCount||0,0)+(pending.length?" +"+pending.length:"");
   $("gpsStatAltitude").textContent=p&&finite(p.altitude)?fmt(p.altitude)+" m"+(finite(p.altitudeAccuracy)?" ±"+fmt(p.altitudeAccuracy):""):"—";
   $("gpsStatAccuracy").textContent=p?"±"+fmt(p.accuracy)+" m":"—";$("gpsStatCourse").textContent=p&&finite(p.heading)?fmt(p.heading,0)+"° T":"—";$("gpsStatCompass").textContent=finite(c.degrees)?fmt(c.degrees,0)+"° "+(c.reference==="magnetic"?"M":"E"):"—";
   msg(statusKey,statusExtra);amsg(archiveKey,archiveExtra);
   $("gpsArchiveImport").disabled=!ready||busy||resetting;$("gpsArchiveShow").disabled=!ready||busy||!selected.size;$("gpsArchiveHide").disabled=!ready||busy||!selected.size;$("gpsArchiveBackup").disabled=!ready||busy||!rows.length;
 }
 function notify(){try{channel?.postMessage({kind:"changed"})}catch(_){}}
 async function refreshArchive(){
   const epoch=++refreshEpoch,next=await j.list(),docs=new Map();
   for(const r of next)if(r.status==="saved"&&r.visible===true)docs.set(r.id,await j.snapshot(r.id));
   if(epoch!==refreshEpoch)return;rows=next;visibleDocs=docs;const ids=new Set(rows.filter(r=>r.status==="saved").map(r=>r.id));selected=new Set([...selected].filter(id=>ids.has(id)));renderList();drawSoon();update();
 }
 async function loadDraft(){const r=await j.currentDraft();current=r;if(r){readDraft(await j.snapshot(r.id));applyConfig(r.config);msg(r.status==="recording"?"foreign":r.status==="stopped"?"stopped":"paused")}else readDraft(null);update()}
 async function act(fn,archive=false){
   if(!ready||busy||resetting)return false;busy=true;update();
   try{await fn();return true}catch(e){error(e,archive);return false}
   finally{busy=false;update();if(pauseRequest&&current?.status==="recording"&&current.ownedByCaller&&!writeFault){const k=pauseRequest;pauseRequest=null;void pause(k)}}
 }
 function disarm(reason){generation++;const id=watch;watch=null;if(id!==null)try{navigator.geolocation.clearWatch(id)}catch(_){}sensors.stop(reason||"inactive");lastFix=null;lastWritten=null;drawSoon();update()}
 function interrupt(reason){disarm(reason);pauseRequest=reason;msg(reason);if(!busy&&current?.status==="recording"&&current.ownedByCaller&&!writeFault){pauseRequest=null;void pause(reason)}}
 function normalize(pos){
   const c=pos?.coords,ts=pos?.timestamp;if(!c||!Number.isSafeInteger(ts)||ts<0||ts<=lastObserved||!finite(c.latitude)||Math.abs(c.latitude)>90||!finite(c.longitude)||Math.abs(c.longitude)>180||!finite(c.accuracy)||c.accuracy<0)return null;
   const altitude=finite(c.altitude)?c.altitude:null,speed=finite(c.speed)&&c.speed>=0?c.speed:null;
   const p={lat:c.latitude,lon:c.longitude,ts,accuracy:c.accuracy,altitude,altitudeAccuracy:altitude!==null&&finite(c.altitudeAccuracy)&&c.altitudeAccuracy>=0?c.altitudeAccuracy:null,altitudeReference:altitude===null?null:"WGS84-ellipsoid-web-api",speed,heading:finite(c.heading)&&c.heading>=0&&c.heading<360&&speed!==0?c.heading:null,compass:null,barometricAltitude:null,pressureHpa:null};
   const cc=sensors.readCompass();if(finite(cc.degrees)&&Number.isSafeInteger(cc.timestamp)&&cc.timestamp<=ts&&ts-cc.timestamp<=5000)p.compass={degrees:cc.degrees,source:cc.source,reference:cc.reference,accuracy:finite(cc.accuracy)&&cc.accuracy>=0&&cc.accuracy<=360?cc.accuracy:null,ts:cc.timestamp};return p
 }
 function allowed(p){const s=current.config.sampling;if(s.accuracy!==null&&p.accuracy>s.accuracy)return false;if(!lastWritten)return true;const t=p.ts-lastWritten.ts>=s.seconds*1000,d=dist(lastWritten,p)>=s.metres;return s.mode==="time"?t:s.mode==="distance"?d:s.mode==="and"?t&&d:t||d}
 function pump(){
   if(writing)return writing;if(!pending.length||writeFault)return Promise.resolve();
   writing=(async()=>{while(pending.length&&!writeFault){
     const batch=pending.slice(0,j.limits.batch),seg=current.segmentCount-1;
     try{current=await j.append(current.id,current.rev,batch);pending.splice(0,batch.length);for(const p of batch)committed(seg,p);drawSoon();update()}
     catch(e){writeFault=e;disarm("writeError");msg("writeError",e?.code||e?.message);update()}
   }})().finally(()=>{writing=null});return writing
 }
 async function drain(){while(writing||pending.length&&!writeFault){if(writing)await writing;else await pump()}if(writeFault||pending.length)throw Error("WRITE_UNCONFIRMED")}
 function onFix(pos,ticket){
   if(ticket!==generation||!current?.ownedByCaller||current.status!=="recording"||document.hidden)return;
   const p=normalize(pos);if(!p)return;lastObserved=p.ts;lastFix=p;sensors.ingestPosition(pos);
   if(!allowed(p)){drawSoon();update();return}
   if(current.pointCount+pending.length>=j.limits.points){interrupt("cap");return}
   pending.push(p);lastWritten=p;msg("recording");void pump();
   if(pending.length>j.limits.batch)interrupt("writeError");
   if($("gpsFollow").checked&&state.forceOffline&&Date.now()-lastFollow>2000){lastFollow=Date.now();try{gisMapCenterOnLatLon(p.lat,p.lon,{skipZoomBump:true})}catch(_){}}
   drawSoon();update()
 }
 async function start(){
   if(!navigator.geolocation||!isSecureContext||document.hidden){msg("unavailable");return}
   await act(async()=>{
     pauseRequest=null;const ticket=++generation;
     if(!current){const c=await j.writePreferences(config());current=await j.create(c);readDraft(null);applyConfig(c)}
     if(ticket!==generation||document.hidden){msg("paused");return}
     current=await j.start(current.id,current.rev);activeSegments[current.segmentCount-1]=[];lastWritten=null;
     if(ticket!==generation||document.hidden){current=await j.pause(current.id,current.rev);msg("paused");return}
     msg("waiting");
     try{const id=navigator.geolocation.watchPosition(p=>onFix(p,ticket),e=>{if(ticket===generation)interrupt(e?.code===1?"permission":e?.code===3?"timeout":"fixError")},{enableHighAccuracy:true,maximumAge:0,timeout:20000});if(ticket!==generation)navigator.geolocation.clearWatch(id);else watch=id}
     catch(e){disarm("fixError");current=await j.pause(current.id,current.rev);throw e}
     notify();update()
   })
 }
 async function pause(reason="paused"){disarm(reason);await act(async()=>{await drain();if(current?.status==="recording"&&current.ownedByCaller)current=await j.pause(current.id,current.rev);pauseRequest=null;msg(reason);notify()})}
 async function stop(){disarm("stopped");await act(async()=>{await drain();current=await j.stop(current.id,current.rev);pauseRequest=null;msg("stopped");notify()})}
 async function retry(){await act(async()=>{if(!writeFault)return;writeFault=null;await drain();if(current?.status==="recording"&&current.ownedByCaller)current=await j.pause(current.id,current.rev);pauseRequest=null;msg("paused");notify()})}
 async function save(){await act(async()=>{await drain();const r=await j.save(current.id,current.rev);current=null;readDraft(null);disarm("saved");await refreshArchive();msg("saved",r.config.name);notify()})}
 async function recover(){if(!current||!confirm(tr("recoverQuestion")))return;await act(async()=>{current=await j.recover(current.id,current.rev,current.id);readDraft(await j.snapshot(current.id));msg("paused");notify()})}
 async function discard(){if(!current||!confirm(tr("discardQuestion")))return;await act(async()=>{await j.discard(current.id,current.rev,current.id);current=null;readDraft(null);disarm("initial");msg("initial");notify();await refreshArchive()})}

 function segments(d){if(d.kind==="tmar-gis-spatial-track")return d.segments.map(s=>s.points);const a=[];for(const x of d.samples)(a[x.segment]||(a[x.segment]=[])).push(x.fix);return a.filter(Boolean)}
 const styleOf=d=>d.kind==="tmar-gis-spatial-track"?d.style:d.config.style;
 function renderOverlay(tileMap){
   if(!ready||!tileMap)return;
   const root=$("miniMap"),layer=tileMap.querySelector(".tile-layer");if(!root||!layer)return;
   let c=tileMap.querySelector("canvas.gps-recording-overlay");
   if(!c){c=document.createElement("canvas");c.className="gps-recording-overlay";c.setAttribute("aria-hidden","true");c.style.cssText="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4";tileMap.appendChild(c)}
   const W=tileMap.clientWidth,H=tileMap.clientHeight;if(!W||!H)return;
   const dpr=Math.min(2,devicePixelRatio||1);c.width=Math.round(W*dpr);c.height=Math.round(H*dpr);
   const ctx=c.getContext("2d");if(!ctx)return;ctx.scale(dpr,dpr);
   const m=(layer.style.transform||"").match(/translate(?:3d)?\(\s*(-?\d+(?:\.\d+)?)px,\s*(-?\d+(?:\.\d+)?)px/),tx=m?Number(m[1]):0,ty=m?Number(m[2]):0;
   const zoom=state.mapZoom||11,vc=state.viewCenter||state.lastPoint||{lat:0,lon:0},vp=gisMapTileMathViewport(root);
   const ox=lonToTileX(normalizeLon(vc.lon),zoom)*256-vp.W/2+tx,oy=latToTileY(Math.max(-85.05,Math.min(85.05,vc.lat)),zoom)*256-vp.H/2+ty;
   const project=(p,lon)=>({x:lonToTileX(lon,zoom)*256-ox,y:latToTileY(Math.max(-85.05,Math.min(85.05,p.lat)),zoom)*256-oy});
   function draw(s,st){
     if(!s?.length)return;
     const lons=trackLonsAlignToView(trackLonsUnwrapTransient(s.map(p=>p.lon)),vc.lon);
     ctx.globalAlpha=st.opacity;ctx.strokeStyle=st.color;ctx.fillStyle=st.color;ctx.lineWidth=st.width;ctx.lineCap="round";ctx.lineJoin="round";
     ctx.setLineDash(st.lineStyle==="dashed"?[9,5]:st.lineStyle==="dotted"?[1,5]:[]);
     let started=false,lx=0,ly=0;ctx.beginPath();
     for(let i=0;i<s.length;i++){const p=project(s[i],lons[i]),x=p.x,y=p.y;if(!finite(x)||!finite(y)){started=false;continue}
       if(!started){ctx.moveTo(x,y);started=true;lx=x;ly=y}
       else if(i===s.length-1||(x-lx)**2+(y-ly)**2>=.64){ctx.lineTo(x,y);lx=x;ly=y}
     }
     if(s.length===1&&started){ctx.beginPath();ctx.arc(lx,ly,Math.max(2,st.width),0,Math.PI*2);ctx.fill()}else ctx.stroke()
   }
   for(const doc of visibleDocs.values())for(const seg of segments(doc))draw(seg,styleOf(doc));
   if(current)for(const seg of activeSegments)if(seg)draw(seg,current.config.style);
   const p=fresh();
   if(p&&current){
     const lon=trackLonsAlignToView([p.lon],vc.lon)[0],xy=project(p,lon),st=current.config.style;
     if(finite(xy.x)&&finite(xy.y)){
       ctx.setLineDash([]);ctx.globalAlpha=1;ctx.save();ctx.translate(xy.x,xy.y);
       const mpp=(40075016.686*Math.max(.08,Math.abs(Math.cos(p.lat*Math.PI/180))))/(256*2**zoom),r=p.accuracy/mpp;
       if(finite(r)&&r>0){ctx.beginPath();ctx.arc(0,0,Math.min(r,Math.hypot(W,H)*2),0,Math.PI*2);ctx.fillStyle="rgba(37,99,235,.12)";ctx.fill();ctx.strokeStyle="#2563eb";ctx.lineWidth=1;ctx.stroke()}
       const z=st.cursorSize/2;ctx.fillStyle="#245c9f";ctx.strokeStyle="#fff";ctx.lineWidth=1.5;ctx.beginPath();
       if(st.cursor!=="circle"&&finite(p.heading)){ctx.rotate(p.heading*Math.PI/180);ctx.moveTo(0,-z);ctx.lineTo(z*.68,z);if(st.cursor==="arrow")ctx.lineTo(0,z*.47);ctx.lineTo(-z*.68,z);ctx.closePath()}else ctx.arc(0,0,Math.max(4,z*.5),0,Math.PI*2);
       ctx.fill();ctx.stroke();ctx.restore()
     }
   }
   ctx.globalAlpha=1;ctx.setLineDash([]);c.dataset.visibleTracks=String(visibleDocs.size);c.dataset.activePoints=String(current?.pointCount||0);
 }
 function drawSoon(){if(frame)return;frame=requestAnimationFrame(()=>{frame=0;try{renderOverlay($("miniMap")?.querySelector(".tile-map"))}catch(e){amsg("error","MAP_OVERLAY")}})}
 function download(e){downloadBlob(e.text,e.filename,e.mime)}
 async function exportDocument(id,format){
   const doc=await j.snapshot(id),e=doc.kind==="tmar-gis-spatial-track"?j.spatialCodec.exportTrack(doc,format):gpsRecordingExport(j,doc,format);
   if(format!=="json"&&!confirm(tr("exportCoverage")))return;download(e)
 }
 function button(key,fn){const b=document.createElement("button");b.type="button";b.className="btn btn-sm";b.textContent=tr(key);b.addEventListener("click",()=>{if(ready&&!busy&&!resetting)fn()});return b}
 function renderList(){
   const host=$("gpsArchiveRows");if(!host)return;host.replaceChildren();
   const saved=rows.filter(r=>r.status==="saved");
   if(!saved.length){const p=document.createElement("p");p.className="hint";p.textContent=tr("empty");host.appendChild(p);return}
   for(const r of saved){
     const line=document.createElement("div");line.className="gps-archive-row";line.dataset.gpsId=r.id;
     const cb=document.createElement("input");cb.type="checkbox";cb.checked=selected.has(r.id);cb.setAttribute("aria-label",r.config.name);cb.addEventListener("change",()=>{if(cb.checked)selected.add(r.id);else selected.delete(r.id);update()});
     const sw=document.createElement("span");sw.className="gps-swatch";sw.style.backgroundColor=r.config.style.color;
     const name=document.createElement("span");name.className="gps-archive-name";name.textContent=r.config.name;
     const n=document.createElement("span");n.className="gps-archive-count";n.textContent=fmt(r.pointCount,0)+" pt";
     const sel=document.createElement("select");sel.setAttribute("aria-label",tr("format"));
     for(const v of r.kind==="spatial-track"?["gpx","json","geojson"]:["gpx","json","csv","geojson"]){const o=document.createElement("option");o.value=v;o.textContent=v==="json"?"JSON TMAR":v.toUpperCase();sel.appendChild(o)}
     line.append(cb,sw,name,n,button(r.visible?"hide":"show",()=>act(async()=>{await j.setVisibility([r.id],!r.visible);await refreshArchive();notify()},true)),
       button("center",()=>act(async()=>{const d=await j.snapshot(r.id),pts=segments(d).flat();if(!pts.length)return;const p=pts[Math.floor(pts.length/2)];await j.setVisibility([r.id],true);await refreshArchive();gisMapCenterOnLatLon(p.lat,p.lon,{skipZoomBump:true});notify()},true)),
       button("edit",()=>act(()=>openEdit(r),true)),sel,button("export",()=>act(()=>exportDocument(r.id,sel.value),true)),
       button("remove",()=>{if(confirm(tr("deleteQuestion")))void act(async()=>{await j.removeSaved(r.id,r.rev,r.id);if(editing?.row.id===r.id)cancelEdit();await refreshArchive();notify()},true)}));
     host.appendChild(line)
   }
 }
 async function openEdit(r){
   editing={row:r,doc:await j.snapshot(r.id),point:null};const d=editing.doc,s=styleOf(d);
   for(const [id,v] of Object.entries({gpsEditName:r.config.name,gpsEditColor:s.color,gpsEditLine:s.lineStyle,gpsEditWidth:s.width,gpsEditOpacity:s.opacity*100}))$(id).value=String(v);
   $("gpsEditPointFields").hidden=d.kind!=="tmar-gis-spatial-track";$("gpsEditIndex").max=String(r.pointCount);$("gpsEditIndex").value="1";$("gpsArchiveEdit").hidden=false;
   if(d.kind==="tmar-gis-spatial-track")loadEditPoint()
 }
 function loadEditPoint(){
   if(!editing||editing.doc.kind!=="tmar-gis-spatial-track")return;
   let n=num("gpsEditIndex")-1;if(!Number.isInteger(n)||n<0||n>=editing.row.pointCount)throw Error("INVALID_POINT_INDEX");
   editing.point=null;
   for(const s of editing.doc.segments){if(n<s.points.length){editing.point=s.points[n];$("gpsEditLat").value=String(editing.point.lat);$("gpsEditLon").value=String(editing.point.lon);return}n-=s.points.length}
 }
 function applyEditPoint(){if(!editing?.point)throw Error("INVALID_POINT_INDEX");const a=num("gpsEditLat"),b=num("gpsEditLon");if(Math.abs(a)>90||Math.abs(b)>180)throw Error("INVALID_COORDINATE");editing.point.lat=a;editing.point.lon=b;amsg("pointApplied")}
 function cancelEdit(){editing=null;$("gpsArchiveEdit").hidden=true}
 async function commitEdit(){await act(async()=>{if(!editing)return;const d=editing.doc,r=editing.row,style={...styleOf(d),color:$("gpsEditColor").value,lineStyle:$("gpsEditLine").value,width:num("gpsEditWidth"),opacity:num("gpsEditOpacity")/100},name=$("gpsEditName").value.trim();if(d.kind==="tmar-gis-spatial-track"){d.name=name;d.style=style;await j.replaceImportedTrack(r.id,r.rev,d)}else await j.updateSavedConfig(r.id,r.rev,{...d.config,name,style});cancelEdit();await refreshArchive();amsg("saved");notify()},true)}
 function crc32(a){let c=0xffffffff;for(const b of a){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(c^0xffffffff)>>>0}
 async function boundedKmz(ab){
   const u=new Uint8Array(ab),v=new DataView(ab),MAX=32*1024*1024;if(u.length<22||u.length>MAX)throw Error("KMZ_SIZE");
   let end=-1;for(let i=u.length-22;i>=Math.max(0,u.length-65557);i--)if(v.getUint32(i,true)===0x06054b50&&i+22+v.getUint16(i+20,true)===u.length){end=i;break}
   if(end<0||v.getUint16(end+4,true)||v.getUint16(end+6,true))throw Error("INVALID_KMZ");
   const n=v.getUint16(end+10,true),sz=v.getUint32(end+12,true),off=v.getUint32(end+16,true);if(!n||n>10000||v.getUint16(end+8,true)!==n||off+sz!==end)throw Error("INVALID_KMZ_DIRECTORY");
   let q=off;const entries=[],dec=new TextDecoder("utf-8",{fatal:true});
   for(let i=0;i<n;i++){
     if(q+46>end||v.getUint32(q,true)!==0x02014b50)throw Error("INVALID_KMZ_ENTRY");
     const flags=v.getUint16(q+8,true),method=v.getUint16(q+10,true),crc=v.getUint32(q+16,true),compressed=v.getUint32(q+20,true),size=v.getUint32(q+24,true),nl=v.getUint16(q+28,true),el=v.getUint16(q+30,true),cl=v.getUint16(q+32,true),loc=v.getUint32(q+42,true);
     if(q+46+nl+el+cl>end)throw Error("INVALID_KMZ_ENTRY");
     const name=dec.decode(u.subarray(q+46,q+46+nl));q+=46+nl+el+cl;if(!/\.kml$/i.test(name))continue;
     if(flags&1||![0,8].includes(method)||!size||size>MAX||compressed>MAX||loc+30>off||v.getUint32(loc,true)!==0x04034b50)throw Error("UNSUPPORTED_KMZ_ENTRY");
     const a=v.getUint16(loc+26,true),b=v.getUint16(loc+28,true),start=loc+30+a+b;
     if(v.getUint16(loc+8,true)!==method||start+compressed>off||dec.decode(u.subarray(loc+30,loc+30+a))!==name)throw Error("INVALID_KMZ_LOCAL");entries.push({name,method,crc,size,start,compressed})
   }
   if(q!==end)throw Error("INVALID_KMZ_DIRECTORY");
   const docs=entries.filter(e=>e.name.toLowerCase()==="doc.kml"),e=docs.length===1?docs[0]:entries.length===1?entries[0]:null;if(!e)throw Error("AMBIGUOUS_KMZ");
   const raw=u.subarray(e.start,e.start+e.compressed);let data;
   if(e.method===0)data=raw;
   else{
     if(typeof DecompressionStream!=="function")throw Error("DEFLATE_UNAVAILABLE");
     const reader=new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(),parts=[];let total=0;
     try{for(;;){const r=await reader.read();if(r.done)break;total+=r.value.length;if(total>e.size||total>MAX)throw Error("KMZ_INFLATE_LIMIT");parts.push(r.value)}}catch(err){try{await reader.cancel()}catch(_){}throw err}
     data=new Uint8Array(total);let o=0;for(const b of parts){data.set(b,o);o+=b.length}
   }
   if(data.length!==e.size||crc32(data)!==e.crc)throw Error("KMZ_INTEGRITY");return dec.decode(data)
 }
 const JSON_LIMIT=96*1024*1024;
 async function importFiles(files){
   if(!files.length)return;
   await act(async()=>{
     if(files.length>10)throw Error("IMPORT_FILE_COUNT");
     const token=gisSpatialImportAcquire("gps-extended");if(!token)throw Error("IMPORT_BUSY");
     try{
       const docs=[];let total=0,json=null;
       for(const file of files){
         const ext=file.name.split(".").at(-1).toLowerCase();if(file.size>(ext==="json"?JSON_LIMIT:32*1024*1024))throw Error("FILE_SIZE_LIMIT");
         if(ext==="json"){if(files.length!==1)throw Error("JSON_SINGLE_FILE_ONLY");json=JSON.parse(await file.text());break}
         const xml=ext==="kmz"?await boundedKmz(await file.arrayBuffer()):await file.text(),r=j.spatialCodec.parse(xml,ext);
         if(r.unsupported.length){amsg("mixed");return}
         if(!r.tracks.length)throw Error("NO_TRACKS");total+=r.pointCount;if(total>j.spatialCodec.limits.pointsPerFile)throw Error("FILE_POINTS_CAP");docs.push(...r.tracks)
       }
       if(json){
         if(json.kind==="tmar-gis-gps-archive")await j.restoreArchive(json);
         else if(json.kind==="tmar-gis-spatial-track")await j.restoreImportedTracks([json]);
         else if(json.kind==="tmar-gis-gps-recording")await j.restore(json);
         else throw Error("UNSUPPORTED_JSON")
       }else await j.restoreImportedTracks(docs);
       await refreshArchive();if(!current)await loadDraft();amsg("imported",json?"JSON":fmt(total,0)+" pt");notify()
     }finally{gisSpatialImportRelease(token)}
   },true)
 }
 async function backup(){await act(async()=>{const b=JSON.stringify(await j.archiveBackup());if(new Blob([b]).size>JSON_LIMIT)throw Error("BACKUP_FILE_SIZE_LIMIT");downloadBlob(b,"tmar-gps-archive-"+new Date().toISOString().slice(0,10)+".json","application/json")},true)}
 function open(){
   const d=$("gpsRecorderDialog");if(!d)return;
   if(!d.open){const gis=document.body.classList.contains("gis-mode");d.setAttribute("aria-modal",gis?"false":"true");if(gis)d.show();else d.showModal();gisPanelApplyLayout(d,gpsRecorderPanelOpts())}
   gisPanelBringToFront(d);update()
 }
 function minimize(){const d=$("gpsRecorderDialog");if(d.open){minimizing=true;d.close()}$("btnGpsRecorder").focus();update()}
 function close(){interrupt("closedPause");const d=$("gpsRecorderDialog");if(d.open)d.close();$("btnGpsRecorder").focus()}
 async function assertResetAllowed(){
   if(!ready)throw Error("GPS_JOURNAL_UNAVAILABLE");
   if(busy||watch!==null||writing||pending.length||(await j.list()).some(r=>r.status==="recording"))throw Error(tr("resetBusy"))
 }
 async function clearForFullReset(){
   await assertResetAllowed();resetting=true;update();
   try{await j.clearJournalForFullReset();current=null;readDraft(null);rows=[];visibleDocs.clear();selected.clear();cancelEdit();notify();drawSoon();renderList()}
   catch(e){resetting=false;update();throw e}
 }
 function resetAborted(){resetting=false;update()}
 async function boot(){
   if(!$("gpsRecorderDialog"))return;
   $("gpsName").value=tr("draftName");
   const d=$("gpsRecorderDialog"),opts=gpsRecorderPanelOpts();gisPanelAttachDrag(d,opts);gisPanelAttachResize(d,opts);gisPanelAttachBringToFront(d);
   const on=(id,fn)=>$(id).addEventListener("click",fn);
   on("btnGpsRecorder",open);on("gpsRecorderMinBtn",minimize);on("gpsRecorderCloseBtn",close);
   d.addEventListener("cancel",e=>{e.preventDefault();close()});
   d.addEventListener("close",()=>{if(minimizing)minimizing=false;else if(watch!==null)interrupt("closedPause");update()});
   on("gpsRecorderConfigBtn",()=>{const x=$("gpsRecorderSettings");x.hidden=!x.hidden;x.open=!x.hidden;$("gpsRecorderConfigBtn").setAttribute("aria-expanded",String(!x.hidden));gisPanelSyncBodySize(d,gpsRecorderPanelOpts())});
   on("gpsStart",()=>void start());on("gpsPause",()=>void pause());on("gpsStop",()=>void stop());on("gpsSave",()=>void save());on("gpsDiscard",()=>void discard());on("gpsRecover",()=>void recover());on("gpsRetry",()=>void retry());
   on("gpsExport",()=>void act(()=>exportDocument(current.id,$("gpsExportFormat").value)));
   on("gpsSavePrefs",()=>void act(async()=>{await j.writePreferences(config());msg("prefSaved")}));
   on("gpsCompassEnable",()=>{void sensors.enableCompassFromGesture().then(()=>update())});
   on("gpsRecenter",()=>{const p=fresh();if(p)gisMapCenterOnLatLon(p.lat,p.lon,{skipZoomBump:true});else msg("noFix")});
   on("gpsArchiveImport",()=>$("gpsArchiveFile").click());
   $("gpsArchiveFile").addEventListener("change",e=>{const a=Array.from(e.target.files||[]);e.target.value="";void importFiles(a)});
   for(const [id,v] of [["gpsArchiveShow",true],["gpsArchiveHide",false]])on(id,()=>void act(async()=>{if(!selected.size){amsg("selectFirst");return}await j.setVisibility([...selected],v);await refreshArchive();notify()},true));
   on("gpsArchiveBackup",()=>void backup());on("gpsEditCancel",cancelEdit);
   on("gpsEditLoadPoint",()=>{try{loadEditPoint()}catch(e){error(e,true)}});on("gpsEditApplyPoint",()=>{try{applyEditPoint()}catch(e){error(e,true)}});on("gpsEditCommit",()=>void commitEdit());
   document.addEventListener("visibilitychange",()=>{if(document.hidden){if(watch!==null||current?.status==="recording"&&current.ownedByCaller||busy)interrupt("hiddenPause");else sensors.stop("hiddenPause")}});
   window.addEventListener("pagehide",()=>{if(watch!==null||current?.status==="recording"&&current.ownedByCaller)interrupt("hiddenPause");else sensors.stop("hiddenPause")});
   document.addEventListener("pointerdown",e=>{if(e.target?.closest?.("#miniMap .tile-map"))$("gpsFollow").checked=false},true);
   window.addEventListener("resize",()=>{if(d.open&&document.body.classList.contains("gis-mode"))gisPanelApplyLayout(d,gpsRecorderPanelOpts());drawSoon()});
   update();amsg("loading");
   try{
     await j.open();applyConfig(await j.readPreferences()||defaultConfig());await loadDraft();ready=true;await refreshArchive();amsg("");
     if(typeof BroadcastChannel==="function"){
       channel=new BroadcastChannel("tmar-gps-journal-v1");
       channel.onmessage=async e=>{if(e.data?.kind!=="changed"||resetting)return;try{if(current?.status==="recording"&&current.ownedByCaller){const r=await j.read(current.id);if(!r||!r.ownedByCaller||r.status!=="recording"){disarm("foreign");current=r;writeFault=pending.length?Error("OWNERSHIP_LOST"):null;msg("foreign")}}await refreshArchive()}catch(e){error(e,true)}}
     }
     syncLanguage()
   }catch(e){ready=false;error(e,true);error(e)}
   setInterval(()=>{if(d.open||watch!==null){if(!state.forceOffline&&$("gpsFollow").checked){$("gpsFollow").checked=false;msg("followDisabled")}update();if(watch!==null)drawSoon()}},1000)
 }
 return {boot,open,syncLanguage,renderOverlay,assertResetAllowed,clearForFullReset,resetAborted};
})();
