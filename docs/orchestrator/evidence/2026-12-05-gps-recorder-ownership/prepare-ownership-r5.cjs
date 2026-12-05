'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process');
const root=__dirname,base=path.join(root,'OWNERSHIP-R4'),out=path.join(root,'OWNERSHIP-R5'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const b=fs.readFileSync(path.join(base,'gps-integration-local.html'));
if(sha(b)!=='33da8bf55c68b279e0775d76dd0c741e9e96d577d9ea06dac1b7e533a76accc0')throw Error('R4 exact base mismatch');
let s=b.toString('utf8');const changes=[];
function patch(a,z,label){let n=s.split(a).length-1;if(!n&&a.includes('\n')){a=a.replace(/\r?\n/g,'\r\n');n=s.split(a).length-1}if(n!==1)throw Error('anchor '+label+' count '+n);s=s.replace(a,()=>z);changes.push(label)}
const edits=[
  [
    "   if(!lockHeld)return;\n   const finish=releaseLock,task=lockTask;releaseLock=null;lockHeld=false;\n   if(finish)finish();if(task)await task;lockTask=null;",
    "   if(!lockHeld)return;\n   const finish=releaseLock,task=lockTask;releaseLock=null;\n   if(finish)finish();if(task)await task;lockHeld=false;lockTask=null;",
    "await native lock release before clearing ownership"
  ],
  [
    "   refreshingPeer=true;peerDirty=false;",
    "   refreshingPeer=true;peerDirty=false;update();",
    "peer refresh disables controls"
  ],
  [
    "   finally{refreshingPeer=false}\n }\n async function settleIdleLock",
    "   finally{refreshingPeer=false;update()}\n }\n async function settleIdleLock",
    "re-enable controls after peer refresh"
  ],
  [
    "&&current?.status!==\"recording\")await unlock();",
    "&&!(current?.status===\"recording\"&&current.ownedByCaller))await unlock();",
    "release if foreign draft"
  ],
  [
    " async function act(fn,archive=false){\n   if(!ready||busy||resetting||refreshingPeer)return false;busy=true;update();\n   try{await fn();return true}catch(e){error(e,archive);return false}",
    " async function act(fn,archive=false,readOnly=false){\n   if(!ready||busy||resetting||refreshingPeer)return false;busy=true;update();\n   try{if(!readOnly)await acquireLock();await fn();return true}catch(e){if(lockHeld&&current?.status===\"recording\"&&current.ownedByCaller&&watch===null){writeFault=e;msg(\"writeError\",e?.code||e?.message)}else error(e,archive);return false}",
    "serialize every journal mutation; retain retry state if terminal transition fails"
  ],
  [
    "button(\"edit\",()=>act(()=>openEdit(r),true)),sel,button(\"export\",()=>act(()=>exportDocument(r.id,sel.value),true))",
    "button(\"edit\",()=>act(()=>openEdit(r),true,true)),sel,button(\"export\",()=>act(()=>exportDocument(r.id,sel.value),true,true))",
    "read-only editor open and export"
  ],
  [
    "async function backup(){await act(async()=>{const b=JSON.stringify(await j.archiveBackup());if(new Blob([b]).size>JSON_LIMIT)throw Error(\"BACKUP_FILE_SIZE_LIMIT\");downloadBlob(b,\"tmar-gps-archive-\"+new Date().toISOString().slice(0,10)+\".json\",\"application/json\")},true)}",
    "async function backup(){await act(async()=>{const b=JSON.stringify(await j.archiveBackup());if(new Blob([b]).size>JSON_LIMIT)throw Error(\"BACKUP_FILE_SIZE_LIMIT\");downloadBlob(b,\"tmar-gps-archive-\"+new Date().toISOString().slice(0,10)+\".json\",\"application/json\")},true,true)}",
    "read-only backup permitted during foreign recording"
  ],
  [
    "on(\"gpsExport\",()=>void act(()=>exportDocument(current.id,$(\"gpsExportFormat\").value)));",
    "on(\"gpsExport\",()=>void act(()=>exportDocument(current.id,$(\"gpsExportFormat\").value),false,true));",
    "read-only draft export"
  ],
  [
    "   $(\"gpsArchiveImport\").disabled=!ready||busy||resetting;",
    "   $(\"gpsArchiveImport\").disabled=!ready||busy||resetting||refreshingPeer||!lockAvailable();",
    "disable import without lock"
  ],
  [
    " async function clearForFullReset(){\n   await assertResetAllowed();await acquireLock();resetting=true;update();\n   try{await j.clearJournalForFullReset();",
    " async function beginFullReset(){\n   await assertResetAllowed();await acquireLock();\n   resetting=true;update();\n   try{if((await j.list()).some(r=>r.status===\"recording\"))throw Error(tr(\"resetBusy\"))}catch(e){await resetAborted();throw e}\n }\n async function clearForFullReset(){\n   if(!resetting)await beginFullReset();\n   try{await j.clearJournalForFullReset();",
    "reserve exclusive journal lock before legacy reset"
  ],
  [
    " function resetAborted(){resetting=false;void unlock();update()}",
    " async function resetAborted(){await unlock();resetting=false;update();if(peerDirty)void syncPeer()}",
    "reset unlock awaited"
  ],
  [
    "try {await tmarGpsIntegration.assertResetAllowed();} catch(e){showAppFullResetDialogError(String(e.message||e));return;}",
    "try {await tmarGpsIntegration.beginFullReset();} catch(e){showAppFullResetDialogError(String(e.message||e));return;}",
    "full reset reserves lock before first destructive step"
  ],
  [
    "      showAppFullResetDialogError(msg || String(idbErr));\n      return;",
    "      await tmarGpsIntegration.resetAborted();\n      showAppFullResetDialogError(msg || String(idbErr));\n      return;",
    "release on tile reset failure"
  ],
  [
    "      tmarGpsIntegration.resetAborted();\n      showAppFullResetDialogError",
    "      await tmarGpsIntegration.resetAborted();\n      showAppFullResetDialogError",
    "release on local storage reset failure"
  ],
  [
    "  } catch (e){\n    showAppFullResetDialogError((typeof t === \"function\") ? (t(\"settings.fullReset.errGeneric\") || String(e)) : String(e));",
    "  } catch (e){\n    await tmarGpsIntegration.resetAborted();\n    showAppFullResetDialogError((typeof t === \"function\") ? (t(\"settings.fullReset.errGeneric\") || String(e)) : String(e));",
    "release on reset outer failure"
  ],
  [
    "return {boot,open,syncLanguage,renderOverlay,assertResetAllowed,clearForFullReset,resetAborted,rotationPadding:",
    "return {boot,open,syncLanguage,renderOverlay,assertResetAllowed,beginFullReset,clearForFullReset,resetAborted,rotationPadding:",
    "reset bridge"
  ],
  [
    "   window.addEventListener(\"resize\",()=>{if(d.open&&document.body.classList.contains(\"gis-mode\"))gisPanelApplyLayout(d,gpsRecorderPanelOpts());drawSoon()});",
    "    window.addEventListener(\"focus\",()=>{peerDirty=true;void syncPeer()});\n    window.addEventListener(\"resize\",()=>{if(d.open&&document.body.classList.contains(\"gis-mode\"))gisPanelApplyLayout(d,gpsRecorderPanelOpts());drawSoon()});",
    "focus refresh fallback"
  ],
  [
    "     syncLanguage()\n   }catch(e){ready=false;error(e,true);error(e)}",
    "     syncLanguage();if(!lockAvailable())msg(\"error\",\"GPS_EXCLUSIVE_LOCK_UNAVAILABLE\")\n   }catch(e){ready=false;error(e,true);error(e)}",
    "explicit missing lock capability"
  ]
];
for(const [a,z,l] of edits)patch(a,z,l);
if(fs.existsSync(out))throw Error('R5 exists');
fs.mkdirSync(out);fs.writeFileSync(path.join(out,'gps-integration-local.html'),s,{flag:'wx'});
const tail=s.lastIndexOf('\n</script>'),init=s.lastIndexOf('document.addEventListener("DOMContentLoaded", init);',tail),starts=[...s.matchAll(/^<script(?: [^>\r\n]*)?>\r?$/gm)].map(m=>({index:m.index,end:m.index+m[0].length})),start=starts.filter(v=>v.index<init).at(-1);
if(init<0||!start||tail<=start.end)throw Error('script marker');
const js=path.join(out,'main-check.js');fs.writeFileSync(js,s.slice(start.end,tail));cp.execFileSync(process.execPath,['--check',js],{stdio:'inherit'});fs.unlinkSync(js);
const receipt={scope:'local ownership/reset experiment R5; not candidate/deploy',baseSha256:sha(b),experimentSha256:sha(Buffer.from(s)),bytes:Buffer.byteLength(s),changes};
fs.writeFileSync(path.join(out,'BUILD-RECEIPT.json'),JSON.stringify(receipt,null,2));console.log(JSON.stringify(receipt));
