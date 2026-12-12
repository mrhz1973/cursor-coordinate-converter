'use strict';
// Used by browser_qa341.cjs for field and release checks. One disposable test profile.
// No real device location, map provider, personal records or GPS permissions.
const assert=require('node:assert/strict');

exports.sensors=function sensors(){
  const qa=window.fieldSignals={started:0,cleared:0,live:0,hidden:0};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)qa.hidden++});
  Object.defineProperty(navigator,'geolocation',{value:{
    getCurrentPosition(){window.violations++},
    watchPosition(onFix){
      if(qa.live)window.violations++;
      qa.live=++qa.started;
      qa.emit=(i)=>onFix({timestamp:1700000000000+i*90000,
        coords:{latitude:0.04,longitude:0.01*(i+1),accuracy:2,
          altitude:null,altitudeAccuracy:null,speed:null,heading:null}});
      return qa.live;
    },
    clearWatch(id){
      if(!qa.live||id!==qa.live)window.violations++;
      qa.cleared++;qa.live=0;
    }
  }});
  Object.defineProperty(window,'DeviceOrientationEvent',{value:undefined});
  Object.defineProperty(window,'DeviceMotionEvent',{value:undefined});
};

async function draft(){
  const j=createGpsJournal(window);
  try{
    const rec=await j.currentDraft();
    if(!rec)return null;
    const data=await j.snapshot(rec.id);
    return {id:rec.id,status:rec.status,points:data.samples.map(x=>x.fix.ts)};
  }finally{j.close()}
}
function saveArea(){
  state.bboxSelection={n:0.06,s:0.04,e:0.1,w:-0.1};
  for(const id of ['pcZ0','pcZ1'])document.getElementById(id).value='10';
  document.getElementById('pcLayer').value='osm';
  saveNamedArea('Synthetic field');
}
async function area(add){
  const a=state.namedAreas.find(a=>a.name==='Synthetic field');
  if(!a||a.n!==0.06||a.s!==0.04||a.e!==0.1||a.w!==-0.1||
     a.layerId!=='osm'||a.z0!==10||a.z1!==10)throw Error('area metadata');
  const keys=collectNamedAreaTileKeys(a);
  if(keys.length!==2)throw Error('keys');
  if(add!==null){
    const c=document.createElement('canvas');c.width=256;c.height=256;
    const ctx=c.getContext('2d');ctx.fillStyle=add?'#145327':'#d17f15';
    ctx.fillRect(0,0,256,256);
    const png=await new Promise(ok=>c.toBlob(ok,'image/png'));
    await idbPut(keys[add],{ct:'image/png',b:await png.arrayBuffer()});
  }
  const {status,present,expected,missing}=await auditNamedAreaTileCoverage(a);
  const hashes=[];
  for(const key of keys){
    const tile=await getTileBlobByKey(key);
    if(!tile)continue;
    const img=await createImageBitmap(tile);
    if(img.width!==256||img.height!==256)throw Error('dimensions');
    img.close();
    const hash=await crypto.subtle.digest('SHA-256',await tile.arrayBuffer());
    hashes.push(Array.from(new Uint8Array(hash)).join('.'));
  }
  return {id:a.id,status,present,expected,missing,hashes};
}

