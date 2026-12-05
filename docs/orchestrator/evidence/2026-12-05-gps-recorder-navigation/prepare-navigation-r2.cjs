'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process');
const root=__dirname,out=path.join(root,'NAVIGATION-R2');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const b=fs.readFileSync(path.join(root,'gps-integration-local.html'));
if(sha(b)!=='83e6105dcd67036b4256ee0e655c949fa5a9bcb917c9d4fdb95fa134393b7ef7')throw Error('base experiment mismatch');
const nav=fs.readFileSync(path.join(root,'gps-navigation-rotation.js'),'utf8').replace(/^\uFEFF/,'');
const changes=[];let s=b.toString('utf8');
function patch(a,z,label){
 // Retain source line ending convention for exact anchors.
 let c=s.split(a).length-1;
 if(c===0&&a.includes('\n')){a=a.replace(/\r?\n/g,'\r\n');c=s.split(a).length-1;}
 if(c!==1)throw Error('anchor '+label+' count '+c);
 s=s.replace(a,()=>z);changes.push(label);
}
patch('function gpsRecorderPanelOpts(){',nav+'\nfunction gpsRecorderPanelOpts(){','navigation module');
const patches=[
  [
    "dpcup[i] = x * dpcup[i2] - z * dpcup[i2] - k * dpcup[i1];",
    "dpcup[i] = x * dpcup[i2] - z * pcup[i2] - k * dpcup[i1];",
    "WMM derivative qualified"
  ],
  [
    " const words={\n",
    " const words={\n   navOrientation:[\"Orientamento mappa\",\"Map orientation\",\"Orientation carte\"],\n   navNorth:[\"Nord in alto\",\"North up\",\"Nord en haut\"],\n   navCourse:[\"Direzione GPS in alto\",\"GPS course up\",\"Cap GPS en haut\"],\n   navCompass:[\"Bussola corretta (WMM)\",\"Corrected compass (WMM)\",\"Boussole corrigée (WMM)\"],\n   navReadOnly:[\"Navigazione: sola consultazione\",\"Navigation: view only\",\"Navigation : consultation\"],\n   navReturnNorth:[\"Nord ↑ / Modifica\",\"North ↑ / Edit\",\"Nord ↑ / Modifier\"],\n   navOfflineRequired:[\"Vista orientata: attiva offline forzato\",\"Rotated view: forced offline required\",\"Vue orientée : hors ligne forcé requis\"],\n   navStartRequired:[\"Avvia la registrazione per orientare\",\"Start recording to orient\",\"Démarrer l'enregistrement\"],\n   navToolBusy:[\"Disattiva gli strumenti di modifica\",\"Exit active map tools\",\"Quitter les outils actifs\"],\n   navUnavailable:[\"Orientamento non disponibile nel browser\",\"Map orientation unavailable\",\"Orientation indisponible\"],\n   navWaitingCourse:[\"Nord in alto: direzione GPS non valida o velocità bassa\",\"North up: missing course or low speed\",\"Nord en haut : cap absent ou vitesse faible\"],\n   navCompassUnavailable:[\"Nord in alto: bussola magnetica non disponibile\",\"North up: magnetic compass unavailable\",\"Nord en haut : boussole indisponible\"],\n   navCompassAccuracy:[\"Nord in alto: precisione bussola non qualificata\",\"North up: compass accuracy unqualified\",\"Nord en haut : précision non qualifiée\"],\n   navNeedAltitude:[\"Nord in alto: quota GPS/posizione necessarie\",\"North up: GPS altitude/position needed\",\"Nord en haut : position/altitude requises\"],\n   navWmmDate:[\"Nord in alto: data fuori validità WMM\",\"North up: WMM date outside validity\",\"Nord en haut : WMM hors validité\"],\n   navWmmWeak:[\"Nord in alto: campo magnetico debole\",\"North up: weak magnetic field\",\"Nord en haut : champ magnétique faible\"],\n   navWmmUnavailable:[\"Nord in alto: modello WMM non disponibile\",\"North up: WMM unavailable\",\"Nord en haut : WMM indisponible\"],\n   navCourseActive:[\"Direzione di marcia in alto (N vero)\",\"Course up (true north)\",\"Cap en haut (nord vrai)\"],\n   navCompassActive:[\"Bussola convertita a nord vero (WMM)\",\"Compass corrected to true north (WMM)\",\"Boussole corrigée vers nord vrai (WMM)\"],\n   navLoading:[\"Preparazione copertura offline\",\"Preparing offline coverage\",\"Préparation couverture hors ligne\"],\n",
    "orientation translations"
  ],
  [
    " function syncLanguage(){\n   document.querySelectorAll(\"[data-gps-i]\")",
    " const nav=createGpsNavigationRotation(window,{\n   translate:tr,offline:()=>state.forceOffline===true,\n   recording:()=>watch!==null&&current?.ownedByCaller===true&&current.status===\"recording\",\n   fix:()=>fresh(),compass:()=>sensors.readCompass(),model:date=>wmmGetModel(date),\n   toolBusy:()=>!!(mapToolActiveId()||state.mapMeasureMode||state.mapPickMode||state.waypointPickMode||state.polygonDrawMode||state.track?.pickMode||state._bboxSelecting||state.rangeRingsPickCenterMode||state.rangeRingsPickAndCreateMode||state._rrEditingMoveCenterMode||state.astroPickCenterMode||state.convertSourcePickMode||state._polyEdit?.moveMode||state._polyEdit?.dragIdx!=null||state._routing?.pickMode||state._cartoUi?.areaPickActive||(typeof boxZoomIsActive===\"function\"&&boxZoomIsActive())),\n   render:()=>refreshTileMapForTrackUi()\n });\n function syncLanguage(){\n   document.querySelectorAll(\"[data-gps-i]\")",
    "navigation instance"
  ],
  [
    "   update();renderList();\n }\n function msg",
    "   update();renderList();nav.refresh();\n }\n function msg",
    "language refresh"
  ],
  [
    " function disarm(reason){generation++;",
    " function disarm(reason){nav.north();generation++;",
    "disarm returns north"
  ],
  [
    "   $(\"gpsFollow\").disabled=!state.forceOffline;if(!state.forceOffline)$(\"gpsFollow\").checked=false;",
    "   $(\"gpsFollow\").disabled=!state.forceOffline;if(!state.forceOffline)$(\"gpsFollow\").checked=false;\n   $(\"gpsOrientation\").disabled=!state.forceOffline||!rec;",
    "orientation control gate"
  ],
  [
    "   const dpr=Math.min(2,devicePixelRatio||1);c.width=Math.round(W*dpr);c.height=Math.round(H*dpr);\n   const ctx=c.getContext(\"2d\");if(!ctx)return;ctx.scale(dpr,dpr);",
    "   const pad=tileMap.dataset.gpsNavOverscan===\"1\"?gpsNavOverscan(W,H):{x:0,y:0},cw=W+2*pad.x,ch=H+2*pad.y;\n   const dpr=Math.min(2,devicePixelRatio||1,Math.sqrt(8000000/(cw*ch)));\n   c.style.left=(-pad.x)+\"px\";c.style.top=(-pad.y)+\"px\";c.style.right=\"auto\";c.style.bottom=\"auto\";c.style.width=cw+\"px\";c.style.height=ch+\"px\";\n   c.width=Math.max(1,Math.round(cw*dpr));c.height=Math.max(1,Math.round(ch*dpr));\n   const ctx=c.getContext(\"2d\");if(!ctx)return;ctx.scale(dpr,dpr);ctx.translate(pad.x,pad.y);",
    "overlay diagonal coverage"
  ],
  [
    "c.dataset.activePoints=String(current?.pointCount||0);\n }",
    "c.dataset.activePoints=String(current?.pointCount||0);\n   nav.apply(tileMap,c);\n }",
    "rotate synchronized canvas/raster"
  ],
  [
    "   on(\"gpsCompassEnable\",()=>{void sensors.enableCompassFromGesture().then(()=>update())});",
    "   $(\"gpsOrientation\").addEventListener(\"change\",e=>nav.choose(e.target.value));\n   on(\"gpsCompassEnable\",()=>{void sensors.enableCompassFromGesture().then(()=>{update();nav.refresh()})});",
    "orientation event binding"
  ],
  [
    "update();if(watch!==null)drawSoon()}},1000)",
    "update();nav.refresh();if(watch!==null)drawSoon()}},1000)",
    "freshness checks"
  ],
  [
    " return {boot,open,syncLanguage,renderOverlay,assertResetAllowed,clearForFullReset,resetAborted};",
    " return {boot,open,syncLanguage,renderOverlay,assertResetAllowed,clearForFullReset,resetAborted,rotationPadding:(w,h)=>nav.padding(w,h),inverseNavigationDelta:(map,x,y)=>nav.inverseDelta(map,x,y),navigationPolicyChanged:()=>nav.refresh()};",
    "navigation bridge"
  ],
  [
    "   <div class=\"gps-note\" data-gps-i=\"orientationNote\">Nord in alto. Rotazione mappa e quota barometrica non qualificate.</div>",
    "   <label><span data-gps-i=\"navOrientation\">Orientamento mappa</span><select id=\"gpsOrientation\"><option value=\"north\" data-gps-i=\"navNorth\">Nord in alto</option><option value=\"course\" data-gps-i=\"navCourse\">Direzione GPS in alto</option><option value=\"compass\" data-gps-i=\"navCompass\">Bussola corretta (WMM)</option></select></label>\n   <div id=\"gpsOrientationStatus\" role=\"status\" aria-live=\"polite\" class=\"gps-note\">Nord in alto</div>\n   <div class=\"gps-note\" data-gps-i=\"orientationNote\">Solo consultazione in vista orientata. Quota barometrica non qualificata.</div>",
    "orientation selector"
  ],
  [
    "orientationNote:[\"Nord in alto. Rotazione mappa e quota barometrica non qualificate.\",\"North up. Map rotation and barometric altitude not qualified.\",\"Nord en haut. Rotation et altitude barométrique non qualifiées.\"]",
    "orientationNote:[\"Vista orientata solo consultazione; Nord in alto per modificare. Quota barometrica non qualificata.\",\"Rotated view is read-only; North up to edit. Barometric elevation not qualified.\",\"Vue orientée en consultation ; Nord en haut pour modifier. Altitude barométrique non qualifiée.\"]",
    "orientation limitation text"
  ],
  [
    "#gpsExtendedArchive #gpsArchiveRows {max-height:340px;overflow:auto}",
    "#gpsExtendedArchive #gpsArchiveRows {max-height:340px;overflow:auto}\n\n.tile-map.gps-nav-rotated > .tile-layer,.tile-map.gps-nav-rotated > canvas.gps-recording-overlay {transform-origin:50% 50%!important}\n.tile-map.gps-nav-rotated > .gps-nav-shield {position:absolute;inset:0;z-index:21;pointer-events:auto;touch-action:none;cursor:default}\n.tile-map.gps-nav-rotated .tile-readout,.tile-map.gps-nav-rotated .gis-mobile-hud-row,.tile-map.gps-nav-rotated .tile-cursor-crosshair {visibility:hidden!important}\n.gps-nav-bar {position:absolute;top:8px;left:8px;max-width:calc(100% - 16px);display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:5px 8px;background:#fff;color:#17202a;border:1px solid #82909e;border-radius:5px;font-size:12px;box-shadow:0 2px 6px #0004}\n.gps-nav-north {background:#eef2f6;color:#18212b;border:1px solid #a0acb9;padding:6px 8px;border-radius:4px;font:inherit;font-weight:600;cursor:pointer}\n.gps-nav-north:focus-visible {outline:2px solid #2555aa;outline-offset:2px}\n",
    "orientation scoped CSS"
  ],
  [
    "  const txMin = Math.floor(originX / tilePx), txMax = Math.floor((originX + W) / tilePx);\n  const tyMin = Math.floor(originY / tilePx), tyMax = Math.floor((originY + H) / tilePx);",
    "  const gpsNavPad=tmarGpsIntegration.rotationPadding(W,H);\n  const txMin = Math.floor((originX-gpsNavPad.x) / tilePx), txMax = Math.floor((originX + W+gpsNavPad.x) / tilePx);\n  const tyMin = Math.floor((originY-gpsNavPad.y) / tilePx), tyMax = Math.floor((originY + H+gpsNavPad.y) / tilePx);",
    "diagonal tile extent"
  ],
  [
    "let html = `<div class=\"tile-map ${isEnlarged ?",
    "let html = `<div data-gps-nav-overscan=\"${gpsNavPad.x||gpsNavPad.y?1:0}\" class=\"tile-map ${isEnlarged ?",
    "mark qualified coverage"
  ],
  [
    "const gridSVG = buildMgrsGridSVG(W, H, originX, originY, zoom, vLat, vLon);",
    "const gridSVG = buildMgrsGridSVG(W+2*gpsNavPad.x,H+2*gpsNavPad.y,originX-gpsNavPad.x,originY-gpsNavPad.y,zoom,vLat,vLon);",
    "grid extent"
  ],
  [
    "width=\"${W + 256}\" height=\"${H + 256}\" style=\"left:-128px;top:-128px\"",
    "width=\"${W + 256+2*gpsNavPad.x}\" height=\"${H + 256+2*gpsNavPad.y}\" style=\"left:${-128-gpsNavPad.x}px;top:${-128-gpsNavPad.y}px\"",
    "grid offset"
  ],
  [
    "  const px = clientX - rect.left - rect.width / 2 - dx;\n  const py = clientY - rect.top - rect.height / 2 - dy;",
    "  const pNav=tmarGpsIntegration.inverseNavigationDelta(tileMap,clientX-rect.left-rect.width/2-dx,clientY-rect.top-rect.height/2-dy);\n  const px=pNav.x,py=pNav.y;",
    "screen to world inverse rotation"
  ],
  [
    "    const px = lastPt.x - rect.left - rect.width / 2  - dx;\n    const py = lastPt.y - rect.top  - rect.height / 2 - dy;",
    "    const pNav=tmarGpsIntegration.inverseNavigationDelta(tileMap,lastPt.x-rect.left-rect.width/2-dx,lastPt.y-rect.top-rect.height/2-dy);\n    const px=pNav.x,py=pNav.y;",
    "cursor inverse fallback"
  ],
  [
    "  const forced = !!state.forceOffline;\n  el.classList.toggle(\"online\"",
    "  const forced = !!state.forceOffline;\n  try{tmarGpsIntegration.navigationPolicyChanged()}catch(_){}\n  el.classList.toggle(\"online\"",
    "policy change guard"
  ],
  [
    "GPS-TRACK-RECORDING-A-LOCAL\";",
    "GPS-TRACK-RECORDING-A-NAV-LOCAL\";",
    "experiment label"
  ]
];
for(const [a,z,label] of patches)patch(a,z,label);
if(fs.existsSync(out))throw Error('R2 directory already exists');
fs.mkdirSync(out);
const html=path.join(out,'gps-integration-local.html');fs.writeFileSync(html,s,{flag:'wx'});
const tail=s.lastIndexOf('\n</script>'),init=s.lastIndexOf('document.addEventListener("DOMContentLoaded", init);',tail);
if(init<0)throw Error('main end marker');
const starts=[...s.matchAll(/^<script(?: [^>\r\n]*)?>\r?$/gm)].map(m=>({index:m.index,end:m.index+m[0].length}));
const start=starts.filter(v=>v.index<init).at(-1);
if(!start||tail<=start.end)throw Error('main script extraction');
const js=path.join(out,'main-check.js');fs.writeFileSync(js,s.slice(start.end,tail));cp.execFileSync(process.execPath,['--check',js],{stdio:'inherit'});fs.unlinkSync(js);
const receipt={scope:'navigation integration experiment, not candidate/deploy',baseSha256:sha(b),experimentSha256:sha(Buffer.from(s)),bytes:Buffer.byteLength(s),navigationSha256:sha(Buffer.from(nav)),changes};
fs.writeFileSync(path.join(out,'BUILD-RECEIPT.json'),JSON.stringify(receipt,null,2));console.log(JSON.stringify(receipt));
