'use strict';
// Run with browser_qa341.cjs. The HTML is served byte for byte. All sensors,
// positions and downloads belong to the throwaway profile.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {inspect,changeTheme}=require('./handover341.cjs');
const {watchWrites}=require('./writers341.cjs');
const {fixtures:{draft,saveArea,area}}=require('./field341.cjs');
const source=exports.source='fdf93c76bbeaf5985129b2d7b700e3cc34a910e4';
exports.sha='1b32bba39dad5ab5a1b25bda4076c0a14c845d417edaca6dbc71128f065f2be9';
exports.pin=git=>{
  const rev=(...args)=>git(...args).toString().trim();
  const file='coordinate_converter Claude.html';
  assert.equal(rev('show','-s','--format=%P',source),'35ba7f6e4f005e27b10d45d9fbd2a3d451bfcc65');
  assert.equal(rev('diff','--name-only',source+'^',source),file);
  assert.equal(rev('rev-parse',source+':'+file),'93ab862450a13121e45a95a78fe1b1e0a8985092');
};
const url='https://tmar-handover.invalid/gis';
const gate='document.getElementById("gisProfileGate")';
const ready='document.readyState==="complete"&&typeof gisProfile!=="undefined"&&gisProfile.writable()&&'+
  '!document.body.classList.contains("gis-boot")&&'+gate+'?.hidden&&document.getElementById("gpsArchiveImport")?.disabled===false';
const blocked='(()=>{const g='+gate+';return !!g&&!g.hidden&&g.getBoundingClientRect().height>0&&'+
  '!!document.getElementById("gisProfileMessage").textContent&&'+
  'document.activeElement===document.getElementById("gisProfileRetry")&&'+
  '[...document.body.children].every(e=>e===g||e.inert&&getComputedStyle(e).display==="none")})()';
const noWrites={storage:0,db:0};
const base=[['baseline',1,2]], both=[...base,['beta',3,4]];
const beta='waypointAdd(3,4,"beta",{icon:"hq",color:"#2563eb",notes:"synthetic"})';

exports.run=async ctx=>{
  const {scenario,tabs,result,call,until,read,evaluate,pass,stage,switchTo}=ctx;
  result.scope='342 / same synthetic HTTPS origin, intercepted responses, isolated profile';
  result.sha256=exports.sha;
  result.scenario=scenario;
  result.physicalDevice=false;
  const observe=async(extra='')=>{
    tabs.mark(342);
    await call('Page.addScriptToEvaluateOnNewDocument',{source:'('+watchWrites.toString()+')();'+extra});
  };
  const idle=async()=>{
    assert.deepEqual(await evaluate('[fieldSignals.started,violations,isSecureContext]'),[0,0,true]);
    assert.equal(result.errors,0);assert.equal(result.refused,0);
  };
  const refused=async(reason)=>{
    await until('document.readyState==="complete"&&'+gate+'?.dataset.reason==='+JSON.stringify(reason));
    assert.ok(await evaluate(blocked));
    assert.deepEqual(await evaluate('profileWrites'),noWrites);
    await freeze();
    await read(changeTheme);
    assert.deepEqual(await evaluate('profileWrites'),noWrites);
    await idle();
  };
  const freeze=async()=>{
    const before=await evaluate('profileWrites');
    assert.deepEqual(await evaluate('[gisProfile.writable(),saveStore(),waypointAdd(5,6,"bad",null),'+
      'trackBrushRestoreStorageRaw(null),trackBrushRestoreStorageRaw("{}")]'),[false,false,false,false,false]);
    await evaluate('saveUiState();clearStore();resetGisUiLayoutPanels();performAppFullLocalReset()');
    assert.deepEqual(await evaluate('profileWrites'),before);
  };
  const exclude=async(reason,extra='')=>{
    const tab=await tabs.second();
    await observe(extra);
    const nav=await call('Page.navigate',{url});
    assert.ok(!nav.errorText);
    await refused(reason);
    return tab;
  };
  const tools={...ctx,observe,idle,refused,freeze,exclude};
  if(scenario==='--legacy-342')return legacy(tools);
  switchTo(342);
  if(scenario==='--history-342')return historyCheck(tools);
  if(scenario==='--race-342'){
    stage('concurrent navigations');
    const a=tabs.current();await observe();
    const b=await tabs.second();await observe();
    for(const nav of await Promise.all([a,b].map(k=>call('Page.navigate',{url},k))))assert.ok(!nav.errorText);
    const owns=[];
    for(const k of [a,b]){
      await tabs.select(k);
      await until('('+ready+')||'+gate+'?.dataset.reason==="busy"');
      const owner=await evaluate('gisProfile.writable()');
      owns.push(owner);
      if(!owner)await refused('busy');
      await idle();
    }
    assert.equal(owns.filter(Boolean).length,1);
    assert.equal(result.documents,2);
    pass('two overlapping navigations, exactly one owning tab, zero writes from the other');
    await tabs.select(owns[0]?a:b);
    stage('synthesized page restoration');
    await evaluate('window.dispatchEvent(new PageTransitionEvent("pageshow",{persisted:true}))');
    await until('document.getElementById("gisProfileWarning").open');
    await freeze();await idle();
    pass('injected persisted pageshow suspends writes, not a BFCache lifecycle test');
    return;
  }
  assert.equal(scenario,'--profile-342');
  await profile(tools);
};

