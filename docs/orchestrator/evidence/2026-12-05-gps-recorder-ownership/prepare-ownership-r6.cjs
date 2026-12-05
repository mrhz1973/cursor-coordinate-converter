'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process');
const root=__dirname,base=path.join(root,'OWNERSHIP-R5'),out=path.join(root,'OWNERSHIP-R6'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const b=fs.readFileSync(path.join(base,'gps-integration-local.html'));
if(sha(b)!=='70a6f563e6624f65220b86ccfcd06ec3216ce939b14cad378d5c946d4252da47')throw Error('R5 exact base mismatch');
let s=b.toString('utf8');const changes=[];
function patch(a,z,label){let n=s.split(a).length-1;if(!n&&a.includes('\n')){a=a.replace(/\r?\n/g,'\r\n');n=s.split(a).length-1}if(n!==1)throw Error('anchor '+label+' count '+n);s=s.replace(a,()=>z);changes.push(label)}
const patches=[
  [
    "async function assertResetAllowed(){\n   if(!ready)throw Error(\"GPS_JOURNAL_UNAVAILABLE\");\n   if(busy||watch!==null||writing||pending.length||writeFault||(await j.list()).some(r=>r.status===\"recording\"))throw Error(tr(\"resetBusy\"));if(!lockAvailable())throw Error(\"GPS_EXCLUSIVE_LOCK_UNAVAILABLE\")\n }",
    "async function assertResetAllowed(){\n   if(!ready)throw Error(\"GPS_JOURNAL_UNAVAILABLE\");\n   if(!lockAvailable())throw Error(\"GPS_EXCLUSIVE_LOCK_UNAVAILABLE\");\n   if(resetting||refreshingPeer||busy||watch!==null||writing||pending.length||writeFault||(await j.list()).some(r=>r.status===\"recording\"))throw Error(tr(\"resetBusy\"))\n }",
    "guard simultaneous local reset"
  ],
  [
    "async function beginFullReset(){\n   await assertResetAllowed();await acquireLock();\n   resetting=true;update();\n   try{if((await j.list()).some(r=>r.status===\"recording\"))throw Error(tr(\"resetBusy\"))}catch(e){await resetAborted();throw e}\n }",
    "async function beginFullReset(){\n   if(!ready)throw Error(\"GPS_JOURNAL_UNAVAILABLE\");\n   if(!lockAvailable())throw Error(\"GPS_EXCLUSIVE_LOCK_UNAVAILABLE\");\n   if(resetting||refreshingPeer||busy||watch!==null||writing||pending.length||writeFault)throw Error(tr(\"resetBusy\"));\n   resetting=true;update();\n   try{await acquireLock();if((await j.list()).some(r=>r.status===\"recording\"))throw Error(tr(\"resetBusy\"))}catch(e){await resetAborted();throw e}\n }",
    "reserve local reset synchronously before first await"
  ],
  [
    "async function loadDraft(){const r=await j.currentDraft();current=r;if(r){readDraft(await j.snapshot(r.id));applyConfig(r.config);msg(r.status===\"recording\"?\"foreign\":r.status===\"stopped\"?\"stopped\":\"paused\")}else readDraft(null);update()}",
    "async function loadDraft(){const prior=current,r=await j.currentDraft();current=r;if(r){readDraft(await j.snapshot(r.id));applyConfig(r.config);msg(r.status===\"recording\"?\"foreign\":r.status===\"stopped\"?\"stopped\":\"paused\")}else{readDraft(null);if(prior){applyConfig(await j.readPreferences()||defaultConfig());msg(\"initial\")}}update()}",
    "clear stale peer draft status"
  ]
];
for(const [a,z,l] of patches)patch(a,z,l);
if(fs.existsSync(out))throw Error('R6 exists');
fs.mkdirSync(out);fs.writeFileSync(path.join(out,'gps-integration-local.html'),s,{flag:'wx'});
const tail=s.lastIndexOf('\n</script>'),init=s.lastIndexOf('document.addEventListener("DOMContentLoaded", init);',tail),starts=[...s.matchAll(/^<script(?: [^>\r\n]*)?>\r?$/gm)].map(m=>({index:m.index,end:m.index+m[0].length})),start=starts.filter(v=>v.index<init).at(-1);
if(init<0||!start||tail<=start.end)throw Error('script marker');
const js=path.join(out,'main-check.js');fs.writeFileSync(js,s.slice(start.end,tail));cp.execFileSync(process.execPath,['--check',js],{stdio:'inherit'});fs.unlinkSync(js);
const receipt={scope:'local ownership/reset experiment R6; not candidate/deploy',baseSha256:sha(b),experimentSha256:sha(Buffer.from(s)),bytes:Buffer.byteLength(s),changes};
fs.writeFileSync(path.join(out,'BUILD-RECEIPT.json'),JSON.stringify(receipt,null,2));console.log(JSON.stringify(receipt));
