'use strict';
/* TMAR GPS journal v1: isolated local implementation, intended for later inline integration. */
function createGpsJournal(env, options={}){
  const SCHEMA=1, CAP=250000, BATCH=256, DB='CoordConvGpsJournal';
  const idb=env.indexedDB, range=env.IDBKeyRange;
  const actor=env.crypto?.randomUUID?.();
  let db=null, opening=null;
  const finite=v=>typeof v==='number'&&Number.isFinite(v);
  const timestamp=v=>Number.isSafeInteger(v)&&v>=0&&v<=8640000000000000;
  const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v);
  const fail=(code)=>{const e=new Error(code);e.code=code;throw e};
  const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
  const checkKeys=(v,allowed)=>{if(!object(v)||Object.keys(v).some(k=>!allowed.includes(k)))fail('INVALID_SCHEMA')};
  const num=(v,min,max)=>finite(v)&&v>=min&&v<=max;
  const nullable=(v,min=-Infinity,max=Infinity)=>{if(v===undefined||v===null)return null;if(!num(v,min,max))fail('INVALID_MEASUREMENT');return v};
  const count=(v,min=0,max=CAP)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
  function config(raw){
    checkKeys(raw,['name','sampling','style']);
    if(typeof raw.name!=='string'||raw.name.length<1||raw.name.length>80||!raw.name.trim())fail('INVALID_NAME');
    const s=raw.sampling, t=raw.style;
    checkKeys(s,['mode','seconds','metres','accuracy']);
    if(!['time','distance','and','or'].includes(s.mode)||!num(s.seconds,1,3600)||!num(s.metres,1,100000))fail('INVALID_SAMPLING');
    const accuracy=nullable(s.accuracy,Number.MIN_VALUE,10000);
    checkKeys(t,['color','lineStyle','width','opacity','cursor','cursorSize']);
    if(typeof t.color!=='string'||!/^#[0-9a-fA-F]{6}$/.test(t.color)||!['solid','dashed','dotted'].includes(t.lineStyle)||!num(t.width,1,10)||!num(t.opacity,0.1,1)||!['arrow','triangle','circle'].includes(t.cursor)||!num(t.cursorSize,12,64))fail('INVALID_STYLE');
    return {name:raw.name,sampling:{mode:s.mode,seconds:s.seconds,metres:s.metres,accuracy},style:{color:t.color,lineStyle:t.lineStyle,width:t.width,opacity:t.opacity,cursor:t.cursor,cursorSize:t.cursorSize}};
  }
  function compass(v,fixTs){
    if(v===null||v===undefined)return null;
    checkKeys(v,['degrees','source','reference','accuracy','ts']);
    const reference=v.source==='webkitCompassHeading'?'magnetic':v.source==='deviceorientationabsolute'?'earth-frame':null;
    if(!reference||v.reference!==reference||!num(v.degrees,0,359.99999999999994)||!timestamp(v.ts)||v.ts>fixTs||fixTs-v.ts>5000)fail('INVALID_COMPASS');
    return {degrees:v.degrees,source:v.source,reference,accuracy:nullable(v.accuracy,0,360),ts:v.ts};
  }
  function fix(v){
    checkKeys(v,['lat','lon','ts','accuracy','altitude','altitudeAccuracy','speed','heading','altitudeReference','compass','barometricAltitude','pressureHpa']);
    if(!num(v.lat,-90,90)||!num(v.lon,-180,180)||!timestamp(v.ts)||!num(v.accuracy,0,Infinity))fail('INVALID_FIX');
    const altitude=nullable(v.altitude),altitudeAccuracy=nullable(v.altitudeAccuracy,0),speed=nullable(v.speed,0),heading=nullable(v.heading,0,359.99999999999994);
    if(altitude===null&&altitudeAccuracy!==null)fail('ALTITUDE_ACCURACY_WITHOUT_ALTITUDE');
    const ref=altitude===null?null:'WGS84-ellipsoid-web-api';
    if(v.altitudeReference!==undefined&&v.altitudeReference!==ref)fail('INVALID_ALTITUDE_REFERENCE');
    if(v.barometricAltitude!=null||v.pressureHpa!=null)fail('BAROMETER_NOT_QUALIFIED');
    if(speed===0&&heading!==null)fail('STATIONARY_COURSE');
    return {lat:v.lat,lon:v.lon,ts:v.ts,accuracy:v.accuracy,altitude,altitudeAccuracy,altitudeReference:ref,speed,heading,compass:compass(v.compass,v.ts),barometricAltitude:null,pressureHpa:null};
  }
  function portable(raw){
    checkKeys(raw,['kind','schema','id','createdAt','config','segmentCount','samples']);
    if(raw.kind!=='tmar-gis-gps-recording'||raw.schema!==SCHEMA||!uuid(raw.id)||!timestamp(raw.createdAt)||!count(raw.segmentCount)||!Array.isArray(raw.samples)||raw.samples.length>CAP)fail('INVALID_RECORDING');
    const cfg=config(raw.config);
    let last=-1,seg=-1;
    const samples=raw.samples.map((p,i)=>{
      checkKeys(p,['seq','segment','fix']);
      if(p.seq!==i||!count(p.segment,0,raw.segmentCount-1)||p.segment<seg)fail('INVALID_SEQUENCE');
      const f=fix(p.fix);if(f.ts<=last)fail('STALE_FIX');last=f.ts;seg=p.segment;
      return {seq:i,segment:p.segment,fix:f};
    });
    return {kind:'tmar-gis-gps-recording',schema:SCHEMA,id:raw.id,createdAt:raw.createdAt,config:cfg,segmentCount:raw.segmentCount,samples};
  }
  const req=r=>new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error||new Error('IDB_REQUEST_FAILED'))});
  function connect(){
    if(db)return Promise.resolve(db);
    if(opening)return opening;
    if(!idb||!range||!uuid(actor))return Promise.reject(new Error('JOURNAL_UNAVAILABLE'));
    opening=new Promise((resolve,reject)=>{
      let settled=false;
      const q=idb.open(DB,SCHEMA);
      const bad=e=>{if(!settled){settled=true;reject(e)}};
      q.onupgradeneeded=e=>{
        try{
          if(e.oldVersion!==0||q.result.objectStoreNames.length!==0)fail('SCHEMA_UNEXPECTED');
          q.result.createObjectStore('sessions',{keyPath:'id'});
          q.result.createObjectStore('samples',{keyPath:['id','seq']});
          q.result.createObjectStore('control',{keyPath:'key'});
        }catch(error){try{q.transaction.abort()}catch{}bad(error)}
      };
      q.onblocked=()=>bad(new Error('JOURNAL_UPGRADE_BLOCKED'));
      q.onerror=()=>bad(q.error||new Error('JOURNAL_OPEN_FAILED'));
      q.onsuccess=()=>{
        const d=q.result;
        if(settled){d.close();return}
        if(d.version!==SCHEMA||Array.from(d.objectStoreNames).join(',')!=='control,samples,sessions'){d.close();bad(new Error('SCHEMA_UNEXPECTED'));return}
        settled=true;db=d;d.onversionchange=()=>{d.close();if(db===d)db=null};resolve(d);
      };
    }).finally(()=>{opening=null});
    return opening;
  }
  async function tx(mode,fn){
    const d=await connect(),stores=['sessions','samples','control'];let t;
    try{t=d.transaction(stores,mode,mode==='readwrite'?{durability:'strict'}:undefined)}catch(e){if(e.name!=='TypeError')throw e;t=d.transaction(stores,mode)}
    const completion=new Promise((resolve,reject)=>{t.oncomplete=resolve;t.onabort=()=>reject(t.error||new Error('JOURNAL_ABORTED'));t.onerror=()=>{}});
    completion.catch(()=>{});
    const s=t.objectStore('sessions'),p=t.objectStore('samples'),c=t.objectStore('control');
    try{const result=await fn(s,p,c);await completion;return result}
    catch(e){try{t.abort()}catch{}try{await completion}catch{}throw e}
  }
  function publicRow(r){if(!r)return null;const {owner,...rest}=r;return {...rest,ownedByCaller:r.owner===actor}}
  function sampleRange(id){return range.bound([id,0],[id,CAP-1])}
  async function row(s,id,rev){
    if(!uuid(id)||!count(rev,0,Number.MAX_SAFE_INTEGER))fail('INVALID_REVISION');
    const r=await req(s.get(id));
    if(!r||r.rev!==rev)fail('STALE_REVISION');
    if(!['paused','recording','stopped','saved'].includes(r.status))fail('INVALID_STORED_STATE');
    return r;
  }
  async function active(c,id){const a=await req(c.get('active'));if(!a||a.id!==id)fail('NOT_ACTIVE_DRAFT')}
  function bump(r){if(!count(r.rev,0,Number.MAX_SAFE_INTEGER-1))fail('REVISION_LIMIT');r.rev++;return r}
  async function create(raw){
    const cfg=config(raw),id=env.crypto.randomUUID(),createdAt=Date.now();
    return tx('readwrite',async(s,p,c)=>{
      if(await req(c.get('active')))fail('DRAFT_ALREADY_EXISTS');
      const r={id,createdAt,config:cfg,segmentCount:0,pointCount:0,lastTimestamp:null,status:'paused',visible:false,owner:null,rev:0};
      await req(s.add(r));await req(c.add({key:'active',id}));return publicRow(r);
    })
  }
  async function start(id,rev){
    return tx('readwrite',async(s,p,c)=>{
      const r=await row(s,id,rev);await active(c,id);
      if(r.status!=='paused'||r.owner!==null)fail('CANNOT_START');
      if(r.pointCount>=CAP||r.segmentCount>=CAP)fail('RECORDING_LIMIT');
      r.status='recording';r.owner=actor;r.segmentCount++;bump(r);await req(s.put(r));return publicRow(r);
    })
  }
  async function append(id,rev,input){
    if(!Array.isArray(input)||!input.length||input.length>BATCH)fail('INVALID_BATCH');
    const clean=input.map(fix);
    return tx('readwrite',async(s,p,c)=>{
      const r=await row(s,id,rev);await active(c,id);
      if(r.status!=='recording'||r.owner!==actor)fail('NOT_RECORDING_OWNER');
      if(r.pointCount+clean.length>CAP)fail('RECORDING_LIMIT');
      let last=r.lastTimestamp??-1;
      for(const f of clean){if(f.ts<=last)fail('STALE_FIX');last=f.ts}
      const index=r.pointCount;
      // All records and the metadata commit in one transaction.
      for(let i=0;i<clean.length;i++)await req(p.add({id,seq:index+i,segment:r.segmentCount-1,fix:clean[i]}));
      r.pointCount+=clean.length;r.lastTimestamp=last;bump(r);await req(s.put(r));return publicRow(r);
    })
  }
  async function transition(id,rev,action,confirmation){
    return tx('readwrite',async(s,p,c)=>{
      const r=await row(s,id,rev);await active(c,id);
      if(action==='recover'){
        if(confirmation!==id||r.status!=='recording')fail('RECOVERY_CONFIRMATION_REQUIRED');
        r.status='paused';r.owner=null;
      }else if(action==='pause'){
        if(r.status!=='recording'||r.owner!==actor)fail('NOT_RECORDING_OWNER');
        r.status='paused';r.owner=null;
      }else if(action==='stop'){
        if(!['recording','paused'].includes(r.status)||r.status==='recording'&&r.owner!==actor)fail('CANNOT_STOP');
        r.status='stopped';r.owner=null;
      }else if(action==='save'){
        if(r.status!=='stopped'||!r.pointCount)fail('CANNOT_SAVE');
        r.status='saved';r.visible=true;r.owner=null;await req(c.delete('active'));
      }else if(action==='discard'){
        if(confirmation!==id||!['paused','stopped'].includes(r.status)||r.owner!==null)fail('DISCARD_CONFIRMATION_REQUIRED');
        await req(p.delete(sampleRange(id)));await req(s.delete(id));await req(c.delete('active'));return {discarded:id};
      }else fail('INVALID_TRANSITION');
      bump(r);await req(s.put(r));return publicRow(r)
    })
  }
  async function read(id){
    if(!uuid(id))fail('INVALID_ID');
    return tx('readonly',async(s)=>publicRow(await req(s.get(id))));
  }
  async function currentDraft(){return tx('readonly',async(s,p,c)=>{const a=await req(c.get('active'));if(!a)return null;const r=await req(s.get(a.id));if(!r)fail('DRAFT_INCONSISTENT');return publicRow(r)})}
  async function list(){return tx('readonly',async(s)=>(await req(s.getAll())).map(publicRow))}
  // Visibility is a local presentation preference, not portable track data.
  // Reads and writes are independent of panel/dialog lifecycle.
  async function listVisible(){
    return tx('readonly',async(s)=>(await req(s.getAll())).filter(r=>r.status==='saved'&&r.visible===true).map(publicRow));
  }
  async function setVisibility(ids,want){
    if(typeof want!=='boolean'||!Array.isArray(ids)||!ids.length||ids.length>10000||ids.some(id=>!uuid(id))||new Set(ids).size!==ids.length)fail('INVALID_VISIBILITY_REQUEST');
    return tx('readwrite',async(s)=>{
      const rows=[];
      for(const id of ids){const r=await req(s.get(id));if(!r||r.status!=='saved')fail('SAVED_RECORDING_REQUIRED');rows.push(r)}
      for(const r of rows){if(r.visible!==want){r.visible=want;bump(r);await req(s.put(r))}}
      return rows.map(publicRow);
    });
  }
  async function snapshot(id){
    if(!uuid(id))fail('INVALID_ID');
    return tx('readonly',async(s,p)=>{
      const r=await req(s.get(id));if(!r)fail('RECORDING_MISSING');
      const samples=await req(p.getAll(sampleRange(id)));
      if(samples.length!==r.pointCount||(samples.at(-1)?.fix?.ts??null)!==r.lastTimestamp||samples.some(x=>x.id!==id))fail('JOURNAL_INCONSISTENT');
      const doc=portable({kind:'tmar-gis-gps-recording',schema:SCHEMA,id:r.id,createdAt:r.createdAt,config:r.config,segmentCount:r.segmentCount,samples:samples.map(({id,...x})=>x)});
      return doc;
    })
  }
  async function restore(raw,{asDraft=false}={}){
    if(typeof asDraft!=='boolean')fail('INVALID_RESTORE_MODE');
    const doc=portable(raw);
    if(!asDraft&&!doc.samples.length)fail('EMPTY_RECORDING');
    return tx('readwrite',async(s,p,c)=>{
      if(await req(s.get(doc.id)))fail('DUPLICATE_RECORDING');
      if(asDraft&&await req(c.get('active')))fail('DRAFT_ALREADY_EXISTS');
      const r={id:doc.id,createdAt:doc.createdAt,config:doc.config,segmentCount:doc.segmentCount,pointCount:doc.samples.length,lastTimestamp:doc.samples.at(-1)?.fix.ts??null,status:asDraft?'paused':'saved',visible:false,owner:null,rev:0};
      await req(s.add(r));for(const x of doc.samples)await req(p.add({id:doc.id,...x}));
      if(asDraft)await req(c.add({key:'active',id:doc.id}));
      return publicRow(r);
    })
  }
  const close=()=>{if(db){db.close();db=null}};
  return {open:connect,close,create,start,append,pause:(id,r)=>transition(id,r,'pause'),stop:(id,r)=>transition(id,r,'stop'),save:(id,r)=>transition(id,r,'save'),recover:(id,r,confirm)=>transition(id,r,'recover',confirm),discard:(id,r,confirm)=>transition(id,r,'discard',confirm),read,currentDraft,list,listVisible,setVisibility,snapshot,restore,limits:{points:CAP,batch:BATCH},schema:SCHEMA,validatePortable:portable};
}
function gpsRecordingExport(journal,raw,format){
  const d=journal.validatePortable(raw),esc=s=>String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g,'\uFFFD').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
  const segments=new Map();for(const p of d.samples){if(!segments.has(p.segment))segments.set(p.segment,[]);segments.get(p.segment).push(p)}
  const base=d.config.name.replace(/[^a-zA-Z0-9_.-]+/g,'_').slice(0,80).replace(/^\.+$/,'')||'track';
  const iso=t=>new Date(t).toISOString();
  if(format==='json')return {filename:base+'.tmar-gps.json',mime:'application/json',text:JSON.stringify(d),coverage:'lossless-portable-v1'};
  if(format==='gpx'){
    if(!d.samples.length)throw Error('EMPTY_RECORDING');
    const items=[...segments.values()].map(a=>'<trkseg>'+a.map(p=>{const f=p.fix;return '<trkpt lat="'+f.lat+'" lon="'+f.lon+'">'+(f.altitude===null?'':'<ele>'+f.altitude+'</ele>')+'<time>'+iso(f.ts)+'</time>'+(f.altitudeReference?'<extensions><tmar:altitudeReference>'+esc(f.altitudeReference)+'</tmar:altitudeReference></extensions>':'')+'</trkpt>'}).join('')+'</trkseg>').join('');
    return {filename:base+'.gpx',mime:'application/gpx+xml',text:'<?xml version="1.0" encoding="UTF-8"?><gpx xmlns="http://www.topografix.com/GPX/1/1" xmlns:tmar="https://tmar.invalid/gps-recording/1" version="1.1" creator="TMAR GIS Tool"><trk><name>'+esc(d.config.name)+'</name>'+items+'</trk></gpx>',coverage:'geometry-time-altitude-segments; ancillary sensor fields not retained'};
  }
  if(format==='csv'){
    const columns=['seq','segment','time_utc','lat','lon','accuracy_m','altitude_m','altitude_accuracy_m','altitude_reference','speed_m_s','heading_true_deg','compass_deg','compass_source','compass_reference','compass_accuracy_deg','compass_time_utc','barometric_altitude_m','pressure_hpa'];
    const rows=d.samples.map(p=>{const f=p.fix,c=f.compass;return [p.seq,p.segment,iso(f.ts),f.lat,f.lon,f.accuracy,f.altitude,f.altitudeAccuracy,f.altitudeReference,f.speed,f.heading,c?.degrees,c?.source,c?.reference,c?.accuracy,c?iso(c.ts):null,f.barometricAltitude,f.pressureHpa].map(v=>v??'').join(',')});
    return {filename:base+'.csv',mime:'text/csv;charset=utf-8',text:[columns.join(','),...rows].join('\r\n')+'\r\n',coverage:'sample fields; session configuration not retained'};
  }
  if(format==='geojson'){
    const features=[...segments.entries()].map(([segment,a])=>({type:'Feature',properties:{name:d.config.name,segment,samples:a.map(p=>({seq:p.seq,...p.fix}))},geometry:{type:a.length===1?'Point':'LineString',coordinates:a.length===1?[a[0].fix.lon,a[0].fix.lat]:a.map(p=>[p.fix.lon,p.fix.lat])}}));
    return {filename:base+'.geojson',mime:'application/geo+json',text:JSON.stringify({type:'FeatureCollection',features}),coverage:'2D geometry and raw sample properties; empty segments and session configuration not retained'};
  }
  throw Error('FORMAT_NOT_QUALIFIED');
}
