'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=__dirname,raw=fs.readFileSync(path.join(root,'gps-integration-local.html')),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
assert.equal(sha(raw),'40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960');
let h=raw.toString('utf8');const ops=[];
function rep(a,b){assert.equal(h.split(a).length,2,a.slice(0,120));h=h.replace(a,()=>b);ops.push([a,b])}
rep('if (!Number.isFinite(factor) || Math.abs(factor - 1) < 0.002){','// Zoom-out preview cannot shrink the only ready raster plane.\n    if (!Number.isFinite(factor) || factor < 1 || Math.abs(factor - 1) < 0.002){');
rep('    cancel(kind, wasGesture);\n  }\n  function isRequired(s)',[
'    const wheelFallback = m.pendingCommit?.wheelFallback;',
'    cancel(kind, wasGesture && !wheelFallback);',
'    // A cache miss/timeout during a wheel zoom uses the canonical render.',
'    // Explicit cancellation never invokes this fallback.',
'    if (wheelFallback) wheelFallback();',
'  }',
'  function isRequired(s)'
].join('\n'));
rep('  m.finish = (drag, target, commit) => {','  m.finish = (drag, target, commit, wheelFallback = null) => {');
rep('    m.pendingCommit={epoch:m.epoch,commit,target};','    m.pendingCommit={epoch:m.epoch,commit,target,wheelFallback};');
rep('  let wheelPreview = null;\n  const clearWheelPreview',[
'  let wheelPreview = null;',
'  let wheelCommit = null;',
'  const cancelPendingWheelCommit = () => {',
'    const pending = wheelCommit;',
'    wheelCommit = null;',
'    if (pending && pending.manager.pendingCommit && pending.manager.activeDrag === pending.drag){',
'      pending.manager.cancel();',
'    }',
'  };',
'  const clearWheelPreview'
].join('\n'));
rep('  const cancelWheel = () => {\n    if (st.idleTimer != null)', '  const cancelWheel = () => {\n    cancelPendingWheelCommit();\n    if (st.idleTimer != null)');
rep('if (root._gisWheelPreviewActive && typeof root._gisWheelCancel === "function")\n          root._gisWheelCancel();','if ((root._gisWheelPreviewActive || wheelCommit) && typeof root._gisWheelCancel === "function")\n          root._gisWheelCancel();');
rep([
'    state.viewCenter = { lat: newLat, lon: newLon };',
'    state.mapZoom    = newZoom;',
'    saveStore();',
'    renderTileMap(anchor.lat, anchor.lon, newZoom);',
'  };',
'',
'  root.addEventListener("wheel",'
].join('\n'),[
'    const commitZoom = () => {',
'      if (!wheelSceneCurrent(scene)) return;',
'      state.viewCenter = { lat: newLat, lon: newLon };',
'      state.mapZoom    = newZoom;',
'      saveStore();',
'      renderTileMap(anchor.lat, anchor.lon, newZoom);',
'    };',
'    // Reuse the existing bounded, cache-only pan preparation and exact tile',
'    // handoff. Do not change the camera until the wider cached view is ready.',
'    const manager = root._gisPanTileContinuity;',
'    if (step < 0 && gisFractionalZoomAllowed() && manager && !manager.disposed &&',
'        !manager.pendingCommit && !manager.activeDrag &&',
'        scene.tileMap.dataset.gpsNavOverscan !== "1" &&',
'        manager.generation === scene.generation &&',
'        manager.width === root.clientWidth && manager.height === root.clientHeight){',
'      const drag = {};',
'      if (manager.begin(drag)){',
'        const pending = {manager,drag};',
'        wheelCommit = pending;',
'        const finish = () => {',
'          if (wheelCommit !== pending) return;',
'          wheelCommit = null;',
'          if (!wheelSceneCurrent(scene)){ releaseGisPanPreparedTiles(root); return; }',
'          commitZoom();',
'        };',
'        manager.finish(drag,{lat:newLat,lon:newLon,zoom:newZoom},finish,finish);',
'        return;',
'      }',
'    }',
'    commitZoom();',
'  };',
'',
'  root.addEventListener("wheel",'
].join('\n'));
rep('    // A stale-scene cancellation also clears lastCursor: reassign it afterwards.\n    if (st.scene && !wheelSceneCurrent(st.scene)) cancelWheel();','    // A new accepted gesture supersedes any pending cache-only wheel commit.\n    cancelPendingWheelCommit();\n    // A stale-scene cancellation also clears lastCursor: reassign it afterwards.\n    if (st.scene && !wheelSceneCurrent(st.scene)) cancelWheel();');
let reverse=h;for(const [a,b] of [...ops].reverse()){assert.equal(reverse.split(b).length,2);reverse=reverse.replace(b,()=>a)}assert.equal(reverse,raw.toString('utf8'));
const b=Buffer.from(h);fs.writeFileSync(path.join(root,'zoom-out-candidate-r2.html'),b);
fs.writeFileSync(path.join(root,'ZOOM-R2-MANIFEST.json'),JSON.stringify({base:sha(raw),candidate:sha(b),bytes:b.length,operations:ops.length,scope:'wheel-out preview guard and reuse of bounded cache-only pan commit; existing fetch/OPSEC/state unchanged outside specified hunks; diagnostic candidate, not deployed'},null,2)+'\n');
console.log('R2_SHA='+sha(b)+' OPERATIONS='+ops.length);
