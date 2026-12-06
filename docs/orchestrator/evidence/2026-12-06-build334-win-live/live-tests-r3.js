async function runLiveTests(){
 const tests=[],wait=async(fn,msg,timeout=20000)=>{const end=Date.now()+timeout;while(Date.now()<end){if(await fn())return;await new Promise(r=>setTimeout(r,40))}throw Error("TIMEOUT "+msg)};
 const ok=(v,m)=>{if(!v)throw Error(m||"assertion failed")},eq=(a,b,m)=>ok(JSON.stringify(a)===JSON.stringify(b),(m||"different values")+": "+JSON.stringify([a,b]).slice(0,240));
 const $=id=>document.getElementById(id),click=id=>$(id).click(),fake=window.__tmarFakeGps;
 async function test(name,fn){await fn();tests.push({name,pass:true});console.log("TEST_PASS "+name)}
 const j=createGpsJournal(window);await j.open();
 let t0=Date.now()-8000;
 function emit(i,lat,lon){fake.emit({timestamp:t0+i*1000,coords:{latitude:lat,longitude:lon,accuracy:4,altitude:120+i,altitudeAccuracy:3,speed:2,heading:60}})}
 function map(){return $("miniMap").querySelector(".tile-map")}
 const center=()=>({lat:state.viewCenter.lat,lon:state.viewCenter.lon});
 const changed=(a,b)=>Math.abs(a.lat-b.lat)+Math.abs(a.lon-b.lon)>.000001;
 await test("Build334 live boots without automatic GPS",()=>{
  eq(APP_BUILD_NUM,334);eq(APP_BUILD_ID,"GPS-TRACK-RECORDING-A-FIX2");eq(fake.watches,0);eq(fake.gets,0);
  state.forceOffline=true;state.opsecStrict=true;state.geocodeEnabled=false;state.geocodeReverseAuto=false;state.geocodeBatchLoc=false;updateNetStatus();
  mapToolDeactivateAll();state.viewCenter={lat:.01,lon:.01};state.mapZoom=14;renderTileMap(.01,.01,14);
 });
 await test("REC opens without sensor activation and Autocentro is available",()=>{
  click("btnGpsRecorder");ok($("gpsRecorderDialog").open);eq(fake.active,0);ok(!$("gpsFollow").disabled);ok($("gpsFollowHint").textContent.trim().length>0);eq($("gpsCompassEnable").dataset.compassState,"idle")
 });
 await test("Compass toggle shows waiting, valid reading and off",async()=>{
  click("gpsCompassEnable");await wait(()=>$("gpsCompassEnable").dataset.compassState==="waiting","compass waiting");
  const e=new Event("deviceorientation");Object.defineProperties(e,{webkitCompassHeading:{value:35},webkitCompassAccuracy:{value:4}});window.dispatchEvent(e);
  await wait(()=>$("gpsCompassEnable").dataset.compassState==="available","compass available");eq($("gpsCompassEnable").getAttribute("aria-pressed"),"true");
  ok($("gpsCompassStateLabel").textContent.includes("35"));click("gpsCompassEnable");await wait(()=>$("gpsCompassEnable").dataset.compassState==="idle","compass off");eq(fake.active,0)
 });
 await test("Start creates one watcher; first fix centers without changing zoom",async()=>{
  const before=center(),z=state.mapZoom;click("gpsStart");await wait(()=>fake.active===1,"start");emit(1,.05,.06);
  await wait(()=>changed(before,center()),"first fix centers");eq(state.mapZoom,z);await wait(async()=> (await j.currentDraft())?.pointCount===1,"commit")
 });
 await test("Autocentro follows fixes independent of sampling interval",async()=>{
  if(!$("gpsFollow").checked)click("gpsFollow");
  const before=center(),z=state.mapZoom;await new Promise(r=>setTimeout(r,2100));emit(2,.07,.08);await wait(()=>changed(before,center()),"follow");eq(state.mapZoom,z);ok($("gpsFollow").checked)
 });
 await test("Zoom plus preserves autocenter and existing recording",async()=>{
  const m=map(),btn=m.querySelector('[data-zdelta="1"]');ok(btn&&!btn.disabled,"zoom unavailable");const z=state.mapZoom;
  btn.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true,pointerId:1,button:0}));btn.click();
  await wait(()=>state.mapZoom>z,"zoom increases");ok($("gpsFollow").checked,"zoom disabled follow");eq(fake.active,1)
 });
 await test("Neutral map gesture suspends autocenter without stopping GPS",()=>{
  const m=map(),layer=m.querySelector(".tile-layer");const target=mapZoomFocusIsNeutralMapTarget(m,m,layer)?m:layer;ok(target&&mapZoomFocusIsNeutralMapTarget(target,m,layer),"neutral target missing");
  target.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true,pointerId:91,button:0,clientX:120,clientY:160}));
  target.dispatchEvent(new PointerEvent("pointercancel",{bubbles:true,pointerId:91,button:0,clientX:120,clientY:160}));eq($("gpsFollow").checked,false);eq(fake.active,1)
 });
 await test("Ricentra uses recent fix and preserves zoom",async()=>{
  state.viewCenter={lat:.12,lon:.13};renderTileMap(.01,.01,state.mapZoom);const before=center(),z=state.mapZoom;
  ok(!$("gpsRecenter").disabled);click("gpsRecenter");await wait(()=>changed(before,center()),"manual recenter");eq(state.mapZoom,z);eq(fake.active,1)
 });
 await test("Online policy blocks actual automatic centering and updates control",async()=>{
  if(!$("gpsFollow").checked)click("gpsFollow");
  click("netStatus");eq(state.forceOffline,false);const before=center(),z=state.mapZoom;
  emit(3,.09,.10);
  eq(center(),before,"online automatic center");eq(state.mapZoom,z);
  await wait(()=>$("gpsFollow").disabled&&!$("gpsFollow").checked,"online follow guard",2500);
  eq(center(),before,"delayed online center");click("netStatus");eq(state.forceOffline,true);eq(state.opsecStrict,true);
  await wait(()=>$("gpsFollow").disabled===false,"offline control restored",2500)
 });
 await test("Pause and stop preserve committed samples; save visible track",async()=>{
  click("gpsPause");await wait(async()=> (await j.currentDraft())?.status==="paused"&&fake.active===0,"pause");
  click("gpsStop");await wait(async()=> (await j.currentDraft())?.status==="stopped","stop");click("gpsSave");await wait(async()=>await j.currentDraft()===null,"save");
  const r=await j.list();ok(r.some(x=>x.visible===true&&x.status==="saved"&&x.pointCount>=1),"saved missing");eq(fake.active,0)
 });
 j.close();return {tests};
}