async function profile({tabs,go,read,spatial,result,evaluate,pass,stage,call,until,wait,leave,switchTo,
                        observe,exclude,idle}){
  stage('first writer');
  const owner=tabs.current();
  await observe();await go(342);await until(ready);
  const initial=await read(spatial,'seed');
  await read(saveArea);await read(area,0);
  const map=await read(area,1);
  assert.equal(map.status,'complete');assert.equal(map.hashes.length,2);
  assert.deepEqual((await read(inspect)).stored,base);
  assert.ok(await evaluate('profileWrites.storage>0&&profileWrites.db>0&&state.forceOffline&&!internetApiFetchAllowed()'));
  pass('first owner saved a point, track, polygon and two decoded offline PNGs');
  stage('refuse second writer');
  const held=await exclude('busy');
  for(const width of [320,390,1360]){
    await call('Emulation.setDeviceMetricsOverride',{width,height:600,mobile:false,deviceScaleFactor:1});
    assert.ok(await evaluate('(()=>{const g='+gate+',r=document.getElementById("gisProfileRetry").getBoundingClientRect();'+
      'return g.scrollWidth<=g.clientWidth&&r.height>=44&&r.bottom<=innerHeight&&r.right<=innerWidth&&r.left>=0})()'));
  }
  for(const type of ['keyDown','keyUp'])
    await call('Input.dispatchKeyEvent',{type,key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
  assert.ok(await evaluate(blocked));
  assert.deepEqual((await read(inspect)).stored,base);
  pass('blocked before boot, Escape and direct writes refused, focused retry at 320/390/1360 CSS px');
  stage('owner returns after hidden');
  await tabs.select(owner);
  await until('!document.hidden&&fieldSignals.hidden>=1');
  assert.equal(await evaluate(beta),true);
  const current=await read(inspect);
  assert.deepEqual(current.stored,both);await idle();
  stage('stale preference');
  await tabs.select(held);
  await until('loadStore().mapWaypoints.length===2');
  await read(changeTheme);
  assert.equal(await evaluate('saveStore()'),false);
  assert.deepEqual((await read(inspect)).stored,both);
  assert.deepEqual(await evaluate('profileWrites'),noWrites);await idle();
  pass('hidden owner retained its lock, saved beta on return, stale theme and save could not overwrite it');
  stage('manual retry');
  await tabs.close(owner);
  await until('navigator.locks.query().then(q=>!q.held.some(l=>l.name==="tmar-gis-profile-writer-v1"))');
  assert.ok(await evaluate(blocked));
  assert.deepEqual(await evaluate('profileWrites'),noWrites);
  await evaluate('document.getElementById("gisProfileRetry").click();true');
  await until(ready);
  const refreshed=await read(inspect);
  assert.deepEqual(refreshed.active,both);assert.deepEqual(refreshed.ids,current.ids);
  const theme=await read(changeTheme);
  assert.equal((await read(inspect)).savedTheme,theme);
  assert.deepEqual(await read(area),map);await idle();
  pass('no takeover until explicit retry, reloaded two original IDs and identical map, saved theme');
  for(const [reason,mock] of [['unsupported','undefined'],['unavailable','{request:()=>Promise.reject(Error("fixture"))}']]){
    stage('locks '+reason);
    const tab=await exclude(reason,'Object.defineProperty(navigator,"locks",{value:'+mock+'})');
    await tabs.select(held);await tabs.close(tab);
    pass(reason+' lock API, no localStorage or IDB object-store writes');
  }
  await idle();
  stage('synthetic recorder');
  assert.equal(await read(draft),null);
  await evaluate('document.getElementById("btnGpsRecorder").click()');
  await until('document.getElementById("gpsRecorderDialog").open&&!document.getElementById("gpsStart").disabled');
  await evaluate('document.getElementById("gpsStart").click()');
  await until('fieldSignals.live===1');
  for(const i of [0,1]){
    await evaluate('fieldSignals.emit('+i+')');
    await wait(async()=>(await read(draft))?.points.length===i+1);
  }
  stage('recorder hidden');
  const third=await exclude('busy');
  await tabs.select(held);await tabs.close(third);
  await wait(async()=>(await read(draft))?.status==='paused');
  const gps=await read(draft);
  assert.deepEqual(gps.points,[1700000000000,1700000090000]);
  assert.ok(await evaluate('gisProfile.writable()&&!fieldSignals.live&&fieldSignals.cleared===1&&!violations'));
  pass('profile lock coexists with recorder, two synthetic fixes paused when hidden');
  const verify=async()=>{
    const st=await read(inspect);
    assert.deepEqual(st.stored,both);assert.deepEqual(st.active,both);assert.equal(st.theme,theme);
    assert.deepEqual(st.ids,current.ids);assert.deepEqual(await read(area),map);
    const data=await read(spatial);
    for(const k of ['line','shape','counts','prefs'])assert.deepEqual(data[k],initial[k]);
    assert.deepEqual(await read(draft),gps);await idle();
  };
  stage('cold restart');
  await leave();await tabs.restart();await observe();await go(342);await until(ready);await verify();
  pass('cold restart retained two waypoints, IDs, settings, geometries, both PNGs and paused journal, no GPS restart');
  stage('local rollback');
  await leave();switchTo(337);tabs.mark(337);await go(337);await verify();
  pass('local rollback to exact 337 read the same synthetic data and paused draft');
  result.hiddenState='paused';result.blockedWriterStorageCalls=0;result.blockedWriterDBCalls=0;
  assert.equal(result.documents,8);
}

async function legacy({tabs,go,read,spatial,result,evaluate,pass,stage,call,until,wait,local,
                       switchTo,observe,idle,freeze}){
  stage('337 remaining open');
  const older=tabs.current();tabs.mark(337);await go(337);
  await read(spatial,'seed');
  switchTo(342);
  const newer=await tabs.second();await observe();await go(342);await until(ready);
  assert.deepEqual((await read(inspect)).active,base);
  assert.equal(await evaluate(beta),true);
  assert.deepEqual((await read(inspect)).stored,both);
  stage('legacy overwrite');
  await tabs.select(older);
  await until('!document.hidden&&loadStore().mapWaypoints.length===2');
  assert.deepEqual((await read(inspect)).active,base);
  const theme=await read(changeTheme);
  assert.equal((await read(inspect)).savedTheme,theme);
  await tabs.select(newer);
  await until('!document.hidden&&document.getElementById("gisProfileWarning").open');
  assert.ok(await evaluate('document.getElementById("gisProfileExport").getBoundingClientRect().height>=44'));
  const surviving=await read(inspect);
  assert.deepEqual(surviving.active,both);assert.deepEqual(surviving.stored,base);
  await freeze();await idle();
  result.legacyCanOverwrite=true;
  result.activePoints=surviving.active.length;
  result.persistedPoints=surviving.stored.length;
  pass('LIMIT: 337 overwrote beta, 342 detected the foreign change and suspended further local saves');

  stage('export from still open tab');
  const folder=path.join(local,'out');
  fs.mkdirSync(folder,{mode:0o700});
  await call('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:folder},null);
  await evaluate('document.getElementById("gisProfileExport").click();true');
  const downloads=()=>fs.readdirSync(folder).filter(f=>f.toLowerCase().endsWith('.geojson'));
  await wait(()=>downloads().length>0);
  assert.equal(downloads().length,1);
  const file=path.join(folder,downloads()[0]);
  const st=fs.lstatSync(file);
  assert.ok(st.isFile()&&st.nlink===1&&st.size>0&&st.size<16384);
  const geo=JSON.parse(fs.readFileSync(file,'utf8'));
  assert.equal(geo.type,'FeatureCollection');
  assert.deepEqual(geo.features.map(f=>[f.properties.name,...f.geometry.coordinates.slice().reverse()]),both);
  const extra=geo.features[1];
  assert.equal(extra.geometry.type,'Point');assert.equal(extra.properties.notes,'synthetic');
  assert.equal(extra.properties.color,'#2563eb');
  assert.deepEqual((await read(inspect)).stored,base);
  result.exportedPoints=geo.features.length;
  pass('the warning button downloaded both in-memory points as real GeoJSON without overwriting the archive');
  await idle();
  assert.equal(result.documents,2);
}

async function historyCheck({tabs,result,read,spatial,go,leave,observe,call,until,evaluate,pass,stage,idle,freeze}){
  stage('navigate away from owner');
  const a=tabs.current();
  await observe();await go(342);await read(spatial,'seed');
  const {entries,currentIndex}=await call('Page.getNavigationHistory');
  assert.equal(entries[currentIndex].url,url);
  await evaluate('window.beforeHistory=true;true');
  await leave();
  stage('another owner before back navigation');
  const b=await tabs.second();await observe();await go(342);
  assert.deepEqual((await read(inspect)).active,base);
  assert.equal(await evaluate(beta),true);
  const ids=(await read(inspect)).ids;
  stage('back while busy');
  await tabs.select(a);
  await call('Page.navigateToHistoryEntry',{entryId:entries[currentIndex].id});
  await until('location.href==='+JSON.stringify(url)+'&&document.readyState==="complete"&&'+
    '(document.getElementById("gisProfileWarning")?.open||'+gate+'?.dataset.reason==="busy")');
  result.retainedDocument=await evaluate('window.beforeHistory===true');
  await freeze();await idle();
  if(!result.retainedDocument){
    assert.ok(await evaluate(blocked));
    assert.deepEqual(await evaluate('profileWrites'),noWrites);
  }
  assert.deepEqual((await read(inspect)).stored,both);
  pass('actual browser Back with another owner left both points intact and the returning page unable to save');
  await tabs.select(b);
  await tabs.close(a);
  stage('reload active tab');
  await evaluate('window.beforeReload=true;true');
  await call('Page.reload',{ignoreCache:true});
  await until('!window.beforeReload&&'+ready);
  const reloaded=await read(inspect);
  assert.deepEqual(reloaded.active,both);
  assert.deepEqual(reloaded.ids,ids);await idle();
  pass('normal reload reacquired exclusive ownership with current IDs and no implicit GPS');
}
