'use strict';
// node map_start347.cjs <346.html> <347.html> [browser path]
// Playwright intercepts all requests. Only an anonymous, synthetic browser profile is used.
const { chromium } = require('playwright');
const fs = require('node:fs'), crypto = require('node:crypto'), assert = require('node:assert/strict');
const [before,after,executablePath] = process.argv.slice(2);
const files = {346: fs.readFileSync(before),347:fs.readFileSync(after)};
const sha = data=>crypto.createHash('sha256').update(data).digest('hex');
assert.equal(sha(files[346]),'ea31cb68d3ef6a0b9d40027ef0af78a94df651f902c73fd143b3150765738d77');
const site='https://gis-test.invalid/gis';
const tile=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64');
const key='carto-test-347-no-live-key';
const geo={lat:36.32,lon:-5.28,ts:1700000000000};
const mapNear=(p,q)=>p&&Math.abs(q.lat-p.lat)<1e-5&&Math.abs(q.lon-p.lon)<1e-5;
const rows=[], unexpected=[], jsErrors=[];
let browser,ctx,page,build=347,images=[],offline=false;
async function mark(name){
  assert.deepEqual(unexpected,[]);
  assert.deepEqual(jsErrors,[]);
  rows.push(name);
  console.log('PASS',name);
}
async function start(initial){
  if(ctx) await ctx.close();
  ctx=await browser.newContext({locale:'it-IT',viewport:{width:1250,height:840},serviceWorkers:'block'});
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
      watchPosition(){sim.watch++;return 1},clearWatch(){}
    }});
  },{initial});
}
async function open(v=347,hash=''){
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
async function run(){
  browser=await chromium.launch({executablePath,headless:true,args:['--disable-background-networking']});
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
  await open(347,'#ll=3,4');await center({lat:3,lon:4});await open();await center(geo);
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
    if(JSON.stringify(getSessionExportObject()).includes('carto-test-347-no-live-key'))throw Error('key in export');
    waypointAdd(44.01,10.01,"Punto di prova");
    state.savedTracks=[{id:'sample',name:'Traccia',savedAt:1,visible:true,closed:false,points:[{id:'a',lat:44.01,lon:10.01},{id:'b',lat:44.02,lon:10.02}]}];
    state.mapLayer='osm';saveStore();
  });
  const doc=()=>page.evaluate(()=>JSON.stringify([loadStore().mapWaypoints.map(p=>[p.id,p.name,p.lat,p.lon]),loadStore().savedTracks.map(t=>[t.id,t.name,t.points.map(p=>[p.id,p.lat,p.lon])]),loadStore().gpsReopen,readCartoVoyagerKey()]));
  const archive=await doc();
  for(const n of [346,347,346,347]){
    await open(n);await center(next);assert.equal(await doc(),archive);
    assert.equal(await page.evaluate(()=>tileFetchAllowed('osm')),n===347);
  }
  await mark('rollback 346/347/346/347 retains track, waypoint, key and GPS');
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
  console.log(JSON.stringify({version:347,sha256:sha(files[347]),cases:rows.length,browser:browser.version(),unexpected,jsErrors}));
}
run().catch(async e=>{
  console.error(e);
  if(page&&!page.isClosed())console.error('STATE',images.length,images[0],unexpected.slice(0,4),jsErrors,await page.evaluate(()=>[document.readyState,document.getElementById('gisProfileGate')?.dataset?.reason,typeof state!=='undefined'&&[state.mapLayer,state.viewCenter,state.forceOffline,state.mapCacheOnly],document.querySelectorAll('.tile-pending').length]).catch(()=>null));
  process.exitCode=1;
}).finally(async()=>{if(browser)await browser.close()});
