'use strict';
const fs=require('fs'),path=require('path');
const read=n=>fs.readFileSync(path.join(__dirname,n),'utf8');
function replace(s,a,b){if(s.split(a).length!==2)throw Error('anchor '+a.slice(0,90));return s.replace(a,()=>b)}
function save(n,s){fs.writeFileSync(path.join(__dirname,n),s,{flag:'wx'})}
function mac(s){const m=s.match(/cp\.spawn\('C:[^']+msedge\.exe'/);if(!m)throw Error('Edge path');return replace(s,m[0],"cp.spawn('/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'")}
let s=mac(read('legacy-run-ownership-qa.cjs'));
const original=s.match(/^async function configure\(p,name\)\{[^\n]*\}/m);if(!original)throw Error('configure anchor');
s=replace(s,original[0],"async function configure(p,name){\n await click(p,'btnGpsRecorder');\n await p.ev(\"if(document.getElementById('gpsRecorderSettings').hidden)document.getElementById('gpsRecorderConfigBtn').click();true\");\n for(const [id,value] of [['gpsMode','time'],['gpsSeconds','1']]){\n  await until(()=>idle(p),'settings idle');\n  await p.ev(\"(()=>{const e=document.getElementById(\"+JSON.stringify(id)+\");if(e.value!==\"+JSON.stringify(value)+\"){e.value=\"+JSON.stringify(value)+\";e.dispatchEvent(new Event('change',{bubbles:true}))}return true})()\");\n  await until(async()=>await idle(p),'settings committed');\n }\n await p.ev(\"if(!document.getElementById('gpsRecorderSettings').hidden)document.getElementById('gpsRecorderConfigBtn').click();true\");\n}");
s=replace(s,"await click(B,'gpsSave');","await B.ev(\"document.getElementById('gpsName').value='Concurrent synthetic';true\");await click(B,'gpsSave');");
save('run-ownership-mac.cjs',replace(s,"'OWNERSHIP-RESULTS.json'","'OWNERSHIP-MAC-RESULTS.json'"));
s=mac(read('legacy-run-recovery-qa.cjs'));
s=replace(s,'path.join(root,"..","..","TRACK-CAP-50000-20261205","base331.html")','path.join(root,"..","identity.html")');
s=replace(s,'f9e7d3c150769f91cbaf98ad78de8d101d85e63bcb2a32a3fda0a3f404a0e84d','bfd11117674d17164d839875ed670008c2e54a360d84c0ce991dc8448d2debdd');
s=replace(s,"await B.call(\"Page.bringToFront\");await click(B,\"btnGpsRecorder\");const before=await rect(B);","await B.call(\"Page.bringToFront\");if(!await B.ev(\"document.getElementById('gpsRecorderDialog').open\"))await click(B,\"btnGpsRecorder\");const before=await rect(B);");
s=s.replaceAll("Build331","Build334").replaceAll("331 boot","334 boot");
s=replace(s,"APP_BUILD_ID==='STORAGE-SESSION-GUARDS-A'","APP_BUILD_ID==='GPS-TRACK-RECORDING-A-FIX2'");
s=replace(s,"!document.getElementById('btnGpsRecorder')&&__tmarFakeGps.watches===0","!!document.getElementById('btnGpsRecorder')&&__tmarFakeGps.watches===0");
save('run-recovery-mac.cjs',replace(s,"'RECOVERY-RESULTS.json'","'RECOVERY-MAC-RESULTS.json'"));
s=read('legacy-integration-extra-tests.js');
s=replace(s,'click("gpsRecorderCloseBtn");await wait(async()=> (await j.currentDraft())?.status==="paused");eq(fake.active,0);','click("btnGpsRecorder");eq(fake.active,1);click("btnGpsRecorder");eq(fake.active,1);click("gpsPause");await wait(async()=> (await j.currentDraft())?.status==="paused");eq(fake.active,0);');
s=replace(s,'click("btnGpsRecorder");click("gpsStop");','if(!$("gpsRecorderDialog").open)click("btnGpsRecorder");click("gpsStop");');
s=replace(s,'click("gpsRecorderCloseBtn")','if($("gpsRecorderDialog").open)click("btnGpsRecorder")');
s=s.replace('full-reset guard refuses while GPS active; close pauses','full-reset guard refuses while GPS active; REC minimizes and explicit pause stops');
save('kmz-regression-tests.js',s);
s=mac(read('legacy-run-extra-qa.cjs'));
s=replace(s,"'integration-extra-tests.js'","'kmz-regression-tests.js'");
s=replace(s,"'INTEGRATION-EXTRA-RESULTS.json'","'KMZ-MAC-RESULTS.json'");
save('run-kmz-mac.cjs',s);
console.log('MAC_RESIDUAL_PREPARED');
