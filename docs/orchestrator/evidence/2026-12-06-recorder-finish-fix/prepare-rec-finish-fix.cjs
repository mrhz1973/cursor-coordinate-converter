'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto'),cp=require('child_process');
const root=__dirname,base=path.join(root,'base335-481155c.html'),out=path.join(root,'REC-FINISH-FIX-336'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const b=fs.readFileSync(base);if(sha(b)!=='8a674292336cf6ea581ec0fa689d3a63a54058c9fb3acb897ccf030ce5d9f5fa')throw Error('Build335 base mismatch');
let s=b.toString('utf8');const changes=[];
function patch(a,z,l){if(s.split(a).length===1){a=a.trimStart();z=z.trimStart()}if(s.split(a).length!==2)throw Error(l+' anchor count '+(s.split(a).length-1));s=s.replace(a,()=>z);changes.push(l)}
function extract(a,z){const i=s.indexOf(a),j=s.indexOf(z,i);if(i<0||j<i||s.indexOf(a,i+1)!==-1)throw Error('section anchor '+a);const k=j+z.length,part=s.slice(i,k);s=s.slice(0,i)+s.slice(k);return part}
let finish=extract('   <section id="gpsFinish"','</section>');
const chooser=extract('<section id="gpsExportChooser"','</section>');
finish=finish.replace('</h3>','</h3><p id="gpsFinishHint" class="gps-note" role="status"></p>').replace('class="gps-note" role="status"','class="gps-note"');
finish=finish.replace('id="gpsSave"','id="gpsSave" class="gps-primary"');
finish=finish.replace('</section>',chooser+'\n   </section>');
patch('   <output id="gpsFixQuality"',finish+'\n   <output id="gpsFixQuality"','finalization before all navigation controls and options');
patch('show=!!show&&exportAvailable()&&!$("gpsRecorderMain").hidden;','show=!!show&&exportAvailable();','export reachable even in settings');
patch('   autoCenter:', '   finishPending:["Salva o cancella la traccia terminata per avviarne una nuova.","Save or discard the finished track before starting a new one.","Enregistrez ou supprimez la trace terminée avant de démarrer."],\n   finishEmpty:["Nessun punto registrato. Premi Cancella per chiudere questa sessione e ripartire.","No points recorded. Select Discard to close this session and start again.","Aucun point enregistré. Appuyez sur Effacer pour clôturer cette session et repartir."],\n   autoCenter:','localized finalization guidance');
patch('$("gpsFinish").hidden=m!=="stopped";$("gpsName").disabled=busy||m!=="stopped";','const finished=m==="stopped";$("gpsFinish").hidden=!finished;$("gpsName").disabled=busy||!finished;\n    $("gpsFinishHint").textContent=finished?tr(current.pointCount?"finishPending":"finishEmpty"):"";','explain Start disabled for stopped draft');
patch('gisPanelBringToFront(d);refreshPanelScale();applyDock();enableCompassForRecorder();','gisPanelBringToFront(d);refreshPanelScale();applyDock();enableCompassForRecorder();\n    if(current?.status==="stopped")$("gpsRecorderBody").scrollTop=0;','return to visible finalization on reopen');
patch('if(!$("gpsRecorderSettings").hidden)toggleSettings();$("gpsName").value=current.config.name;','if(!$("gpsRecorderSettings").hidden)toggleSettings();$("gpsRecorderBody").scrollTop=0;$("gpsName").value=current.config.name;','scroll to top on explicit Stop');
patch('#gpsFinish h3{margin:0 0 .4em;font-size:1em}','#gpsFinish h3{margin:0 0 .4em;font-size:1em}\n#gpsRecorderDialog #gpsFinish{background:#f8fafc;border-color:#94a3b8}\n#gpsRecorderDialog #gpsFinishHint{margin:.25em 0 .5em;font-weight:600;overflow-wrap:anywhere}\n#gpsRecorderDialog #gpsExportChooser{margin:.4em 0 0;padding:.4em 0 0;border-top:1px solid #cbd5e1}','scoped finalization visibility');
patch('const APP_BUILD_NUM = 335;','const APP_BUILD_NUM = 336;','candidate build increment');
patch('const APP_BUILD_ID = "GPS-TRACK-RECORDING-A-FIX4";','const APP_BUILD_ID = "GPS-TRACK-RECORDING-A-FIX5";','candidate id');
patch('const APP_BUILD_DETAIL = "REC: navigazione online, stile e impostazioni live, docking e storico.";','const APP_BUILD_DETAIL = "REC: finalizzazione sempre accessibile dopo Stop.";','candidate detail');
if(fs.existsSync(out))throw Error('output exists');fs.mkdirSync(out);
const html=path.join(out,'gps-integration-local.html');fs.writeFileSync(html,s,{flag:'wx'});
const end=s.lastIndexOf('\n</script>'),init=s.lastIndexOf('document.addEventListener("DOMContentLoaded", init);',end),start=[...s.matchAll(/^<script(?: [^>\r\n]*)?>\r?$/gm)].filter(m=>m.index<init).at(-1);
if(!start||end<=start.index)throw Error('script extraction');
const js=path.join(out,'main-check.js');fs.writeFileSync(js,s.slice(start.index+start[0].length,end));cp.execFileSync(process.execPath,['--check',js],{stdio:'inherit'});fs.unlinkSync(js);
const receipt={scope:'Build336 local candidate; finalization accessibility',baseSha256:sha(b),experimentSha256:sha(Buffer.from(s)),bytes:Buffer.byteLength(s),changes};fs.writeFileSync(path.join(out,'BUILD-RECEIPT.json'),JSON.stringify(receipt,null,2));console.log(JSON.stringify(receipt));
