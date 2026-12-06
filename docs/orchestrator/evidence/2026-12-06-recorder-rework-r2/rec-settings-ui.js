 // Recorder preferences: persisted settings/history, separate from track data.
 const fieldKeys=["speed","distance","elapsed","count","altitude","accuracy","course","compass"];
 let settingsEnvelope=null,configChanging=false,navNetConsent=false;
 function defaultRecorderSettings(c=defaultConfig()){
   return {config:{...c,name:tr("draftName")},fields:fieldKeys.slice(),projection:false,projectionMetres:100,dock:"free"};
 }
 function initialEnvelope(c){
   return {schema:2,revision:0,present:defaultRecorderSettings(c||defaultConfig()),past:[],future:[]};
 }
 function applyFieldMask(){
   const fields=settingsEnvelope?.present.fields||fieldKeys;
   for(const key of fieldKeys){
     const input=$("gpsField_"+key),cell=document.querySelector('#gpsRecorderStats [data-gps-field="'+key+'"]');
     if(input)input.checked=fields.includes(key);
     if(cell)cell.hidden=!fields.includes(key);
   }
 }
 function applyDock(){
   const d=$("gpsRecorderDialog"),dock=settingsEnvelope?.present.dock;
   if(!d?.open||!["left","right","top"].includes(dock))return;
   const o=gpsRecorderPanelOpts(),r=d.getBoundingClientRect(),work=$("gisMapMount")?.getBoundingClientRect();
   if(!r.width||!r.height)return;
   const pad=o.pad??8;
   const L=Math.max(pad,work?.left??pad),R=Math.min(innerWidth-pad,work?.right??innerWidth-pad);
   const T=Math.max(pad,gisPanelSafeTop(o),work?.top??pad);
   const x=dock==="left"?L:dock==="right"?R-r.width:(L+R-r.width)/2;
   const y=dock==="top"?T:r.top;
   const rect=gisPanelClampRect({left:x,top:y,w:r.width,h:r.height},o);
   gisPanelSetLayout(o.key,{...rect,touched:true},o);gisPanelApplyLayout(d,o);scheduleSaveUiState();
 }
 function snapDock(){
   const d=$("gpsRecorderDialog"),r=d.getBoundingClientRect(),o=gpsRecorderPanelOpts(),work=$("gisMapMount")?.getBoundingClientRect();
   const pad=o.pad??8,L=Math.max(pad,work?.left??pad),R=Math.min(innerWidth-pad,work?.right??innerWidth-pad),T=Math.max(pad,gisPanelSafeTop(o),work?.top??pad);
   const choices=[["left",Math.abs(r.left-L)],["right",Math.abs(r.right-R)],["top",Math.abs(r.top-T)]].sort((a,b)=>a[1]-b[1]);
   const dock=choices[0][1]<=24?choices[0][0]:"free";
   if(settingsEnvelope?.present.dock!==dock){$("gpsDock").value=dock;void changeRecorderSettings("change");}
   else applyDock();
 }
 function applyRecorderSettings(){
   const v=settingsEnvelope?.present;if(!v)return;
   applyConfig(current?.config?{...v.config,name:current.config.name}:v.config);
   applyFieldMask();$("gpsProjection").checked=v.projection;$("gpsProjectionMetres").value=String(v.projectionMetres);$("gpsDock").value=v.dock;
   updateStylePreview();applyDock();
 }
 function readRecorderSettingsUi(){
   return {config:{...config(),name:tr("draftName")},fields:fieldKeys.filter(k=>$("gpsField_"+k).checked),projection:$("gpsProjection").checked,projectionMetres:num("gpsProjectionMetres"),dock:$("gpsDock").value};
 }
 function copySetting(x){return JSON.parse(JSON.stringify(x))}
 function updateStylePreview(){
   const line=$("gpsStylePreviewLine");if(!line)return;
   line.setAttribute("stroke",$("gpsColor").value);line.setAttribute("stroke-width",$("gpsWidth").value);line.setAttribute("stroke-opacity",String(Number($("gpsOpacity").value)/100));
   line.setAttribute("stroke-dasharray",$("gpsLine").value==="dashed"?"9 5":$("gpsLine").value==="dotted"?"1 5":"none");
 }
 async function reloadRecorderSettings(){
   const e=await j.readRecorderSettings();
   settingsEnvelope=e||initialEnvelope(await j.readPreferences());
   applyRecorderSettings();
 }
 async function changeRecorderSettings(kind){
   if(!ready||busy||resetting||refreshingPeer||!settingsEnvelope||writeFault){applyRecorderSettings();return false}
   const old=settingsEnvelope,previous=copySetting(old.present),next=copySetting(old);
   try{
     if(kind==="undo"){
       if(!next.past.length)return false;next.future=[previous,...next.future].slice(0,5);next.present=next.past.pop();
     }else if(kind==="redo"){
       if(!next.future.length)return false;next.past=[...next.past,previous].slice(-5);next.present=next.future.shift();
     }else{
       next.present=kind==="defaults"?defaultRecorderSettings():readRecorderSettingsUi();
       if(JSON.stringify(next.present)===JSON.stringify(previous))return true;
       next.past=[...next.past,previous].slice(-5);next.future=[];
     }
   }catch(e){error(e);applyRecorderSettings();return false}
   next.revision=old.revision+1;
   const success=await act(async()=>{
     // Freeze new append transactions, not acquisition. Accepted points remain queued.
     configChanging=true;
     try{
       if(writing)await writing;
       if(writeFault)throw Error("WRITE_UNCONFIRMED");
       const result=await j.commitRecorderSettings(next,old.revision,current?{id:current.id,rev:current.rev}:null);
       settingsEnvelope=result.envelope;if(result.draft)current=result.draft;
       applyRecorderSettings();notify();drawSoon();
     }finally{
       configChanging=false;
       if(pending.length&&!writeFault)void pump();
     }
   });
   if(!success){
     // A peer can have changed settings. Reload committed values, never overwrite.
     try{await reloadRecorderSettings()}catch(_){applyRecorderSettings()}
   }
   update();return success;
 }
 function openStyle(){if(!$("gpsStyleDialog").open){updateStylePreview();$("gpsStyleDialog").showModal()}}
 function closeStyle(){if($("gpsStyleDialog").open)$("gpsStyleDialog").close()}
 function stepSetting(id,dir){
   const e=$(id);if(!e||e.disabled)return;
   try{if(e.value==="")e.value=e.min||"1";if(dir>0)e.stepUp();else e.stepDown();e.dispatchEvent(new Event("change",{bubbles:true}));}catch(err){error(err)}
 }
 function enableCompassForRecorder(retry=false){
   const c=sensors.readCompass(),cap=sensors.capability();
   if(!cap.orientationAPI){update();return}
   if(["available","requesting","waiting-for-reading","no-fresh-reading"].includes(c.status))return;
   if(!retry&&["permission-denied","gesture-required"].includes(c.status))return;
   const promise=sensors.enableCompassFromGesture();update();void promise.then(()=>{update();nav.refresh();drawSoon()});
 }
 function gpsCameraNetworkPolicy(){
   const root=$("miniMap");if(root)root._gpsCameraCacheOnly=!navNetConsent;
 }
 function trueDirection(p){
   const compass=gpsNavMagneticToTrue(sensors.readCompass(),p,Date.now(),date=>wmmGetModel(date));
   if(compass.ok)return compass.bearing;
   if(finite(p?.heading)&&p.heading>=0&&p.heading<360&&finite(p.speed)&&p.speed>=.5)return p.heading;
   return null;
 }
 function projectedFix(p,bearing,metres){
   const k=Math.PI/180,lat=p.lat*k,lon=p.lon*k,a=bearing*k,d=metres/6371000;
   const lat2=Math.asin(Math.max(-1,Math.min(1,Math.sin(lat)*Math.cos(d)+Math.cos(lat)*Math.sin(d)*Math.cos(a))));
   const lon2=lon+Math.atan2(Math.sin(a)*Math.sin(d)*Math.cos(lat),Math.cos(d)-Math.sin(lat)*Math.sin(lat2));
   return {lat:lat2/k,lon:normalizeLon(lon2/k)};
 }
