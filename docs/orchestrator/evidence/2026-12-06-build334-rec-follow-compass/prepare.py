from pathlib import Path
import hashlib,re
d=Path(__file__).parent
raw=(d.parent/'rec-panel-update/build333-release.html').read_bytes()
assert hashlib.sha256(raw).hexdigest()=='e52aaa14c366621a5f37a3edd8bca9674e3e364e7bedb38f393b7a8a8abc3161'
s=raw.decode()
changes=[]
def rep(a,b,name):
 global s
 assert s.count(a)==1,(name,s.count(a))
 s=s.replace(a,b,1);changes.append(name)
rep('const APP_BUILD_NUM = 333;','const APP_BUILD_NUM = 334;','build')
rep('const APP_BUILD_ID = "GPS-TRACK-RECORDING-A-FIX1";','const APP_BUILD_ID = "GPS-TRACK-RECORDING-A-FIX2";','id')
rep('const APP_BUILD_DETAIL = "Pannello REC adattivo e continuità raster durante lo zoom.";','const APP_BUILD_DETAIL = "REC: autocentro esplicito e stato bussola visibile.";','detail')
rep('/* Raster fallback belongs to the same geographic plane as current tiles. */', '''/* REC camera and sensor feedback: foreground-only, existing sensor adapter. */
#gpsRecorderDialog #gpsFollowRow {display:flex;align-items:center;flex-wrap:wrap;gap:.4em;margin:.45em 0}
#gpsRecorderDialog #gpsFollowRow label {flex:1 1 auto;min-width:0;min-height:2.3em;margin:0}
#gpsRecorderDialog #gpsFollowRow label input {flex:none}
#gpsRecorderDialog #gpsFollowRow button {flex:0 0 auto}
#gpsRecorderDialog #gpsFollowHint {font-size:.86em;color:#475569;overflow-wrap:anywhere}
#gpsRecorderDialog #gpsCompassEnable {display:inline-flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:.32em}
#gpsCompassEnable .gps-compass-dot {width:.72em;height:.72em;flex:none;border-radius:50%;background:#7b8795}
#gpsRecorderDialog #gpsCompassEnable[data-compass-state="available"] {background:#dcfce7;border-color:#198046;color:#14532d}
#gpsCompassEnable[data-compass-state="available"] .gps-compass-dot {background:#15803d}
#gpsRecorderDialog #gpsCompassEnable[data-compass-state="waiting"] {background:#fef3c7;border-color:#a16207;color:#713f12}
#gpsCompassEnable[data-compass-state="waiting"] .gps-compass-dot {background:#ca8a04}
#gpsRecorderDialog #gpsCompassEnable[data-compass-state="error"] {background:#fee2e2;border-color:#b91c1c;color:#991b1b}
#gpsCompassEnable[data-compass-state="error"] .gps-compass-dot {background:#dc2626}
#gpsCompassStateLabel {font-size:.86em;overflow-wrap:anywhere}
#gpsCompassHint {font-size:.86em;line-height:1.35;color:#475569;margin:.3em 0;overflow-wrap:anywhere}
@media (pointer:coarse),(max-width:600px){#gpsRecorderDialog #gpsFollowRow label {min-height:44px}}
/* Raster fallback belongs to the same geographic plane as current tiles. */''','css')
rep('   scaleDown:["Riduci dimensioni e caratteri"', '''   autoCenter:["Autocentro","Auto-center","Recentrage auto"],
   autoCenterOff:["Autocentro disattivato","Auto-center off","Recentrage auto désactivé"],
   autoCenterOn:["Segue la posizione durante REC","Follows position during REC","Suit la position pendant REC"],
   autoCenterOffline:["Attiva Offline forzato per l’autocentro","Enable forced offline for auto-center","Activer hors ligne forcé pour le recentrage"],
   autoCenterWait:["In attesa del primo fix dopo Avvia","Waiting for first fix after Start","En attente de la position après Démarrer"],
   autoCenterManual:["Autocentro sospeso: riattivalo per seguire","Auto-center suspended: re-enable to follow","Recentrage suspendu : réactiver pour suivre"],
   compassOff:["Disattivata","Off","Désactivée"],
   compassWaiting:["In attesa","Waiting","En attente"],
   compassRequest:["Autorizzazione","Permission","Autorisation"],
   compassNoReading:["Nessuna lettura","No reading","Aucune lecture"],
   compassDenied:["Permesso negato","Permission denied","Autorisation refusée"],
   compassUnavailable:["Non disponibile","Unavailable","Indisponible"],
   compassGesture:["Premi per autorizzare","Tap to authorize","Appuyer pour autoriser"],
   compassHint:["Abilita o disabilita la bussola; per orientare la mappa scegli Direzione in alto (offline forzato).","Toggle compass; choose Direction up for map orientation (forced offline).","Activer ou désactiver la boussole ; choisir Direction en haut (hors ligne forcé)."],
   scaleDown:["Riduci dimensioni e caratteri"''','translations')
