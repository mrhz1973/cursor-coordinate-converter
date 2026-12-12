'use strict';
// Additional release rehearsal for two documents sharing one synthetic HTTPS
// origin. Both binaries are immutable. No user profile or real server is used.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {fixtures:{draft,saveArea,area}}=require('./field341.cjs');

function inspect(){
  const mem=state.mapWaypoints, disk=loadStore(), stored=disk.mapWaypoints;
  const key=p=>[p.name,p.lat,p.lon];
  return {build:APP_BUILD_NUM,active:mem.map(key),stored:stored.map(key),
    theme:state.theme,savedTheme:disk.settings.theme,ids:stored.map(p=>p.id),
    started:fieldSignals.started,violation:window.violations};
}

function changeTheme(){
  // Use the actual change handler. No direct writes to any browser store.
  const selector=document.getElementById('themeSelect');
  const next=state.theme==='light'?'dark':'light';
  selector.value=next;
  selector.dispatchEvent(new Event('change',{bubbles:true}));
  return next;
}

exports.inspect=inspect;
exports.changeTheme=changeTheme;

async function recoverMissingPoint(feature){
  const body=JSON.stringify({type:'FeatureCollection',features:[feature]});
  const file=new File([body],'single-missing.geojson',{type:'application/geo+json'});
  return new Promise(resolve=>waypointsImportGeoJSON(file,{onDone:ok=>resolve(ok)}));
}

