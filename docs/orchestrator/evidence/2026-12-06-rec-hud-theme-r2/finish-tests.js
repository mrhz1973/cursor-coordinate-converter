async function runIntegrationTests(){
 const tests=[],wait=async(f,m,ms=15000)=>{const end=Date.now()+ms;while(Date.now()<end){if(await f())return;await new Promise(r=>setTimeout(r,30))}throw Error("TIMEOUT "+m)};
 const ok=(v,m)=>{if(!v)throw Error(m||"assertion")},eq=(a,b,m)=>ok(JSON.stringify(a)===JSON.stringify(b),(m||"different")+": "+JSON.stringify([a,b]).slice(0,200));
 const $=id=>document.getElementById(id),click=id=>$(id).click(),fake=window.__tmarFakeGps,j=createGpsJournal(window);await j.open();
 const idle=()=>!$("gpsArchiveImport").disabled;
 async function test(name,fn){await fn();tests.push({name,pass:true});console.log("TEST_PASS "+name)}
 function visible(e){return !!e.getClientRects().length&&getComputedStyle(e).display!=="none"}
 function finishVisible(){ok(!$("gpsFinish").hidden&&visible($("gpsFinish")),"finish hidden");ok(visible($("gpsSave"))&&visible($("gpsDiscard")),"actions hidden");ok($("gpsFinish").parentElement===$("gpsRecorderBody"),"finish inside other section")}
 await wait(idle,"boot");eq(APP_BUILD_NUM,336);eq(fake.watches,0);
 state.forceOffline=false;state.opsecStrict=true;state.geocodeEnabled=false;state.geocodeReverseAuto=false;state.geocodeBatchLoc=false;updateNetStatus();
 await test("idle and recording do not show final actions; empty Stop gives explicit resolution",async()=>{
  click("btnGpsRecorder");ok($("gpsFinish").hidden&&!$("gpsStart").disabled);
  click("gpsStart");await wait(()=>fake.active===1&&idle(),"start");ok($("gpsFinish").hidden);
  click("gpsRecorderConfigBtn");ok(!$("gpsRecorderSettings").hidden);click("gpsStop");
  await wait(async()=> (await j.currentDraft())?.status==="stopped"&&idle(),"empty stop");
  finishVisible();ok($("gpsStart").disabled&&$("gpsSave").disabled&&$("gpsExport").disabled&&!$("gpsDiscard").disabled);
  ok($("gpsFinishHint").textContent.includes("Nessun punto"));
 });
 await test("stopped empty draft stays visible in options and reopening; discard enables Start",async()=>{
  click("gpsRecorderConfigBtn");ok(!$("gpsRecorderSettings").hidden);finishVisible();
  click("btnGpsRecorder");click("btnGpsRecorder");finishVisible();eq($("gpsRecorderBody").scrollTop,0);
  click("gpsDiscard");await wait(async()=>await j.currentDraft()===null&&idle(),"discard empty");
  ok($("gpsFinish").hidden&&!$("gpsStart").disabled);eq(fake.active,0);
 });
 let id,points;
 await test("recording a sample, pause, stop and open settings retain final actions",async()=>{
  if(!$("gpsRecorderSettings").hidden)click("gpsRecorderConfigBtn");
  click("gpsStart");await wait(()=>fake.active===1&&idle(),"start second");
  fake.emit({timestamp:Date.now()-1000,coords:{latitude:.01,longitude:.02,accuracy:4,altitude:12,altitudeAccuracy:2,speed:1,heading:30}});
  await wait(async()=> (await j.currentDraft())?.pointCount===1,"sample");click("gpsPause");
  await wait(async()=> (await j.currentDraft())?.status==="paused"&&idle(),"pause");ok($("gpsFinish").hidden);
  click("gpsStop");await wait(async()=> (await j.currentDraft())?.status==="stopped"&&idle(),"stop");
  click("gpsRecorderConfigBtn");finishVisible();ok(!$("gpsSave").disabled&&!$("gpsExport").disabled&&$("gpsStart").disabled);
  const r=await j.currentDraft();id=r.id;points=(await j.snapshot(id)).samples;
 });
 await test("export from settings preserves stopped draft and point",async()=>{
  $("gpsName").value="Synthetic finished";const orig=downloadBlob,files=[];
  try{downloadBlob=(data,name,mime)=>files.push({data,name});click("gpsExport");ok(!$("gpsExportChooser").hidden&&visible($("gpsExportChooser")));$("gpsExportFormat").value="json";click("gpsExportConfirm");await wait(()=>files.length===1&&idle(),"export");eq(JSON.parse(files[0].data).config.name,"Synthetic finished")}
  finally{downloadBlob=orig}
  eq((await j.snapshot(id)).samples,points);ok($("gpsStart").disabled);eq(state.forceOffline,false);
 });
 j.close();return {tests,expected:{id,points},points:1};
}
async function checkIntegrationReload(expected){
 const $=id=>document.getElementById(id),click=id=>$(id).click(),j=createGpsJournal(window);await j.open();
 const wait=async(f,m)=>{const end=Date.now()+15000;while(Date.now()<end){if(await f())return;await new Promise(r=>setTimeout(r,30))}throw Error("TIMEOUT "+m)};
 const ok=(v,m)=>{if(!v)throw Error(m)};
 ok((await j.currentDraft())?.status==="stopped","draft lost");ok(JSON.stringify((await j.snapshot(expected.id)).samples)===JSON.stringify(expected.points),"point changed");
 click("btnGpsRecorder");if($("gpsRecorderSettings").hidden)click("gpsRecorderConfigBtn");
 ok(!$("gpsFinish").hidden&&$("gpsSave").getClientRects().length&&$("gpsDiscard").getClientRects().length,"reloaded finish hidden");
 ok($("gpsStart").disabled,"start should not overwrite draft");ok(window.__tmarFakeGps.watches===0,"autostart");
 click("gpsSave");await wait(async()=>await j.currentDraft()===null&&!$("gpsArchiveImport").disabled,"save");ok(!$("gpsStart").disabled,"start remains disabled");ok($("gpsFinish").hidden,"finish remains visible");
 const saved=await j.snapshot(expected.id);ok(JSON.stringify(saved.samples)===JSON.stringify(expected.points),"save lost sample");
 click("gpsStart");await wait(()=>window.__tmarFakeGps.active===1,"new recording");ok((await j.currentDraft()).id!==expected.id,"reused id");
 click("gpsStop");await wait(async()=> (await j.currentDraft())?.status==="stopped"&&!$("gpsArchiveImport").disabled,"new stop");j.close();
 return {name:"reloaded stopped draft saved; original point intact; new recording starts",pass:true};
}
function checkBuildLabelViewport(){
 const $=id=>document.getElementById(id),d=$("gpsRecorderDialog");if(!d.open)$("btnGpsRecorder").click();
 $("gpsRecorderBody").scrollTop=0;
 const b=$("gpsRecorderBody").getBoundingClientRect(),f=$("gpsFinish").getBoundingClientRect(),c=$("gpsDiscard").getBoundingClientRect();
 if($("gpsFinish").hidden||!f.width||c.bottom>b.bottom+1||c.top<b.top-1||c.left<0||c.right>innerWidth+1)throw Error("FINISH_VIEWPORT "+JSON.stringify({viewport:[innerWidth,innerHeight],body:[b.top,b.bottom],finish:[f.top,f.bottom],discard:[c.top,c.bottom]}));
 return {name:"finalization visible without scrolling at "+innerWidth+"x"+innerHeight,pass:true};
}
