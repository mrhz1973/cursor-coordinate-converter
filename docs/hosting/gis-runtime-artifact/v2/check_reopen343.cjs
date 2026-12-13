'use strict';
// Apply the proposed change to an isolated copy only. Neither the approved
// packet nor the working tree receives the derived HTML.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const cp=require('node:child_process');
const {createHash}=require('node:crypto');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const initial=require('./gps_start343.cjs').sha;
const proposed='9587fcfdc6175a51d3e7fb1bfe305fca59a7add7c212ba493830b5d14ddadb48';
const patchSha='2ad88ee0ec35cc910c602fc1ab66e412b1488b420ca8a3de7449aacbb8f5003d';

exports.fixture=local=>{
  assert.ok(path.basename(local).startsWith('snapshot-'));
  const folder=fs.mkdtempSync(path.join(local,'proposal-'));
  const doc=path.join(folder,'coordinate_converter Claude.html');
  const delta=fs.readFileSync(path.join(__dirname,'reopen_after_rollback.patch'));
  assert.equal(sha(delta),patchSha);
  const apply=(...args)=>cp.execFileSync('git',['apply','--no-index','--whitespace=error-all',...args,'-'],
    {input:delta,cwd:folder,windowsHide:true,timeout:12000});
  let derived;
  return (bytes,result)=>{
    assert.equal(sha(bytes),initial);
    assert.equal(result.scope,'PREP_ONLY_GPS_ROLLBACK_343');
    assert.equal(result.releaseAuthorized,false);
    if(!derived){
      fs.writeFileSync(doc,bytes,{flag:'wx',mode:0o600});
      apply('--check');
      apply();
      derived=fs.readFileSync(doc);
      assert.equal(sha(derived),proposed);
      apply('--reverse');
      assert.ok(fs.readFileSync(doc).equals(bytes));
      result.patchSha256=patchSha;
      result.previewSha256=proposed;
      result.reverseExact=true;
    }
    return derived;
  };
};