rep('lastFollow=0,statusKey=','lastFollow=0,centerPending=false,followSuspended=false,statusKey=','state')
# The canonical navigation tool guard is shared with the new camera actions.
a=s.index('const tmarGpsIntegration=')
m=re.search(r'   toolBusy:(\(\)=>!!\([^\r\n]+\)),\n',s[a:])
assert m
expr=m.group(1)
rep('   toolBusy:'+expr+',\n','   toolBusy:mapToolsBusy,\n','reuse tool guard')
rep(' const nav=createGpsNavigationRotation(window,{',' const mapToolsBusy='+expr+';\n const nav=createGpsNavigationRotation(window,{','shared tool guard')
rep(' function updateFixQuality(p,rec){',''' function currentCenterFix(){
   const p=fresh();if(p)return p;
   const f=typeof _gisMapGpsFixTransient!=="undefined"?_gisMapGpsFixTransient:null;
   if(!f||!finite(f.tsMs)||Date.now()-f.tsMs< -1000||Date.now()-f.tsMs>20000||
      !finite(f.lat)||!finite(f.lon)||Math.abs(f.lat)>90||Math.abs(f.lon)>180)return null;
   return {lat:f.lat,lon:f.lon,ts:f.tsMs};
 }
 function centerOnFix(p,automatic=false){
   if(!p||document.hidden||mapToolsBusy()||automatic&&!state.forceOffline)return false;
   const root=$("miniMap"),map=root?.querySelector(".tile-map");
   if(!root||!map||map.classList.contains("dragging"))return false;
   const anchor=anchorLatLonForTileMapRender()||p,z=state.mapZoom||11;
   const lat=Math.max(-85.05,Math.min(85.05,p.lat)),lon=normalizeLon(p.lon);
   let target={lat,lon};
   try{
     const u=gisMapUsableRect(root),v=gisMapTileMathViewport(root);
     // Existing north-up usable-rect centering; rotated map is centered at its rotation origin.
     if(nav.mode()==="north"&&u&&!u.fallback)target=gisMapOffsetVC(root,lat,lon,z,u);
     const old=state.viewCenter;
     if(automatic&&old&&v.W>0&&v.H>0){
       const dx=Math.abs(lonToTileX(normalizeLon(target.lon-old.lon),z)-lonToTileX(0,z))*256;
       const dy=Math.abs(latToTileY(target.lat,z)-latToTileY(old.lat,z))*256;
       if(dx<2&&dy<2)return true;
     }
     mapZoomFocusClear();state.viewCenter={lat:target.lat,lon:target.lon};
     renderTileMap(anchor.lat,anchor.lon,z);return true;
   }catch(_){return false}
 }
 function followFix(p){
   if(!state.forceOffline||!fresh()||!p)return;
   if(!centerPending&&!$("gpsFollow").checked)return;
   const now=Date.now();
   if(!centerPending&&now-lastFollow<2000)return;
   if(centerOnFix(p,true)){centerPending=false;lastFollow=now}
 }
 function updateFollowUI(){
   const f=$("gpsFollow"),hint=$("gpsFollowHint");
   f.disabled=!state.forceOffline;
   if(!state.forceOffline){f.checked=false;centerPending=false;followSuspended=false}
   const text=tr(!state.forceOffline?"autoCenterOffline":f.checked?(fresh()?"autoCenterOn":"autoCenterWait"):followSuspended?"autoCenterManual":"autoCenterOff");
   if(hint.textContent!==text)hint.textContent=text;
 }
 function updateCompassUI(c){
   const b=$("gpsCompassEnable"),out=$("gpsCompassStateLabel");
   let kind="idle",text=tr("compassOff"),pressed=false;
   if(c.status==="available"&&finite(c.degrees)){
     kind="available";pressed=true;text=fmt(c.degrees,0)+"° "+(c.reference==="magnetic"?"M":"E");
   }else if(c.status==="requesting"||c.status==="waiting-for-reading"){
     kind="waiting";pressed=true;text=tr(c.status==="requesting"?"compassRequest":"compassWaiting");
   }else if(c.status==="no-fresh-reading"){
     kind="waiting";pressed=true;text=tr("compassNoReading");
   }else if(["permission-denied","unavailable","gesture-required"].includes(c.status)){
     kind="error";text=tr(c.status==="permission-denied"?"compassDenied":c.status==="gesture-required"?"compassGesture":"compassUnavailable");
   }
   if(b.dataset.compassState!==kind)b.dataset.compassState=kind;
   if(out.textContent!==text)out.textContent=text;
   b.setAttribute("aria-pressed",String(pressed));b.setAttribute("aria-label",tr("enableCompass")+" · "+text);b.title=tr("enableCompass")+" · "+text;
   b.disabled=!ready||!$("gpsRecorderDialog").open||busy||c.status==="requesting";
 }
 function toggleCompass(){
   const c=sensors.readCompass();
   if(["available","waiting-for-reading","no-fresh-reading"].includes(c.status)){sensors.stop("inactive");update();nav.refresh();return}
   const pending=sensors.enableCompassFromGesture();update();
   void pending.then(()=>{update();nav.refresh()});
 }
 function updateFixQuality(p,rec){''','camera and compass helpers')
