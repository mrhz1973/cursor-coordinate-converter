async function runIntegrationTests(){
 const tests=[],wait=async(f,ms=30000)=>{const end=Date.now()+ms;while(!await f()){if(Date.now()>end)throw Error("WAIT_TIMEOUT");await new Promise(r=>setTimeout(r,25))}};
 const eq=(a,b,m="values differ")=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(m+": "+JSON.stringify(a).slice(0,120)+" != "+JSON.stringify(b).slice(0,120))};
 const ok=(x,m="assertion failed")=>{if(!x)throw Error(m)};
 const $=id=>document.getElementById(id),click=id=>$(id).click(),idle=()=>!$("gpsArchiveImport").disabled,waitIdle=()=>wait(idle,90000);
 async function test(name,fn){await fn();tests.push({name,pass:true});console.log("TEST_PASS "+name)}
 const j=createGpsJournal(window);await j.open();const fake=window.__tmarFakeGps;
 state.forceOffline=true;state.opsecStrict=true;state.geocodeEnabled=false;state.geocodeReverseAuto=false;state.geocodeBatchLoc=false;updateNetStatus();
 async function importFile(data,name){await waitIdle();const dt=new DataTransfer();dt.items.add(new File([data],name));$("gpsArchiveFile").files=dt.files;$("gpsArchiveFile").dispatchEvent(new Event("change",{bubbles:true}));await waitIdle()}
 const kml='<kml xmlns="http://www.opengis.net/kml/2.2" xmlns:gx="http://www.google.com/kml/ext/2.2"><Document><Placemark><name>Alternate line</name><LineString><altitudeMode>clampToGround</altitudeMode><coordinates>0,0,-2 0.0001,0.0001,0</coordinates></LineString></Placemark><Placemark><name>Synthetic timed</name><gx:Track><when>2026-01-01T00:00:00Z</when><when>2026-01-01T00:00:02Z</when><gx:coord>0 0 -2</gx:coord><gx:coord>0.0001 0.0001 0</gx:coord></gx:Track></Placemark></Document></kml>';
 function crc(a){let c=0xffffffff;for(const b of a){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(c^0xffffffff)>>>0}
 async function kmz(text,method=8,corrupt=false){
   const bytes=new TextEncoder().encode(text),name=new TextEncoder().encode("doc.kml");
   const packed=method===8?new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer()):bytes;
   const off=30+name.length+packed.length,cdlen=46+name.length,total=off+cdlen+22,b=new Uint8Array(total),v=new DataView(b.buffer),checksum=crc(bytes)^(corrupt?1:0);
   const u16=(o,n)=>v.setUint16(o,n,true),u32=(o,n)=>v.setUint32(o,n>>>0,true);
   u32(0,0x04034b50);u16(4,20);u16(8,method);u32(14,checksum);u32(18,packed.length);u32(22,bytes.length);u16(26,name.length);b.set(name,30);b.set(packed,30+name.length);
   u32(off,0x02014b50);u16(off+4,20);u16(off+6,20);u16(off+10,method);u32(off+16,checksum);u32(off+20,packed.length);u32(off+24,bytes.length);u16(off+28,name.length);u32(off+42,0);b.set(name,off+46);
   const end=off+cdlen;u32(end,0x06054b50);u16(end+8,1);u16(end+10,1);u32(end+12,cdlen);u32(end+16,off);return b
 }
 await test("native bounded KMZ deflate import, exact duplicates removed",async()=>{
   await importFile(await kmz(kml,8),"synthetic.kmz");const a=await j.list();eq(a.length,1);eq(a[0].pointCount,2);const d=await j.snapshot(a[0].id);eq(d.sourceFormat,"kmz");eq(d.aliases.length,1);eq(d.segments[0].points.map(p=>[p.altitude,p.time]),[[-2,"2026-01-01T00:00:00Z"],[0,"2026-01-01T00:00:02Z"]]);
 });
 await test("KMZ CRC failure rejects entire import",async()=>{
   const before=await j.list();await importFile(await kmz(kml,0,true),"bad.kmz");eq(await j.list(),before);ok($("gpsArchiveStatus").textContent.includes("KMZ_INTEGRITY"));
 });
 await test("GPS permission denial disarms and preserves paused draft",async()=>{
   click("btnGpsRecorder");click("gpsStart");await wait(()=>fake.active===1);fake.deny();await wait(async()=> (await j.currentDraft())?.status==="paused");eq(fake.active,0);ok($("gpsRecorderStatus").textContent.includes("negato"));eq((await j.currentDraft()).pointCount,0);
 });
 await test("write abort retains pending sample, explicit retry commits and pauses",async()=>{
   click("gpsStart");await wait(()=>fake.active===1);const base=Date.now()-1000,fix={timestamp:base,coords:{latitude:.0001,longitude:.0002,accuracy:3,altitude:12,altitudeAccuracy:1,speed:1,heading:20}};
   const orig=IDBObjectStore.prototype.add;
   try{IDBObjectStore.prototype.add=function(...args){const q=orig.apply(this,args);if(this.name==="samples")this.transaction.abort();return q};fake.emit(fix);await wait(()=>$("gpsRetry").hidden===false);eq(fake.active,0);eq((await j.currentDraft()).pointCount,0)}
   finally{IDBObjectStore.prototype.add=orig}
   click("gpsRetry");await wait(async()=> (await j.currentDraft())?.status==="paused"&&(await j.currentDraft()).pointCount===1);
   const d=await j.snapshot((await j.currentDraft()).id);eq(d.samples[0].fix.altitude,12);eq(d.samples[0].fix.ts,base);eq(fake.active,0)
 });
 await test("full-reset guard refuses while GPS active; REC minimizes and explicit pause stops",async()=>{
   click("gpsStart");await wait(()=>fake.active===1);let refused=false;try{await tmarGpsIntegration.assertResetAllowed()}catch{refused=true}ok(refused);click("btnGpsRecorder");eq(fake.active,1);click("btnGpsRecorder");eq(fake.active,1);click("gpsPause");await wait(async()=> (await j.currentDraft())?.status==="paused");eq(fake.active,0);
 });
 await test("save recovered sample and archive backup roundtrip data",async()=>{
   if(!$("gpsRecorderDialog").open)click("btnGpsRecorder");click("gpsStop");await wait(async()=> (await j.currentDraft())?.status==="stopped");click("gpsSave");await waitIdle();
   const rows=await j.list();eq(rows.length,2);eq(rows.reduce((n,r)=>n+r.pointCount,0),3);ok(rows.every(r=>r.visible));
   if($("gpsRecorderDialog").open)click("btnGpsRecorder")
 });
 const archive=await j.archiveBackup();j.close();return {tests,expected:{archive},points:3};
}
async function checkIntegrationReload(expected){
 const wait=async(f,ms=30000)=>{const end=Date.now()+ms;while(!await f()){if(Date.now()>end)throw Error("RELOAD_TIMEOUT");await new Promise(r=>setTimeout(r,25))}};
 await wait(()=>!document.getElementById("gpsArchiveImport").disabled);
 const j=createGpsJournal(window);await j.open();const before=await j.archiveBackup();
 if(JSON.stringify(before)!==JSON.stringify(expected.archive)||window.__tmarFakeGps.watches!==0)throw Error("RELOAD_ARCHIVE");
 await tmarGpsIntegration.clearForFullReset();if((await j.list()).length)throw Error("JOURNAL_RESET");
 await tmarGpsIntegration.resetAborted();
 const input=document.getElementById("gpsArchiveFile"),dt=new DataTransfer();dt.items.add(new File([JSON.stringify(expected.archive)],"backup.json"));input.files=dt.files;input.dispatchEvent(new Event("change",{bubbles:true}));
 await wait(()=>!document.getElementById("gpsArchiveImport").disabled);
 const after=await j.archiveBackup();
 if(JSON.stringify(after)!==JSON.stringify(expected.archive))throw Error("ARCHIVE_RESTORE_FAILED");
 j.close();return {name:"journal reset and actual UI backup restore retains all records",pass:true};
}
function checkMobilePanel(){
 const b=document.getElementById("btnGpsRecorder"),d=document.getElementById("gpsRecorderDialog");if(!d.open)b.click();
 const r=d.getBoundingClientRect(),body=document.getElementById("gpsRecorderBody").getBoundingClientRect(),stops=["gpsStart","gpsPause","gpsStop"].map(id=>document.getElementById(id).getBoundingClientRect());
 if(!d.open||r.left<-1||r.right>innerWidth+1||r.top<-1||r.bottom>innerHeight+1||r.width>350||stops.some(x=>x.width<24)||getComputedStyle(d).backgroundColor!=="rgb(255, 255, 255)")throw Error("MOBILE_LAYOUT "+JSON.stringify({viewport:[innerWidth,innerHeight],rect:{left:r.left,top:r.top,width:r.width,height:r.height,right:r.right,bottom:r.bottom},bodyHeight:body.height,buttons:stops.map(x=>x.width)}));
 return {name:"compact panel fits viewport "+innerWidth+"x"+innerHeight,pass:true,rect:{width:r.width,height:r.height,left:r.left,top:r.top}};
}