exports.extra=async({result,evaluate,step,check,anchor,standalone,change,launch,leave,tabs,verify,version=343})=>{
  const first=result.documents;
  const fresh=async()=>{
    await leave();await tabs.restart();await launch(version);await verify();
  };
  const fix=(lat,lon,ts)=>evaluate('document.getElementById("btnGisMapMyLocation").click();'+
    'fieldSignals.fix('+[lat,lon,ts].join(',')+')');
  const center=async(lat,lon)=>check('state.viewCenter.lat==='+lat+'&&state.viewCenter.lon==='+lon);
  const none=async()=>{
    assert.equal(await evaluate(standalone),null);
    assert.equal(await evaluate(anchor),null);
    await center(44.1027,9.8236);
  };
  await step('An ordinary rollback without clearing history forgets only the launch point',async()=>{
    await fix(-3.125,0,1700000201000);
    await fresh();await center(-3.125,0);
    assert.equal(await evaluate(standalone),null);
    await change(337);await verify();
    assert.equal(await evaluate(anchor),null);
    await change(version);await verify();await none();
    await check('state.persist&&document.getElementById("gpsStartToggle").checked');
    result.forgotOnRollbackWithoutReset=true;
  });
  await step('Quota failure leaves the saved snapshot untouched, failed deletion cannot be replayed on a later save',async()=>{
    await fix(0,5.25,1700000202000);
    const before=await evaluate('localStorage.getItem(STORAGE_KEY)');
    assert.equal(JSON.parse(before).gpsReopen.lon,5.25);
    await evaluate('(()=>{const orig=Storage.prototype.setItem;window.qaRestoreWrites=()=>Storage.prototype.setItem=orig;'+
      'Storage.prototype.setItem=function(key,value){if(key===STORAGE_KEY)throw new DOMException("fixture","QuotaExceededError");'+
      'return orig.call(this,key,value)}})()');
    await fix(8,9,1700000203000);
    assert.equal(await evaluate('localStorage.getItem(STORAGE_KEY)'),before);
    await check('document.getElementById("gpsStartNote").textContent===tIt("settings.gpsStart.error")');
    await evaluate('clearHistory()');
    assert.equal(await evaluate('localStorage.getItem(STORAGE_KEY)'),before);
    await check('!gisGpsStart.center()');
    await check('qaRestoreWrites();saveStore()');
    await fresh();await none();
  });
  await step('No legacy resurrection, no disabled or malformed point, no GPS on startup',async()=>{
    await evaluate('localStorage.setItem(GPS_START_KEY,JSON.stringify({lat:1,lon:2,ts:7}))');
    await fresh();await none();
    await evaluate('(()=>{const r=loadStore();r.gpsReopen={lat:"1",lon:2,ts:7};'+
      'localStorage.setItem(STORAGE_KEY,JSON.stringify(r))})()');
    await fresh();await none();
    await fix(-7,2,1700000204000);
    await evaluate('document.getElementById("persistToggle").click()');
    await fresh();await none();
    await check('!state.persist&&!gisGpsStart.center()');
    await evaluate('document.getElementById("persistToggle").click()');
    await check('state.persist');
  });
  await step('GPS saves do not commit unsaved edits or replace a malformed store',async()=>{
    const original=await evaluate('localStorage.getItem(STORAGE_KEY)');
    await evaluate('state.mapWaypoints.push({id:"unsaved",lat:5,lon:6,name:"unsaved",meta:null})');
    await fix(1,0,1700000205000);
    const saved=JSON.parse(await evaluate('localStorage.getItem(STORAGE_KEY)'));
    assert.deepEqual(saved.gpsReopen,{lat:1,lon:0,ts:1700000205000});
    delete saved.gpsReopen;
    assert.deepEqual(saved,JSON.parse(original));
    await evaluate('localStorage.setItem(STORAGE_KEY,"{")');
    await fix(2,0,1700000206000);
    assert.equal(await evaluate('localStorage.getItem(STORAGE_KEY)'),'{');
    await evaluate('localStorage.setItem(STORAGE_KEY,'+JSON.stringify(original)+')');
    await fresh();await none();
  });
  await step('Measure 12 updates on a padded 1 MiB document, preserve unrelated fields and reject older fixes',async()=>{
    const stats=await evaluate('('+function(){
      const raw=localStorage.getItem(STORAGE_KEY),data=JSON.parse(raw);
      try{
        data.fixture='Q'.repeat(1024*1024);
        const base=JSON.stringify(data);
        localStorage.setItem(STORAGE_KEY,base);
        const times=[];
        for(let i=0;i<12;i++){
          const start=performance.now();
          gisGpsStart.remember({timestamp:1700000300000+i,coords:{latitude:1,longitude:i,accuracy:2}});
          times.push(performance.now()-start);
        }
        gisGpsStart.remember({timestamp:1700000300001,coords:{latitude:2,longitude:5,accuracy:3}});
        const after=loadStore(),latest=after.gpsReopen.lon;
        delete after.gpsReopen;
        return {samples:times.length,elapsedMs:Math.round(times.reduce((a,b)=>a+b)),
          maxMs:Math.round(Math.max(...times)),equal:JSON.stringify(after)===base,latest};
      }finally{
        localStorage.setItem(STORAGE_KEY,raw);
        gisGpsStart.forget();
      }
    }.toString()+')()');
    assert.equal(stats.latest,11);assert.ok(stats.equal);
    result.localTiming=stats;
    await verify();
  });
  await step('A suspended profile cannot persist a location',async()=>{
    await evaluate('dispatchEvent(new StorageEvent("storage",{key:STORAGE_KEY,storageArea:localStorage}))');
    await check('!gisProfile.writable()');
    await fix(7,8,1700000301000);
    assert.equal(await evaluate(anchor),null);
    await fresh();await none();
  });
  result.extraDocuments=result.documents-first;
  assert.equal(result.extraDocuments,9);
};
