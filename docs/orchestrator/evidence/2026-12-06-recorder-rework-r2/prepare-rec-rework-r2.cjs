'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process');
const root=__dirname,base=path.join(root,'REC-REWORK-R1'),out=path.join(root,'REC-REWORK-R2'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const b=fs.readFileSync(path.join(base,'gps-integration-local.html'));
if(sha(b)!=='b7beb292e20f833bb1cfe9573bde164d03800dd5363615442c57b657e56f6f9c')throw Error('R1 exact base mismatch');
let s=b.toString('utf8');const changes=[];
function patch(a,z,l){if(s.split(a).length!==2)throw Error(l+' anchor count '+(s.split(a).length-1));s=s.replace(a,()=>z);changes.push(l)}
patch('current=await j.stop(current.id,current.rev);$("gpsName").value=current.config.name;','current=await j.stop(current.id,current.rev);if(!$("gpsRecorderSettings").hidden)toggleSettings();$("gpsName").value=current.config.name;','stop opens final actions even from options');
patch('    const r=gpsNavMagneticToTrue(opts.compass(),p,Date.now(),opts.model);\n    if(r.ok)return {...r,reason:"navCompassActive"};\n    if(!p||!f(p.heading)||p.heading<0||p.heading>=360||!f(p.speed)||p.speed<.5)return {ok:false,reason:"navWaitingCourse"};','    const cc=opts.compass(),r=gpsNavMagneticToTrue(cc,p,Date.now(),opts.model);\n    if(r.ok)return {...r,reason:"navCompassActive"};\n    if(!p||!f(p.heading)||p.heading<0||p.heading>=360||!f(p.speed)||p.speed<.5)return {ok:false,reason:cc?.reference==="magnetic"&&f(cc.degrees)?r.reason:"navWaitingCourse"};','explicit reason for unavailable true bearing');
patch('$("gpsUndo").disabled=busy||!settingsEnvelope?.past.length||(m==="recording"&&!own);$("gpsRedo").disabled=busy||!settingsEnvelope?.future.length||(m==="recording"&&!own);','const blockedHistory=!ready||busy||refreshingPeer||!!writeFault||!lockAvailable()||(m==="recording"&&!own);$("gpsUndo").disabled=blockedHistory||!settingsEnvelope?.past.length;$("gpsRedo").disabled=blockedHistory||!settingsEnvelope?.future.length;document.querySelectorAll("[data-gps-step]").forEach(b=>b.disabled=$(b.dataset.gpsStep).disabled);','history and steppers reflect actual mutability');
patch('     settingsEnvelope=result.envelope;if(result.draft)current=result.draft;','     settingsEnvelope=result.envelope;if(result.draft)current=result.draft;','settings transition anchor'); // no data change; verifies correct base
if(fs.existsSync(out))throw Error('R2 exists');
fs.mkdirSync(out);fs.writeFileSync(path.join(out,'gps-integration-local.html'),s,{flag:'wx'});
const tail=s.lastIndexOf('\n</script>'),init=s.lastIndexOf('document.addEventListener("DOMContentLoaded", init);',tail),starts=[...s.matchAll(/^<script(?: [^>\r\n]*)?>\r?$/gm)].map(m=>({index:m.index,end:m.index+m[0].length})),start=starts.filter(v=>v.index<init).at(-1);
if(!start||tail<=start.end)throw Error('main script marker');
const js=path.join(out,'main-check.js');fs.writeFileSync(js,s.slice(start.end,tail));cp.execFileSync(process.execPath,['--check',js],{stdio:'inherit'});fs.unlinkSync(js);
const receipt={scope:'local REC rework R2; no candidate/deploy',baseSha256:sha(b),experimentSha256:sha(Buffer.from(s)),bytes:Buffer.byteLength(s),changes};fs.writeFileSync(path.join(out,'BUILD-RECEIPT.json'),JSON.stringify(receipt,null,2));console.log(JSON.stringify(receipt));
