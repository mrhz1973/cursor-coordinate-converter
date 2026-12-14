'use strict';
// No DNS or TLS assertion. Disposable Edge profile, CDP response fixtures only.
// The control is an empty page at the LIVE origin. No production page is opened.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const cp = require('node:child_process');
const {createHash} = require('node:crypto');
const {once} = require('node:events');
const {setTimeout: delay} = require('node:timers/promises');
const fieldBuild=['--field-345','--compact-345'].includes(process.argv[2])?require('./release345.cjs'):
  process.argv[2]==='--field-344'?require('./release344.cjs'):null;
const field=fieldBuild||process.argv[2]==='--field' ? require('./field341.cjs') : null;
const fallback=process.argv[2]==='--fallback';
const scenario=process.argv[2];
const recovery344=scenario==='--recovery-net-344'||scenario==='--lab-recovery-data';
const trial342=(recovery344||scenario==='--emergency-345')?require('./recovery_network344.cjs'):
  ['--gps-start-345','--restore-345'].includes(scenario)?require('./release345.cjs'):
  ['--gps-start-344','--restore-344'].includes(scenario)?require('./release344.cjs'):
  ['--restore-343','--erasure-lab-343','--gps-rollback-343'].includes(scenario)?require('./restore343.cjs'):
  scenario==='--gps-start-343'?require('./gps_start343.cjs'):
  scenario==='--startup-342'?require('./startup342.cjs'):
  ['--profile-342','--race-342','--legacy-342','--history-342'].includes(scenario)?require('./profile342.cjs'):null;
const handover=!!trial342||['--handover','--writers-337','--writers-341','--lock-lab'].includes(scenario);
const tabs=new Map();
const single=(handover||fallback||process.argv[2]==='--single')?require('./rehearse341.cjs'):null;
const tailnet=process.argv[2]==='--tailnet';
const zone = 'tailc01234.ts.net';
const host = fieldBuild?'gis-field.invalid':single?'ionos-n8n-new.'+zone:tailnet?'qa-synthetic.'+zone:process.env.GIS_V2_TEST_NAME;
if(!tailnet&&!single&&!fieldBuild)assert.match(host,/^gis-test-[a-f0-9]{8}\.internal$/);
const test = 'https://'+host+(fieldBuild?'':':9443');
const live = handover?'https://tmar-handover.invalid':'https://ionos-n8n-new.'+zone;
const sibling = 'https://qa-synthetic.'+zone;
const selected=fieldBuild||trial342;
const source = selected?selected.source:'834dd3f4a20f3c63f3a6ba1434c7b9b30854f640';
const result = {scope:'virtual HTTPS, all responses intercepted, no DNS or TLS proof',
  platform:process.platform,source,start:new Date(),tests:[],documents:0,assets:0,
  refused:0,errors:0,status:'INCOMPLETE'};
const git=(...args)=>cp.execFileSync('git',['--no-lazy-fetch',...args],
  {windowsHide:true,maxBuffer:20*1024*1024});
