'use strict';
async function runJournalTests(){
 const tests=[],check=(ok,msg='assertion failed')=>{if(!ok)throw Error(msg)},equal=(a,b)=>check(JSON.stringify(a)===JSON.stringify(b),'values differ: '+JSON.stringify(a).slice(0,180)+' vs '+JSON.stringify(b).slice(0,180));
 async function rejects(p,code){let e=null;try{await p}catch(err){e=err}check(e&&(!code||(e.code||e.message)===code),'expected '+code+', received '+String(e));}
 const test=async(name,fn)=>{await fn();tests.push({name,pass:true});console.log('TEST_PASS '+name);};
 const cfg={name:'Synthetic <GPS> & test',sampling:{mode:'and',seconds:5,metres:5,accuracy:25},style:{color:'#ef4444',lineStyle:'dashed',width:3,opacity:0.9,cursor:'arrow',cursorSize:24}};
 const base=Date.UTC(2026,0,1),f=(n,extra={})=>({lat:0,lon:n/1000000,ts:base+n*1000,accuracy:4,altitude:100+n/100,altitudeAccuracy:2,speed:1,heading:90,...extra});
 const a=createGpsJournal(window),b=createGpsJournal(window);
 let r,saved,doc,reloaded,large;
 await test('native DB schema and unrelated storage preserved',async()=>{
  localStorage.setItem('qa331-existing-storage','fixture');
  await a.open();await b.open();equal(await a.list(),[]);equal(await a.currentDraft(),null);equal(localStorage.getItem('qa331-existing-storage'),'fixture');
  equal(a.limits,{points:250000,batch:256});
 });
 await test('strict settings rejection before mutation',async()=>{
  await rejects(a.create({...cfg,sampling:{...cfg.sampling,seconds:'5'}}),'INVALID_SAMPLING');
  await rejects(a.create({...cfg,style:{...cfg.style,color:'url(x)'}}),'INVALID_STYLE');
  equal(await a.currentDraft(),null);
 });
 await test('single draft even with concurrent create',async()=>{
  const p=await Promise.allSettled([a.create(cfg),b.create(cfg)]);
  check(p.filter(x=>x.status==='fulfilled').length===1);check(p.filter(x=>x.status==='rejected'&&x.reason.code==='DRAFT_ALREADY_EXISTS').length===1);
  r=await a.currentDraft();equal(r.status,'paused');equal(r.segmentCount,0);check(!r.ownedByCaller);
 });
 await test('explicit start creates one segment and excludes competing writer',async()=>{
  const before=r.rev;r=await a.start(r.id,before);
  check(r.ownedByCaller);equal(r.segmentCount,1);
  await rejects(b.start(r.id,before),'STALE_REVISION');
  await rejects(b.append(r.id,r.rev,[f(1)]),'NOT_RECORDING_OWNER');
  equal((await a.read(r.id)).pointCount,0);
 });
 await test('raw GPS altitude, zero, magnetic metadata and nulls preserved',async()=>{
  r=await a.append(r.id,r.rev,[f(1,{altitude:-12,altitudeAccuracy:0,heading:0,compass:{degrees:359,source:'webkitCompassHeading',reference:'magnetic',accuracy:3,ts:base+1000}}),f(2,{altitude:null,altitudeAccuracy:null,speed:0,heading:null})]);
  const d=await a.snapshot(r.id);
  equal(d.samples[0].fix.altitude,-12);equal(d.samples[0].fix.altitudeAccuracy,0);equal(d.samples[0].fix.heading,0);
  equal(d.samples[0].fix.compass.reference,'magnetic');equal(d.samples[1].fix.altitude,null);equal(d.samples[1].fix.altitudeReference,null);
  equal(d.samples[1].fix.speed,0);equal(d.samples[1].fix.barometricAltitude,null);
 });
 await test('invalid batches, coercion, barometer and stale fix rejected atomically',async()=>{
  const old=await a.snapshot(r.id),rev=r.rev;
  for(const [v,c] of [[f(3,{lat:91}),'INVALID_FIX'],[f(3,{speed:'2'}),'INVALID_MEASUREMENT'],[f(3,{barometricAltitude:12}),'BAROMETER_NOT_QUALIFIED'],[f(3,{altitudeReference:'MSL'}),'INVALID_ALTITUDE_REFERENCE'],[f(3,{altitude:null,altitudeAccuracy:2}),'ALTITUDE_ACCURACY_WITHOUT_ALTITUDE'],[f(3,{compass:{degrees:1,source:'webkitCompassHeading',reference:'earth-frame',ts:base+3000}}),'INVALID_COMPASS'],[f(3,{compass:{degrees:1,source:'webkitCompassHeading',reference:'magnetic',ts:base-5000}}),'INVALID_COMPASS'],[f(2),'STALE_FIX']])await rejects(a.append(r.id,rev,[f(4),v]),c);
  await rejects(a.append(r.id,rev,[]),'INVALID_BATCH');await rejects(a.append(r.id,rev,Array.from({length:257},(_,i)=>f(i+3))),'INVALID_BATCH');
  equal(await a.snapshot(r.id),old);equal((await a.read(r.id)).rev,rev);
 });
 await test('native transaction abort rolls back batch and metadata',async()=>{
  const old=await a.snapshot(r.id),rev=r.rev;
  const original=IDBObjectStore.prototype.add;let n=0;
  try{IDBObjectStore.prototype.add=function(...args){const q=original.apply(this,args);if(this.name==='samples'&&++n===2)this.transaction.abort();return q};await rejects(a.append(r.id,rev,[f(3),f(4)]));}finally{IDBObjectStore.prototype.add=original}
  check(n===2);equal(await a.snapshot(r.id),old);equal((await a.read(r.id)).rev,rev);
 });
 await test('simulated quota failure keeps last committed recording',async()=>{
  const old=await a.snapshot(r.id),rev=r.rev;const orig=IDBObjectStore.prototype.put;
  try{IDBObjectStore.prototype.put=function(...args){if(this.name==='sessions')throw new DOMException('synthetic quota','QuotaExceededError');return orig.apply(this,args)};await rejects(a.append(r.id,rev,[f(3)]));}finally{IDBObjectStore.prototype.put=orig}
  equal(await a.snapshot(r.id),old);equal((await a.read(r.id)).rev,rev);
 });
 await test('concurrent append same revision has one winner',async()=>{
  const rev=r.rev,p=await Promise.allSettled([a.append(r.id,rev,[f(3)]),a.append(r.id,rev,[f(3)])]);
  check(p.filter(x=>x.status==='fulfilled').length===1);check(p.filter(x=>x.status==='rejected'&&x.reason.code==='STALE_REVISION').length===1);r=await a.read(r.id);equal(r.pointCount,3);
 });
 await test('pause and resume preserves segment boundary; no implicit resume',async()=>{
  r=await a.pause(r.id,r.rev);equal(r.status,'paused');
  await rejects(a.append(r.id,r.rev,[f(4)]),'NOT_RECORDING_OWNER');
  r=await b.start(r.id,r.rev);equal(r.segmentCount,2);r=await b.append(r.id,r.rev,[f(100,{lat:1,lon:1})]);
  const d=await b.snapshot(r.id);equal(d.samples.map(x=>x.segment),[0,0,0,1]);equal(d.samples.at(-1).fix.ts,base+100000);
 });
 await test('interrupted active session is recoverable only by explicit takeover',async()=>{
  b.close();reloaded=createGpsJournal(window);await reloaded.open();
  let q=await reloaded.currentDraft();equal(q.status,'recording');check(!q.ownedByCaller);
  await rejects(reloaded.start(q.id,q.rev),'CANNOT_START');
  await rejects(reloaded.recover(q.id,q.rev,'wrong'),'RECOVERY_CONFIRMATION_REQUIRED');
  r=await reloaded.recover(q.id,q.rev,q.id);equal(r.status,'paused');check(!r.ownedByCaller);
  await rejects(b.append(r.id,q.rev,[f(101)]),'STALE_REVISION');
  r=await reloaded.start(r.id,r.rev);equal(r.segmentCount,3);r=await reloaded.append(r.id,r.rev,[f(101,{lat:1,lon:1.001})]);
 });
 await test('stop freezes data and save releases active slot',async()=>{
  r=await reloaded.stop(r.id,r.rev);equal(r.status,'stopped');await rejects(reloaded.append(r.id,r.rev,[f(102)]),'NOT_RECORDING_OWNER');
  doc=await reloaded.snapshot(r.id);r=await reloaded.save(r.id,r.rev);saved=r.id;equal(r.status,'saved');equal(await reloaded.currentDraft(),null);
  equal(await reloaded.snapshot(saved),doc);
  await rejects(reloaded.restore(doc),'DUPLICATE_RECORDING');await rejects(reloaded.discard(r.id,r.rev,r.id),'NOT_ACTIVE_DRAFT');
 });
 await test('portable JSON full data roundtrip and separate saved recordings',async()=>{
  const exp=gpsRecordingExport(a,doc,'json');equal(exp.coverage,'lossless-portable-v1');const q=JSON.parse(exp.text);equal(q,doc);
  const copy={...q,id:crypto.randomUUID()};const restored=await a.restore(copy);equal(restored.status,'saved');equal(await a.snapshot(copy.id),copy);equal(await a.snapshot(saved),doc);
 });
 await test('strict import schema, sequence, stale dates and cap reject before mutation',async()=>{
  const id=crypto.randomUUID(),original=await a.list();
  for(const [patch,code] of [[{schema:2},'INVALID_RECORDING'],[{samples:[{...doc.samples[0],seq:7}]},'INVALID_SEQUENCE'],[{samples:[doc.samples[0],{...doc.samples[1],fix:{...doc.samples[1].fix,ts:doc.samples[0].fix.ts}}]},'STALE_FIX'],[{samples:new Array(250001)},'INVALID_RECORDING'],[{unexpected:true},'INVALID_SCHEMA']])await rejects(a.restore({...doc,id,...patch}),code);
  equal(await a.list(),original);
 });
 await test('GPX XML valid, segments and time/altitude preserved without fabricated values',()=>{
  const e=gpsRecordingExport(a,doc,'gpx'),x=new DOMParser().parseFromString(e.text,'application/xml');
  check(!x.querySelector('parsererror'));const n='http://www.topografix.com/GPX/1/1';
  equal(x.getElementsByTagNameNS(n,'trkseg').length,3);equal(x.getElementsByTagNameNS(n,'trkpt').length,5);
  const pts=[...x.getElementsByTagNameNS(n,'trkpt')];equal(pts[0].getElementsByTagNameNS(n,'ele')[0].textContent,'-12');equal(pts[1].getElementsByTagNameNS(n,'ele').length,0);
  equal(pts[0].getElementsByTagNameNS(n,'time')[0].textContent,new Date(base+1000).toISOString());equal(x.getElementsByTagNameNS(n,'name')[0].textContent,cfg.name);
  check(e.coverage.includes('ancillary'));
 });
 await test('CSV and GeoJSON preserve sample values and separate geometry',()=>{
  const csv=gpsRecordingExport(a,doc,'csv').text.trimEnd().split('\r\n');equal(csv.length,6);check(csv[0].includes('compass_reference'));check(csv[1].includes('webkitCompassHeading,magnetic'));check(csv[2].includes(',,'));
  const g=JSON.parse(gpsRecordingExport(a,doc,'geojson').text);equal(g.features.length,3);equal(g.features.map(x=>x.geometry.type),['LineString','Point','Point']);equal(g.features[0].properties.samples[0].altitude,-12);equal(g.features[0].geometry.coordinates[0],[doc.samples[0].fix.lon,doc.samples[0].fix.lat]);
  let rejected=false;try{gpsRecordingExport(a,doc,'fit')}catch{rejected=true}check(rejected,'unqualified exporter accepted');
 });
 await test('8-hour 1 Hz recording retains every sample beyond legacy cap',async()=>{
  let q=await a.create({...cfg,name:'Synthetic long recording',sampling:{...cfg.sampling,mode:'time',seconds:1}});
  q=await a.start(q.id,q.rev);
  const total=28801;
  for(let off=0;off<total;off+=a.limits.batch){
    const xs=Array.from({length:Math.min(a.limits.batch,total-off)},(_,i)=>f(1000+off+i,{altitude:100+(off+i)/100}));
    q=await a.append(q.id,q.rev,xs);
  }
  equal(q.pointCount,total);
  q=await a.stop(q.id,q.rev);q=await a.save(q.id,q.rev);large=q.id;
  const d=await a.snapshot(large);equal(d.samples.length,total);equal(d.samples[0].seq,0);equal(d.samples.at(-1).seq,total-1);
  equal(d.samples.at(-1).fix.ts-d.samples[0].fix.ts,28800000);equal(d.samples.at(-1).fix.altitude,388);
  check(d.samples.every((v,i)=>v.seq===i&&v.fix.ts===base+(1000+i)*1000));
  equal((await a.snapshot(saved)).samples,doc.samples);
 });
 await test('failed restore transaction preserves archive and draft slot',async()=>{
  const before=await a.list(),copy={...doc,id:crypto.randomUUID()},orig=IDBObjectStore.prototype.add;let n=0;
  try{IDBObjectStore.prototype.add=function(...args){const q=orig.apply(this,args);if(this.name==='samples'&&++n===2)this.transaction.abort();return q};await rejects(a.restore(copy,{asDraft:true}));}finally{IDBObjectStore.prototype.add=orig}
  equal(await a.list(),before);equal(await a.currentDraft(),null);
 });
 await test('draft restore stays paused and explicit discard removes only its samples',async()=>{
  const copy={...doc,id:crypto.randomUUID()};let q=await a.restore(copy,{asDraft:true});equal(q.status,'paused');check(!q.ownedByCaller);await rejects(a.discard(q.id,q.rev,'wrong'),'DISCARD_CONFIRMATION_REQUIRED');
  equal(await a.snapshot(q.id),copy);await a.discard(q.id,q.rev,q.id);equal(await a.currentDraft(),null);equal(await a.read(q.id),null);await rejects(a.snapshot(q.id),'RECORDING_MISSING');
  equal(await a.snapshot(saved),doc);equal((await a.snapshot(large)).samples.length,28801);
 });
 await test('unrelated local storage unchanged',()=>equal(localStorage.getItem('qa331-existing-storage'),'fixture'));
 await test('saved display selection independent of archive dialog',async()=>{
  const before=(await a.listVisible()).map(x=>x.id).sort();equal(before,[saved,large].sort());
  const imported=(await a.list()).find(x=>x.id!==saved&&x.id!==large);check(imported&&imported.visible===false);
  await a.setVisibility([imported.id],true);
  const selected=(await a.listVisible()).map(x=>x.id).sort();equal(selected,[saved,large,imported.id].sort());
  const dialog=document.createElement('dialog');document.body.appendChild(dialog);
  const overlay=document.createElement('div');overlay.id='synthetic-saved-overlay';document.body.appendChild(overlay);
  async function draw(){overlay.replaceChildren();for(const row of await a.listVisible()){const e=document.createElement('span');e.dataset.recordingId=row.id;overlay.appendChild(e)}}
  dialog.show();await draw();equal(overlay.childElementCount,3);dialog.close();equal(overlay.childElementCount,3);await draw();equal(overlay.childElementCount,3);
  await a.setVisibility([saved],false);await draw();equal(overlay.childElementCount,2);equal((await a.snapshot(saved)).samples,doc.samples);
  await rejects(a.setVisibility([large,crypto.randomUUID()],false),'SAVED_RECORDING_REQUIRED');check((await a.listVisible()).some(x=>x.id===large));
  await rejects(a.setVisibility([large],'false'),'INVALID_VISIBILITY_REQUEST');
  await a.setVisibility([saved],true);await draw();equal(overlay.childElementCount,3);
  dialog.remove();overlay.remove();
 });
 a.close();b.close();reloaded.close();
 return {tests,passed:tests.length,saved,large,doc,largeCount:28801};
}
async function checkAfterReload(expected){
 const a=createGpsJournal(window);await a.open();const small=await a.snapshot(expected.saved),large=await a.snapshot(expected.large),list=await a.list();
 const ok=JSON.stringify(small)===JSON.stringify(expected.doc)&&large.samples.length===expected.largeCount&&large.samples.every((p,i)=>p.seq===i)&&list.filter(x=>x.status==='saved').length===3&&(await a.listVisible()).length===3&&await a.currentDraft()===null&&localStorage.getItem('qa331-existing-storage')==='fixture';a.close();
 if(!ok)throw Error('reload journal verification failed');return {name:'real browser reload: long recording and archive retained',pass:true};
}

