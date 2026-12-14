'use strict';
// Use only through browser_qa341.cjs --gps-start-343. Fixtures never use a device sensor.
const assert=require('node:assert/strict');
const {fixtures:{draft,saveArea,area}}=require('./field341.cjs');
const source=exports.source='42002ad5b2779d4d4b58e612a2033bd4336141d8';
exports.sha='320215580a64b9d91b768331a9243ee83b2e7785c9bbcce5b403e8c36f2867a2';
exports.pin=git=>{
  const rev=(...a)=>git(...a).toString().trim();
  const f='coordinate_converter Claude.html';
  assert.equal(rev('show','-s','--format=%P',source),'a9e0319e664c1283b2a6cf94ef46d75d070f19ce');
  assert.equal(rev('diff','--name-only','a9e0319e664c1283b2a6cf94ef46d75d070f19ce',source),f);
  assert.equal(rev('rev-parse',source+':'+f),'f607854efd37748f09f7d8ff4c3150ae08d6342b');
};

exports.sensors=function sensors(){
  const q=window.fieldSignals={started:0,once:0,live:false,cleared:0};
  let good,bad,watch;
  Object.defineProperty(navigator,'geolocation',{value:{
    getCurrentPosition(ok,no){q.once++;good=ok;bad=no},
    watchPosition(ok){q.live=true;watch=ok;return ++q.started},
    clearWatch(){q.cleared++;q.live=false}
  }});
  q.fix=(lat,lon,ts,accuracy=4,rec=false)=>(rec?watch:good)({timestamp:ts,
    coords:{latitude:lat,longitude:lon,accuracy,altitude:99,heading:34,speed:4}});
  q.deny=()=>bad({code:1});
  Object.defineProperty(window,'DeviceOrientationEvent',{value:undefined});
  Object.defineProperty(window,'DeviceMotionEvent',{value:undefined});
};

