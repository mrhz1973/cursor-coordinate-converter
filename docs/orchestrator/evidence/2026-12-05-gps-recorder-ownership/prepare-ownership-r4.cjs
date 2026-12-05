'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process');
const root=__dirname,base=path.join(root,'NAVIGATION-R3'),out=path.join(root,'OWNERSHIP-R4'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const b=fs.readFileSync(path.join(base,'gps-integration-local.html'));
if(sha(b)!=='1ad67719f92efa7fb62ad9de6d653db0656498642ce76d0d90524a8d017b4470')throw Error('R3 exact base mismatch');
let s=b.toString('utf8');const changes=[];
function patch(a,z,label){let n=s.split(a).length-1;if(!n&&a.includes('\n')){a=a.replace(/\r?\n/g,'\r\n');n=s.split(a).length-1}if(n!==1)throw Error('anchor '+label+' count '+n);s=s.replace(a,()=>z);changes.push(label)}
const edits=[
  [
    " function syncLanguage(){\n   document.querySelectorAll(\"[data-gps-i]\")",
    " let lockHeld=false,releaseLock=null,lockTask=null,peerDirty=false,refreshingPeer=false;\n const LOCK_NAME=\"tmar-gis-gps-journal-exclusive-v1\";\n function lockAvailable(){return typeof navigator.locks?.request===\"function\"}\n async function acquireLock(){\n   if(lockHeld)return;\n   if(!lockAvailable())throw Error(\"GPS_EXCLUSIVE_LOCK_UNAVAILABLE\");\n   let settled=false;\n   await new Promise((resolve,reject)=>{\n     lockTask=navigator.locks.request(LOCK_NAME,{mode:\"exclusive\",ifAvailable:true},async lock=>{\n       if(!lock){settled=true;reject(Error(\"GPS_OTHER_TAB_ACTIVE\"));return}\n       lockHeld=true;const done=new Promise(r=>{releaseLock=r});settled=true;resolve();await done;\n     }).catch(e=>{if(!settled)reject(e)});\n   });\n }\n async function unlock(){\n   if(!lockHeld)return;\n   const finish=releaseLock,task=lockTask;releaseLock=null;lockHeld=false;\n   if(finish)finish();if(task)await task;lockTask=null;\n }\n async function syncPeer(){\n   if(!ready||resetting||busy||writing||pending.length||writeFault||lockHeld||refreshingPeer)return;\n   refreshingPeer=true;peerDirty=false;\n   try{\n     const r=await j.currentDraft();\n     if(!current&&!r){await refreshArchive();return}\n     if(!r||!current||r.id!==current.id||r.rev!==current.rev||r.status!==current.status){\n       await loadDraft();await refreshArchive();\n     }else await refreshArchive();\n   }catch(e){error(e,true)}\n   finally{refreshingPeer=false}\n }\n async function settleIdleLock(){\n   if(lockHeld&&!resetting&&!writing&&!pending.length&&!writeFault&&watch===null&&current?.status!==\"recording\")await unlock();\n }\n function syncLanguage(){\n   document.querySelectorAll(\"[data-gps-i]\")",
    "exclusive native Web Lock and peer refresh"
  ],
  [
    "$(\"gpsStart\").disabled=!ready||busy||resetting||!!writeFault||![\"idle\",\"paused\"].includes(m);",
    "$(\"gpsStart\").disabled=!ready||busy||resetting||refreshingPeer||!lockAvailable()||!!writeFault||![\"idle\",\"paused\"].includes(m);",
    "fail closed when Web Locks unavailable"
  ],
  [
    "$(\"gpsRecover\").hidden=m!==\"recording\"||own;$(\"gpsRecover\").disabled=busy;",
    "$(\"gpsRecover\").hidden=m!==\"recording\"||own;$(\"gpsRecover\").disabled=busy||refreshingPeer||!lockAvailable();",
    "recovery requires exclusive lock"
  ],
  [
    "if(!ready||busy||resetting)return false;busy=true;update();",
    "if(!ready||busy||resetting||refreshingPeer)return false;busy=true;update();",
    "serialize peer refresh and local UI"
  ],
  [
    "finally{busy=false;update();if(pauseRequest&&current?.status===\"recording\"&&current.ownedByCaller&&!writeFault){const k=pauseRequest;pauseRequest=null;void pause(k)}}",
    "finally{await settleIdleLock();busy=false;update();if(pauseRequest&&current?.status===\"recording\"&&current.ownedByCaller&&!writeFault){const k=pauseRequest;pauseRequest=null;void pause(k)}else if(peerDirty)void syncPeer()}",
    "release after committed terminal transition"
  ],
  [
    "     pauseRequest=null;const ticket=++generation;\n     if(!current){",
    "     pauseRequest=null;const ticket=++generation;\n     await acquireLock();\n     const actual=await j.currentDraft();\n     if(actual&&(actual.status===\"recording\"||actual.status===\"stopped\"||!current||actual.id!==current.id||actual.rev!==current.rev)){await loadDraft();if(actual.status===\"recording\")await unlock();throw Error(\"GPS_REFRESH_DRAFT_REQUIRED\")}\n     if(!actual&&current){await loadDraft();throw Error(\"GPS_REFRESH_DRAFT_REQUIRED\")}\n     if(!current){",
    "lock before create/start; revalidate draft"
  ],
  [
    "if(ticket!==generation||!current?.ownedByCaller||current.status!==\"recording\"||document.hidden)return;",
    "if(ticket!==generation||!lockHeld||!current?.ownedByCaller||current.status!==\"recording\"||document.hidden)return;",
    "watcher cannot write without lock"
  ],
  [
    " async function recover(){if(!current||!confirm(tr(\"recoverQuestion\")))return;await act(async()=>{current=await j.recover(current.id,current.rev,current.id);readDraft(await j.snapshot(current.id));msg(\"paused\");notify()})}",
    " async function recover(){if(!current||!confirm(tr(\"recoverQuestion\")))return;await act(async()=>{await acquireLock();try{const actual=await j.currentDraft();if(!actual||actual.id!==current.id||actual.rev!==current.rev||actual.status!==\"recording\"){await loadDraft();throw Error(\"GPS_REFRESH_DRAFT_REQUIRED\")}current=await j.recover(current.id,current.rev,current.id);readDraft(await j.snapshot(current.id));msg(\"paused\");notify()}finally{await unlock()}})}",
    "recovery cannot take over living watcher"
  ],
  [
    " async function stop(){disarm(\"stopped\");await act(async()=>{await drain();",
    " async function stop(){disarm(\"stopped\");await act(async()=>{await acquireLock();await drain();",
    "stop serialized across tabs"
  ],
  [
    " async function save(){await act(async()=>{await drain();",
    " async function save(){await act(async()=>{await acquireLock();await drain();",
    "save serialized across tabs"
  ],
  [
    "await act(async()=>{await j.discard(current.id,current.rev,current.id);",
    "await act(async()=>{await acquireLock();await j.discard(current.id,current.rev,current.id);",
    "discard serialized across tabs"
  ],
  [
    "   if(busy||watch!==null||writing||pending.length||(await j.list()).some(r=>r.status===\"recording\"))throw Error(tr(\"resetBusy\"))",
    "   if(busy||watch!==null||writing||pending.length||writeFault||(await j.list()).some(r=>r.status===\"recording\"))throw Error(tr(\"resetBusy\"));if(!lockAvailable())throw Error(\"GPS_EXCLUSIVE_LOCK_UNAVAILABLE\")",
    "reset precheck"
  ],
  [
    "   await assertResetAllowed();resetting=true;update();\n   try{await j.clearJournalForFullReset();",
    "   await assertResetAllowed();await acquireLock();resetting=true;update();\n   try{await j.clearJournalForFullReset();",
    "reset acquires same ownership lock"
  ],
  [
    "catch(e){resetting=false;update();throw e}\n }\n function resetAborted(){resetting=false;update()}",
    "catch(e){resetting=false;await unlock();update();throw e}\n }\n function resetAborted(){resetting=false;void unlock();update()}",
    "reset failure releases lock"
  ],
  [
    "channel.onmessage=async e=>{if(e.data?.kind!==\"changed\"||resetting)return;try{if(current?.status===\"recording\"&&current.ownedByCaller){const r=await j.read(current.id);if(!r||!r.ownedByCaller||r.status!==\"recording\"){disarm(\"foreign\");current=r;writeFault=pending.length?Error(\"OWNERSHIP_LOST\"):null;msg(\"foreign\")}}await refreshArchive()}catch(e){error(e,true)}}",
    "channel.onmessage=e=>{if(e.data?.kind!==\"changed\"||resetting)return;peerDirty=true;void syncPeer()}",
    "do not replace active writer revision from broadcast"
  ],
  [
    "   setInterval(()=>{if(d.open||watch!==null){",
    "   setInterval(()=>{if(peerDirty)void syncPeer();if(d.open||watch!==null){",
    "deferred peer refresh"
  ]
];
for(const [a,z,l] of edits)patch(a,z,l);
if(fs.existsSync(out))throw Error('R4 exists');
fs.mkdirSync(out);fs.writeFileSync(path.join(out,'gps-integration-local.html'),s,{flag:'wx'});
const tail=s.lastIndexOf('\n</script>'),init=s.lastIndexOf('document.addEventListener("DOMContentLoaded", init);',tail),starts=[...s.matchAll(/^<script(?: [^>\r\n]*)?>\r?$/gm)].map(m=>({index:m.index,end:m.index+m[0].length})),start=starts.filter(v=>v.index<init).at(-1);
if(init<0||!start||tail<=start.end)throw Error('script marker');
const js=path.join(out,'main-check.js');fs.writeFileSync(js,s.slice(start.end,tail));cp.execFileSync(process.execPath,['--check',js],{stdio:'inherit'});fs.unlinkSync(js);
const receipt={scope:'local ownership experiment R4; not candidate/deploy',baseSha256:sha(b),experimentSha256:sha(Buffer.from(s)),bytes:Buffer.byteLength(s),changes};
fs.writeFileSync(path.join(out,'BUILD-RECEIPT.json'),JSON.stringify(receipt,null,2));console.log(JSON.stringify(receipt));
