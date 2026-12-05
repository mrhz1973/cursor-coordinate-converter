async function runIntegrationTests(){
 const tests=[],wait=async(f,ms=20000)=>{const end=Date.now()+ms;for(;;){if(await f())return;if(Date.now()>end)throw Error("WAIT_TIMEOUT");await new Promise(r=>setTimeout(r,25))}};
 const eq=(a,b,m="values differ")=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(m+": "+JSON.stringify(a).slice(0,180)+" != "+JSON.stringify(b).slice(0,180))},check=(a,m="assertion failed")=>{if(!a)throw Error(m)};
 const $=id=>document.getElementById(id),click=id=>$(id).click(),idle=()=>!$("gpsArchiveImport").disabled,waitIdle=()=>wait(idle,90000);
 async function test(name,fn){await fn();tests.push({name,pass:true});console.log("TEST_PASS "+name)}
 const j=createGpsJournal(window);await j.open();
 const fake=window.__tmarFakeGps;check(fake&&typeof fake.emit==="function","GPS fixture unavailable");
 const gpx=(n,name)=>'<gpx xmlns="http://www.topografix.com/GPX/1/1" version="1.1" creator="synthetic"><trk><name>'+name+'</name><trkseg>'+Array.from({length:n},(_,i)=>'<trkpt lat="'+(0.0001+i%1000/1000000)+'" lon="'+(0.0002+i/10000000)+'"><ele>'+(-5+i/1000)+'</ele><time>'+new Date(Date.UTC(2026,0,1)+i*2000).toISOString()+'</time></trkpt>').join("")+'</trkseg></trk></gpx>';
 async function importFile(text,name){await waitIdle();const dt=new DataTransfer();dt.items.add(new File([text],name));$("gpsArchiveFile").files=dt.files;$("gpsArchiveFile").dispatchEvent(new Event("change",{bubbles:true}));await waitIdle()}
 const row=id=>document.querySelector('.gps-archive-row[data-gps-id="'+id+'"]');
 const find=async name=>(await j.list()).find(r=>r.config.name===name);
 const overlay=()=>document.querySelector("canvas.gps-recording-overlay");
 let saved,large,legacyBefore,backup,largeHash;
 await test("integrated GIS boot and header placement; no implicit GPS",async()=>{
   await waitIdle();eq(APP_BUILD_ID,"GPS-TRACK-RECORDING-A-LOCAL");
   check($("headerSettingsMenu").contains($("netStatus")));eq(document.querySelectorAll("#netStatus").length,1);
   eq(fake.watches,0);eq(fake.gets,0);
   state.forceOffline=true;state.opsecStrict=true;state.geocodeEnabled=false;state.geocodeReverseAuto=false;state.geocodeBatchLoc=false;updateNetStatus();
   ensureTrackState();ensureMapWaypointsState();
   legacyBefore=JSON.stringify({track:state.track.points,waypoints:state.mapWaypoints,saved:state.savedTracks});
 });
 await test("REC opens white compact nonmodal panel without watcher",()=>{
   click("btnGpsRecorder");const d=$("gpsRecorderDialog"),r=d.getBoundingClientRect();
   check(d.open);eq(d.getAttribute("aria-modal"),"false");check(r.width<=350&&r.width>=220,"bad width "+r.width);check(getComputedStyle(d).backgroundColor==="rgb(255, 255, 255)");
   eq(fake.watches,0);check(!$("gpsStart").disabled);
 });
 await test("settings persisted, sampling time one second",async()=>{
   click("gpsRecorderConfigBtn");check(!$("gpsRecorderSettings").hidden);$("gpsName").value="Synthetic REC";$("gpsMode").value="time";$("gpsSeconds").value="1";$("gpsColor").value="#2255cc";$("gpsLine").value="dashed";$("gpsWidth").value="4";$("gpsOpacity").value="80";
   click("gpsSavePrefs");await waitIdle();const p=await j.readPreferences();eq(p.name,"Synthetic REC");eq(p.sampling.seconds,1);eq(p.style.color,"#2255cc");eq(p.style.width,4);
   click("gpsRecorderConfigBtn");
 });
 const base=Date.now()-10000;
 const fix=(i,z)=>({timestamp:base+i*1000,coords:{latitude:0.0005+i/100000,longitude:0.0005+i/100000,accuracy:3,altitude:z,altitudeAccuracy:z===null?null:2,speed:1,heading:45}});
 await test("explicit GPS start, sample filtering, committed altitude",async()=>{
   click("gpsStart");await wait(()=>fake.active===1);eq(fake.watches,1);
   fake.emit(fix(1,-12));fake.emit(fix(2,0));fake.emit(fix(3,null));
   await wait(async()=> (await j.currentDraft())?.pointCount===3);
   const r=await j.currentDraft(),d=await j.snapshot(r.id);eq(d.samples.map(p=>p.fix.altitude),[-12,0,null]);eq(d.samples.map(p=>p.segment),[0,0,0]);eq(d.samples[2].fix.altitudeReference,null);
 });
 await test("pause clears watcher and late callback cannot write",async()=>{
   click("gpsPause");await wait(async()=> (await j.currentDraft())?.status==="paused");eq(fake.active,0);fake.late(fix(4,2));await new Promise(r=>setTimeout(r,100));eq((await j.currentDraft()).pointCount,3);
 });
 await test("resume creates new segment, minimize keeps REC, stop clears",async()=>{
   click("gpsStart");await wait(()=>fake.active===1);eq(fake.watches,2);
   click("gpsRecorderMinBtn");await wait(()=>$("gpsRecorderDialog").open===false);eq(fake.active,1);eq($("btnGpsRecorder").dataset.gpsState,"recording");
   fake.emit(fix(5,3));fake.emit(fix(6,4));await wait(async()=> (await j.currentDraft())?.pointCount===5);
   click("btnGpsRecorder");await wait(()=>$("gpsRecorderDialog").open);click("gpsStop");await wait(async()=> (await j.currentDraft())?.status==="stopped");eq(fake.active,0);
   const r=await j.currentDraft(),d=await j.snapshot(r.id);eq(d.samples.map(p=>p.segment),[0,0,0,1,1]);
 });
 await test("save creates persistent visible GPS track without modifying legacy data",async()=>{
   click("gpsSave");await waitIdle();await wait(async()=>!!await find("Synthetic REC"));saved=await find("Synthetic REC");eq(saved.status,"saved");eq(saved.pointCount,5);eq(saved.visible,true);eq(await j.currentDraft(),null);
   click("gpsRecorderCloseBtn");eq(fake.active,0);eq(JSON.stringify({track:state.track.points,waypoints:state.mapWaypoints,saved:state.savedTracks}),legacyBefore);
   gisMapCenterOnLatLon(0.00055,0.00055,{skipZoomBump:true});await wait(()=>overlay()?.dataset.visibleTracks==="1");
   const c=overlay(),p=c.getContext("2d").getImageData(0,0,c.width,c.height).data;let colored=false;for(let i=3;i<p.length;i+=4)if(p[i]){colored=true;break}check(colored,"GPS overlay has no painted pixels");
 });
 await test("recorder accessible from real Tracce menu",async()=>{
   openTrackModal();await wait(()=>$("trackModal").open);trackNewModeMenuOpen();const b=document.querySelector('[data-track-new-mode="gps-recorder"]');check(b);b.click();await wait(()=>$("gpsRecorderDialog").open);eq(fake.active,0);click("gpsRecorderCloseBtn");await waitIdle();
 });
 await test("50,000-point GPX import via actual archive input",async()=>{
   await importFile(gpx(50000,"Synthetic 50k"),"fixture.gpx");large=await find("Synthetic 50k");check(large,"import failed: "+$("gpsArchiveStatus").textContent);
   eq(large.pointCount,50000);eq(large.visible,true);const d=await j.snapshot(large.id);eq(d.segments[0].points[0].altitude,-5);eq(d.segments[0].points.at(-1).time,new Date(Date.UTC(2026,0,1)+49999*2000).toISOString());check(row(large.id));
   await wait(()=>overlay()?.dataset.visibleTracks==="2");
 });
 await test("50,001 rejects without partial archive or waypoint mutation",async()=>{
   const before=await j.list();await importFile(gpx(50001,"Over limit"),"over.gpx");eq(await j.list(),before);check($("gpsArchiveStatus").textContent.includes("TRACK_POINTS_CAP"),$("gpsArchiveStatus").textContent);eq(JSON.stringify(state.mapWaypoints),JSON.stringify(JSON.parse(legacyBefore).waypoints));
 });
 await test("mixed GPX explicitly rejected before any storage write",async()=>{
   const before=await j.list(),xml=gpx(2,"Mixed").replace("</gpx>",'<wpt lat="0" lon="0"/></gpx>');await importFile(xml,"mixed.gpx");eq(await j.list(),before);
 });
 await test("legacy map still works; saved visibility survives closing Tracce",async()=>{
   const before=await j.snapshot(large.id);closeTrackModal({force:true});await wait(()=>$("trackModal").open===false);gisMapCenterOnLatLon(.001,.002,{skipZoomBump:true});await wait(()=>overlay()?.dataset.visibleTracks==="2");eq(await j.snapshot(large.id),before);
   openTrackModal();await wait(()=>$("trackModal").open);
 });
 await test("hide/show via actual archive UI preserves all points",async()=>{
   row(large.id).querySelectorAll("button")[0].click();await waitIdle();await wait(()=>overlay()?.dataset.visibleTracks==="1");eq((await j.read(large.id)).visible,false);eq((await j.snapshot(large.id)).segments[0].points.length,50000);
   row(large.id).querySelector("input[type=checkbox]").click();click("gpsArchiveShow");await waitIdle();await wait(()=>overlay()?.dataset.visibleTracks==="2");eq((await j.read(large.id)).visible,true);
 });
 await test("edit imported point through UI without losing timestamp or altitude",async()=>{
   const before=await j.snapshot(large.id),p=before.segments[0].points[24999];row(large.id).querySelectorAll("button")[2].click();await waitIdle();await wait(()=>$("gpsArchiveEdit").hidden===false);
   $("gpsEditIndex").value="25000";click("gpsEditLoadPoint");$("gpsEditLon").value=String(p.lon+.00001);click("gpsEditApplyPoint");click("gpsEditCommit");await waitIdle();await wait(()=>$("gpsArchiveEdit").hidden===true);
   const after=await j.snapshot(large.id);eq(after.segments[0].points.length,50000);eq(after.segments[0].points[24999],{...p,lon:p.lon+.00001});eq(after.segments[0].points[24998],before.segments[0].points[24998]);
   largeHash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(after))))).map(x=>x.toString(16).padStart(2,"0")).join("");
 });
 await test("JSON backup and per-track export via UI, duplicate restore rejects",async()=>{
   const original=downloadBlob,captured=[];downloadBlob=(data,name,mime)=>captured.push({data,name,mime});
   try{
     click("gpsArchiveBackup");await waitIdle();check(captured.length===1,"backup unavailable: "+$("gpsArchiveStatus").textContent);backup=JSON.parse(captured[0].data);eq(backup.kind,"tmar-gis-gps-archive");eq(backup.entries.length,2);
     row(large.id).querySelector("select").value="json";row(large.id).querySelectorAll("button")[3].click();await waitIdle();check(captured.length===2);eq(JSON.parse(captured[1].data).segments[0].points.length,50000);
     const before=await j.list();await importFile(captured[0].data,"backup.json");eq(await j.list(),before);check($("gpsArchiveStatus").textContent.includes("DUPLICATE_RECORDING"));
   }finally{downloadBlob=original}
 });
 await test("language switching and no storage policy mutation",()=>{
   applyLanguage("en");eq($("gpsRecorderTitle").textContent,"RECORD GPS TRACK");applyLanguage("fr");eq($("gpsRecorderTitle").textContent,"ENREGISTRER TRACE GPS");applyLanguage("it");eq($("gpsRecorderTitle").textContent,"REGISTRA TRACCIA GPS");check(state.forceOffline&&state.opsecStrict);eq(fake.active,0);
 });
 closeTrackModal({force:true});j.close();return {tests,expected:{saved:saved.id,large:large.id,largeHash},points:50005};
}
async function checkIntegrationReload(expected){
 const wait=async(f,ms=30000)=>{const end=Date.now()+ms;while(!await f()){if(Date.now()>end)throw Error("RELOAD_TIMEOUT");await new Promise(r=>setTimeout(r,25))}};
 await wait(()=>!document.getElementById("gpsArchiveImport").disabled);
 const j=createGpsJournal(window);await j.open();const rows=await j.list(),a=await j.snapshot(expected.saved),b=await j.snapshot(expected.large);
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(b))))).map(x=>x.toString(16).padStart(2,"0")).join("");
 if(rows.length!==2||a.samples.length!==5||b.segments[0].points.length!==50000||hash!==expected.largeHash||rows.some(r=>!r.visible)||await j.currentDraft()!==null||window.__tmarFakeGps.watches!==0)throw Error("RELOAD_PERSISTENCE_FAILED");
 await wait(()=>document.querySelector("canvas.gps-recording-overlay")?.dataset.visibleTracks==="2");
 j.close();return {name:"actual monolith reload restores 50,005 points, visibility, no GPS autostart",pass:true};
}
