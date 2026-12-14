// Only the local pinned GIS document receives these numeric samples. No storage, RPC or network.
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
  let points = [], pin = null, live = false, course = null, follow = true;
  let moved = false, drag = null, lastCamera = 0, pendingCenter = true, frame = 0;
  let canvas, signature = "", revision = 0, painted = null;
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
      stack.append(document.createElement("div"), document.createElement("div"));
      map.appendChild(stack);
    }
    const [coord,warning] = stack.children;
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
    const tip=missing ? (state.forceOffline ? "Mappa assente a questo zoom · Offline" : "Cartografia non disponibile") : "";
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
  window.tmarDisplay = Object.freeze({
    frame(payload) {
      if (!ready() || document.hidden) return null;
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
      if (!payload.more) camera(pin || points.at(-1));
      draw();
      return {n:points.length, follow, offline:!!state.forceOffline, painted:!!painted};
    },
    status() {
      const {count,segments,visible,live,arrow} = painted || {};
      return {count,segments,visible,live,arrow,follow,layer:!!canvas?.isConnected,offline:state.forceOffline};
    }
  });
})();