exports.run=async({tabs,result,read,spatial,go,leave,until,call,evaluate,wait,pass,stage,
                    local,source,git,switchTo})=>{
  result.scope='Two tabs and full process restarts / synthetic HTTPS / local responses only';
  result.inputMain=git('rev-parse','HEAD').toString().trim();
  assert.equal(git('rev-parse','origin/main').toString().trim(),result.inputMain);
  assert.equal(git('rev-parse','HEAD:coordinate_converter Claude.html').toString().trim(),
               git('rev-parse',source+':coordinate_converter Claude.html').toString().trim());
  result.coldStarts=0;
  const base=[['baseline',1,2]],both=[...base,['new-341',3,4]];
  const load=async build=>{
    tabs.mark(build);
    await go(build);
    await until('document.visibilityState==="visible"');
    if(build===341)await until('state.forceOffline&&!internetApiFetchAllowed()&&!tileFetchAllowed("osm")');
    assert.equal(await read(draft),null);
  };
  const check=async build=>{
    const info=await read(inspect);
    assert.equal(info.build,build);
    assert.equal(info.started,0);assert.equal(info.violation,0);
    assert.equal(result.refused,0);assert.equal(result.errors,0);
    return info;
  };
  const cold=async build=>{
    await leave();
    await tabs.restart();
    result.coldStarts++;
    await load(build);
    return check(build);
  };
  stage('337 retained tab and local data');
  const older=tabs.current();
  await load(337);
  const initial=await read(spatial,'seed');
  await read(saveArea);await read(area,0);
  const map=await read(area,1);
  assert.equal(map.status,'complete');assert.equal(map.hashes.length,2);
  const original=await check(337);
  assert.deepEqual(original.active,base);assert.deepEqual(original.stored,base);
  const unchanged=async()=>{
    const data=await read(spatial);
    for(const k of ['line','shape','prefs','counts'])assert.deepEqual(data[k],initial[k]);
    assert.deepEqual(await read(area),map);
  };
  pass('337 stays open with waypoint, line, polygon and two decoded offline PNGs');

  stage('341 second tab');
  switchTo(341);
  const newer=await tabs.second();
  await load(341);
  assert.deepEqual((await check(341)).active,base);
  await unchanged();
  assert.equal(await evaluate('waypointAdd(3,4,"new-341",{icon:"hq",color:"#2563eb",notes:"synthetic"})'),true);
  const updated=await check(341);
  assert.deepEqual(updated.active,both);assert.deepEqual(updated.stored,both);
  assert.equal(updated.ids[0],original.ids[0]);
  result.beforeOldWrite=updated.stored.length;
  pass('341 opened on same URL and saved second waypoint using waypointAdd');
  stage('session export coverage');
  const archiveKeys=await evaluate('Object.keys(getSessionExportObject())');
  const omitted=['mapWaypoints','savedTracks','gisPolygons','namedAreas'].filter(k=>!archiveKeys.includes(k));
  assert.equal(omitted.length,4);
  result.sessionOmissions=omitted;
  pass('identified GIS collections absent from the session export');

  stage('stale 337 preference change');
  await tabs.select(older);
  await until('document.visibilityState==="visible"&&loadStore().mapWaypoints.length===2');
  const previous=await check(337);
  assert.deepEqual(previous.stored,both);
  assert.deepEqual(previous.active,base);
  const theme=await read(changeTheme);
  const changed=await check(337);
  assert.notEqual(theme,previous.theme);
  assert.equal(changed.savedTheme,theme);
  result.afterOldWrite=changed.stored.length;
  await tabs.select(newer);
  await until('document.visibilityState==="visible"&&loadStore().settings.theme==='+JSON.stringify(theme));
  const surviving=await check(341);
  assert.deepEqual(surviving.stored,changed.stored);
  assert.deepEqual(surviving.active,both);
  const lost=changed.stored.length===1;
  assert.deepEqual(changed.stored,lost?base:both);
  result.liveTabPoints=surviving.active.length;
  if(lost)result.finding='Older 337 theme change overwrote a waypoint saved in 341';
  pass('measured shared storage and live tab separately after stale theme change');

  stage('export from still open tab');
  const folder=path.join(local,'out');
  fs.mkdirSync(folder,{mode:0o700});
  await call('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:folder},null);
  await evaluate('waypointsExportGeoJSON();true');
  const ready=()=>fs.readdirSync(folder).filter(f=>f.toLowerCase().endsWith('.geojson'));
  await wait(()=>ready().length>0);
  assert.equal(ready().length,1);
  const file=path.join(folder,ready()[0]);
  const st=fs.lstatSync(file);
  assert.ok(st.isFile()&&st.nlink===1&&st.size>0&&st.size<16384);
  const geo=JSON.parse(fs.readFileSync(file,'utf8'));
  assert.equal(geo.type,'FeatureCollection');
  assert.deepEqual(geo.features.map(f=>[f.properties.name,...f.geometry.coordinates.slice().reverse()]),both);
  const extra=geo.features[1];
  assert.equal(extra.geometry.type,'Point');assert.equal(extra.properties.notes,'synthetic');
  assert.equal(extra.properties.color,'#2563eb');
  assert.deepEqual((await check(341)).stored,changed.stored);
  result.exportedPoints=geo.features.length;
  pass('validated the actual GeoJSON download while the new point was still in memory');
  await tabs.close(older);

  stage('cold 341');
  const after=await cold(341);
  assert.equal(after.theme,theme);
  assert.deepEqual(after.active,changed.stored);
  assert.deepEqual(after.stored,changed.stored);
  assert.equal(after.ids[0],original.ids[0]);
  await unchanged();
  result.afterColdStart=after.stored.length;
  pass('reopened 341 in a new Edge process with the same private profile');
  if(lost){
    stage('recover only missing point');
    // Deliberately limited to the two known, distinct fixtures. No generic
    // reconciliation by rounded coordinates, names, or modification times.
    assert.deepEqual(after.stored,base);
    assert.equal(await read(recoverMissingPoint,extra),true);
    const repaired=await check(341);
    assert.deepEqual(repaired.active,both);assert.deepEqual(repaired.stored,both);
    assert.equal(repaired.ids[0],original.ids[0]);
    assert.equal(new Set(repaired.ids).size,2);
    result.recoveredIdChanged=repaired.ids[1]!==updated.ids[1];
    assert.equal(await evaluate('state.mapWaypoints[1].meta.notes==="synthetic"&&state.mapWaypoints[1].meta.color==="#2563eb"'),true);
    pass('imported just the missing synthetic point, retained original first ID and verified metadata');
  }
  const final341=await check(341);
  stage('cold serialized 337 restore');
  await leave();
  switchTo(337);
  await tabs.restart();
  result.coldStarts++;
  await load(337);
  const restored=await check(337);
  assert.deepEqual(restored.active,both);assert.deepEqual(restored.stored,both);
  assert.deepEqual(restored.ids,final341.ids);assert.equal(restored.theme,theme);
  await unchanged();
  result.afterSerializedRestore=restored.stored.length;
  result.samePngs=map.hashes.length;
  pass('with old tabs closed, 337 reopened with both waypoints, theme, geometries and identical PNGs');
  assert.equal(result.documents,4);
};