rep('   $("gpsCompassEnable").disabled=!ready||!$("gpsRecorderDialog").open||busy;$("gpsRecenter").disabled=!fresh();','   $("gpsRecenter").disabled=!currentCenterFix();','recenter availability')
rep('   $("gpsFollow").disabled=!state.forceOffline;if(!state.forceOffline)$("gpsFollow").checked=false;','   updateFollowUI();','follow UI')
rep('   const p=fresh(),c=sensors.readCompass();updateFixQuality(p,rec);','   const p=fresh(),c=sensors.readCompass();updateFixQuality(p,rec);updateCompassUI(c);','compass UI')
rep(' function disarm(reason){nav.north();generation++;',' function disarm(reason){centerPending=false;lastFollow=0;nav.north();generation++;','disarm clears pending')
rep('   const p=normalize(pos);if(!p)return;lastObserved=p.ts;lastFix=p;sensors.ingestPosition(pos);','   const p=normalize(pos);if(!p)return;lastObserved=p.ts;lastFix=p;sensors.ingestPosition(pos);\n   followFix(p);','follow every fresh fix before sampling')
rep('   if($("gpsFollow").checked&&state.forceOffline&&Date.now()-lastFollow>2000){lastFollow=Date.now();try{gisMapCenterOnLatLon(p.lat,p.lon,{skipZoomBump:true})}catch(_){}}\n','', 'remove sampling-dependent follow')
rep('     msg("waiting");\n     try{const id=navigator.geolocation.watchPosition','     centerPending=!!state.forceOffline;lastFollow=0;followSuspended=false;\n     msg("waiting");\n     try{const id=navigator.geolocation.watchPosition','center first fix after explicit Start')
rep(' function open(){\n   const d=$("gpsRecorderDialog");if(!d)return;',' function open(recenter=false){\n   const d=$("gpsRecorderDialog");if(!d)return;','open explicit camera flag')
rep('   gisPanelBringToFront(d);refreshPanelScale();update()\n }\n function minimize()', '''   gisPanelBringToFront(d);refreshPanelScale();
   if(recenter){
     const p=currentCenterFix();
     if(p)centerOnFix(p,false);
     else if(watch!==null&&state.forceOffline)centerPending=true;
   }
   update()
 }
 function minimize()''','REC recenter existing fix')