exports.run=async({open,call,appTab,evaluate,delay,result,stage})=>{
  const geo='fieldSignals';
  const inPage=(fn,arg=null)=>evaluate('('+fn.toString()+')('+JSON.stringify(arg)+')');
  const check=async expr=>assert.equal(await evaluate(expr),true);
  const wait=async(signal)=>{
    for(let n=0;n<70;n++){
      if(await signal())return;
      await delay(100);
    }
    throw Error('timeout');
  };
  const until=expr=>wait(()=>evaluate(expr));
  const pass=name=>result.tests.push(name);
  const click=async id=>{
    const pos=await evaluate('(()=>{const el=document.getElementById('+JSON.stringify(id)+');'+
      'el.scrollIntoView({block:"center"});const r=el.getBoundingClientRect();'+
      'if(!r.width||!r.height||el.disabled)return null;return {x:r.x+r.width/2,y:r.y+r.height/2}})()');
    assert.ok(pos);
    for(const type of ['mousePressed','mouseReleased'])
      await call('Input.dispatchMouseEvent',{type,...pos,button:'left',clickCount:1});
  };
  const areaStatus=async(expected,present,add=null)=>{
    const a=await inPage(area,add);
    assert.equal(a.status,expected);assert.equal(a.expected,2);assert.equal(a.present,present);
    assert.equal(a.missing,2-present);assert.equal(a.hashes.length,present);
    return a;
  };
  await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,mobile:true,deviceScaleFactor:1});
  await open();
  stage('empty stores');
  await until('!document.getElementById("gpsArchiveImport").disabled');
  await check('!document.hidden && !fieldSignals.started && !state.namedAreas?.length');
  assert.equal(await inPage(draft),null);
  stage('offline area');
  await inPage(saveArea);
  const saved=await areaStatus('empty',0);
  pass('saved area has no tiles initially');
  const partial=await areaStatus('partial',1,0);
  pass('one of two synthetic PNGs stored and decoded');
  stage('explicit GPS');
  await click('btnGpsRecorder');
  await until('!document.getElementById("gpsMobileHud").hidden && !document.getElementById("gpsHudAction").disabled');
  await check('!fieldSignals.started');
  await click('gpsHudAction');
  await until(geo+'.live===1');
  pass('one mock watch after explicit Start only');
  stage('journal');
  for(const i of [0,1]){
    await evaluate(geo+'.emit('+i+')');
    await wait(async()=>(await inPage(draft))?.points.length===i+1);
  }
  const recording=await inPage(draft);
  assert.equal(recording.status,'recording');
  assert.deepEqual(recording.points,[1700000000000,1700000090000]);
  pass('two fixes committed to journal');
  stage('switch away');
  const other=await call('Target.createTarget',{url:'about:blank',background:false},null);
  await call('Target.activateTarget',{targetId:other.targetId},null);
  await until('document.hidden && fieldSignals.hidden>0 && !fieldSignals.live && fieldSignals.cleared===1');
  await wait(async()=>(await inPage(draft))?.status==='paused');
  await evaluate('fieldSignals.emit(2)');
  pass('browser tab hidden, watch cleared and draft paused');
  stage('switch back');
  await call('Target.activateTarget',{targetId:appTab},null);
  await until('!document.hidden');
  await call('Target.closeTarget',{targetId:other.targetId},null);
  await evaluate('fieldSignals.emit(3)');
  await delay(350);
  const paused={...recording,status:'paused'};
  assert.deepEqual(await inPage(draft),paused);
  await check('!violations && !fieldSignals.live && fieldSignals.started===1');
  pass('no automatic restart or late fix after visibility change');
  await open();
  stage('restore partial');
  await until('!document.getElementById("gpsArchiveImport").disabled');
  await check('!fieldSignals.started && !violations');
  assert.deepEqual(await inPage(draft),paused);
  pass('same paused two-fix draft after new document');
  assert.deepEqual(await areaStatus('partial',1),partial);
  pass('same area and PNG bytes after reload, one tile still missing');
  stage('complete area');
  const complete=await areaStatus('complete',2,1);
  assert.equal(complete.id,saved.id);
  assert.equal(complete.hashes[0],partial.hashes[0]);
  assert.notEqual(complete.hashes[0],complete.hashes[1]);
  await open();
  stage('offline restore');
  assert.deepEqual(await areaStatus('complete',2),complete);
  assert.deepEqual(await inPage(draft),paused);
  await delay(400);await check('state.forceOffline && !violations && !fieldSignals.started');
  pass('two PNGs and paused draft intact offline after second reload');
  result.physicalDevice=false;result.gps='synthetic only';result.hiddenState='paused';
};

// Shared read-only assertions and fixture inputs for the single-origin rehearsal.
exports.fixtures={draft,area,saveArea};
