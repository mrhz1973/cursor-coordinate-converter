async function runIntegrationTests(){
 const tests=[],wait=async(f,m,ms=20000)=>{const end=Date.now()+ms;while(Date.now()<end){if(await f())return;await new Promise(r=>setTimeout(r,30))}throw Error("TIMEOUT "+m+" / "+document.getElementById("gpsRecorderStatus")?.textContent)};
 const eq=(a,b,m)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error((m||"different")+": "+JSON.stringify([a,b]).slice(0,400))},ok=(v,m)=>{if(!v)throw Error(m||"assertion")};
 const $=id=>document.getElementById(id),click=id=>$(id).click(),fake=window.__tmarFakeGps;
 const j=createGpsJournal(window);await j.open();
 const idle=()=>!$("gpsArchiveImport").disabled,env=()=>j.readRecorderSettings();
 async function test(name,fn){await fn();tests.push({name,pass:true});console.log("TEST_PASS "+name)}
 async function change(id,value){await wait(idle,"idle");const old=(await env())?.revision??0,e=$(id);ok(!e.disabled,id+" disabled");
  if(e.type==="checkbox")e.checked=value;else e.value=String(value);
  e.dispatchEvent(new Event("change",{bubbles:true}));await wait(async()=> ((await env())?.revision??0)>old&&idle(),"setting "+id)}
 async function settingAction(id){await wait(idle,"idle");const old=(await env())?.revision??0;ok(!$(id).disabled,id+" disabled");click(id);await wait(async()=>((await env())?.revision??0)>old&&idle(),id)}
 let t=Date.now()-5000;
 function emit(lat,lon,heading=60){t=Math.max(t+1001,Date.now()-1000);fake.emit({timestamp:t,coords:{latitude:lat,longitude:lon,accuracy:4,altitude:100,altitudeAccuracy:3,speed:2,heading}})}
 function map(){return $("miniMap").querySelector(".tile-map")}
 function center(){return {...state.viewCenter}}
 function rotated(){return map()?.classList.contains("gps-nav-rotated")}
 const prefsPolicy=()=>({offline:state.forceOffline,strict:state.opsecStrict,geocode:state.geocodeEnabled,reverse:state.geocodeReverseAuto,batch:state.geocodeBatchLoc});
 let policy,finalId,finalPoints,finalSettings;
 await test("boot and build marker, no implicit GPS or compass",async()=>{
  await wait(idle,"boot");eq(APP_BUILD_ID,"GPS-TRACK-RECORDING-A-FIX4");eq($("appBuildMobile").textContent,"B"+APP_BUILD_NUM);
  ok($("appBuildSettings").textContent.includes(APP_BUILD_ID));eq(fake.watches,0);eq(window.__qaCompassRequests,0);
  state.forceOffline=false;state.opsecStrict=true;state.geocodeEnabled=false;state.geocodeReverseAuto=false;state.geocodeBatchLoc=false;updateNetStatus();policy=prefsPolicy();mapToolDeactivateAll();state.track.pickMode=false;
  state.viewCenter={lat:.01,lon:.01};state.mapZoom=14;renderTileMap(.01,.01,14);
 });
 await test("REC trazia toggles panel; compass permission from explicit gesture; finish hidden",async()=>{
  click("btnGpsRecorder");ok($("gpsRecorderDialog").open);eq(fake.watches,0);eq(prefsPolicy(),policy);
  ok($("btnGpsRecorder").textContent.includes("REC traccia"));ok(!$("gpsRecorderMinBtn"));ok($("gpsRecorderSettings").contains($("gpsRecorderScaleUp")));
  ok($("gpsFinish").hidden);ok(!$("gpsSavePrefs"));eq($("gpsFollow").disabled,false);
  await wait(()=>window.__qaCompassRequests===1,"compass request");
  const e=new Event("deviceorientation");Object.defineProperties(e,{webkitCompassHeading:{value:35},webkitCompassAccuracy:{value:3}});window.dispatchEvent(e);
  await wait(()=>$("gpsCompassEnable").dataset.compassState==="available","compass reading");ok($("gpsCompassStateLabel").textContent.includes("Sensore in uso"));
 });
 await test("sampling autosaves and field selection persists",async()=>{
  click("gpsRecorderConfigBtn");ok(!$("gpsRecorderSettings").hidden);
  await change("gpsMode","time");await change("gpsSeconds",1);await change("gpsField_altitude",false);
  const v=await env();eq(v.present.config.sampling.mode,"time");eq(v.present.config.sampling.seconds,1);
  ok(!v.present.fields.includes("altitude"));ok(document.querySelector('[data-gps-field=altitude]').hidden);
  await change("gpsField_altitude",true);
  const old=(await env()).revision;document.querySelector('[data-gps-step="gpsSeconds"][data-gps-dir="1"]').click();
  await wait(async()=> (await env()).revision>old&&idle(),"stepper");eq((await env()).present.config.sampling.seconds,2);
  await change("gpsSeconds",1);click("gpsRecorderConfigBtn");
 });
 await test("Online first fix and follow move camera without any policy change",async()=>{
  const before=center(),z=state.mapZoom;click("gpsStart");await wait(()=>fake.active===1&&idle(),"start");emit(.05,.06);
  await wait(async()=> (await j.currentDraft())?.pointCount===1,"first sample");ok(Math.abs(center().lat-before.lat)>.001,"first center");eq(state.mapZoom,z);
  if(!$("gpsFollow").checked)click("gpsFollow");await new Promise(r=>setTimeout(r,2100));const before2=center();emit(.07,.08);
  await wait(async()=> (await j.currentDraft())?.pointCount===2,"second sample");ok(Math.abs(center().lat-before2.lat)>.001,"follow center");eq(state.mapZoom,z);eq(prefsPolicy(),policy);
 });
 await test("live sampling change, pending append and style update keep original samples",async()=>{
  click("gpsRecorderConfigBtn");await change("gpsSeconds",2);eq((await j.currentDraft()).config.sampling.seconds,2);
  click("gpsOpenStyle");ok($("gpsStyleDialog").open);eq($("gpsStyleDialog").getAttribute("aria-modal"),"false");ok(!$("gpsStyleDialog").matches(":modal"),"GIS style blocks interaction");ok($("gpsCloseStyle").classList.contains("app-modal-close"));
  await change("gpsColor","#2455cc");await change("gpsLine","dashed");await change("gpsWidth",6);
  const r=await j.currentDraft();eq(r.config.style.color,"#2455cc");eq(r.config.style.lineStyle,"dashed");eq(r.config.style.width,6);eq(fake.active,1);
  eq($("gpsStylePreviewLine").getAttribute("stroke"),"#2455cc");eq($("gpsStylePreviewLine").getAttribute("stroke-width"),"6");
  click("gpsCloseStyle");ok(!$("gpsStyleDialog").open);
  const d=await j.snapshot(r.id);eq(d.samples.length,2);eq(d.samples.map(x=>x.fix.lat),[.05,.07]);
  const old=CanvasRenderingContext2D.prototype.stroke,strokes=[];
  try{CanvasRenderingContext2D.prototype.stroke=function(...args){if(this.canvas.classList.contains("gps-recording-overlay"))strokes.push([this.strokeStyle,this.lineWidth,this.getLineDash()]);return old.apply(this,args)};
   tmarGpsIntegration.renderOverlay(map());
  }finally{CanvasRenderingContext2D.prototype.stroke=old}
  ok(strokes.some(x=>x[0]==="#2455cc"&&x[1]===6&&JSON.stringify(x[2])==="[9,5]"),"actual canvas style "+JSON.stringify(strokes));
 });
 await test("five-level persistent undo and redo, reset and undo; no sample deletion",async()=>{
  for(const n of [3,4,5,6,7,8])await change("gpsSeconds",n);
  const v=await env();eq(v.past.length,5);eq(v.present.config.sampling.seconds,8);
  for(let i=0;i<5;i++)await settingAction("gpsUndo");eq((await env()).present.config.sampling.seconds,3);ok($("gpsUndo").disabled);
  for(let i=0;i<5;i++)await settingAction("gpsRedo");eq((await env()).present.config.sampling.seconds,8);ok($("gpsRedo").disabled);
  await settingAction("gpsDefaults");eq((await env()).present.config.style.color,"#ef4444");await settingAction("gpsUndo");
  eq((await env()).present.config.style.color,"#2455cc");eq((await j.currentDraft()).pointCount,2);eq(fake.active,1);
  await change("gpsSeconds",1);await change("gpsProjection",true);await change("gpsProjectionMetres",150);
 });
 await test("direction projection paints configured course vector",async()=>{
  click("gpsRecorderConfigBtn");emit(.0701,.0801,90);await wait(async()=> (await j.currentDraft()).pointCount>=3,"third sample");
  const old=CanvasRenderingContext2D.prototype.stroke,strokes=[];
  try{CanvasRenderingContext2D.prototype.stroke=function(...args){if(this.canvas.classList.contains("gps-recording-overlay"))strokes.push(this.getLineDash());return old.apply(this,args)};tmarGpsIntegration.renderOverlay(map())}
  finally{CanvasRenderingContext2D.prototype.stroke=old}
  ok(strokes.some(x=>JSON.stringify(x)==="[6,5]"),"projection stroke missing");eq(prefsPolicy(),policy)
 });
 await test("direction up works Online; REC minimizes without stopping; north restores",async()=>{
  ok(!$("gpsOrientation").disabled);$("gpsOrientation").value="direction";$("gpsOrientation").dispatchEvent(new Event("change",{bubbles:true}));
  await wait(rotated,"rotated online");eq(prefsPolicy(),policy);
  click("btnGpsRecorder");ok(!$("gpsRecorderDialog").open);eq(fake.active,1);click("btnGpsRecorder");ok($("gpsRecorderDialog").open);eq(fake.active,1);
  $("gpsOrientation").value="north";$("gpsOrientation").dispatchEvent(new Event("change",{bubbles:true}));await wait(()=>!rotated(),"north");
  eq(prefsPolicy(),policy);
 });
 await test("manual Offline toggle does not disable follow or change OPSEC",()=>{
  if(!$("gpsFollow").checked)click("gpsFollow");click("netStatus");eq(state.forceOffline,true);eq($("gpsFollow").checked,true);eq($("gpsFollow").disabled,false);
  click("netStatus");eq(state.forceOffline,false);eq(prefsPolicy(),policy)
 });
 await test("dock left, right and top persist in settings",async()=>{
  click("gpsRecorderConfigBtn");
  for(const dock of ["left","right","top"]){await change("gpsDock",dock);eq((await env()).present.dock,dock);const r=$("gpsRecorderDialog").getBoundingClientRect();ok(r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1,"dock bounds "+dock)}
  click("gpsRecorderConfigBtn");
 });
 await test("pause hides final actions; stop exposes name, save and export",async()=>{
  click("gpsPause");await wait(async()=> (await j.currentDraft())?.status==="paused"&&idle(),"pause");
  ok($("gpsFinish").hidden);eq(fake.active,0);click("gpsStop");await wait(async()=> (await j.currentDraft())?.status==="stopped"&&idle(),"stop");
  ok(!$("gpsFinish").hidden);ok(!$("gpsName").disabled);$("gpsName").value="Synthetic final";
  const old=downloadBlob,downloads=[];try{downloadBlob=(data,name,mime)=>downloads.push({data,name,mime});click("gpsExport");$("gpsExportFormat").value="json";click("gpsExportConfirm");await wait(()=>downloads.length===1&&idle(),"final export");eq(JSON.parse(downloads[0].data).config.name,"Synthetic final");}
  finally{downloadBlob=old}
  const r=await j.currentDraft();eq(r.config.name,"Synthetic final");finalPoints=r.pointCount;finalId=r.id;click("gpsSave");await wait(async()=>await j.currentDraft()===null&&idle(),"save");const saved=await j.read(finalId);eq(saved.config.name,"Synthetic final");eq(saved.pointCount,finalPoints);ok(saved.visible);ok($("gpsFinish").hidden);eq(prefsPolicy(),policy)
 });

 await test("style dialog has context-aware modal lifecycle and scoped cancel",()=>{
  if($("gpsRecorderDialog").open)click("btnGpsRecorder");
  document.body.classList.remove("gis-mode");
  try {
   click("btnGpsRecorder");ok($("gpsRecorderDialog").open);ok($("gpsRecorderDialog").matches(":modal"));eq($("gpsRecorderDialog").getAttribute("aria-modal"),"true");
   if($("gpsRecorderSettings").hidden)click("gpsRecorderConfigBtn");
   click("gpsOpenStyle");ok($("gpsStyleDialog").open);ok($("gpsStyleDialog").matches(":modal"));eq($("gpsStyleDialog").getAttribute("aria-modal"),"true");
   $("gpsStyleDialog").dispatchEvent(new Event("cancel",{cancelable:true}));ok(!$("gpsStyleDialog").open);ok($("gpsRecorderDialog").open,"cancel closed parent");
   if(!$("gpsRecorderSettings").hidden)click("gpsRecorderConfigBtn");
  } finally {
   if($("gpsStyleDialog").open)click("gpsCloseStyle");
   if($("gpsRecorderDialog").open)click("btnGpsRecorder");
   document.body.classList.add("gis-mode");
  }
 });
 finalSettings=await env();if($("gpsRecorderDialog").open)click("btnGpsRecorder");j.close();return {tests,expected:{finalId,finalPoints,finalSettings,policy},points:finalPoints};
}
async function checkIntegrationReload(expected){
 const j=createGpsJournal(window);await j.open();const v=await j.readRecorderSettings(),r=await j.read(expected.finalId);
 if(JSON.stringify(v)!==JSON.stringify(expected.finalSettings)||r.pointCount!==expected.finalPoints||r.config.name!=="Synthetic final"||window.__tmarFakeGps.watches!==0||window.__qaCompassRequests!==0)throw Error("RELOAD_PERSISTENCE");
 j.close();return {name:"reload restores settings history and saved recording; no sensor autostart",pass:true};
}
function checkBuildLabelViewport(){
 const label=document.getElementById("appBuildMobile"),ctrl=document.querySelector(".header-ctrls"),r=label.getBoundingClientRect(),c=ctrl.getBoundingClientRect();
 const intersects=(p,q)=>Math.min(p.right,q.right)-Math.max(p.left,q.left)>1&&Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top)>1;
 if(getComputedStyle(label).display==="none"||r.width<=0||r.height<=0||r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight||intersects(r,c))throw Error("BUILD_LABEL_LAYOUT "+JSON.stringify({viewport:[innerWidth,innerHeight],label:{x:r.x,y:r.y,w:r.width,h:r.height},ctrl:{x:c.x,y:c.y,w:c.width,h:c.height}}));
 return {name:"build label visible and separate from controls at "+innerWidth+"x"+innerHeight,pass:true};
}