async function runImportedTrackTests(){
 const j=createGpsJournal(window);await j.open();const codec=j.spatialCodec,results=[];
 const check=(v,msg='assertion failed')=>{if(!v)throw Error(msg)};
 const eq=(a,b)=>check(JSON.stringify(a)===JSON.stringify(b),'values differ');
 async function rejects(p,code){let e;try{await p}catch(x){e=x}check(e&&(!code||(e.code||e.message)===code),'expected '+code+', got '+String(e))}
 async function test(name,fn){await fn();results.push({name,pass:true});console.log('TEST_PASS '+name)}
 const ns='http://www.topografix.com/GPX/1/1';
 const point=i=>'<trkpt lat="'+(i%1000/100000)+'" lon="'+(i/1000000)+'"><ele>'+(-10+i/1000)+'</ele><time>'+new Date(Date.UTC(2026,0,1)+i*2000).toISOString()+'</time></trkpt>';
 const trk=(name,n)=>'<trk><name>'+name+'</name><trkseg>'+Array.from({length:n},(_,i)=>point(i)).join('')+'</trkseg></trk>';
 const xml=(...x)=>'<gpx xmlns="'+ns+'">'+x.join('')+'</gpx>';
 const initial=await j.list();let pair,large,large2,edited,km;
 const checksum=async d=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(d))))).map(x=>x.toString(16).padStart(2,'0')).join('');
 await test('native DOMParser preserves GPSKit-sized distinct tracks and source time/altitude',()=>{const r=codec.parse(xml(trk('Synthetic A',166),trk('Synthetic B',3930)),'gpx');pair=r.tracks;eq(pair.map(codec.count),[166,3930]);eq(r.pointCount,4096);eq(pair[0].segments[0].points[0].altitude,-10);eq(pair[1].segments[0].points.at(-1).time,new Date(Date.UTC(2026,0,1)+3929*2000).toISOString());eq(r.unsupported,[])});
 await test('native KML gx and LineString unique pairs deduplicate; ambiguity retained',()=>{const line='<Placemark><name>Line</name><LineString><altitudeMode>clampToGround</altitudeMode><coordinates>0,0,1 1,1,2</coordinates></LineString></Placemark>';const gx='<Placemark><name>Timed</name><gx:Track><when>2026-01-01T00:00:00Z</when><when>2026-01-01T00:00:01Z</when><gx:coord>0 0 1</gx:coord><gx:coord>1 1 2</gx:coord></gx:Track></Placemark>';const wrap=s=>'<kml xmlns="http://www.opengis.net/kml/2.2" xmlns:gx="http://www.google.com/kml/ext/2.2"><Document>'+s+'</Document></kml>';let r=codec.parse(wrap(line+gx),'kmz');km=r.tracks[0];eq(r.pointCount,2);eq(r.duplicatePoints,2);eq(r.duplicateRepresentations,1);eq(km.aliases[0].altitudeMode,'clampToGround');eq(km.segments[0].points[1].time,'2026-01-01T00:00:01Z');r=codec.parse(wrap(line+line+gx),'kml');eq(r.tracks.length,3);eq(r.duplicatePoints,0);});
 await test('50000 cap accepts exact boundary; 50001 rejects',()=>{const r=codec.parse(xml(trk('Long track',50000)),'gpx');large=r.tracks[0];eq(codec.count(large),50000);let e;try{codec.parse(xml(trk('Over cap',50001)),'gpx')}catch(x){e=x}eq(e?.code,'TRACK_POINTS_CAP');});
 await test('native parser rejects invalid coordinates and reports unsupported waypoints',()=>{for(const x of ['<gpx>','<!DOCTYPE gpx>'+xml(trk('a',1)),xml('<trk><trkseg><trkpt lat="91" lon="0"/></trkseg></trk>'),xml('<trk><trkseg><trkpt lat="1x" lon="0"/></trkseg></trk>')]){let err=false;try{codec.parse(x,'gpx')}catch{err=true}check(err)}const r=codec.parse(xml('<wpt lat="0" lon="0"/>'),'gpx');eq(r.unsupported,['waypoint']);eq(r.tracks,[])});
 await test('atomic file import stores separate GPSKit-sized tracks and 50000 point record',async()=>{const docs=[...pair,large,km];const rows=await j.restoreImportedTracks(docs);eq(rows.map(x=>x.pointCount),[166,3930,50000,2]);for(const d of docs)eq(await j.snapshot(d.id),d);check((await j.listVisible()).some(x=>x.id===large.id));});
 await test('full JSON and GPX point-level roundtrip at 50000 points',()=>{const d=codec.validate(JSON.parse(codec.exportTrack(large,'json').text));eq(d,large);const g=codec.parse(codec.exportTrack(large,'gpx').text,'gpx').tracks[0];eq(g.segments.map(s=>s.points),large.segments.map(s=>s.points));});
 await test('another 50000 point record retained without pruning existing tracks',async()=>{large2={...large,id:crypto.randomUUID(),name:'Second long recording'};await j.restoreImportedTracks([large2],{visible:false});eq(await j.snapshot(large2.id),large2);eq(await j.snapshot(large.id),large);check(!(await j.listVisible()).some(x=>x.id===large2.id));});
 await test('visibility changes affect only view state and preserve points',async()=>{await j.setVisibility([large2.id],true);await j.setVisibility([pair[0].id],false);const v=await j.listVisible();check(v.some(x=>x.id===large.id)&&v.some(x=>x.id===large2.id)&&!v.some(x=>x.id===pair[0].id));eq(await j.snapshot(pair[0].id),pair[0]);});
 await test('edit 50000 point record with revision guard preserves untouched measurements',async()=>{const old=await j.read(large.id);edited=JSON.parse(JSON.stringify(large));edited.segments[0].points[25000].lon=0.02512345;const next=await j.replaceImportedTrack(large.id,old.rev,edited);eq(next.pointCount,50000);eq(await j.snapshot(large.id),edited);await rejects(j.replaceImportedTrack(large.id,old.rev,large),'STALE_REVISION');eq(await j.snapshot(large.id),edited);});
 await test('duplicate and oversized imports rejected without archive mutation',async()=>{const before=await j.list();await rejects(j.restoreImportedTracks([large2]),'DUPLICATE_RECORDING');const bad=JSON.parse(JSON.stringify(large2));bad.id=crypto.randomUUID();bad.segments[0].points.push(bad.segments[0].points.at(-1));await rejects(j.restoreImportedTracks([bad]),'TRACK_POINTS_CAP');eq(await j.list(),before)});
 await test('IDB transaction abort rolls back entire new track import',async()=>{const copy={...pair[0],id:crypto.randomUUID()},before=await j.list(),orig=IDBObjectStore.prototype.add;let calls=0;try{IDBObjectStore.prototype.add=function(...args){const q=orig.apply(this,args);if(this.name==='samples'&&++calls===4)this.transaction.abort();return q};await rejects(j.restoreImportedTracks([copy]));}finally{IDBObjectStore.prototype.add=orig}check(calls>=4);eq(await j.list(),before);eq(await j.read(copy.id),null);});
 await test('abort during replacement restores full existing geometry',async()=>{const old=await j.read(pair[1].id),before=await j.snapshot(pair[1].id),copy={...before,name:'Replacement'},orig=IDBObjectStore.prototype.add;let calls=0;try{IDBObjectStore.prototype.add=function(...args){const q=orig.apply(this,args);if(this.name==='samples'&&++calls===4)this.transaction.abort();return q};await rejects(j.replaceImportedTrack(old.id,old.rev,copy));}finally{IDBObjectStore.prototype.add=orig}check(calls>=4);eq(await j.read(old.id),old);eq(await j.snapshot(old.id),before);});
 await test('explicit imported track delete does not affect other records or GPS journal',async()=>{const r=await j.read(km.id);await rejects(j.removeImportedTrack(r.id,r.rev,'wrong'),'DISCARD_CONFIRMATION_REQUIRED');await j.removeImportedTrack(r.id,r.rev,r.id);eq(await j.read(r.id),null);eq(await j.snapshot(large2.id),large2);const now=await j.list();for(const s of initial)eq(now.find(x=>x.id===s.id),s);});
 const expected={rows:[],savedBefore:initial.length};
 for(const d of [...pair,edited,large2]){const row=await j.read(d.id);expected.rows.push({id:d.id,count:codec.count(d),visible:row.visible,hash:await checksum(d)});}
 j.close();return {tests:results,expected,points:104096};
}
async function checkImportedAfterReload(expected){
 const j=createGpsJournal(window);await j.open();const visible=new Set((await j.listVisible()).map(x=>x.id));for(const r of expected.rows){const d=await j.snapshot(r.id);const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(d))))).map(x=>x.toString(16).padStart(2,'0')).join('');if(j.spatialCodec.count(d)!==r.count||hash!==r.hash||visible.has(r.id)!==r.visible)throw Error('imported reload verification failed')}
 const rows=await j.list();if(rows.length!==expected.savedBefore+expected.rows.length)throw Error('unexpected archive count');
 j.close();return {name:'actual browser reload restores 104096 imported points and visibility',pass:true};
}