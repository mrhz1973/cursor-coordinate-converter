'use strict';
const fs=require('fs'),path=require('path');
const root=__dirname;
function replace(s,a,b){if(s.split(a).length!==2)throw Error('anchor '+a.slice(0,90));return s.replace(a,()=>b)}
function save(n,s){fs.writeFileSync(path.join(root,n),s,{flag:'wx'})}
const read=n=>fs.readFileSync(path.join(root,n),'utf8');
let main=read('integration-browser-tests-r2.js');
main=replace(main,'GPS-TRACK-RECORDING-A-FIX4-LOCAL','GPS-TRACK-RECORDING-A-FIX4');
main=replace(main,'click("gpsOpenStyle");ok($("gpsStyleDialog").open);',"click(\"gpsOpenStyle\");ok($(\"gpsStyleDialog\").open);eq($(\"gpsStyleDialog\").getAttribute(\"aria-modal\"),\"false\");ok(!$(\"gpsStyleDialog\").matches(\":modal\"),\"GIS style blocks interaction\");ok($(\"gpsCloseStyle\").classList.contains(\"app-modal-close\"));");
main=replace(main,' finalSettings=await env();if($("gpsRecorderDialog").open)click("btnGpsRecorder");',"\n await test(\"style dialog has context-aware modal lifecycle and scoped cancel\",()=>{\n  if($(\"gpsRecorderDialog\").open)click(\"btnGpsRecorder\");\n  document.body.classList.remove(\"gis-mode\");\n  try {\n   click(\"btnGpsRecorder\");ok($(\"gpsRecorderDialog\").open);ok($(\"gpsRecorderDialog\").matches(\":modal\"));eq($(\"gpsRecorderDialog\").getAttribute(\"aria-modal\"),\"true\");\n   if($(\"gpsRecorderSettings\").hidden)click(\"gpsRecorderConfigBtn\");\n   click(\"gpsOpenStyle\");ok($(\"gpsStyleDialog\").open);ok($(\"gpsStyleDialog\").matches(\":modal\"));eq($(\"gpsStyleDialog\").getAttribute(\"aria-modal\"),\"true\");\n   $(\"gpsStyleDialog\").dispatchEvent(new Event(\"cancel\",{cancelable:true}));ok(!$(\"gpsStyleDialog\").open);ok($(\"gpsRecorderDialog\").open,\"cancel closed parent\");\n   if(!$(\"gpsRecorderSettings\").hidden)click(\"gpsRecorderConfigBtn\");\n  } finally {\n   if($(\"gpsStyleDialog\").open)click(\"gpsCloseStyle\");\n   if($(\"gpsRecorderDialog\").open)click(\"btnGpsRecorder\");\n   document.body.classList.add(\"gis-mode\");\n  }\n });\n finalSettings=await env();if($(\"gpsRecorderDialog\").open)click(\"btnGpsRecorder\");");
save('integration-browser-tests-mac.js',main);
for(const [old,dest,source,receipt] of [
 ['run-rework-dock-qa.cjs','run-rework-mac.cjs','integration-browser-tests-mac.js','REWORK-MAC-RESULTS.json'],
 ['run-extra-qa.cjs','run-extra-mac.cjs','integration-extra-tests.js','EXTRA-MAC-RESULTS.json'],
 ['run-legacy-roundtrip.cjs','run-legacy-mac.cjs','legacy-roundtrip-tests.js','LEGACY-MAC-RESULTS.json']
]){
 let s=read(old);
 const m=s.match(/cp\.spawn\('C:[^']+msedge\.exe'/);
 if(!m)throw Error('Edge path');
 s=replace(s,m[0],"cp.spawn('/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'");
 const originalTest=old.includes('dock')?'integration-browser-tests-r2.js':source;
 if(originalTest!==source)s=replace(s,"'"+originalTest+"'","'"+source+"'");
 const originalReceipt=old.includes('dock')?'REWORK-RESULTS.json':old.includes('extra')?'EXTRA-RESULTS.json':'LEGACY-ROUNDTRIP-RESULTS.json';
 s=replace(s,"'"+originalReceipt+"'","'"+receipt+"'");
 s=s.replaceAll('Windows Edge','macOS Edge').replaceAll('Edge Windows','Edge macOS');
 save(dest,s);
}
console.log('MAC_QA_PREPARED');