rep('   on("btnGpsRecorder",open);on("gpsRecorderMinBtn",minimize);','   on("btnGpsRecorder",()=>open(true));on("gpsRecorderMinBtn",minimize);','explicit REC click')
rep('   on("gpsCompassEnable",()=>{void sensors.enableCompassFromGesture().then(()=>{update();nav.refresh()})});\n   on("gpsRecenter",()=>{const p=fresh();if(p)gisMapCenterOnLatLon(p.lat,p.lon,{skipZoomBump:true});else msg("noFix")});','''   on("gpsCompassEnable",toggleCompass);
   on("gpsRecenter",()=>{const p=currentCenterFix();if(p)centerOnFix(p,false);else msg("noFix")});
   $("gpsFollow").addEventListener("change",()=>{
     followSuspended=false;centerPending=false;lastFollow=0;
     if($("gpsFollow").checked&&state.forceOffline){const p=fresh();if(p)followFix(p)}
     update()
   });''','follow/compass actions')
rep('   document.addEventListener("pointerdown",e=>{if(e.target?.closest?.("#miniMap .tile-map"))$("gpsFollow").checked=false},true);','''   document.addEventListener("pointerdown",e=>{
     const map=e.target?.closest?.("#miniMap .tile-map");
     if(!map||!mapZoomFocusIsNeutralMapTarget(e.target,map,map.querySelector(".tile-layer")))return;
     if($("gpsFollow").checked||centerPending){$("gpsFollow").checked=false;centerPending=false;followSuspended=true;updateFollowUI()}
   },true);''','manual browse suspends follow, zoom controls do not')
rep('   <label class="gps-check"><input id="gpsFollow" type="checkbox"><span data-gps-i="follow">Segui posizione (solo offline forzato)</span></label>\n','', 'remove hidden autocenter')
rep('  <section id="gpsRecorderSettings" hidden aria-labelledby="gpsSettingsTitle">','''  <div id="gpsFollowRow"><label class="gps-check"><input id="gpsFollow" type="checkbox" aria-describedby="gpsFollowHint"><span data-gps-i="autoCenter">Autocentro</span></label><button type="button" id="gpsRecenter" data-gps-i="recenter">Ricentra</button></div>
  <div id="gpsFollowHint" role="status" class="gps-note">Autocentro disattivato</div>
  <div class="gps-row"><button type="button" id="gpsCompassEnable" data-compass-state="idle" aria-pressed="false" aria-describedby="gpsCompassHint"><span class="gps-compass-dot" aria-hidden="true"></span><span data-gps-i="enableCompass">Bussola</span><span id="gpsCompassStateLabel">Disattivata</span></button></div>
  <div id="gpsCompassHint" data-gps-i="compassHint">Abilita o disabilita la bussola; per orientare la mappa scegli Direzione in alto (offline forzato).</div>
  <section id="gpsRecorderSettings" hidden aria-labelledby="gpsSettingsTitle">''','visible controls')
rep('   <button type="button" id="gpsCompassEnable" data-gps-i="enableCompass">Bussola</button>\n   <button type="button" id="gpsRecenter" data-gps-i="recenter">Ricentra</button>\n','', 'remove old compass and recenter')
assert s.count('id="gpsFollow"')==1 and s.count('id="gpsCompassEnable"')==1 and s.count('id="gpsRecenter"')==1
out=d/'build334.html';out.write_bytes(s.encode())
tail=s.rfind('\n</script>');init=s.rfind('document.addEventListener("DOMContentLoaded", init);',0,tail)
start=[m for m in re.finditer(r'^<script(?: [^>\r\n]*)?>\r?$',s,re.M) if m.start()<init][-1]
(d/'main-check.js').write_text(s[start.end():tail])
print('ANCHORS',len(changes),'BYTES',out.stat().st_size,'SHA256',hashlib.sha256(out.read_bytes()).hexdigest())
