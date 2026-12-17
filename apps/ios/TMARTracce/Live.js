// GPS samples stay in the pinned local document. Only satellite tile indices go to the iOS VPS client.
(() => {
  "use strict";
  const style = document.createElement("style");
  style.textContent = [
    "#btnGpsRecorder,#btnMyLocation,#btnGisMapMyLocation,#gpsStartToggle{display:none!important}",
    "#miniMap.tmar-no-anchor .tile-marker:not(.tile-marker-draft){display:none!important}",
    "#miniMap.tmar-follow .tile-readout .trp-point,#miniMap.tmar-follow .tile-readout .trp-cursor{display:none!important}",
    ".tmar-navigation{position:absolute;top:10px;left:10px;right:60px;display:grid;justify-items:start;gap:5px;z-index:8;pointer-events:none}",
    ".tmar-navigation>div{color:white;background:#081829ee;border-radius:8px;padding:6px 9px;font:600 12px/1.3 system-ui;font-variant-numeric:tabular-nums}",
    ".tmar-navigation>div+div{color:#ffdc9a}.tmar-navigation>div:empty{display:none}",
    "canvas.tmar-route{position:absolute;inset:0;pointer-events:none;z-index:6}"
  ].join("\n");
  document.head.appendChild(style);
  const root = document.getElementById("miniMap");
  // Use the two actual desktop styles from the verified GIS document, including
  // their captions and active states. Only the viewport and touch layout differ.
  for (const id of ["gis-desktop-tools-285","gis-desktop-toolbar-dual-290"]) {
    const source=document.getElementById(id).sheet.cssRules;
    const desktop=Array.from(source).find(r=>r.media && !r.conditionText.includes("max-"));
    const copy=document.createElement("style");
    copy.textContent=Array.from(desktop.cssRules,r=>r.cssText).join("\n");
    document.head.appendChild(copy);
  }
  const touch=document.createElement("style");
  touch.textContent=`
    #gisMobileFullscreenBtn,#gisMobileFullscreenExit {display:none!important;}
    body.gis-mode #gisMapMount > .tmar-full-toggle {
      position:absolute;top:6px;left:calc(9px + var(--tmar-left,0px));z-index:65;
      display:grid;place-items:center;width:44px;height:44px;box-sizing:border-box;
      touch-action:manipulation;cursor:pointer;padding:0;margin:0;
      background:#081829f2;color:#58e4cd;border:1px solid #5de1cf99;
      border-radius:12px;box-shadow:0 2px 6px #0004;
    }
    .tmar-full-toggle svg {width:23px;height:23px;pointer-events:none;}
    .tmar-full-toggle:focus-visible {outline:3px solid #fbbf24;outline-offset:1px;}
    body.gis-mode #gisMapMount > .tmar-full-toggle:active {background:#13555c;}
    html body.gis-mode .tmar-navigation {left:calc(60px + var(--tmar-left,0px));}
    html.tmar-full body.gis-mode .tmar-navigation {right:calc(8px + var(--tmar-right,0px));}
    html.tmar-full body.gis-mode > header,
    html.tmar-full body.gis-mode #gisMapMount > .tmar-rail-toggle,
    html.tmar-full body.gis-mode #gisMapMount #miniMap .tile-map .tile-ctrls,
    html.tmar-full body.gis-mode #gisMapMount #miniMap .tile-map .tile-readout {display:none!important;}
    html.tmar-full body.gis-mode {--gis-mobile-header-est:0px!important;}
    html.tmar-full body.gis-mode #gisMapMount {height:100dvh!important;min-height:0!important;}
    html.tmar-full body.gis-mode #gisMapMount #miniMap .gis-mobile-hud-row {
      right:auto!important;width:max-content;max-width:calc(100% - 12px);pointer-events:none;
    }
    html.tmar-full body.gis-mode #gisMapMount #miniMap .gis-mobile-hud-row :is(button,.gis-target-scale-panel) {display:none!important;}
    html.tmar-full body.gis-mode #gisMapMount #miniMap .gis-mobile-hud-row :is(.tile-bottom-left,.tile-bl-row,.tile-scale) {flex:0 0 auto;}
    /* The expanded native panel occupies the header slot, not the map. */
    html.tmar-track-open body.gis-mode > header {display:none!important;}
    html.tmar-track-open body.gis-mode {--gis-mobile-header-est:0px!important;}
    html.tmar-track-open body.gis-mode #gisMapMount {height:100dvh!important;min-height:0!important;}
    @media (orientation:portrait) {
      html:not(.tmar-track-open) body.gis-mode > header .header-inner > .brand {min-height:40px;}
      html:not(.tmar-track-open) body.gis-mode > header .header-inner > .brand h1 {max-width:calc(100vw - 210px);overflow:hidden;text-overflow:ellipsis;}
    }
    @media (orientation:landscape) and (max-height:600px) {
      html:not(.tmar-track-open) body.gis-mode > header .brand {visibility:hidden;}
      html:not(.tmar-track-open) body.gis-mode .header-inner>#appTopbar {max-width:calc(50% - 52px);}
    }
    html.tmar-side body.gis-mode > header {
      padding-left:calc(8px + var(--tmar-left))!important;
      padding-right:calc(8px + var(--tmar-right))!important;
    }
    html.tmar-side .tmar-navigation {left:calc(10px + var(--tmar-left));right:calc(78px + var(--tmar-right));}
    body.gis-mode #gisMapMount > .tmar-rail-toggle {
      position:absolute;top:calc(6px + var(--tmar-below,0px));right:17px;z-index:65;
      display:grid;place-items:center;width:44px;height:44px;box-sizing:border-box;
      touch-action:manipulation;cursor:pointer;padding:0;margin:0;
      background:#081829f2;color:#58e4cd;border:1px solid #5de1cf99;
      border-radius:12px;box-shadow:0 2px 6px #0004;
    }
    .tmar-rail-toggle svg {width:24px;height:24px;pointer-events:none;}
    .tmar-rail-toggle[aria-expanded=false] svg {transform:rotate(180deg);}
    .tmar-rail-toggle:focus-visible {outline:3px solid #fbbf24;outline-offset:1px;}
    body.gis-mode #gisMapMount > .tmar-rail-toggle:active {background:#13555c;}
    body.gis-mode #gisMapMount #miniMap.tmar-rail-hidden .tile-map .tile-ctrls {display:none!important;}
    body.gis-mode #gisMapMount #miniMap.tmar-rail-hidden .gis-mobile-hud-row {right:6px;}
    body.gis-mode #gisMapMount .tile-map .tile-ctrls {
      position:absolute!important;top:calc(54px + var(--tmar-below,0px))!important;bottom:22px!important;right:5px!important;
      height:auto!important;max-height:none!important;width:68px!important;
      box-sizing:border-box;align-items:center;gap:3px;touch-action:pan-y;
      -webkit-overflow-scrolling:touch;scrollbar-width:none;
    }
    body.gis-mode #gisMapMount .tile-map .tile-ctrls .tile-layers .tlayer-btn {
      transform:none;height:44px!important;min-height:44px!important;max-height:44px!important;
    }
    body.gis-mode #gisMapMount .tile-map .tile-ctrls .tile-layers {
      padding:0;align-self:center;height:44px;min-height:44px;
    }
    body.gis-mode #gisMapMount .tile-map .tile-ctrls button {touch-action:manipulation;}
    body.gis-mode #gisMapMount .tile-map .tile-ctrls .tz-level {font-size:15px;white-space:nowrap;}
    body.gis-mode #gisMapMount .tile-map .tile-ctrls .gis-ctrl-caption,
    body.gis-mode #gisMapMount .tile-map .tile-ctrls .gis-desktop-caption {font-size:10px;}
    body.gis-mode #gisMapMount .tile-map .tile-ctrls .tgps-btn[aria-pressed=true] {background:#0f766e;color:white;}
    body.gis-mode #gisMapMount .tile-map .gis-mobile-hud-row {right:78px;}
    .tmar-navigation {right:78px;}
    .tmar-navigation>div {max-width:100%;box-sizing:border-box;overflow-wrap:anywhere;}
    .tile-ctrls::-webkit-scrollbar {display:none;}
    .tmar-waypoint-dialog {max-width:min(320px,90vw);border:1px solid #6095a8;border-radius:14px;background:#0b2033;color:white;padding:16px;}
    .tmar-waypoint-dialog form,.tmar-waypoint-dialog label {display:grid;gap:6px;}
    .tmar-waypoint-dialog form {gap:12px;}
    .tmar-waypoint-dialog input {min-height:44px;font-size:16px;width:100%;box-sizing:border-box;}
    .tmar-waypoint-dialog footer {display:flex;justify-content:flex-end;gap:8px;}
    .tmar-waypoint-dialog button {min-height:44px;}
  `;
  document.head.appendChild(touch);
  let locateRequested=false, scroll=0;
  // Keep the switch outside the tile DOM, which GPS following and zoom replace.
  const fullToggle=document.createElement("button");
  fullToggle.type="button";
  fullToggle.className="tmar-full-toggle";
  fullToggle.addEventListener("click",e=>{
    e.stopPropagation();
    window.webkit.messageHandlers.tmarPresentation.postMessage("toggle");
  });
  function present(full) {
    const active=document.documentElement.classList.contains("tmar-full");
    if (active===full && fullToggle.hasAttribute("aria-pressed")) return;
    const rail=root.querySelector(".tile-ctrls");
    if (full && !railHidden && rail && !state.mapBasemapMenuOpen) scroll=rail.scrollTop;
    if (full && state.mapBasemapMenuOpen) {
      state.mapBasemapMenuOpen=false;
      setGisBasemapMenuUi(root,false);
    }
    document.documentElement.classList.toggle("tmar-full",full);
    fullToggle.setAttribute("aria-pressed",String(full));
    fullToggle.setAttribute("aria-label",full ? "Esci da tutto schermo" : "Mappa a tutto schermo");
    const path=full ? "M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6" : "M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6";
    fullToggle.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
    if (!full && rail && !railHidden) rail.scrollTop=scroll;
    if (active!==full) requestAnimationFrame(repaint);
  }
  const railPref="tmar.ios.railHidden";
  let railHidden=false;
  try { railHidden=localStorage.getItem(railPref)==="yes"; } catch (_) {}
  const railToggle=document.createElement("button");
  railToggle.type="button";
  railToggle.className="tmar-rail-toggle";
  railToggle.setAttribute("aria-controls","tmar-map-tools");
  railToggle.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';
  function syncRail() {
    root.classList.toggle("tmar-rail-hidden",railHidden);
    railToggle.setAttribute("aria-expanded",String(!railHidden));
    railToggle.setAttribute("aria-label",railHidden ? "Mostra strumenti mappa" : "Nascondi strumenti mappa");
  }
  syncRail();
  present(false);
  railToggle.addEventListener("click",e=>{
    e.stopPropagation();
    const rail=root.querySelector(".tile-ctrls");
    if (!railHidden && rail) {
      if (!rail.classList.contains("is-basemap-menu-open")) scroll=rail.scrollTop;
      if (state.mapBasemapMenuOpen) {
        state.mapBasemapMenuOpen=false;
        setGisBasemapMenuUi(root,false);
      }
    }
    railHidden=!railHidden;
    syncRail();
    if (!railHidden && rail) rail.scrollTop=scroll;
    try { localStorage.setItem(railPref,railHidden ? "yes" : "no"); } catch (_) {}
  });

  root.addEventListener("scroll",e=>{
    if (!railHidden && !document.documentElement.classList.contains("tmar-full") && e.target.matches?.(".tile-ctrls") && !e.target.classList.contains("is-basemap-menu-open")) scroll=e.target.scrollTop;
  },true);
  root.addEventListener("click",e=>{
    const button=e.target.closest(".tile-ctrls button");
    if (!button || button.disabled) return;
    if (directLayer(button.dataset.layer) && state.forceOffline && !state.opsecStrict &&
        !savedOnly && !window.tmarTestOffline && navigator.onLine) {
      e.stopImmediatePropagation();
      if (!e.isTrusted) return;
      const id=button.dataset.layer;
      setMapLayer(id);
      if (window.confirm("Caricare questa mappa da Internet? Il fornitore riceverà le richieste dei riquadri visibili. L’autorizzazione vale per questo livello fino al cambio mappa.")) {
        directGrant=id;
        repaint();
      }
      return;
    }
    if (button.dataset.quickWaypoint) {
      e.stopImmediatePropagation();
      if (e.isTrusted) quickWaypoint(button.dataset.quickWaypoint);
      return;
    }
    if (button.dataset.nativeGps) {
      e.stopImmediatePropagation();
      if (e.isTrusted) locateRequested=true;
      return;
    }
    if (!button.dataset.zdelta || !ready() || state._cartoUi?._areaDragging) return;
    const a=anchorLatLonForTileMapRender();
    if (!a) return;
    e.stopImmediatePropagation();
    moved=true;
    mapZoomFocusClear();
    renderTileMap(a.lat,a.lon,state.mapZoom+Number(button.dataset.zdelta));
    schedule();
  },true);
  function toolbar(map) {
    const rail=map.querySelector(".tile-ctrls");
    if (!rail) return;
    if (!fullToggle.isConnected) root.closest("#gisMapMount")?.appendChild(fullToggle);
    if (!railToggle.isConnected) root.closest("#gisMapMount")?.appendChild(railToggle);
    if (!rail.dataset.ios) {
      rail.id="tmar-map-tools";
      rail.dataset.ios="1";
      const pinIcon=rail.querySelector(".twpt-btn img");
      if (pinIcon) pinIcon.outerHTML='<svg class="twpt-ico-img" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5a8.5 8.5 0 0 0-8.5 8.5C3.5 15.3 12 23 12 23s8.5-7.7 8.5-13A8.5 8.5 0 0 0 12 1.5Z" fill="#2563eb" stroke="#1e40af" stroke-width="1.3"/><circle cx="12" cy="10" r="3.4" fill="#fff"/></svg>';
      const level=rail.querySelector(".tz-level");
      if (level?.firstChild?.nodeType===Node.TEXT_NODE) level.firstChild.data="z"+Number(state.mapZoom.toFixed(2));
      const webGPS=rail.querySelector("#btnGisMapMyLocation");
      if (webGPS) {
        const native=document.createElement("button");
        native.type="button";
        native.className="tgps-btn";
        native.dataset.nativeGps="1";
        native.setAttribute("aria-label","GPS · Mostra la posizione");
        native.innerHTML='<span class="gis-desktop-gps-icon" aria-hidden="true">◎</span><span class="gis-ctrl-caption">GPS</span>';
        webGPS.replaceWith(native);
        for (const [mode,label,title] of [["here","Salva GPS","Salva waypoint sulla posizione GPS"],["rb","WP R/B","Crea waypoint con distanza e rilevamento"]]) {
          const action=document.createElement("button");
          action.type="button";
          action.className="tgps-btn";
          action.dataset.quickWaypoint=mode;
          action.setAttribute("aria-label",title);
          const caption=document.createElement("span");
          caption.className="gis-ctrl-caption";
          caption.textContent=label;
          action.appendChild(caption);
          rail.appendChild(action);
        }
      }
      if (!railHidden) rail.scrollTop=scroll;
    }
    rail.querySelector("[data-native-gps]")?.setAttribute("aria-pressed",String(live && follow));
    for (const action of rail.querySelectorAll("[data-quick-waypoint]")) {
      action.setAttribute("aria-pressed",String(pendingWaypoint?.mode===action.dataset.quickWaypoint));
    }
  }

  let points = [], pin = null, live = false, course = null, follow = true;
  let moved = false, drag = null, lastCamera = 0, pendingCenter = true, frame = 0;
  let canvas, signature = "", revision = 0, painted = null;
  let feedback="", feedbackTimer;
  let pendingWaypoint=null, waypointTimer, waypointLocateRequested=false;
  let waypointCancellation=0;
  function waypointFeedback(message) {
    feedback=message;
    clearTimeout(feedbackTimer);
    feedbackTimer=setTimeout(()=>{feedback="";schedule()},4000);
    schedule();
  }
  function waypointArchiveError() {
    ensureMapWaypointsState();
    if (!gisProfile.writable()) return "Archivio waypoint in sola lettura.";
    if (state.mapWaypoints.length >= 200) return "Archivio waypoint pieno.";
    return "";
  }
  function saveQuickWaypoint(point, name, source) {
    const archiveError=waypointArchiveError();
    if (archiveError) return archiveError;
    const previous=state.mapWaypoints.at(-1);
    if (!waypointAdd(point.lat, point.lon, name, {from:source,icon:"hq",color:"#2563eb"})) {
      return previous && Math.abs(previous.lat-point.lat)<1e-5 && Math.abs(previous.lon-point.lon)<1e-5
        ? "Il punto coincide con l’ultimo waypoint."
        : "Waypoint non aggiunto.";
    }
    const added=state.mapWaypoints.at(-1);
    try {
      const saved=JSON.parse(localStorage.getItem(STORAGE_KEY))?.mapWaypoints?.find(p=>p.id===added.id);
      if (saved && saved.lat===added.lat && saved.lon===added.lon && saved.name===added.name) return "";
    } catch (_) {}
    state.mapWaypoints=state.mapWaypoints.filter(p=>p.id!==added.id);
    renderMapWaypointsAll();
    return "Salvataggio del waypoint non riuscito.";
  }
  function quickWaypoint(mode) {
    if (pendingWaypoint?.mode===mode) {
      cancelWaypoint();
      waypointFeedback("Richiesta waypoint annullata.");
      return;
    }
    cancelWaypoint();
    const archiveError=waypointArchiveError();
    if (archiveError) {
      waypointFeedback(archiveError);
      return;
    }
    const origin=waypointOrigin(Date.now());
    if (origin) {
      completeWaypoint(mode,origin);
    } else {
      pendingWaypoint={mode,deadline:Date.now()+20000};
      waypointLocateRequested=true;
      waypointTimer=setTimeout(()=>{
        cancelWaypoint();
        waypointFeedback("Posizione GPS non disponibile. Puoi riprovare.");
      },20000);
      schedule();
    }
  }
  function cancelWaypoint() {
    waypointLocateRequested=false;
    pendingWaypoint=null;
    clearTimeout(waypointTimer);
  }
  function settleWaypoint() {
    const request=pendingWaypoint;
    if (!request) return;
    const now=Date.now();
    if (now>=request.deadline) {
      cancelWaypoint();
      waypointFeedback("Posizione GPS non disponibile. Puoi riprovare.");
      return;
    }
    const origin=waypointOrigin(now);
    if (origin && !document.querySelector("dialog[open]")) {
      cancelWaypoint();
      completeWaypoint(request.mode,origin);
    }
  }
  function waypointOrigin(now) {
    if (!live || !pin || Math.abs(now-pin[3])>15000) return null;
    return {lat:pin[0],lon:pin[1]};
  }
  function completeWaypoint(mode, origin) {
    if (mode==="here") {
      const result=saveQuickWaypoint(origin,"GPS "+new Date().toLocaleTimeString(),"ios-gps");
      waypointFeedback(result || "Waypoint GPS salvato");
      return;
    }
    if (document.querySelector(".tmar-waypoint-dialog[open]")) return;
    const dialog=document.createElement("dialog");
    dialog.className="tmar-waypoint-dialog";
    dialog.setAttribute("aria-label","Waypoint da GPS con distanza e rilevamento");
    dialog.innerHTML='<form><strong>Waypoint R/B da GPS</strong><small>Origine fissata all’apertura.</small><label>Distanza (m)<input name="distance" inputmode="decimal" required></label><label>Rilevamento vero (°)<input name="bearing" inputmode="decimal" required></label><label>Nome facoltativo<input name="label" maxlength="60"></label><small data-error role="status"></small><footer><button type="button">Annulla</button><button type="submit">Salva</button></footer></form>';
    const form=dialog.querySelector("form");
    dialog.querySelector('button[type="button"]').onclick=()=>dialog.close();
    dialog.addEventListener("close",()=>dialog.remove(),{once:true});
    form.addEventListener("submit",e=>{
      e.preventDefault();
      const value=key=>{
        const raw=form.elements.namedItem(key).value.trim();
        return /^\d+(?:[.,]\d+)?$/.test(raw) ? Number(raw.replace(",",".")) : NaN;
      };
      const distance=value("distance"), bearing=value("bearing");
      const error=dialog.querySelector("[data-error]");
      if (!(distance>0 && distance<=100000 && bearing>=0 && bearing<=360)) {
        error.textContent="Inserisci da più di 0 a 100.000 m e un rilevamento da 0° a 360°.";
        return;
      }
      const target=vincentyDirect(origin.lat,origin.lon,distance,bearing%360);
      const label=form.elements.namedItem("label").value.trim() || "R/B "+new Date().toLocaleTimeString();
      const result=saveQuickWaypoint(target,label,"ios-gps-rb");
      if (result) {error.textContent=result;return;}
      dialog.close();
      waypointFeedback("Waypoint R/B salvato");
    });
    document.body.appendChild(dialog);
    dialog.showModal();
  }
  // Auto mode is limited to the displayed satellite layer. Other GIS services
  // keep their original per-session network policy, including strict OPSEC.
  const satellite = id => id === "gsat" || id === "bsat";
  const directLayer = id => id === "osm" || id === "osmStandard" || id === "sat";
  getOfflineTileLayer("osmStandard").url=(z,x,y)=>`https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
  let directGrant=null;
  let started = false, retryAt = 0, backoff = 4;
  let savedOnly = !!window.tmarTestOffline;
  try { savedOnly ||= localStorage.getItem("tmar.ios.savedOnly") === "yes"; } catch (_) {}
  function automatic() {
    return started && satellite(state.mapLayer) && !savedOnly && !state.opsecStrict;
  }
  function available(id) {
    return id === state.mapLayer && !document.hidden && navigator.onLine &&
      (automatic() || (!savedOnly && (tileFetchAllowed(id) || directAllowed(id))));
  }
  function directAllowed(id) {
    return directLayer(id) && directGrant===id && id===state.mapLayer && !savedOnly &&
      !state.opsecStrict && !window.tmarTestOffline;
  }
  function repaint() {
    const p = anchorLatLonForTileMapRender();
    if (p && ready()) renderTileMap(p.lat,p.lon,state.mapZoom || 11);
  }
  function offlineChoice(only) {
    savedOnly = only;
    try { localStorage.setItem("tmar.ios.savedOnly", only ? "yes" : "no"); } catch (_) {}
    retryAt=0;
    backoff=4;
    repaint();
  }
  function syncMode() {
    const label=document.querySelector("#netStatus .net-label");
    const check=document.getElementById("chkForceOffline");
    if (directAllowed(state.mapLayer) && state.forceOffline) {
      if (check) check.checked=false;
      if (label && label.textContent!=="Mappa online") label.textContent="Mappa online";
    } else if (automatic() && state.forceOffline) {
      if (check) check.checked=false;
      if (label && label.textContent!=="Satellite VPS") label.textContent="Satellite VPS";
    } else if (label?.textContent==="Satellite VPS" || label?.textContent==="Mappa online") {
      syncForceOfflineCheckbox();
      label.textContent=state.forceOffline ? t("net.forced") : t(navigator.onLine ? "net.online" : "net.offline");
    }
  }
  function startMaps() {
    if (started) return;
    started=true;
    if (window.tmarTestOffline) return;
    // First upgrade: prefer Google for the stock, untouched street map.
    // Keep Bing, other chosen maps and subsequent layer choices.
    let first=true;
    try {
      first=localStorage.getItem("tmar.ios.satInit")!=="1";
      localStorage.setItem("tmar.ios.satInit","1");
    } catch (_) {}
    if (first && state.mapLayer==="osm" && !savedOnly && !state.opsecStrict) setMapLayer("gsat");
    if (satellite(state.mapLayer)) repaint();
    syncMode();
  }
  document.addEventListener("change", e=>{
    if (e.isTrusted && e.target.id==="chkForceOffline" && directLayer(state.mapLayer)) {
      directGrant=null;
      offlineChoice(e.target.checked);
      if (state.forceOffline) { e.stopImmediatePropagation(); syncForceOfflineCheckbox(); syncMode(); }
    }
    if (e.target.id==="chkForceOffline" && satellite(state.mapLayer) && !state.opsecStrict) {
      if (state.forceOffline) e.stopImmediatePropagation();
      offlineChoice(e.target.checked);
    }
  },true);
  document.addEventListener("click", e=>{
    if (e.isTrusted && e.target.closest("#netStatus") && directAllowed(state.mapLayer)) {
      directGrant=null;
      offlineChoice(true);
      if (state.forceOffline) { e.stopImmediatePropagation(); syncMode(); }
    }
    if (e.target.closest("#netStatus") && satellite(state.mapLayer) && !state.opsecStrict) {
      if (state.forceOffline && !savedOnly) {
        e.stopImmediatePropagation();
        offlineChoice(true);
      } else if (!state.forceOffline) offlineChoice(true);
    }
  },true);
  const baseSelect = setMapLayer;
  setMapLayer = function(id) {
    if (directGrant!==id) directGrant=null;
    baseSelect(id);
    if (!state.lastPoint) repaint();
    syncMode();
  };
  const activeTiles = new Map();
  async function readSatellite(key) {
    if (activeTiles.has(key)) return activeTiles.get(key);
    const task=(async ()=>{
      const data=await window.webkit.messageHandlers.tmarSatellite.postMessage(key);
      const bytes=Uint8Array.from(atob(data), ch=>ch.charCodeAt(0));
      return new Blob([bytes],{type:"image/jpeg"});
    })();
    activeTiles.set(key,task);
    try { return await task; } finally { activeTiles.delete(key); }
  }
  const originalTiles=hydrateMapTiles;
  hydrateMapTiles=async function(host,id,layer,z,lat,lon,gen,signal) {
    const direct=directAllowed(id);
    const directSavedOnly=directLayer(id) && savedOnly;
    if (host!==root || !started || (!direct && !directSavedOnly && (!satellite(id) ||
        (state.forceOffline && !automatic()) || state.opsecStrict && !tileFetchAllowed(id)))) {
      return originalTiles.apply(this,arguments);
    }
    const current=()=>root._mapTileGen===gen && state.mapLayer===id && !signal?.aborted;
    const wraps=[...root.querySelectorAll(".tile-wrap")];
    root.querySelector(".tile-map")?.classList.toggle("tile-hints-on",state.tilePackHints!==false);
    const {width,height}=root.getBoundingClientRect();
    // Prefer the centre, including while the GPS is moving.
    const dist=w=>Math.hypot(w.offsetLeft+128-width/2,w.offsetTop+128-height/2);
    wraps.sort((a,b)=>dist(a)-dist(b));
    async function load(w) {
      const img=w.querySelector("img.tile");
      if (!img || !current()) return;
      const {tkey,xw,y,z:level}=w.dataset;
      try {
        let blob=await getTileBlobByKey(tkey).catch(()=>null);
        if (!current()) return;
        const cached=!!blob;
        if (!blob) {
          if (!available(id)) throw Error("offline");
          if (direct) {
            const url=buildTileUrl(layer,+level,+xw,+y);
            const response=await fetch(url,{mode:"cors",credentials:"omit",redirect:"error",signal});
            if (!response.ok || !/^image\/(png|jpeg)(?:;|$)/i.test(response.headers.get("content-type")||"")) throw Error("tile");
            blob=await response.blob();
          } else blob=await readSatellite([id,level,xw,y].join("/"));
        }
        if (!current() || !w.isConnected || (!cached && !available(id))) return;
        const old=img.getAttribute("data-blob-url");
        if (old) URL.revokeObjectURL(old);
        const src=URL.createObjectURL(blob);
        img.setAttribute("data-blob-url",src);
        img.src=src;
        await img.decode();
        if (!current()) return;
        w.classList.remove("tile-missing","tile-pending","tile-network","tile-mission");
        w.classList.add(cached?"tile-mission":"tile-network");
        const placeholder=w.querySelector(".tile-void");
        if (placeholder) placeholder.style.display="none";
        if (!cached && !direct) void cacheTileFromDisplay(tkey,blob);
      } catch (error) {
        if (window.tmarDebugTiles) window.tmarTileError=String(error).slice(0,100);
        if (!current()) return;
        w.classList.remove("tile-pending","tile-mission","tile-network");
        w.classList.add("tile-missing");
        const placeholder=w.querySelector(".tile-void");
        if (placeholder) placeholder.style.display="flex";
      }
    }
    async function worker() {
      while (current() && wraps.length) await load(wraps.shift());
    }
    await Promise.all(Array.from({length:6},worker));
    if (!current()) return;
    schedule();
    monitorTileLoading(host,lat,lon);
  };
  function tryAgain() {
    if (!started || !(satellite(state.mapLayer) || directAllowed(state.mapLayer)) || !available(state.mapLayer) || !ready()) return;
    if (root.querySelector(".tile-missing,.tile-pending")) repaint();
  }
  window.addEventListener("online",tryAgain);
  document.addEventListener("visibilitychange",tryAgain);
  document.addEventListener("visibilitychange",()=>{
    if (document.hidden) {
      cancelWaypoint();
      document.querySelector(".tmar-waypoint-dialog[open]")?.close();
    }
  });
  function inspect() {
    follow = false;
    pendingCenter = false;
  }
  function startDrag(e) {
    if (e.target.closest("button,input,select,dialog,a,[role=button]")) return;
    drag = [e.clientX, e.clientY];
  }
  root.addEventListener("pointerdown", startDrag, true);
  root.addEventListener("pointermove", e => {
    if (drag && Math.hypot(e.clientX - drag[0], e.clientY - drag[1]) > 7) inspect();
  }, true);
  for (const end of ["pointerup","pointercancel","blur"]) {
    window.addEventListener(end, () => { drag = null; }, true);
  }
  function ready() {
    return root && root.clientWidth && root.clientHeight && document.body.classList.contains("gis-mode") &&
      !document.body.classList.contains("gis-boot") && typeof state === "object" &&
      typeof gisMapTileMathViewport === "function" && typeof renderTileMap === "function";
  }
  function camera(target) {
    if (!follow || !target || drag || root.querySelector(".tile-map.dragging") ||
        document.querySelector("dialog[open]") || document.hidden) return;
    if (!pendingCenter && (!live || performance.now() - lastCamera < 1250)) return;
    const z = moved ? state.mapZoom || 16 : Math.max(16, state.mapZoom || 11);
    const lat = Math.max(-85.05, Math.min(85.05, target[0])), lon = normalizeLon(target[1]);
    const area = gisMapUsableRect(root);
    const dest = area && !area.fallback ? gisMapOffsetVC(root, lat, lon, z, area) : {lat,lon};
    const vc = state.viewCenter;
    if (!pendingCenter && vc) {
      const dx = Math.abs(normalizeLon(dest.lon - vc.lon)) * 256 * 2 ** z / 360;
      const dy = Math.abs(latToTileY(dest.lat, z) - latToTileY(vc.lat, z)) * 256;
      if (Math.hypot(dx, dy) < Math.min(root.clientWidth,root.clientHeight) * 0.12) return;
    }
    mapZoomFocusClear();
    state.viewCenter = dest;
    const anchor = anchorLatLonForTileMapRender() || {lat,lon};
    renderTileMap(anchor.lat, anchor.lon, z);
    lastCamera = performance.now();
    pendingCenter = false;
    moved = true;
  }

  // GIS's lower readout belongs to the converted point or cursor, not the GPS.
  // Keep its underlying values untouched and expose them again on manual pan.
  function readout(marker, visible) {
    const active = !!marker && follow;
    root.classList.toggle("tmar-follow", active);
    const map = root.querySelector(".tile-map");
    if (!map) return;
    let stack = map.querySelector(".tmar-navigation");
    if (!stack) {
      stack = document.createElement("div");
      stack.className="tmar-navigation";
      const status=document.createElement("div");
      status.setAttribute("role","status");
      stack.append(document.createElement("div"), document.createElement("div"),status);
      map.appendChild(stack);
    }
    const [coord,warning,status] = stack.children;
    const message=pendingWaypoint ? "Attendo il GPS per il waypoint · Tocca di nuovo per annullare" : feedback;
    if (status.textContent!==message) status.textContent=message;
    toolbar(map);
    syncMode();
    let label = "";
    if (active) {
      let text;
      try { text = state.primary + " " + fmtPrimary(marker[0],marker[1]); }
      catch (_) { text = marker[0].toFixed(5) + ", " + marker[1].toFixed(5); }
      label=(live ? "GPS" : "Ultimo") + " · " + text;
    }
    if (label !== coord.textContent) coord.textContent = label;
    const rect=map.getBoundingClientRect();
    const px=rect.left+(visible ? painted.x : rect.width/2);
    const py=rect.top+(visible ? painted.y : rect.height/2);
    const missing=Array.from(map.querySelectorAll(".tile-wrap.tile-missing")).some(el=>{
      const b=el.getBoundingClientRect();
      return b.left<=px && px<b.right && b.top<=py && py<b.bottom;
    });
    const sat=satellite(state.mapLayer);
    const direct=directAllowed(state.mapLayer);
    const waiting=direct || sat && (automatic() || (!state.forceOffline && !savedOnly && tileFetchAllowed(state.mapLayer)));
    if (missing && waiting && navigator.onLine && !drag && !document.querySelector("dialog[open]")) {
      if (!retryAt) retryAt=Date.now()+backoff*1000;
      if (Date.now()>=retryAt) {
        retryAt=0;
        backoff=Math.min(backoff*2,60);
        requestAnimationFrame(tryAgain);
      }
    } else if (!missing && !map.querySelector(".tile-pending")) { retryAt=0; backoff=4; }
    const tip=missing && direct ? "Mappa online non disponibile · Verifica Internet" :
      missing && waiting ? "Satellite non disponibile · Verifica Tailscale e Internet" :
      missing && directLayer(state.mapLayer) && state.forceOffline && !savedOnly && !state.opsecStrict
        ? "Mappa offline · Seleziona di nuovo il livello per caricarlo online" :
      missing && state.opsecStrict ? "Mappa assente · OPSEC attivo" : missing ? (state.forceOffline ? "Mappa assente a questo zoom · Offline" : "Cartografia non disponibile") : "";
    if (warning.textContent !== tip) warning.textContent=tip;
  }

  function draw() {
    if (!ready() || document.hidden) return;
    const layer = root.querySelector(".tile-layer");
    if (!layer) return;
    const {W,H} = gisMapTileMathViewport(root);
    const z = state.mapZoom || 11, vc = state.viewCenter || state.lastPoint;
    if (!vc || !W || !H) return;
    root.classList.toggle("tmar-no-anchor", !state.lastPoint);
    const sig = [revision, W, H, z, vc.lat, vc.lon].join("/");
    if (canvas && canvas.parentNode === layer && sig === signature) {
      readout(pin || points.at(-1), painted?.visible);
      return;
    }
    if (!canvas || canvas.parentNode !== layer) {
      canvas = document.createElement("canvas");
      canvas.className = "tmar-route";
      canvas.setAttribute("aria-hidden","true");
      layer.appendChild(canvas);
    }
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.ceil(W*dpr); canvas.height = Math.ceil(H*dpr);
    canvas.style.width = W+"px"; canvas.style.height = H+"px";
    const c = canvas.getContext("2d");
    c.scale(dpr,dpr);
    const scale = 256 * 2 ** z / 360;
    const y0 = H/2 - latToTileY(Math.max(-85.05, Math.min(85.05, vc.lat)),z)*256;
    const xOf = p => W/2 + normalizeLon(p[1] - vc.lon) * scale;
    const yOf = p => y0 + latToTileY(Math.max(-85.05, Math.min(85.05, p[0])),z)*256;
    c.lineCap = "round"; c.lineJoin = "round";
    c.beginPath();
    let lastX, lastY, previous, segments = 0;
    for (let i=0; i<points.length; ++i) {
      const p=points[i], x=xOf(p), y=yOf(p);
      if (previous !== p[2] || Math.abs(x-lastX) > 180*scale) {
        c.moveTo(x,y);
        segments++;
      } else if (i+1 < points.length && points[i+1][2] === p[2] &&
                 (x-lastX)**2 + (y-lastY)**2 < 0.49) continue;
      else c.lineTo(x,y);
      previous=p[2]; lastX=x; lastY=y;
    }
    c.strokeStyle="rgba(3,25,53,.9)"; c.lineWidth=7; c.stroke();
    c.strokeStyle="#35f5c5"; c.lineWidth=4; c.stroke();
    function circle(x,y,r,fill,stroke,line) {
      c.beginPath(); c.arc(x,y,r,0,Math.PI*2);
      c.fillStyle=fill; c.fill();
      c.strokeStyle=stroke; c.lineWidth=line; c.stroke();
    }
    if (points.length) circle(xOf(points[0]),yOf(points[0]),5,"#39e58d","#093b36",2);
    const marker = pin || points.at(-1);
    let visible = false;
    if (marker) {
      const x=xOf(marker), y=yOf(marker);
      visible = x >= 0 && x <= W && y >= 0 && y <= H;
      if (live && pin) {
        const metersPerPixel = Math.max(.01,111319.49*Math.cos(pin[0]*Math.PI/180)/scale);
        const radius = pin[2]/metersPerPixel;
        if (radius > 10 && radius < W*3) circle(x,y,radius,"rgba(32,134,255,.13)","rgba(46,152,255,.55)",1.5);
      }
      c.save();
      c.translate(x,y);
      c.shadowColor="#062337"; c.shadowBlur=6;
      if (live && Number.isFinite(course)) {
        c.rotate(course*Math.PI/180);
        c.beginPath(); c.moveTo(0,-23); c.lineTo(11,11); c.lineTo(0,6); c.lineTo(-11,11);
        c.closePath(); c.strokeStyle="#fff"; c.lineWidth=5; c.stroke(); c.fillStyle="#0979fb"; c.fill();
      } else circle(0,0,9,live ? "#087cff" : "#687486","#fff",3);
      c.restore();
    }
    painted = {count:points.length,segments,visible,live,arrow:live && Number.isFinite(course),
               x:marker ? xOf(marker) : 0, y:marker ? yOf(marker) : 0};
    readout(marker, visible);
    signature = sig;
  }

  function schedule() {
    if (!frame) frame=requestAnimationFrame(()=>{frame=0;draw()});
  }
  new MutationObserver(schedule).observe(root,{childList:true,subtree:true});
  new ResizeObserver(schedule).observe(root);
  document.addEventListener("visibilitychange", schedule);
  // Side insets apply to buttons, not to the map or its coordinate system.
  function layoutEdges({left=0,right=0,endY=0}={}) {
    const html=document.documentElement;
    const mount=root.closest("#gisMapMount");
    const top=mount?.getBoundingClientRect().top || 0;
    const offset=Math.max(0,endY-top);
    for (const [key,value] of [["--tmar-left",left],["--tmar-right",right],["--tmar-below",offset]]) {
      const pixels=Math.ceil(value)+"px";
      if (html.style.getPropertyValue(key)!==pixels) html.style.setProperty(key,pixels);
    }
    html.classList.toggle("tmar-side",left>0 || right>0);
  }
  window.tmarDisplay = Object.freeze({
    frame(payload) {
      if (!ready() || document.hidden) return null;
      if (Number.isInteger(payload.waypointCancellation) && payload.waypointCancellation!==waypointCancellation) {
        waypointCancellation=payload.waypointCancellation;
        cancelWaypoint();
      }
      const fullScreen=payload.fullScreen===true;
      present(fullScreen);
      const open=!fullScreen && payload.panelOpen!==false;
      if (document.documentElement.classList.contains("tmar-track-open")!==open) {
        document.documentElement.classList.toggle("tmar-track-open",open);
        requestAnimationFrame(repaint);
      }
      layoutEdges(payload.edges);
      startMaps();
      if (!state.forceOffline && savedOnly && !window.tmarTestOffline && satellite(state.mapLayer)) offlineChoice(false);
      if (payload.reset) {
        points=[]; moved=false; pendingCenter=true; follow=true;
      }
      for (const p of payload.rows) points.push(p);
      if (payload.center) { follow=true; pendingCenter=true; }
      const p = payload.pin;
      const current = !!p && payload.live && Math.abs(Date.now()-p[3]) <= 15000;
      if (payload.reset || payload.rows.length || live !== current || pin?.[3] !== p?.[3] ||
          course !== payload.course) revision++;
      pin = p;
      live = current;
      course = payload.course;
      if (!payload.more) settleWaypoint();
      if (!payload.more) camera(pin || points.at(-1));
      draw();
      const locate=locateRequested; locateRequested=false;
      const waypointLocate=waypointLocateRequested; waypointLocateRequested=false;
      return {locate,waypointLocate,waypointPending:!!pendingWaypoint,fullScreen,n:points.length, follow, offline:state.forceOffline && !automatic() && !directAllowed(state.mapLayer), painted:!!painted};
    },
    status() {
      const {count,segments,visible,live,arrow} = painted || {};
      return {count,segments,visible,live,arrow,follow,layer:!!canvas?.isConnected,offline:state.forceOffline};
    }
  });
})();