if(selected)selected.pin(git);
else assert.equal(git('rev-parse','origin/candidate/gis-v2-offline-341').toString().trim(),source);
const dir = 'docs/hosting/gis-runtime-artifact/v2/';
const layout = JSON.parse(git('show','HEAD:'+dir+'LAYOUT.json'));
const files = new Map();
for (const [route,sha] of Object.entries({
  '/gis':selected?selected.sha:'d4c3692e985c2f7248d32e9817048249a7c68979715ae29fbf04b0cfb545118b',
  ...layout.isolated_test_proposal.asset_sha256
})){
  const data=git('show',source+':'+(route==='/gis'?'coordinate_converter Claude.html':route.slice(1)));
  assert.equal(createHash('sha256').update(data).digest('hex'),sha);
  files.set(route,data.toString('base64'));
}
assert.equal(files.size,6);
const edge=process.platform==='darwin'?'/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge':
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'gis-name-'));
const pending=new Map(),fulfilled=new Set();
let child,ws,session,next=0,active,step,appTab;
function call(method,params={},sessionId=session){
  const id=++next;
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout '+method))},18000);
    pending.set(id,{resolve,reject,timer,method});
    ws.send(JSON.stringify({method,params,id,sessionId:sessionId??undefined}));
  });
}
async function route(p,sessionId){
  // Route each paused request to its own tab, including the background tab.
  if(handover)return single.respond({p,call:(m,args)=>call(m,args,sessionId),
    fulfilled,result,live,baselineTab:tabs.get(sessionId)?.build===337});
  if(single)return single.respond({p,call,fulfilled,result,live});
  const req=p.request,u=new URL(req.url);
  const doc=p.resourceType==='Document' && req.url===active;
  const asset=u.origin===test && active.startsWith(test+'/') && u.pathname!=='/gis'
    && !u.search && files.has(u.pathname);
  const requestId=p.requestId;
  if(req.method!=='GET'||!(doc||asset)){
    result.refused++;
    return call('Fetch.failRequest',{requestId,errorReason:'BlockedByClient'});
  }
  if(doc)result.documents++;else result.assets++;
  const body=u.origin===live?Buffer.from('<!doctype html><link rel="icon" href="data:,"><title>Offline control</title>').toString('base64'):
    files.get(u.pathname);
  const mime=doc?'text/html; charset=utf-8':u.pathname.endsWith('svg')?'image/svg+xml':
    u.pathname.endsWith('png')?'image/png':'text/plain';
  const policy="default-src 'none'; script-src 'unsafe-inline' blob:; worker-src blob:; "+
    "style-src 'unsafe-inline'; img-src 'self' data: blob:; font-src data:; "+
    "connect-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";
  fulfilled.add(p.networkId);
  return call('Fetch.fulfillRequest',{requestId,responseCode:200,body,responseHeaders:[
    {name:'Content-Type',value:mime},{name:'Content-Security-Policy',value:policy},
    ...(tailnet?[{name:'Permissions-Policy',value:'geolocation=(), accelerometer=(), gyroscope=(), magnetometer=()'}]:[]),
    {name:'Cache-Control',value:'no-store'},{name:'Referrer-Policy',value:'no-referrer'}
  ]});
}
function handle(event){
  const m=JSON.parse(event.data);
  if(m.id){
    const p=pending.get(m.id);
    if(!p)return;
    pending.delete(m.id);clearTimeout(p.timer);
    if(m.error)p.reject(Error(p.method+' '+m.error.code));else p.resolve(m.result);
    return;
  }
  if(!session||(m.sessionId!==session&&!(handover&&tabs.has(m.sessionId))))return;
  const p=m.params;
  const failure=reason=>{
    result.errors++;
    const counts=result.errorKinds??={};
    counts[reason]=(counts[reason]||0)+1;
  };
  if(scenario==='--restore-345'&&m.method==='Network.loadingFailed'&&p.canceled)
    result.cancelledLoads=(result.cancelledLoads||0)+1;
  if(m.method==='Fetch.requestPaused')route(p,m.sessionId).catch(err=>{
    const code=String(err.message).match(/^Fetch\.\w+ -?\d+$/);
    failure((code?code[0]:'route')+' '+p.resourceType);
  });
  if(m.method==='Network.responseReceived' && /^https?:/.test(p.response.url) &&
      (!fulfilled.has(p.requestId)||p.response.status!==200))failure(!fulfilled.has(p.requestId)?'untracked-response':'status');
  if((fallback||recovery344)&&m.method==='Log.entryAdded'&&single.denial(p.entry,result))return;
  if(m.method==='Runtime.exceptionThrown'||(m.method==='Runtime.consoleAPICalled'&&p.type==='error')
      ||(m.method==='Log.entryAdded'&&p.entry.level==='error'))failure(m.method);
}
async function evaluate(expression){
  const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  if(r.exceptionDetails)throw Error('page evaluation '+step);
  return r.result.value;
}
async function start(){
  child=cp.spawn(edge,['--headless=new','--user-data-dir='+profile,'--remote-debugging-port=0',
    '--remote-debugging-address=127.0.0.1','--no-first-run','--no-default-browser-check',
    '--disable-background-networking','--disable-sync','--disable-extensions','--disable-component-update',
    '--disable-default-apps','--disable-features=MediaRouter','--no-proxy-server',
    '--host-resolver-rules=MAP * ~NOTFOUND','about:blank'],{stdio:'ignore',windowsHide:true});
  let parts;
  for(let n=0;n<100;n++){
    try{parts=fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split(/\r?\n/);if(parts[1])break}catch{}
    await delay(100);
  }
  assert.match(parts[0],/^\d+$/);assert.match(parts[1],/^\/devtools\/browser\/[0-9a-f-]+$/);
  ws=new WebSocket('ws://127.0.0.1:'+parts[0]+parts[1]);await once(ws,'open');
  ws.addEventListener('message',handle);
  result.browser=(await call('Browser.getVersion')).product;
  await attach();
}
async function attach(browserContextId){
  const {targetId}=await call('Target.createTarget',{url:'about:blank',browserContextId},null);
  appTab=targetId;
  session=(await call('Target.attachToTarget',{targetId,flatten:true},null)).sessionId;
  if(handover)tabs.set(session,{id:targetId});
  for(const d of ['Page','Runtime','Network','Log'])await call(d+'.enable');
  await call('Network.setCacheDisabled',{cacheDisabled:true});
  await call('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]});
  await call('Page.addScriptToEvaluateOnNewDocument',{source:
    "window.violations=0;addEventListener('securitypolicyviolation',()=>violations++);"+
    (field||single ? '('+(trial342?.sensors||(field||single).sensors).toString()+')()' : "Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition(){violations++},"+
    "watchPosition(){violations++;return 0},clearWatch(){}}})")});
}
async function cookies(){
  const get=async origin=>(await call('Network.getCookies',{urls:[origin+'/gis']})).cookies
    .map(c=>c.name).sort();
  const set=async (origin,name,domain)=>assert.ok((await call('Network.setCookie',
    {url:origin+'/gis',name,value:'fixture',domain,path:'/',secure:true,httpOnly:true,sameSite:'Strict'})).success);
  step='parent and host-only cookies';
  assert.deepEqual(await get(test),[]);assert.deepEqual(await get(live),[]);
  await set(live,'hostonly');await set(live,'parent','.'+zone);
  assert.deepEqual(await get(live),['hostonly','parent']);
  assert.deepEqual(await get(sibling),['parent']);
  if(tailnet){
    assert.deepEqual(await get(test),['parent']);
    result.sharedContext='HOLD: parent cookie applicable on sibling';
    result.tests.push('same context shares parent cookie, excludes host-only cookie');
    // Never open the candidate in the context holding the control cookies.
    step='isolated context';
    const original=session;
    const {browserContextId}=await call('Target.createBrowserContext',{disposeOnDetach:true},null);
    await attach(browserContextId);
    assert.deepEqual(await get(test),[]);assert.deepEqual(await get(live),[]);
    result.tests.push('fresh isolated context cannot see control cookies');
    await page(test,true);
    step='offline policy';
    assert.ok(await evaluate('document.featurePolicy.allowsFeature("geolocation")===false'));
    result.tests.push('geolocation disabled under laboratory Permissions-Policy');
    await page(test,false);
    await set(test,'isolated');await set(test,'probe','.'+zone);
    assert.deepEqual(await get(test),['isolated','probe']);
    assert.deepEqual(await get(live),['probe']);
    session=original;
    assert.deepEqual(await get(live),['hostonly','parent']);
    assert.deepEqual(await get(test),['parent']);
    result.tests.push('test parent cookie confined to isolated context');
    await call('Target.disposeBrowserContext',{browserContextId},null);
    return;
  }
  assert.deepEqual(await get(test),[]);
  result.tests.push(step);
  step='TEST cookie cannot reach LIVE';
  await set(test,'isolated');
  assert.deepEqual(await get(test),['isolated']);
  assert.deepEqual(await get(live),['hostonly','parent']);
  result.tests.push(step);
  // Only this new profile's synthetic jar is cleared, before the app runs.
  await call('Network.deleteCookies',{url:live+'/',name:'hostonly'});
  await call('Network.deleteCookies',{domain:'.'+zone,path:'/',name:'parent'});
  await call('Network.deleteCookies',{url:test+'/',name:'isolated'});
  assert.deepEqual(await get(test),[]);assert.deepEqual(await get(live),[]);
}
async function stores(label,write){
  const key='qa341',cache=await caches.open('qa341'),rid='/synthetic';
  const db=await new Promise((ok,no)=>{
    const q=indexedDB.open('qa341',1);
    q.onupgradeneeded=()=>q.result.createObjectStore('items');
    q.onerror=()=>no(q.error);q.onsuccess=()=>ok(q.result);
  });
  const item=async value=>new Promise((ok,no)=>{
    const tx=db.transaction('items',value?'readwrite':'readonly');
    const entries=tx.objectStore('items');
    const q=value?entries.put(value,key):entries.get(key);
    tx.oncomplete=()=>ok(q.result);tx.onerror=tx.onabort=()=>no(tx.error);
  });
  try{
    if(write){
      if(localStorage.getItem(key)!==null||await item()!==undefined||await cache.match(rid))return false;
      localStorage.setItem(key,label);await item(label);
      await cache.put(rid,new Response(label));
    }
    return localStorage.getItem(key)===label && await item()===label && await (await cache.match(rid)).text()===label;
  }finally{db.close()}
}
async function page(origin,write){
  const isTest=origin===test;
  const name=isTest?'TEST':'control';
  step=name+(write?' first open':' restore')+' / LocalStorage, IndexedDB, Cache Storage';
  active=origin+'/gis?v='+(fieldBuild?fieldBuild.build+'-field-':'341-name-')+result.documents;
  const nav=await call('Page.navigate',{url:active});
  if(nav.errorText)throw Error('fixture navigation');
  const ready='location.href==='+JSON.stringify(active)+' && document.readyState==="complete"'+
    (isTest?' && typeof APP_BUILD_NUM!=="undefined" && APP_BUILD_NUM==='+(fieldBuild?.build||341)+' && !document.body.classList.contains("gis-boot")':'');
  for(let i=0;i<100 && !(await evaluate(ready));i++)await delay(130);
  assert.ok(await evaluate(ready),'page not ready');
  assert.ok(await evaluate('location.origin==='+JSON.stringify(origin)+' && isSecureContext && !violations'));
  if(isTest){
    assert.ok(await evaluate('state.forceOffline && !internetApiFetchAllowed() && !tileFetchAllowed("osm")'+
      ' && !routingRemoteProviderOriginIsAllowed() && !routingEndpointForProvider("vps") && !routingOrsEndpoint()'+
      ' && !isPrivateEoxHostAllowed() && getNavProxyHost()===location.hostname'+
      ' && dflightHelperBaseUrl()==="https://"+location.hostname+":8010"'));
  }
  if(fieldBuild){
    const expected=fieldBuild.build===345?'GIS-GPS-RECOVERY-A':'GIS-GPS-ROLLBACK-A';
    assert.ok(await evaluate('APP_BUILD_ID==='+JSON.stringify(expected)+'&&gisProfile.writable()&&!!navigator.locks'));
    if(result.documents===1){
      assert.ok(await evaluate('!loadStore()?.gpsReopen'));
    }else{
      assert.ok(await evaluate('(()=>{const a=loadStore()?.gpsReopen;return a?.lat===0.04&&a.lon===0.02&&'+
        'a.ts===1700000090000&&state.viewCenter.lat===a.lat&&state.viewCenter.lon===a.lon&&'+
        '!_gisMapGpsFixTransient&&!fieldSignals.started})()'),'paused anchor or launch center drift');
      result.tests.push('last fix after tab switch and late callbacks, document '+result.documents);
    }
  }
  if(field)return;
  assert.ok(await evaluate('('+stores.toString()+')('+JSON.stringify(name)+','+write+')'));
  await delay(450);
  assert.equal(await evaluate('violations'),0);
  assert.equal(result.errors,0);assert.equal(result.refused,0);
  result.tests.push(step);
}
async function stopProcess(){
  // A Windows launcher may exit before the isolated Edge session it started.
  // Close that browser through its own connection before reusing its profile.
  if(ws?.readyState===1){
    const closed=once(ws,'close');
    await call('Browser.close',{},null).catch(()=>{});
    await Promise.race([closed,delay(3000)]);
    assert.equal(ws.readyState,3);
    if(child?.exitCode!==null)await delay(750);
  }
  if(child && child.exitCode===null){
    const done=once(child,'exit');
    await Promise.race([done,delay(2000)]);
    if(child.exitCode===null)child.kill();
    await Promise.race([done,delay(1800)]);
    assert.ok(child.exitCode!==null||child.signalCode);
  }
  ws?.close();
}
function tabControl(){
  assert.ok(handover);
  return {
    current:()=>session,
    mark:build=>{tabs.get(session).build=build},
    async second(){
      await attach();
      return session;
    },
    async select(key){
      const tab=tabs.get(key);
      assert.ok(tab);
      session=key;
      await call('Page.bringToFront');
    },
    async close(key){
      assert.ok(key!==session&&tabs.has(key));
      assert.ok((await call('Target.closeTarget',{targetId:tabs.get(key).id},null)).success);
      tabs.delete(key);
    },
    async restart(){
      // Only restart this test's own, idle browser, with no GIS document left open.
      assert.equal(tabs.size,1);
      assert.equal(await evaluate('location.href'), 'about:blank');
      await stopProcess();
      assert.equal(child.exitCode,0);
      tabs.clear();fulfilled.clear();
      session=undefined;
      const portFile=path.join(profile,'DevToolsActivePort');
      if(fs.existsSync(portFile)){
        assert.ok(fs.lstatSync(portFile).isFile());
        fs.unlinkSync(portFile);
      }
      await start();
    }
  };
}
async function finish(){
  await stopProcess();
  assert.equal(path.dirname(profile),path.resolve(os.tmpdir()));
  assert.match(path.basename(profile),/^gis-name-[A-Za-z0-9]+$/);
  fs.rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:250});
  result.profileRemoved=!fs.existsSync(profile);
}
(async()=>{
  try{
    step='browser start';await start();
    if(single){
      await single.run({fallback,result,live,profile,files,layout,git,source,call,evaluate,delay,
        scenario,trial342,tabs:handover?tabControl():null,stage:s=>{step=s}});
    }else if(scenario==='--compact-345'){
      Object.assign(result,{sha256:fieldBuild.sha,releaseAuthorized:false,physicalDevice:false,
        scope:'Compact controls on 345, synthetic Edge viewports, isolated local GPS fixture'});
      await require('./compact345.cjs').run({open:()=>page(test,true),call,evaluate,delay,result,stage:s=>{step=s}});
      assert.equal(result.documents,1);
    }else if(field){
      result.scope='Build'+(fieldBuild?.build||341)+' synthetic recorder, tab visibility and offline area, virtual HTTPS';
      if(fieldBuild)Object.assign(result,{sha256:fieldBuild.sha,releaseAuthorized:false,webLocks:true});
      await field.run({open:()=>page(test,true),call,appTab,evaluate,delay,
        result,stage:s=>{step=s}});
      assert.equal(result.documents,3);
    }else if(tailnet){
      result.scope='synthetic sibling under same tailnet, ephemeral Edge contexts, virtual HTTPS only';
      await cookies();
      assert.equal(result.documents,2);
    }else{
      await cookies();
      await page(live,true);await page(test,true);await page(live,false);await page(test,false);
      assert.equal(result.documents,4);
    }
    assert.equal(result.errors,0);assert.equal(result.refused,0);
    if((fallback||handover)&&result.finding){result.status='FINDING';process.exitCode=2}
    else result.status='PASS_SCOPED';
  }catch(e){
    result.failedAt=step;result.reason=e.message.replaceAll(host,'[test]').slice(0,120);process.exitCode=1;
  }finally{
    try{await finish()}catch{result.status='INCOMPLETE';result.profileRemoved=false;process.exitCode=1}
    result.end=new Date();console.log(JSON.stringify(result,null,2));
  }
})();
