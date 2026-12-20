'use strict';
// node recorder_map348.cjs <347.html> <348.html> [browser path]
// Playwright intercepts all requests. Only an anonymous, synthetic browser profile is used.
const { chromium } = require('playwright');
const fs = require('node:fs'), crypto = require('node:crypto'), assert = require('node:assert/strict');
const [before,after,executablePath] = process.argv.slice(2);
const files = {347: fs.readFileSync(before),348:fs.readFileSync(after)};
const sha = data=>crypto.createHash('sha256').update(data).digest('hex');
assert.equal(sha(files[347]),'cd1909988d83b58f7fffc18be3aea34a06fc8ca52497fb3bd9e59c5ba87bb0fa');
const site='https://gis-test.invalid/gis';
const tile=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64');
const key='carto-test-348-no-live-key';
const geo={lat:36.32,lon:-5.28,ts:1700000000000};
const mapNear=(p,q)=>p&&Math.abs(q.lat-p.lat)<1e-5&&Math.abs(q.lon-p.lon)<1e-5;
const rows=[], unexpected=[], jsErrors=[];
let browser,ctx,page,build=348,images=[],offline=false;
async function mark(name){
  assert.deepEqual(unexpected,[]);
  assert.deepEqual(jsErrors,[]);
  rows.push(name);
  console.log('PASS',name);
}
async function start(initial,width=1440,height=900,deviceScaleFactor=2,hasTouch=false){
  if(ctx) await ctx.close();
  ctx=await browser.newContext({locale:'it-IT',viewport:{width,height},deviceScaleFactor,hasTouch,isMobile:hasTouch,serviceWorkers:'block'});
  await ctx.route('**/*',async r=>{
    const req=r.request(), u=new URL(req.url());
    const serve = opts => r.fulfill(opts).catch(()=>{});
    if (u.origin===new URL(site).origin){
      if(u.pathname==='/gis')return serve({contentType:'text/html; charset=utf-8',body:files[build]});
      if(/^\/(?:assets\/|data\/carto\/|favicon)/.test(u.pathname))return serve({contentType:'image/png',body:tile});
    }
    const voyager=/^([a-d]\.)?basemaps\.cartocdn\.com$/.test(u.hostname)&&u.pathname.startsWith('/rastertiles/voyager/');
    const esri=/(^|\.)arcgisonline\.com$/.test(u.hostname)&&u.pathname.includes('/tile/');
    if(voyager||esri){
      if(offline)unexpected.push('attempt while offline');
      if(voyager&&(u.searchParams.get('key')!==key||req.headers().referer))unexpected.push('CARTO authentication or referrer');
      if(esri&&u.searchParams.has('key'))unexpected.push('unexpected key');
      images.push({kind:voyager?'CARTO':'Esri',path:u.pathname});
      return serve({contentType:'image/png',headers:{'Access-Control-Allow-Origin':'*'},body:tile});
    }
    unexpected.push(u.hostname+':'+req.resourceType());
    await r.abort().catch(()=>{});
  });
  await ctx.addInitScript(({initial})=>{
    if(!location.href.startsWith('https://gis-test.invalid/'))return;
    if(!localStorage.getItem('seed')){
      for(const [k,v] of Object.entries(initial))localStorage.setItem(k,v);
      localStorage.setItem('seed','1');
    }
    globalThis.sim={requests:0,watch:0};
    Object.defineProperty(navigator,'geolocation',{configurable:true,value:{
      getCurrentPosition(fn){sim.requests++;sim.fix=(lat,lon,t,accuracy=4)=>fn({coords:{latitude:lat,longitude:lon,accuracy},timestamp:t})},
      watchPosition(fn){sim.watch++;sim.push=(lat,lon,t=Date.now())=>fn({coords:{latitude:lat,longitude:lon,accuracy:4},timestamp:t});return 1},clearWatch(){sim.push=null}
    }});
  },{initial});
}
async function open(v=348,hash=''){
  if (page&&!page.isClosed()) await page.close();
  page=await ctx.newPage();
  page.on('pageerror',e=>jsErrors.push(e.name+' '+e.message.slice(0,90)));
  build=v;
  images=[];
  await page.goto(site+hash,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof gisProfile!=='undefined'&&gisProfile.writable()&&
    !document.body.inert&&!document.body.classList.contains('gis-boot')&&state.viewCenter,{},{timeout:8500});
  assert.equal(await page.evaluate(()=>APP_BUILD_NUM),v);
  assert.deepEqual(await page.evaluate(()=>[sim.requests,sim.watch,state.forceOffline,internetApiFetchAllowed()]),[0,0,true,false]);
}
async function rendered(){
  await page.waitForFunction(()=>Array.from(document.querySelectorAll('.tile-wrap img.tile')).some(n=>n.complete&&n.naturalWidth>0),{},{timeout:5000});
}
async function center(p){
  const pos=await page.evaluate(()=>({c:state.viewCenter,p:state.lastPoint}));
  assert.ok(mapNear(pos.c,p)&&mapNear(pos.p,p),JSON.stringify(pos));
}
const saved=(extra={})=>({coordconv_v2:JSON.stringify({settings:{mapLayer:'osm',persist:true,forceOffline:true,mapZoom:12,...extra},gpsReopen:geo}),'tmar.gis.cartoVoyagerKey':key});
const fallback={lat:44.1027,lon:9.8236};
const click=sel=>page.locator(sel).click();
const sleep=ms=>page.waitForTimeout(ms);
async function prep(...args){
  await start(saved(),...args);await open();await rendered();await sleep(330);
  page.setDefaultTimeout(3800);
}
async function rememberMap(){
  await page.waitForFunction(()=>state._tileCacheSeen?.size>0&&!state._tileCachePending?.size);await sleep(300);
  await page.evaluate(()=>{
    const root=document.getElementById('miniMap');
    sim.basemap={map:root.querySelector('.tile-map'),layer:root.querySelector('.tile-layer'),gen:root._mapTileGen,
      signal:root._miniMapTileHydrateAC.signal,tiles:[...root.querySelectorAll('.tile-wrap img.tile')],center:JSON.stringify(state.viewCenter)};
  });
  return images.length;
}
async function stable(count,initial){
  await sleep(45);
  const a=await page.evaluate(()=>{
    const root=document.getElementById('miniMap'),s=sim.basemap,verts=state._polygonDraftVertices;
    return {
      draw:state.polygonDrawMode, points:verts.length, handles:root.querySelectorAll('.gis-polygon-draft-overlay .poly-edit-handle').length,
      finish:!document.getElementById('polygonPanelFinishBtn').hidden,
      undo:!document.getElementById('polygonPanelRemoveLastBtn').disabled,
      top:s.map===root.querySelector('.tile-map'),layer:s.layer===root.querySelector('.tile-layer'),
      same:s.gen===root._mapTileGen,all:s.tiles.length>0&&s.tiles.every(img=>img.isConnected),
      signal:s.signal===root._miniMapTileHydrateAC.signal&&!s.signal.aborted,stationary:s.center===JSON.stringify(state.viewCenter)
    }
  });
  assert.deepEqual(a,{draw:true,points:count,handles:count,finish:count>=3,undo:count>0,top:true,layer:true,same:true,all:true,signal:true,stationary:true});
  assert.equal(images.length,initial,'tile requests while drawing');
  assert.deepEqual(jsErrors,[]);
}
async function startAndRollback(){


  await start({});
  await open(); await rendered(); await center(fallback);
  assert.ok(images.length&&images.every(t=>t.kind==='Esri'));
  assert.ok(await page.evaluate(()=>!document.querySelector('dialog[open]')&&isMapOnline()&&!document.getElementById('chkForceOffline').checked));
  await mark('fresh start without key renders a public layer, no dialog or GPS');
  const noKey=saved();
  delete noKey['tmar.gis.cartoVoyagerKey'];
  await start(noKey); await open(); await rendered(); await center(geo);
  assert.ok(images.length&&images.every(t=>t.kind==='Esri'));
  assert.ok(await page.evaluate(()=>state.mapLayer==='esriTopo'&&preferredMapLayer()==='osm'&&loadStore().settings.mapLayer==='osm'&&getSessionExportObject().settings.mapLayer==='osm'));
  await page.evaluate(k=>{
    const f=document.getElementById('gisCartoKey');
    f.value=k;f.dispatchEvent(new Event('input',{bubbles:true}));
    document.getElementById('gisSaveCartoKey').click();
  },key);
  await rendered();
  assert.ok(await page.evaluate(()=>state.mapLayer==='osm'));
  assert.ok(images.some(t=>t.kind==='CARTO'));
  await page.waitForFunction(()=>state._tileCacheSeen?.size>0&&!state._tileCachePending?.size);
  await page.evaluate(()=>document.getElementById('gisRemoveCartoKey').click());
  await rendered();assert.ok(await page.evaluate(()=>state.mapLayer==='esriTopo'&&!readCartoVoyagerKey()));
  await mark('saved Voyager without local key uses Esri, adding or removing key changes only the display');
  assert.equal(await page.evaluate(()=>isLayerOfflineUnavailable('esriTopo')),true);
  await page.waitForTimeout(300);
  offline=true;await ctx.setOffline(true);
  await page.waitForFunction(()=>state.mapLayer==='osm'&&!navigator.onLine);await rendered();
  assert.ok(await page.evaluate(()=>document.querySelectorAll('.tile-mission img.tile').length>0));
  offline=false;await ctx.setOffline(false);
  await page.waitForFunction(()=>state.mapLayer==='esriTopo'&&navigator.onLine);await rendered();
  assert.equal(await page.evaluate(()=>preferredMapLayer()),'osm');
  await mark('online-only Esri fallback, cached Voyager offline, Esri on reconnect');
  await start(noKey);offline=true;await ctx.setOffline(true);
  await open();await center(geo);await page.waitForTimeout(300);
  assert.ok(!images.length&&await page.evaluate(()=>state.mapLayer==='osm'));
  offline=false;await ctx.setOffline(false);await rendered();
  assert.ok(images.length&&images.every(t=>t.kind==='Esri'));
  await page.evaluate(()=>setMapLayer('esriTopo'));await open();
  assert.equal(await page.evaluate(()=>preferredMapLayer()),'esriTopo');
  await mark('cold offline start, fallback on reconnect, manual selection persists');
  await start(saved());await open();await rendered();await center(geo);
  assert.ok(images.length&&images.every(t=>t.kind==='CARTO'));
  const [z,x,y]=images[0].path.match(/(\d+)\/(\d+)\/(\d+)/).slice(1).map(Number);
  assert.ok(Math.abs((geo.lon+180)/360*2**z-x)<10&&Math.abs((1-Math.asinh(Math.tan(geo.lat*Math.PI/180))/Math.PI)/2*2**z-y)<10);
  assert.equal(await page.evaluate(()=>!!_gisMapGpsFixTransient),false);
  await mark('first request at stored GPS, no fresh marker or other APIs');
  await page.evaluate(()=>{state.viewCenter={lat:3,lon:4};state.mapZoom=13;setMapLayer('esriTopo')});
  await page.setViewportSize({width:980,height:740});
  await page.waitForTimeout(300);
  assert.ok(mapNear(await page.evaluate(()=>state.viewCenter),{lat:3,lon:4}));
  await page.evaluate(()=>clearForm());
  await center(geo);await open();await center(geo);await rendered();
  await mark('pan, layer, resize, reset and cold page preserve GPS');
  await open(348,'#ll=3,4');await center({lat:3,lon:4});await open();await center(geo);
  await mark('explicit link applies to that opening only');
  const next={lat:-1.125,lon:0,ts:geo.ts+1400};
  await page.evaluate(p=>{document.getElementById('btnGisMapMyLocation').click();sim.fix(p.lat,p.lon,p.ts)},next);
  assert.deepEqual(await page.evaluate(()=>loadStore().gpsReopen),next);
  await page.evaluate(()=>{for(const pos of [[20,40,1],[91,0,Date.now()-1],[0,2,Date.now()+60000],[44,1,Date.now()-10,-5]]){
    gisGpsStart.remember({coords:{latitude:pos[0],longitude:pos[1],accuracy:pos[3]??4},timestamp:pos[2]});
  }});
  await open();await center(next);await rendered();
  assert.ok(await page.evaluate(()=>!JSON.stringify(getSessionExportObject()).includes('gpsReopen')));
  await mark('newest fix survives older, invalid, future and inaccurate input');
  await page.waitForTimeout(400);
  const check=page.locator('#chkForceOffline');
  await page.addStyleTag({content:'#chkForceOffline {display:block !important; position:fixed; left:12px; top:12px; z-index:999999; opacity:1; pointer-events:auto}'});
  await page.evaluate(()=>{document.body.appendChild(document.getElementById('chkForceOffline'))});
  await check.check();
  assert.equal(await page.evaluate(()=>isMapOnline()),false);
  assert.equal(await page.evaluate(()=>{
    const off=state.forceOffline, pref=_dflightAtm09Preferred;
    const base=dflightHelperBaseUrl;
    try {
      state.forceOffline=false;_dflightAtm09Preferred=true;
      dflightHelperBaseUrl=()=>'https://overlay.invalid';
      return dflightAtm09OverlayVisible(9)||tileFetchAllowed('osm');
    } finally {state.forceOffline=off;_dflightAtm09Preferred=pref;dflightHelperBaseUrl=base}
  }),false);
  await page.waitForTimeout(300);images=[];
  await page.evaluate(()=>renderMiniMap(42,8,true));await page.waitForTimeout(450);assert.equal(images.length,0);
  await check.uncheck();await rendered();assert.ok(images.length);
  assert.equal(await page.evaluate(()=>!!document.querySelector('dialog[open]')),false);
  await check.check();await open();await center(next);
  assert.equal(await page.evaluate(()=>isMapOnline()),true);
  await mark('saved-only stops new tiles until restored or reopened, no modal');
  await page.evaluate(()=>setMapLayer('osm'));
  await rendered();
  await page.waitForFunction(()=>state._tileCacheSeen?.size>0&&!state._tileCachePending?.size);
  assert.ok(images.some(i=>i.kind==='CARTO'));
  offline=true;await ctx.setOffline(true);
  await page.waitForFunction(()=>!navigator.onLine);
  await rendered();
  await page.evaluate(()=>renderMiniMap(10.2,-4.7,true));await page.waitForTimeout(250);
  images=[];offline=false;await ctx.setOffline(false);await rendered();
  assert.ok(images.length>0);await center({lat:10.2,lon:-4.7});
  await mark('offline cache and online reconnect without recentering');
  await page.evaluate(()=>{
    if(JSON.stringify(getSessionExportObject()).includes('carto-test-348-no-live-key'))throw Error('key in export');
    waypointAdd(44.01,10.01,"Punto di prova");
    state.savedTracks=[{id:'sample',name:'Traccia',savedAt:1,visible:true,closed:false,points:[{id:'a',lat:44.01,lon:10.01},{id:'b',lat:44.02,lon:10.02}]}];
    state.mapLayer='osm';saveStore();
  });
  const doc=()=>page.evaluate(()=>JSON.stringify([loadStore().mapWaypoints.map(p=>[p.id,p.name,p.lat,p.lon]),loadStore().savedTracks.map(t=>[t.id,t.name,t.points.map(p=>[p.id,p.lat,p.lon])]),loadStore().gpsReopen,readCartoVoyagerKey()]));
  const archive=await doc();
  for(const n of [347,348,347,348]){
    await open(n);await center(next);assert.equal(await doc(),archive);
    assert.equal(await page.evaluate(()=>tileFetchAllowed('osm')),true);
  }
  await mark('rollback 347/348/347/348 retains track, waypoint, key and GPS');
  await page.evaluate(()=>clearHistory());await open();await center(fallback);
  assert.equal(await page.evaluate(()=>loadStore()?.gpsReopen),undefined);
  await mark('clearing history removes remembered fix');
  await start({...saved({forceOffline:false}),coordconv_gps_start_v1:'off'});
  await open();await center(fallback);await rendered();
  assert.equal(await page.evaluate(()=>loadStore()?.gpsReopen),undefined);
  assert.equal(await page.evaluate(()=>internetApiFetchAllowed()),false);
  await mark('opt-out respected, legacy API preference cannot reopen non-map services');
  await start(saved({opsecStrict:true}));await open();await page.waitForTimeout(400);
  assert.equal(images.length,0);
  await mark('explicit pre-existing strict restriction preserved');
}
async function interactions(){


  await prep(1440,900,2);
  assert.equal(await page.locator('.tile-ctrls [data-role="track-map-rangerings"],.tile-ctrls [data-role="waypoint-map-pick"],.tile-ctrls [data-role="waypoint-map-recenter"],.tile-ctrls .twpt-exp').count(),0);
  await click('#btnGpsRecorder'); await sleep(160);
  const tools=page.locator('#gpsRecorderDialog #gpsMapTools button');
  assert.equal(await tools.count(),3);
  assert.deepEqual(await tools.allTextContents(),['Ricentra','Nuovo punto','R/B']);
  assert.ok(await page.evaluate(()=>document.getElementById('gpsRecorderDialog').getBoundingClientRect().right<=document.querySelector('.tile-ctrls').getBoundingClientRect().left));
  await click('#gpsPickPoint');
  assert.equal(await page.locator('#gpsPickPoint').getAttribute('aria-pressed'),'true');
  await page.mouse.click(830,430); await sleep(240);
  assert.ok(await page.evaluate(()=>!state.mapPickMode&&state.lastPoint.lat!==36.32&&!sim.requests&&!sim.watch));
  assert.equal(await page.locator('#gpsPickPoint').getAttribute('aria-pressed'),'false');
  await mark('REC moves the three actions, point pick uses the next map click once');
  await page.evaluate(()=>{state.viewCenter={lat:36.4,lon:-5.34};refreshTileMapForTrackUi()});
  const old=await page.evaluate(()=>JSON.stringify(state.viewCenter));
  await click('#gpsRecenter');await sleep(220);
  assert.notEqual(await page.evaluate(()=>JSON.stringify(state.viewCenter)),old);
  await click('#gpsRangeBearing');await sleep(180);
  assert.ok(await page.locator('#rangeRingsPanel').isVisible());
  assert.equal(await page.locator('#gpsRangeBearing').getAttribute('aria-pressed'),'true');
  await page.evaluate(()=>gisMinimizePanel('rangeRingsPanel','gis.minimized.rings'));
  await page.waitForFunction(()=>gisPanelIsMinimized('rangeRingsPanel') && document.getElementById('gpsRangeBearing').getAttribute('aria-pressed')==='false');
  await click('#gpsRangeBearing');
  await page.waitForFunction(()=>!gisPanelIsMinimized('rangeRingsPanel')&&document.getElementById('rangeRingsPanel').open);
  assert.equal(await page.locator('#gpsRangeBearing').getAttribute('aria-pressed'),'true');
  await mark('R/B restores the minimized dialog on the first click');
  await click('#gpsRangeBearing'); await sleep(180);
  assert.ok(!await page.locator('#rangeRingsPanel').isVisible());
  assert.ok(await page.evaluate(()=>!sim.requests&&!sim.watch));
  await mark('recenter and R/B open and close without turning on GPS');
  const protectedTools=await page.evaluate(()=>{
    const pick=document.getElementById('gpsPickPoint'),rec=document.getElementById('gpsRecenter');
    for (const k of ['astroPickCenterMode','convertSourcePickMode','mapMeasureMode','waypointPickMode']){
      state[k]=true;
      pick.click();
      trackSyncPickModeUi();
      if(!pick.disabled||!rec.disabled||state.mapPickMode)return k;
      state[k]=false;trackSyncPickModeUi();
    }
    mapToolActivate('routing-pick',()=>{});pick.click();
    if(!pick.disabled||!rec.disabled||state.mapPickMode)return 'routing';
    mapToolDeactivate('routing-pick');
    const d=document.getElementById('gisWorkbenchPanel');d.show();state.workbenchPanelOpen=true;
    state._workbench.pickMode=true;trackSyncPickModeUi();
    if(!pick.disabled||!rec.disabled||state.mapPickMode)return 'workbench';
    state._workbench.pickMode=false;state.workbenchPanelOpen=false;d.close();trackSyncPickModeUi();
    return !pick.disabled&&!rec.disabled;
  });
  assert.equal(protectedTools,true);
  await mark('map consumers exclude a competing point pick and recenter');
  await click('#gpsStart');await page.waitForFunction(()=>sim.push&&sim.watch===1);
  await page.evaluate(()=>sim.push(36.303,-5.24)); await sleep(330);
  await click('#gpsRecenter');
  await click('#gpsPickPoint');await click('#gpsPickPoint');
  await click('#gpsPause');await page.waitForFunction(()=>!sim.push&&!document.getElementById('gpsStart').disabled);
  assert.equal(await page.locator('#gpsStart').isEnabled(),true);
  await click('#gpsPickPoint');await page.mouse.click(660,310);await sleep(330);
  assert.ok(await page.evaluate(()=>sim.watch===1&&!sim.push&&!state.mapPickMode));
  await mark('mock recording, recenter, pause and map point keep the watch paused');
  await prep(1440,900,1);
  await click('[data-role=track-map-polygons]');await click('#polygonPanelNewBtn');
  const pts=[[620,320],[925,335],[870,590],[640,560]];
  let n=await rememberMap();
  for(let i=0;i<4;i++){await page.mouse.click(...pts[i]);await stable(i+1,n)}
  const metrics=await page.locator('#polygonPanelDraftInfo').textContent();
  assert.ok(metrics.includes('Area')&&metrics.includes('Perimetro')&&metrics.includes('4'));
  await click('#polygonPanelRemoveLastBtn');await stable(3,n);
  const original=await page.evaluate(()=>JSON.stringify(state._polygonDraftVertices));
  await page.mouse.move(...pts[0]);await page.mouse.down();await page.mouse.move(635,350,{steps:5});await page.mouse.up();
  await stable(3,n);
  assert.notEqual(await page.evaluate(()=>JSON.stringify(state._polygonDraftVertices)),original);
  await page.mouse.click(635,350);await page.locator('#polygonVertexCoordDialog').waitFor();
  await click('#polygonVertexCoordDialogSave');await stable(3,n);
  await mark('polygon 1-4 vertices, measurements, undo, drag and coordinate save with same raster and zero extra tile requests');
  await click('#polygonPanelFinishBtn');await sleep(250);
  assert.ok(await page.evaluate(()=>!state.polygonDrawMode&&state.gisPolygons.length===1));
  await click('#polygonPanelNewBtn');n=await rememberMap();
  for(let i=0;i<2;i++){await page.mouse.click(...pts[i]);await stable(i+1,n)}
  await page.mouse.dblclick(...pts[2],{delay:40});await sleep(300);
  assert.deepEqual(await page.evaluate(()=>[state.polygonDrawMode,state.gisPolygons.length,document.getElementById('polygonVertexCoordDialog').open,sim.basemap.center===JSON.stringify(state.viewCenter)]),[false,2,false,true]);
  await mark('finish button and double click save once each, no recenter and no editor');
  for(const [kind,want] of [['square',4],['rectangle',4],['triangle',3]]){
    await page.selectOption('#polygonPresetShape',kind);
    await click('#polygonPanelNewBtn');n=await rememberMap();
    for(let i=0;i<3;i++){await page.mouse.click(...pts[i]);await stable(i===2?want:i+1,n)}
    await click('#polygonPanelRemoveLastBtn');await stable(2,n);
    await click('#polygonPanelCancelBtn');await sleep(250);
    assert.ok(await page.evaluate(()=>!state.polygonDrawMode&&state.gisPolygons.length===2));
  }
  await mark('square, rectangle and triangle keep tiles, undo, cancel');
  await page.selectOption('#polygonPresetShape','free');
  await page.evaluate(()=>{const root=document.getElementById('miniMap');const p=mapClientToLatLonMap(root,state.lastPoint.lat,state.lastPoint.lon,state.mapZoom,835,440);
    waypointAdd(p.lat,p.lon,'Prova aggancio');refreshTileMapForTrackUi()});
  await click('#polygonPanelNewBtn');n=await rememberMap();
  const hit=await page.locator('.waypoints-overlay .wpt-handle circle').first().boundingBox();
  assert.ok(hit);await page.mouse.click(hit.x+hit.width/2+4,hit.y+hit.height/2+2);await stable(1,n);
  assert.ok(await page.evaluate(()=>{const p=state.mapWaypoints[0],v=state._polygonDraftVertices[0];return p.lat===v[1]&&p.lon===v[0]}));
  await page.mouse.click(...pts[1]);await stable(2,n);
  const oldZoom=await page.evaluate(()=>state.mapZoom);
  await click('.tile-ctrls [data-zdelta="1"]');await page.waitForFunction(old=>state.mapZoom>old,oldZoom);await sleep(780);
  assert.ok(await page.evaluate(()=>sim.basemap.gen!==document.getElementById('miniMap')._mapTileGen&&state._polygonDraftVertices.length===2&&document.querySelectorAll('.gis-polygon-draft-overlay .poly-edit-handle').length===2));
  n=await rememberMap(); await page.mouse.click(...pts[3]);await stable(3,n);await click('#polygonPanelCancelBtn');
  await mark('snap to waypoint and reproject after zoom without discarding the draft');
  await prep(390,844,3,true);await click('#btnGpsRecorder');await sleep(400);
  assert.equal(await page.locator('#gpsMobileHud #gpsMapTools button').count(),3);
  assert.equal(await page.locator('#gpsMapTools').count(),1);
  assert.ok(await page.evaluate(()=>[...document.querySelectorAll('#gpsMapTools button')].every(b=>b.offsetHeight>=44&&b.clientWidth>=b.scrollWidth)));
  await page.locator('#gpsPickPoint').tap();await page.touchscreen.tap(118,450);await sleep(240);
  assert.ok(await page.evaluate(()=>!state.mapPickMode&&state.lastPoint.lat!==36.32&&!sim.requests&&!sim.watch));
  await click('#gpsHudToggle');await sleep(330);
  assert.ok(!await page.locator('#gpsMapTools').isVisible());
  assert.equal(await page.locator('#gpsRecorderDialog #gpsMapTools').count(),1);
  await mark('mobile REC shares one row, touch pick and minimize');
}
async function layouts(){


  const sizes=[[1440,900,2,false],[2056,1186,2,false],[2560,1440,1,false],[3840,2160,1,false],[1920,1080,2,false],[1280,760,2,false],[1440,900,1,false],[1280,720,1,false],[390,844,3,true],[568,320,2,true],[667,375,2,true]];
  for(const [width,height,ratio,touch] of sizes){
    const large=!touch&&height>=760&&(ratio>=2||width>=2304);
    await start(saved(),width,height,ratio,touch);await open();await rendered();page.setDefaultTimeout(4500);
    await page.evaluate(()=>{
      state.mapZoom=13.09166;renderTileMap(state.lastPoint.lat,state.lastPoint.lon,state.mapZoom);
    });
    await page.waitForTimeout(380);
    const ui=await page.evaluate(()=>{
      const bar=document.querySelector('.tile-ctrls'), lvl=bar.querySelector('.tz-level');
      const visible=[...bar.querySelectorAll('button,.tz-level')].filter(e=>e.offsetWidth>0);
      const rect=bar.getBoundingClientRect();
      return {text:lvl.firstChild.textContent,title:lvl.title,z:state.mapZoom,clipped:lvl.scrollWidth>lvl.clientWidth+1,rows:visible.length,
        y:bar.scrollHeight-bar.clientHeight,fit:visible.every(e=>{const r=e.getBoundingClientRect();return r.left>=rect.left-1&&r.right<=innerWidth&&r.top>=rect.top-1&&r.bottom<=rect.bottom+1&&r.bottom<=innerHeight}),
        widths:[...new Set(visible.map(e=>e.offsetWidth))],heights:[...new Set(visible.map(e=>e.offsetHeight))]};
    });
    console.log('VIEW',width,height,ratio,JSON.stringify(ui));
    assert.equal(ui.text,'z13,1');assert.ok(ui.title.endsWith('z13,1'));assert.equal(ui.z,13.09166);
    assert.ok(!ui.clipped);
    if(!touch){
      assert.deepEqual(ui.widths,[large?70:62]);assert.deepEqual(ui.heights,[large?50:44]);
      assert.equal(ui.rows,10);assert.ok(ui.fit&&ui.y<=1);
      await page.locator('.tlayer-btn').click();
      assert.ok(await page.evaluate(()=>state.mapBasemapMenuOpen));
      await page.locator('.tlayer-btn').click();
      assert.ok(!await page.evaluate(()=>state.mapBasemapMenuOpen));
    }else{
      await page.evaluate(()=>{state.lang='fr';tmarGpsIntegration.syncLanguage()});
      await page.locator('#btnGpsRecorder').click();await page.waitForTimeout(320);
      const hud=await page.evaluate(()=>{
        const row=document.getElementById('gpsMapTools'),h=document.getElementById('gpsMobileHud'),r=h.getBoundingClientRect();
        return [r.height,innerHeight-r.bottom,[...row.querySelectorAll('button')].map(e=>[e.textContent,e.offsetHeight,e.scrollWidth-e.clientWidth]),document.documentElement.scrollWidth-innerWidth];
      });
      console.log('HUD',JSON.stringify(hud));
      assert.ok(hud[1]>120&&hud[2].length===3&&hud[2].every(([_,height,clip])=>height>=44&&clip<=1)&&hud[3]<=1);
      await page.locator('#gpsHudOptions').click();await page.locator('#gpsHudReturn').click();
      await page.locator('#gpsHudToggle').click();
    }
    await mark('layout '+width+'x'+height+' @'+ratio);
  }
}
async function run(){
  browser=await chromium.launch({executablePath,headless:true,args:['--disable-background-networking']});
  await interactions();
  await layouts();
  await startAndRollback();
  console.log(JSON.stringify({version:348,sha256:sha(files[348]),cases:rows.length,browser:browser.version(),unexpected,jsErrors}));
}
run().catch(async e=>{console.error(e,jsErrors,unexpected);process.exitCode=1;}).finally(async()=>{if(browser)await browser.close()});