exports.run=async({tabs,result,read,spatial,go,leave,until,call,evaluate,wait,pass,stage,switchTo,candidate})=>{
  const build=candidate?.build||343;
  const embedded=build===344||build===345;
  result.scope=build+' synthetic launch, GPS and local retention, virtual HTTPS';
  result.sha256=candidate?.sha||exports.sha;
  result.physicalDevice=false;
  const check=async expr=>assert.equal(await evaluate(expr),true,expr);
  const act=async (name,fn)=>{stage(name);await fn();assert.equal(result.errors,0);
    assert.equal(result.refused,0);pass(name)};
  const click=async id=>{
    const pt=await evaluate('(()=>{const e=document.getElementById('+JSON.stringify(id)+');'+
      'e.scrollIntoView({block:"center"});const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;'+
      'return !e.disabled&&r.width&&r.height&&e.contains(document.elementFromPoint(x,y))?{x,y}:null})()');
    assert.ok(pt,'not clickable: '+id);
    for(const type of ['mousePressed','mouseReleased'])
      await call('Input.dispatchMouseEvent',{type,...pt,button:'left',clickCount:1});
  };
  const phone=()=>call('Emulation.setDeviceMetricsOverride',{width:390,height:844,mobile:true,deviceScaleFactor:1});
  const ready='document.readyState==="complete"&&typeof gisProfile!=="undefined"&&gisProfile.writable()&&'+
    '!document.body.classList.contains("gis-boot")&&!document.getElementById("gpsArchiveImport")?.disabled';
  const key=embedded?'(JSON.stringify(loadStore()?.gpsReopen)??localStorage.getItem(GPS_START_KEY))':
    'localStorage.getItem(GPS_START_KEY)';
  const pref='document.getElementById("gpsStartToggle")';
  const start='https://tmar-handover.invalid/gis';
  const mapButton='document.getElementById("btnGisMapMyLocation").click()';
  const raw=()=>evaluate(key);
  const expect=async(lat,lon,ts)=>assert.deepEqual(JSON.parse(await raw()),{lat,lon,ts});
  const center=async(lat,lon)=>{
    await until('!!document.querySelector("#miniMap .tile-marker")');
    await check('state.viewCenter.lat==='+lat+'&&state.viewCenter.lon==='+lon+
      '&&state.lastPoint.lat==='+lat+'&&state.lastPoint.lon==='+lon);
  };
  const boot=async(lat,lon,hash='')=>{
    await leave();
    if(hash){
      await call('Page.navigate',{url:start+hash});
      await until('location.hash==='+JSON.stringify(hash)+'&&'+ready);
    }else await go(build);
    await until(ready);
    await center(lat,lon);
    await check('!fieldSignals.once&&!fieldSignals.started&&!violations&&state.forceOffline&&'+
      '!internetApiFetchAllowed()&&!tileFetchAllowed("osm")&&!_gisMapGpsFixTransient&&'+
      '!document.querySelector(".gis-map-gps-overlay")');
    if(!hash)await check('!state.lastResult');
  };
  let saved,map;
  switchTo(build);
  await phone();
  await act('First mobile start without a fix, GPS, recording or network',async()=>{
    await boot(44.1027,9.8236);
    await check(pref+'.checked&&!'+pref+'.disabled&&state.history.length===0');
    assert.equal(await raw(),null);
    await evaluate('state.mapZoom=13;state.opsecStrict=true;state._savedForceOffline=false');
    saved=await read(spatial,'seed');
    await read(saveArea);await read(area,0);map=await read(area,1);
    assert.equal(map.status,'complete');
  });
  await act('Mobile GPS button stores only one anchor, no history or session export',async()=>{
    await click('btnGisMapMyLocation');
    await check('fieldSignals.once===1');
    await evaluate('fieldSignals.fix(-1.125,0,1700000000000)');
    await expect(-1.125,0,1700000000000);
    await check('!state.history.length&&!state.lastResult&&!JSON.stringify(getSessionExportObject()).includes("-1.125")');
    await evaluate('state.viewCenter={lat:21,lon:-22};state.mapZoom=13;saveStore()');
    await leave();await tabs.restart();await phone();
  });
  await act('Cold browser restart ignores pan, restores saved zoom, preserves vectors and offline PNGs',async()=>{
    await boot(-1.125,0);
    await check('state.mapZoom===13&&state.opsecStrict&&!state._savedForceOffline&&!state.history.length');
    assert.deepEqual(await read(spatial),saved);
    assert.deepEqual(await read(area),map);
  });
  await act('Denied, malformed, older and future positions cannot replace a valid anchor',async()=>{
    const before=await raw();
    for(const send of ['deny()','fix(91,2,1700000000010)','fix(1,2,1699999999999)',
      'fix(1,2,Date.now()+600000)','fix(1,2,NaN)','fix(1,2,1700000000002,-2)']){
      await evaluate(mapButton+';fieldSignals.'+send);
      assert.equal(await raw(),before);
    }
  });
  await act('Permalink wins for this launch only, conversion and clear do not change anchor',async()=>{
    await boot(3,4,'#ll=3,4');
    await check('state.lastResult.lat===3');
    await evaluate('state.lastResult=null;initMiniMapOnStartup()');
    await center(44.1027,9.8236);
    await expect(-1.125,0,1700000000000);
    await boot(-1.125,0);
  });
  await act('Conversion GPS and accepted routing GPS update the same anchor',async()=>{
    await evaluate('requestCurrentLocation();fieldSignals.fix(3.5,0,1700000000100)');
    await expect(3.5,0,1700000000100);
    await evaluate('routingInitDefaultPoints();state._routing.panelOpen=true;'+
      'routingRequestGpsForPoint(state._routing.points[0].id);fieldSignals.fix(0,-1.25,1700000000200)');
    await expect(0,-1.25,1700000000200);
    await boot(0,-1.25);
  });
  await act('Settings opt-out removes the fix and survives a mobile restart',async()=>{
    await click('btnHeaderSettings');await click('gpsStartToggle');
    assert.equal(await raw(),'off');
    await boot(44.1027,9.8236);
    await check('!'+pref+'.checked');
    await evaluate(mapButton+';fieldSignals.fix(2,3,1700000000300)');
    assert.equal(await raw(),'off');
    await click('btnHeaderSettings');await click('gpsStartToggle');
    assert.equal(await raw(),null);
    await click('btnHeaderSettings');
  });
  await act('History clearing and retention off forget the point without deleting spatial data',async()=>{
    await evaluate(mapButton+';fieldSignals.fix(1,2,1700000000300);clearHistory()');
    assert.equal(await raw(),null);
    await evaluate(mapButton+';fieldSignals.fix(1,2,1700000000400)');
    await expect(1,2,1700000000400);
    await evaluate('document.getElementById("persistToggle").click()');
    await boot(44.1027,9.8236);
    await check(pref+'.disabled&&!state.persist');
    await evaluate(mapButton+';fieldSignals.fix(1,2,1700000000500)');
    assert.equal(await raw(),null);
    await evaluate('document.getElementById("persistToggle").click()');
    assert.deepEqual(await read(spatial),saved);
  });
  await act('Damaged, mistyped, future and out-of-range stored values fall back safely',async()=>{
    for(const val of ['{','x'.repeat(165),'{"lat":"1","lon":2,"ts":5}',
      '{"lat":1,"lon":181,"ts":3}','{"lat":1,"lon":2,"ts":9000000000000000}']){
      if(embedded){
        let parsed;
        try{parsed=JSON.parse(val)}catch{parsed=val}
        await evaluate('(()=>{const data=loadStore();data.gpsReopen='+JSON.stringify(parsed)+';'+
          'localStorage.setItem(STORAGE_KEY,JSON.stringify(data))})()');
      }else await evaluate('localStorage.setItem(GPS_START_KEY,'+JSON.stringify(val)+')');
      await boot(44.1027,9.8236);
    }
  });
  await act('Write error is visible, map stays usable, old point survives',async()=>{
    await evaluate(mapButton+';fieldSignals.fix(2,-3,1700000000600)');
    await evaluate('(()=>{const set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){'+
      'if(k==='+ (embedded?'STORAGE_KEY':'GPS_START_KEY') +')throw Error("quota");return set.call(this,k,v)}})();'+mapButton+';fieldSignals.fix(4,5,1700000000700)');
    await center(4,5);await expect(2,-3,1700000000600);
    await check('document.getElementById("gpsStartNote").textContent===tIt("settings.gpsStart.error")');
    await boot(2,-3);
  });
  await act('Second tab blocked, returning to first tab preserves pan and never requests GPS',async()=>{
    const original=tabs.current();
    await evaluate('state.viewCenter={lat:12,lon:13}');
    const other=await tabs.second();
    await call('Page.navigate',{url:start});
    await until('document.getElementById("gisProfileGate")?.dataset.reason==="busy"');
    await check('!gisProfile.writable()&&!fieldSignals.once&&!fieldSignals.started');
    await tabs.select(original);await tabs.close(other);
    await until('!document.hidden');
    await check('state.viewCenter.lat===12&&state.viewCenter.lon===13&&!fieldSignals.once');
    await expect(2,-3,1700000000600);
  });
  await act('Recorder keeps latest accurate fix between samples, ignores paused callbacks',async()=>{
    await click('btnGpsRecorder');
    await until('!document.getElementById("gpsMobileHud").hidden&&!document.getElementById("gpsHudAction").disabled');
    await evaluate('(()=>{const el=document.getElementById("gpsAccuracy");el.value="10";'+
      'el.dispatchEvent(new Event("change",{bubbles:true}))})()');
    await until('!document.getElementById("gpsUndo").disabled&&!document.getElementById("gpsHudAction").disabled');
    await click('gpsHudAction');
    await until('fieldSignals.live');
    await evaluate('fieldSignals.fix(3,-4,1700000010000,2,true)');
    await wait(async()=>(await read(draft))?.points.length===1);
    await evaluate('fieldSignals.fix(3,-4.00001,1700000011000,2,true)');
    await expect(3,-4.00001,1700000011000);
    await evaluate('fieldSignals.fix(5,6,1700000011500,22,true)');
    await expect(3,-4.00001,1700000011000);
    const original=tabs.current(),other=await tabs.second();
    await tabs.select(original);
    await until('!fieldSignals.live&&fieldSignals.cleared===1');
    await wait(async()=>(await read(draft))?.status==='paused');
    await tabs.close(other);
    await evaluate('fieldSignals.fix(5,6,1700000012000,3,true)');
    await boot(3,-4.00001);
    const d=await read(draft);
    assert.deepEqual(d.points,[1700000010000]);assert.equal(d.status,'paused');
    assert.deepEqual(await read(area),map);
    assert.deepEqual(await read(spatial),saved);
  });
  await act('Desktop reopen, re-import exported track and polygon, save and reopen again',async()=>{
    await call('Emulation.setDeviceMetricsOverride',{width:1360,height:720,mobile:false,deviceScaleFactor:1});
    await boot(3,-4.00001);
    await click('btnHeaderSettings');
    await check('document.getElementById("headerSettingsMenu").getBoundingClientRect().bottom<=innerHeight');
    await click('btnHeaderSettings');
    const added=await read(function(){
      const name='roundtrip.geojson',selection={waypoints:false,savedTracks:true,polygons:true};
      const fc={type:'FeatureCollection',features:[savedTrackToFeatureCollection(state.savedTracks[0]).features[0],
        polygonBuildGeoJson().features[0]]};
      const parsed=spatialGeojsonTextToFeatureCollection(JSON.stringify(fc));
      const row=gisImportHubAttachClassify({name},gisImportHubClassifyFeatureCollection(parsed),parsed,name);
      const h={phase:'preview',files:[row],selection};
      if(!gisImportHubPrevalidate(h,selection).ok)throw Error('preflight');
      const a=gisImportHubMutateApply(h,selection);
      return [a.tracks,a.polygons,saveStore()];
    });
    assert.deepEqual(added,[1,1,true]);
    await boot(3,-4.00001);
    const coords=await evaluate('[...state.savedTracks.map(t=>savedTrackToFeatureCollection(t).features[0].geometry.coordinates),'+
      '...polygonBuildGeoJson().features.map(p=>p.geometry.coordinates)]');
    assert.deepEqual(coords,[saved.line,saved.line,saved.shape,saved.shape]);
  });
  await act('Suspended writer cannot change the anchor',async()=>{
    await evaluate('dispatchEvent(new StorageEvent("storage",{key:GPS_START_KEY,storageArea:localStorage}))');
    await check('!gisProfile.writable()&&'+pref+'.disabled');
    await evaluate(mapButton+';fieldSignals.fix(8,9,1700000020000)');
    await expect(3,-4.00001,1700000011000);
    await boot(3,-4.00001);
  });
  await act('Full local wipe in disposable profile removes anchor and resets default center',async()=>{
    const before=result.documents;
    await evaluate('openAppFullResetDialog();document.getElementById("appFullResetConfirmInput").value="CANCELLA";'+
      'void performAppFullLocalReset()');
    await wait(async()=>result.documents>before);
    await until(ready);
    await center(44.1027,9.8236);
    assert.equal(await raw(),null);
    await check('!fieldSignals.once&&!fieldSignals.started&&!state.mapWaypoints.length');
  });
};
