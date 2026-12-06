async function runIntegrationTests(){
 const tests=[],wait=async(f,m,ms=15000)=>{const end=Date.now()+ms;while(Date.now()<end){if(await f())return;await new Promise(r=>setTimeout(r,25))}throw Error("TIMEOUT "+m+" / "+document.getElementById("gpsRecorderStatus")?.textContent)};
 const eq=(a,b,m)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error((m||"different")+": "+JSON.stringify([a,b]).slice(0,250))},ok=(v,m)=>{if(!v)throw Error(m||"assertion")};
 const $=id=>document.getElementById(id),click=id=>$(id).click(),fake=window.__tmarFakeGps,j=createGpsJournal(window);await j.open();
 const idle=()=>!$("gpsArchiveImport").disabled,env=()=>j.readRecorderSettings();
 async function test(name,fn){await fn();tests.push({name,pass:true});console.log("TEST_PASS "+name)}
 function put(id,v){const e=$(id);if(e.type==="checkbox")e.checked=v;else e.value=String(v);e.dispatchEvent(new Event("change",{bubbles:true}))}
 async function change(id,v){await wait(idle,"idle");const rev=(await env())?.revision??0;put(id,v);await wait(async()=> (await env())?.revision>rev&&idle(),"change "+id)}
 await wait(idle,"boot");state.forceOffline=false;state.opsecStrict=true;state.geocodeEnabled=false;state.geocodeReverseAuto=false;state.geocodeBatchLoc=false;updateNetStatus();
 await test("migrate old recorder preferences without deleting legacy saved track",async()=>{
  const old={name:"Old preferences",sampling:{mode:"time",seconds:3,metres:5,accuracy:null},style:{color:"#112233",lineStyle:"solid",width:4,opacity:.9,cursor:"arrow",cursorSize:24}};
  await j.writePreferences(old);let r=await j.create(old);r=await j.start(r.id,r.rev);r=await j.append(r.id,r.rev,[{lat:.001,lon:.002,ts:Date.now()-100000,accuracy:5,altitude:12,altitudeAccuracy:2,speed:1,heading:0}]);r=await j.stop(r.id,r.rev);r=await j.save(r.id,r.rev);
  window.__qaLegacySavedId=r.id;eq((await j.snapshot(r.id)).samples.length,1);eq(await env(),null);
 });
 // Notify UI via the normal focus refresh mechanism after creating a legacy record.
 window.dispatchEvent(new Event("focus"));await wait(()=>idle()&&$("gpsColor").value==="#112233","legacy prefs refresh");
 click("btnGpsRecorder");click("gpsRecorderConfigBtn");
 await test("first auto-save creates durable history with migrated old style",async()=>{
  await change("gpsSeconds",1);const e=await env();eq(e.present.config.style.color,"#112233");eq(e.past[0].config.sampling.seconds,3);
 });
 await test("new live recorder accepts samples during real preference transaction",async()=>{
  click("gpsStart");await wait(()=>fake.active===1&&idle(),"start");
  let t=Date.now()-14000;const emit=i=>fake.emit({timestamp:t+i*3000,coords:{latitude:.01+i*.00001,longitude:.02+i*.00001,accuracy:4,altitude:100+i,altitudeAccuracy:2,speed:1,heading:45}});
  emit(1);const old=(await env()).revision;emit(2);put("gpsSeconds",2);emit(3);
  await wait(async()=> (await env()).revision===old+1&&idle()&&(await j.currentDraft())?.pointCount===3,"overlap commit");
  const r=await j.currentDraft(),d=await j.snapshot(r.id);eq(r.config.sampling.seconds,2);eq(d.samples.map(x=>x.fix.altitude),[101,102,103]);eq(fake.active,1);eq(state.forceOffline,false);
 });
 await test("aborted preference transaction rolls back history and draft, recorder stays active",async()=>{
  const before=await env(),row=await j.currentDraft(),orig=IDBObjectStore.prototype.put;let aborted=0;
  try{IDBObjectStore.prototype.put=function(...args){const q=orig.apply(this,args);if(this.name==="control"&&args[0]?.key==="recorder-ui-v2"){aborted++;this.transaction.abort()}return q};
   put("gpsSeconds",4);await wait(()=>aborted===1&&idle(),"abort preference");
  }finally{IDBObjectStore.prototype.put=orig}
  await wait(()=>$("gpsSeconds").value==="2","rollback UI");eq(await env(),before);eq(await j.currentDraft(),row);eq(fake.active,1);
  await change("gpsSeconds",4);eq((await j.currentDraft()).config.sampling.seconds,4);
 });
 await test("undo followed by new edit clears redo, invalid values rejected",async()=>{
  let rev=(await env()).revision;click("gpsUndo");await wait(async()=> (await env()).revision>rev&&idle(),"undo");ok((await env()).future.length===1);
  await change("gpsSeconds",5);eq((await env()).future.length,0);ok($("gpsRedo").disabled);
  const old=await env(),row=await j.currentDraft();put("gpsSeconds",0);await wait(()=>idle()&&$("gpsSeconds").value==="5","invalid rollback");
  eq(await env(),old);eq(await j.currentDraft(),row);eq(fake.active,1)
 });
 await test("stop from open options exposes final actions and retains every point",async()=>{
  ok(!$("gpsRecorderSettings").hidden);click("gpsStop");await wait(async()=> (await j.currentDraft())?.status==="stopped"&&idle(),"stop");
  ok($("gpsRecorderSettings").hidden);ok(!$("gpsRecorderMain").hidden);ok(!$("gpsFinish").hidden);eq(fake.active,0);
  $("gpsName").value="Overlap synthetic";const r=await j.currentDraft();eq(r.pointCount,3);click("gpsSave");await wait(async()=>await j.currentDraft()===null&&idle(),"save");
  const d=await j.snapshot(r.id);eq(d.samples.map(x=>x.fix.altitude),[101,102,103]);eq(d.config.name,"Overlap synthetic");window.__qaNewSavedId=r.id;eq(state.forceOffline,false)
 });
 if($("gpsRecorderDialog").open)click("btnGpsRecorder");
 const expected={old:window.__qaLegacySavedId,newer:window.__qaNewSavedId,settings:await env()};j.close();return {tests,expected,points:4};
}
async function checkIntegrationReload(expected){
 const j=createGpsJournal(window);await j.open();const a=await j.snapshot(expected.old),b=await j.snapshot(expected.newer),v=await j.readRecorderSettings();
 if(a.samples.length!==1||a.config.style.color!=="#112233"||b.samples.length!==3||JSON.stringify(v)!==JSON.stringify(expected.settings)||window.__tmarFakeGps.watches!==0||window.__qaCompassRequests!==0)throw Error("RELOAD_FAILED");
 j.close();return {name:"legacy and newly recorded tracks plus history survive reload",pass:true}
}
