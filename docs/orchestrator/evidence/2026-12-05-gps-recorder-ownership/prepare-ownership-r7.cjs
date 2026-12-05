'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process');
const root=__dirname,base=path.join(root,'OWNERSHIP-R6'),out=path.join(root,'OWNERSHIP-R7'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const b=fs.readFileSync(path.join(base,'gps-integration-local.html'));
if(sha(b)!=='56b9a39a95c3a636e25e28e5076d785f12c940280f4bff9e102a24e7df02946b')throw Error('R6 exact base mismatch');
let s=b.toString('utf8');const changes=[];
function patch(a,z,label){if(s.split(a).length!==2)throw Error('anchor '+label+' count '+(s.split(a).length-1));s=s.replace(a,()=>z);changes.push(label)}
patch('const d=$("gpsRecorderDialog"),opts=gpsRecorderPanelOpts();gisPanelAttachDrag(d,opts);gisPanelAttachResize(d,opts);gisPanelAttachBringToFront(d);','const d=$("gpsRecorderDialog"),opts=gpsRecorderPanelOpts();\n   const grip=document.createElement("div");grip.className="gis-panel-resize-handle";grip.dataset.role="gis-panel-resize";grip.dataset.handle="se";grip.setAttribute("aria-hidden","true");d.append(grip);\n   gisPanelAttachDrag(d,opts);gisPanelAttachResize(d,opts);gisPanelAttachBringToFront(d);','seed shared eight-edge resize helper');
patch('#gpsRecorderDialog .app-modal-close {position:relative;inset:auto;color:#18212b!important}','#gpsRecorderDialog .app-modal-close {position:relative;inset:auto;color:#18212b!important}\n#gpsRecorderHead button {position:relative;z-index:12}\n#gpsRecorderDialog > .gis-panel-resize-handle {--gis-grip-stroke:rgba(51,65,85,.7);--gis-grip-stroke-hi:rgba(15,23,42,.9)}\nbody:not(.gis-mode) #gpsRecorderDialog > .gis-panel-resize-handle {display:none!important}\nbody.gis-mode #gpsRecorderDialog > .gis-panel-resize-handle[data-handle="se"] {background:linear-gradient(135deg,transparent 60%,#657487 61%,#657487 67%,transparent 68%,transparent 80%,#657487 81%,#657487 87%,transparent 88%)!important}','visible resize grip and keep header controls accessible');
if(fs.existsSync(out))throw Error('R7 exists');
fs.mkdirSync(out);fs.writeFileSync(path.join(out,'gps-integration-local.html'),s,{flag:'wx'});
const tail=s.lastIndexOf('\n</script>'),init=s.lastIndexOf('document.addEventListener("DOMContentLoaded", init);',tail),starts=[...s.matchAll(/^<script(?: [^>\r\n]*)?>\r?$/gm)].map(m=>({index:m.index,end:m.index+m[0].length})),start=starts.filter(v=>v.index<init).at(-1);
if(init<0||!start||tail<=start.end)throw Error('script marker');
const js=path.join(out,'main-check.js');fs.writeFileSync(js,s.slice(start.end,tail));cp.execFileSync(process.execPath,['--check',js],{stdio:'inherit'});fs.unlinkSync(js);
const receipt={scope:'local ownership/reset/layout experiment R7; not candidate/deploy',baseSha256:sha(b),experimentSha256:sha(Buffer.from(s)),bytes:Buffer.byteLength(s),changes};
fs.writeFileSync(path.join(out,'BUILD-RECEIPT.json'),JSON.stringify(receipt,null,2));console.log(JSON.stringify(receipt));
