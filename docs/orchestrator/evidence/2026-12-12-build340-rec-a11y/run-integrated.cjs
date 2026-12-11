'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),http=require('node:http'),crypto=require('node:crypto');
const repo=process.argv[2],out=process.argv[3],runtime=path.join(repo,'coordinate_converter Claude.html');
const git='/opt/homebrew/bin/git',edge='/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const requireOk=(x,m)=>{if(!x)throw Error(m)};
const g=(...a)=>cp.execFileSync(git,['-C',repo,...a],{encoding:'utf8',windowsHide:true,maxBuffer:1024*1024});
const base=cp.execFileSync(git,['-C',repo,'show','HEAD:coordinate_converter Claude.html'],{maxBuffer:32*1024*1024,windowsHide:true}),original=base.toString('utf8');
requireOk(g('rev-parse','HEAD').trim()==='7ba78f392407faa5af4f3cc0134382d055c8a28c','base HEAD');
requireOk(g('status','--porcelain').trim()==='M "coordinate_converter Claude.html"','unexpected fixture workspace');
requireOk(sha(base)==='305d1e9939aec320413a36f03baefdacff308d0793db15f89adf20a426ba0608'&&Buffer.from(original).equals(base),'base identity');
const metrics=['gpsHudSpeed','gpsHudTime','gpsHudDistance','gpsHudAltitude','gpsHudAccuracy','gpsHudCompass','gpsHudSavedCount','gpsHudSampleTime','gpsStatSpeed','gpsStatDistance','gpsStatTime','gpsStatCount','gpsStatAltitude','gpsStatAccuracy','gpsStatCourse','gpsStatCompass'];
const steppers=[['gpsSeconds','seconds'],['gpsMetres','metres'],['gpsProjectionMetres','projectionMetres']];
let modified=original;
const changes=[];
function replaceOne(regex,transform,label){
 const matches=[...modified.matchAll(new RegExp(regex.source,'g'))];
 requireOk(matches.length===1,'expected unique '+label+' got '+matches.length);
 const before=matches[0][0],after=transform(...matches[0]);
 requireOk(before!==after&&!modified.includes(after),'unexpected replacement '+label);
 modified=modified.replace(before,()=>after);changes.push({before,after,label});
}
for(const id of metrics){
 const label=id+'Lbl';
 requireOk(!original.includes('id="'+label+'"'),'label id collision');
 const pattern=new RegExp('(<(?:small|span) data-gps-i="[^"]+")>([^<]*)</(small|span)>(:?\\s*)(<output id="'+id+'")');
 replaceOne(pattern,(_all,start,txt,tag,separator,output)=>start+' id="'+label+'">'+txt+'</'+tag+'>'+separator+output+' aria-labelledby="'+label+'" aria-live="off"',id);
}
replaceOne(/<output id="gpsHudFix" data-quality="idle"/,x=>x+' aria-live="off"','hud fix announcements');
for(const [id,key] of steppers){
 const label=id+'Lbl';
 requireOk(!original.includes('id="'+label+'"'),'stepper label id collision');
 const pattern=new RegExp('<label><span data-gps-i="'+key+'">[^<]*</span><span class="gps-stepper"><input id="'+id+'"[^\\r\\n]*?</label>');
 replaceOne(pattern,x=>{
   const buttons=[...x.matchAll(new RegExp('<button\\b[^>]*data-gps-step="'+id+'"[^>]*>','g'))];
   requireOk(buttons.length===2,'stepper button count '+id);
   return x.replace('<span data-gps-i="'+key+'"','<span data-gps-i="'+key+'" id="'+label+'"')
     .replace('<input id="'+id+'"','<input id="'+id+'" aria-labelledby="'+label+'"')
     .replace(new RegExp('(<button\\b[^>]*data-gps-step="'+id+'"[^>]*)(>)','g'),'$1 aria-describedby="'+label+'"$2');
 },id);
}
const markupChanges=changes.length;
replaceOne(/const APP_BUILD_ID = "GPS-REC-HUD-A";/,()=> 'const APP_BUILD_ID = "GPS-REC-A11Y-A";','build block');
replaceOne(/const APP_BUILD_NUM = 339;/,()=> 'const APP_BUILD_NUM = 340;','build number');
replaceOne(/const APP_BUILD_DETAIL = "REC mobile: apertura senza sensori; continuità zoom out da cache.";/,()=> 'const APP_BUILD_DETAIL = "REC: statistiche e comandi accessibili.";','build detail');
let restored=modified;
for(const c of [...changes].reverse()){
 requireOk(restored.split(c.after).length===2,'reverse scope '+c.label);
 restored=restored.replace(c.after,()=>c.before);
}
requireOk(Buffer.from(restored).equals(base),'reverse bytes mismatch');
const candidate=Buffer.from(modified,'utf8');
const vm=require('node:vm');
let inline=0;
for(const m of modified.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)){
 if(/type\s*=\s*['"](?:application\/(?:json|ld\+json)|importmap)/i.test(m[1]))continue;
 requireOk(!/\bsrc\s*=/i.test(m[1]),'external script');
 new vm.Script(m[2],{filename:'inline-'+(++inline)+'.js'});
}
requireOk(inline===2,'inline script count');
fs.mkdirSync(out,{recursive:false});
requireOk(candidate.equals(fs.readFileSync(runtime)),'candidate must not change');
requireOk(g('status','--porcelain').trim()==='M "coordinate_converter Claude.html"','unexpected workspace diff '+g('status','--porcelain'));
g('diff','--check');
fs.writeFileSync(path.join(out,'REC-METRICS-A11Y.patch'),g('diff','--no-ext-diff','--','coordinate_converter Claude.html'));
const report={status:'INCOMPLETE',startedAt:new Date().toISOString(),scope:'Build340 isolated routine candidate, exact Build339 base, differential REC accessibility verification on local Mac; no deploy',baseHead:g('rev-parse','HEAD').trim(),baseSha256:sha(base),candidateSha256:sha(candidate),baseBytes:base.length,candidateBytes:candidate.length,markupChanges,metadataChanges:changes.length-markupChanges,inlineSyntaxPass:inline,reverseExact:true,metrics:metrics.length,stepperFields:steppers.length,variants:[],exceptions:[],consoleErrors:[],interceptErrors:[],blockedSecondary:0};
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'tmar-rec-a11y-profile-'));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let server,child,ws,seq=0,url;
const pending=new Map();
function call(method,params={},timeout=15000){
 return new Promise((resolve,reject)=>{
 const id=++seq,timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout '+method))},timeout);
 pending.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}));
 });
}
async function ev(expression,timeout=15000){
 const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true,timeout},timeout+3000);
 if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);
 return r.result.value;
}
async function until(expr,label){
 for(let i=0;i<100;i++){
  try{if(await ev(expr,2000))return;}catch{}
  await sleep(200);
 }
 throw Error('not ready '+label);
}
const fixture=String.raw`(()=>{
 window.__qaGpsCalls=0;window.__qaCompassCalls=0;window.__qaSignalTrace=[];
 Object.defineProperty(navigator,'geolocation',{configurable:true,value:{
  watchPosition(ok,fail){window.__qaGpsCalls++;window.__qaSignalTrace.push({kind:'watch',stack:new Error().stack});if(fail)fail({code:1});return 1},
  getCurrentPosition(ok,fail){window.__qaGpsCalls++;window.__qaSignalTrace.push({kind:'get',stack:new Error().stack});if(fail)fail({code:1})},
  clearWatch(){}
 }});
 function MockOrientation(){}
 MockOrientation.requestPermission=()=>{window.__qaCompassCalls++;window.__qaSignalTrace.push({kind:'compass',stack:new Error().stack});return Promise.resolve('denied')};
 Object.defineProperty(window,'DeviceOrientationEvent',{configurable:true,value:MockOrientation});
})()`;
async function getAX(selector){
 const doc=await call('DOM.getDocument',{depth:0});
 const node=await call('DOM.querySelector',{nodeId:doc.root.nodeId,selector});
 if(!node.nodeId)throw Error('missing DOM '+selector);
 const r=await call('Accessibility.getPartialAXTree',{nodeId:node.nodeId,fetchRelatives:false});
 const n=r.nodes[0];
 return {ignored:!!n.ignored,name:n.name?.value||'',description:n.description?.value||'',role:n.role?.value||'',live:n.properties?.find(p=>p.name==='live')?.value?.value||null};
}
async function metricCheck(ids,patched,kind){
 const dom=await ev('('+function(ids){
  return ids.map(id=>{
   const el=document.getElementById(id),label=el.previousElementSibling;
   return {id,label:label.textContent.trim(),labelId:label.id,linked:el.getAttribute('aria-labelledby'),live:el.getAttribute('aria-live'),visible:!!el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden'};
  });
 }.toString()+')('+JSON.stringify(ids)+')');
 let named=0,visible=0,linked=0,quiet=0;
 const missing=[];
 for(const m of dom){
  if(m.visible){
   visible++;
   const ax=await getAX('#'+m.id);
   if(!ax.ignored&&ax.name===m.label)named++;else missing.push({id:m.id,expected:m.label,actual:ax.name,ignored:ax.ignored});
   if(patched)requireOk(!ax.ignored&&ax.name===m.label,'AX name '+kind+' '+m.id+' '+JSON.stringify(ax));
  }
  if(m.linked===m.id+'Lbl'&&m.labelId===m.linked)linked++;
  if(m.live==='off')quiet++;
 }
 requireOk(visible>0,'no visible '+kind);
 if(patched)requireOk(linked===ids.length&&quiet===ids.length,'metadata '+kind);
 return {kind,visible,named,linked,quiet,missing};
}
async function stepperCheck(patched){
 const rows=[];
 for(const [id] of steppers){
  const d=await ev('('+function(id){
    const el=document.getElementById(id),label=el.closest('label').querySelector('span[data-gps-i]');
    const buttons=[...document.querySelectorAll('[data-gps-step="'+id+'"]')];
    return {label:label.textContent.trim(),labelId:label.id,link:el.getAttribute('aria-labelledby'),buttons:buttons.map(b=>({desc:b.getAttribute('aria-describedby'),dir:b.dataset.gpsDir}))};
  }.toString()+')('+JSON.stringify(id)+')');
  const ax=await getAX('#'+id);
  const buttons=[];
  for(const b of d.buttons){buttons.push(await getAX('[data-gps-step="'+id+'"][data-gps-dir="'+b.dir+'"]'))}
  if(patched){
   requireOk(d.labelId===id+'Lbl'&&d.link===d.labelId&&!ax.ignored&&ax.name===d.label,'stepper field '+id+' '+JSON.stringify(ax));
   requireOk(d.buttons.every(b=>b.desc===d.labelId)&&buttons.every(b=>!b.ignored&&b.description===d.label),'stepper description '+id+' '+JSON.stringify(buttons));
  }
  rows.push({id,fieldName:ax.name,expected:d.label,descriptions:buttons.map(b=>b.description)});
 }
 return rows;
}
async function main(){
 server=http.createServer((req,res)=>{
  const b=req.url==='/base'?base:req.url==='/candidate'?candidate:null;
  if(!b){res.writeHead(404);res.end();return}
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; worker-src blob:; connect-src 'none'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'"});res.end(b);
 });
 await new Promise((r,j)=>{server.on('error',j);server.listen(0,'127.0.0.1',r)});
 url='http://127.0.0.1:'+server.address().port;
 child=cp.spawn(edge,['--headless=new','--user-data-dir='+profile,'--remote-debugging-port=0','--remote-debugging-address=127.0.0.1','--no-first-run','--no-default-browser-check','--disable-extensions','--disable-background-networking','--disable-component-update','--disable-sync','--disable-default-apps','--disable-features=MediaRouter','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1','about:blank'],{stdio:'ignore',windowsHide:true});
 let port;
 for(let i=0;i<100;i++){
  try{port=Number(fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split(/\r?\n/)[0]);if(port)break}catch{}
  await sleep(150);
 }
 requireOk(port,'DevTools not ready');
 const pages=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 const page=pages.find(p=>p.type==='page'&&p.url==='about:blank');
 requireOk(page,'fresh isolated page');
 ws=new WebSocket(page.webSocketDebuggerUrl);
 await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
 ws.onmessage=e=>{
  const m=JSON.parse(e.data);
  if(m.id){const p=pending.get(m.id);if(p){pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(m.error.message)):p.resolve(m.result)}return}
  const p=m.params||{};
  if(m.method==='Fetch.requestPaused'){
   const allowed=p.request.url===url+'/base'||p.request.url===url+'/candidate'||/^(data:|blob:)/.test(p.request.url);
   if(!allowed)report.blockedSecondary++;
   call(allowed?'Fetch.continueRequest':'Fetch.failRequest',allowed?{requestId:p.requestId}:{requestId:p.requestId,errorReason:'BlockedByClient'}).catch(e=>report.interceptErrors.push(String(e).slice(0,180)));
  }
  if(m.method==='Runtime.exceptionThrown')report.exceptions.push((p.exceptionDetails.exception?.description||p.exceptionDetails.text).slice(0,300));
  if(m.method==='Runtime.consoleAPICalled'&&p.type==='error')report.consoleErrors.push((p.args||[]).map(a=>a.value??a.description??'').join(' ').slice(0,300));
 };
 for(const method of ['Page.enable','Runtime.enable','Network.enable','DOM.enable','Accessibility.enable'])await call(method);
 await call('Network.setCacheDisabled',{cacheDisabled:true});await call('Network.setBypassServiceWorker',{bypass:true});
 await call('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]});
 await call('Page.addScriptToEvaluateOnNewDocument',{source:fixture});
 const scenarios=[['base','desktop',1440,900],['base','mobile',390,844],['candidate','desktop',1440,900],['candidate','mobile',390,844],['candidate','mobile-narrow',320,640]];
 for(const [variant,mode,width,height] of scenarios){
  const patched=variant==='candidate',mobile=mode!=='desktop';
  await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});
  await call('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:5});
  const nav=await call('Page.navigate',{url:url+'/'+variant});
  requireOk(!nav.errorText,'navigation '+nav.errorText);
  await until("document.readyState==='complete' && typeof tmarGpsIntegration==='object' && !document.documentElement.classList.contains('gis-boot') && !document.body.classList.contains('gis-boot') && document.getElementById('gpsArchiveImport')&&!document.getElementById('gpsArchiveImport').disabled",'GIS');
  if(!report.browser)report.browser=await ev('navigator.userAgent');
  // No GPS activation: open REC only. Force offline in the synthetic profile.
  await ev("state.forceOffline=true;state.opsecStrict=true;state.geocodeEnabled=false;state.geocodeReverseAuto=false;state.geocodeBatchLoc=false;updateNetStatus();document.getElementById('btnGpsRecorder').click();true");
  const languages=patched?['it','en','fr']:['it'];
  requireOk(await ev('APP_BUILD_NUM === '+(patched?340:339)),'browser build identity');
  for(const lang of languages){
   await ev("(()=>{const s=document.getElementById('languageSelect');s.value="+JSON.stringify(lang)+";s.dispatchEvent(new Event('change',{bubbles:true}));return true})()");
   await sleep(200);
   const rec=await ev("({hud:!document.getElementById('gpsMobileHud').hidden,dialog:document.getElementById('gpsRecorderDialog').open,language:document.getElementById('languageSelect').value})");
   requireOk(rec.language===lang,'language not selected');
   if(mobile){
    if(rec.dialog)await ev("document.getElementById('gpsHudReturn').click();true");
    await until("!document.getElementById('gpsMobileHud').hidden",'mobile HUD');
   }else requireOk(rec.dialog&&!rec.hud,'desktop REC');
   const names=await metricCheck(mobile?metrics.slice(0,6):metrics.slice(8),patched,mode);
   if(mobile)await ev("document.getElementById('gpsHudOptions').click();true");
   else await ev("document.getElementById('gpsRecorderConfigBtn').click();true");
   await until("document.getElementById('gpsRecorderDialog').open&&!document.getElementById('gpsRecorderSettings').hidden",'REC settings');
   const detail=mobile?await metricCheck(metrics.slice(6,8),patched,'mobile-details'):null;
   const steps=await stepperCheck(patched);
   if(patched){
    const labelsOk=await ev("Array.from(document.querySelectorAll('[id$=Lbl]')).filter(x=>/^gps(Hud|Stat|Seconds|Metres|ProjectionMetres)/.test(x.id)).every(x=>Array.from(document.querySelectorAll('[id]')).filter(y=>y.id===x.id).length===1)");
    requireOk(labelsOk,'duplicate accessibility label');
   }
   const signals=await ev("({gps:window.__qaGpsCalls,compass:window.__qaCompassCalls,hint:document.getElementById('gpsHudHint').getAttribute('aria-live'),fix:document.getElementById('gpsHudFix').getAttribute('aria-live'),trace:window.__qaSignalTrace,fixturePresent:Array.isArray(window.__qaSignalTrace)})");
   report.variants.push({variant,mode,lang,names,detail,steps,signals});
   requireOk(signals.fixturePresent===true&&signals.gps===0&&signals.compass===0&&signals.hint==='polite','GPS or status regression '+JSON.stringify(signals));
   if(patched)requireOk(signals.fix==='off','fix live metadata');
   if(mobile)await ev("document.getElementById('gpsHudReturn').click();true");
   else await ev("document.getElementById('gpsRecorderConfigBtn').click();true");
   await sleep(100);
  }
 }
 requireOk(report.variants.filter(v=>v.variant==='base').some(v=>v.names.named<v.names.visible),'baseline not reproduced');
 requireOk(!report.exceptions.length&&!report.consoleErrors.length&&!report.interceptErrors.length,'browser errors '+JSON.stringify([report.exceptions,report.consoleErrors,report.interceptErrors]));
 report.status='PASS';
}
main().catch(e=>{report.error=String(e.stack||e).slice(0,2500)}).finally(async()=>{
 report.finishedAt=new Date().toISOString();
 fs.writeFileSync(path.join(out,'RESULTS.json'),JSON.stringify(report,null,2));
 console.log('RESULT '+JSON.stringify({status:report.status,baseSha256:report.baseSha256,candidateSha256:report.candidateSha256,bytes:report.candidateBytes,markupChanges:report.markupChanges,variants:report.variants.map(v=>({variant:v.variant,mode:v.mode,lang:v.lang,named:v.names.named,visible:v.names.visible,details:v.detail?{named:v.detail.named,visible:v.detail.visible}:null,steps:v.steps.map(s=>({id:s.id,name:s.fieldName,desc:s.descriptions})),gps:v.signals.gps})),exceptions:report.exceptions,consoleErrors:report.consoleErrors,interceptErrors:report.interceptErrors,blockedSecondary:report.blockedSecondary,error:report.error,finishedAt:report.finishedAt}));
 try{if(ws&&ws.readyState===1){await call('Browser.close',{},2000).catch(()=>{});ws.close()}}catch{}
 if(child&&child.exitCode===null)try{child.kill()}catch{}
 if(server)server.close();
 for(let i=0;i<8;i++){try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:1});break}catch{await sleep(200)}}
 process.exit(report.status==='PASS'?0:2);
});
