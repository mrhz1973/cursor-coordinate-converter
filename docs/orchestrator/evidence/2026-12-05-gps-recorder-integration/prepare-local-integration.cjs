'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process');
const d=__dirname,root=path.dirname(d),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function checked(p,expected){const b=fs.readFileSync(p);if(sha(b)!==expected)throw Error('SHA mismatch '+path.basename(p));return b.toString('utf8')}
function local(n){return fs.readFileSync(path.join(d,n),'utf8').replace(/^\uFEFF/,'')}
const base=checked(path.join(root,'TRACK-CAP-50000-20261205','base331.html'),'f9e7d3c150769f91cbaf98ad78de8d101d85e63bcb2a32a3fda0a3f404a0e84d');
let journal=checked(path.join(root,'TRACK-CAP-50000-20261205','JOURNAL-IMPORT-R2','gps-journal.js'),'71d0550f647cd6e5b60dc43ccf21fae4826d3a74cd8f3446be37d54d4b5a4c13');
const sensor=checked(path.join(root,'GPS-SENSOR-SPIKE-20261205','recorder-sensors.js'),'247f17c8f8cb8504e984c296ca9de80cc4e8638d0fb4b384ac1b8c4528b51d93');
const ext=local('journal-extension.js'),integration=local('gps-integration.js'),css=local('gps-ui.css'),dialog=local('gps-dialog.html'),archive=local('gps-archive.html');
const changes=[];
function replace(s,a,b,label,n=1){const c=s.split(a).length-1;if(c!==n)throw Error(label+' expected '+n+' anchors, found '+c);changes.push({label,count:c});return s.split(a).join(b)}
function regex(s,re,fn,label,n=1){const hits=[...s.matchAll(re)];if(hits.length!==n)throw Error(label+' expected '+n+' anchors, found '+hits.length);changes.push({label,count:hits.length});return s.replace(re,fn)}
journal=replace(journal,'  const close=()=>{if(db){db.close();db=null}};',ext+'\n  const close=()=>{if(db){db.close();db=null}};','journal extension');
journal=replace(journal,'restoreImportedTracks,replaceImportedTrack,removeImportedTrack,spatialCodec,limits:','restoreImportedTracks,replaceImportedTrack,removeImportedTrack,spatialCodec,readPreferences,writePreferences,updateSavedConfig,removeSaved,archiveBackup,restoreArchive,clearJournalForFullReset,limits:','journal methods');
const allCode=journal+'\n'+sensor+'\n'+integration;
fs.writeFileSync(path.join(d,'combined-inline.js'),allCode);
cp.execFileSync(process.execPath,['--check',path.join(d,'combined-inline.js')],{stdio:'inherit'});
let s=base;
s=replace(s,'const APP_BUILD_ID = "STORAGE-SESSION-GUARDS-A";','const APP_BUILD_ID = "GPS-TRACK-RECORDING-A-LOCAL";','local label');
s=regex(s,/^const APP_BUILD_DETAIL = "[^"\r\n]*";/gm,()=> 'const APP_BUILD_DETAIL = "Prova locale non distribuita - registratore e tracce estese.";', 'local detail');
const netRe=/<button id="netStatus"[\s\S]*?<\/button>/g;
const nets=[...s.matchAll(netRe)];if(nets.length!==1)throw Error('net button count');
const oldNet=nets[0][0];s=regex(s,netRe,()=>'<button id="btnGpsRecorder" type="button" title="Registra traccia GPS" aria-label="Registra traccia GPS" aria-pressed="false">REC</button>','header REC');
s=replace(s,'<div class="hdr-settings-menu-body">','<div class="hdr-settings-menu-body">\n<div class="hdr-settings-row">'+oldNet+'</div>','relocate network control');
s=regex(s,/<button[^>]*data-track-new-mode="ors"[^>]*>[\s\S]*?<\/button>/g,m=>m+'\n<button type="button" class="btn btn-sm track-new-mode-item" role="menuitem" data-track-new-mode="gps-recorder" data-gps-i="recMenu">Registra traccia GPS</button>','track menu');
s=regex(s,/function trackNewModeChoose\(mode\)\{\r?\n  trackNewModeMenuClose\(\{ focusBtn: false \}\);/g,m=>m+'\n  if(mode==="gps-recorder"){tmarGpsIntegration.open();return;}','menu action');
s=replace(s,'<div id="savedTracksMount" class="saved-tracks-wrap" aria-live="polite"></div>','<div id="savedTracksMount" class="saved-tracks-wrap" aria-live="polite"></div>\n'+archive,'extended archive markup');
s=replace(s,'byId("savedTracksMount","trackArchiveRows");','byId("savedTracksMount","trackArchiveRows");\n    byId("gpsExtendedArchive","trackArchiveRows");','desktop archive layout');
s=replace(s,'function renderSavedTracksOverlays(tileMap, markerLat, markerLon, zoom){','function renderSavedTracksOverlays(tileMap, markerLat, markerLon, zoom){\n  try {tmarGpsIntegration.renderOverlay(tileMap);} catch(e){console.error("GPS_OVERLAY",e?.message||"ERROR");}','redraw hook');
s=replace(s,'const UI_PANEL_KEYS = Object.freeze(["track","waypoint","convert","search","favorites","layers","history"]);','const UI_PANEL_KEYS = Object.freeze(["track","waypoint","convert","search","favorites","layers","history","gpsRecorder"]);','layout key');
s=replace(s,'    if (key === "track"    && typeof _trackPanelLayoutOpts === "function") return _trackPanelLayoutOpts();','    if (key === "gpsRecorder") return gpsRecorderPanelOpts();\n    if (key === "track"    && typeof _trackPanelLayoutOpts === "function") return _trackPanelLayoutOpts();','layout opts');
s=regex(s,/favorites: "favoritesPanel",\r?\n(\s*)layers: "layersPanel"\r?\n(\s*)\};/g,(_,a,b)=>'favorites: "favoritesPanel",\n'+a+'layers: "layersPanel",\n'+a+'gpsRecorder: "gpsRecorderDialog"\n'+b+'};','reset/restore layout maps',2);
s=replace(s,'const GIS_MAP_FLOATING_OCCLUDER_IDS = Object.freeze(["trackModal",','const GIS_MAP_FLOATING_OCCLUDER_IDS = Object.freeze(["gpsRecorderDialog","trackModal",','occluder');
s=replace(s,'const ids = ["convertModal","waypointModal","searchPanel","historyPanel","favoritesPanel","trackModal",','const ids = ["gpsRecorderDialog","convertModal","waypointModal","searchPanel","historyPanel","favoritesPanel","trackModal",','panel z order and safe-top clamp',2);
s=replace(s,'  syncI18nInRoot(document, resolved);','  syncI18nInRoot(document, resolved);\n  tmarGpsIntegration.syncLanguage();','language hook');
s=replace(s,'  setAppFullResetDialogBusy(true, "settings.fullReset.busy");','  try {await tmarGpsIntegration.assertResetAllowed();} catch(e){showAppFullResetDialogError(String(e.message||e));return;}\n  setAppFullResetDialogBusy(true, "settings.fullReset.busy");','reset precheck');
s=replace(s,'      if (typeof clearStore === "function") clearStore();','      await tmarGpsIntegration.clearForFullReset();\n      if (typeof clearStore === "function") clearStore();','reset journal');
s=replace(s,'    } catch (lsErr){\n      showAppFullResetDialogError','    } catch (lsErr){\n      tmarGpsIntegration.resetAborted();\n      showAppFullResetDialogError','reset failure');
s=regex(s,/^<\/head>\r?\n<body class="gis-boot">/gm,m=>'<style>\n'+css+'\n</style>\n'+m,'scoped CSS');
s=replace(s,'document.addEventListener("DOMContentLoaded", init);',allCode+'\n\ndocument.addEventListener("DOMContentLoaded", init);\ndocument.addEventListener("DOMContentLoaded",()=>{void tmarGpsIntegration.boot();});','inline integration');
s=regex(s,/\r?\n<\/script>\s*<\/body>\s*<\/html>\s*$/g,()=>'\n</script>\n'+dialog+'\n</body>\n</html>\n','dialog markup');
const out=path.join(d,'gps-integration-local.html');
fs.writeFileSync(out,s,{flag:'wx'});
const report={baseSha256:sha(Buffer.from(base)),experimentSha256:sha(Buffer.from(s)),bytes:Buffer.byteLength(s),inlineSourceSha256:sha(Buffer.from(allCode)),changes,scope:'local integrated experiment; no candidate build or deployment'};
fs.writeFileSync(path.join(d,'BUILD-RECEIPT.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
