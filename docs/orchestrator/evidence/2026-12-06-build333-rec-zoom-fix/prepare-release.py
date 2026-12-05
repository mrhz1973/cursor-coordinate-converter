from pathlib import Path
import hashlib
p=Path(__file__).parent
src=(p/'build333.html').read_bytes()
assert hashlib.sha256(src).hexdigest()=='9d591a5cfbdb2531dc0d7cf1d2b68729193e2b4819947e93f03baebd8899048d'
s=src.decode()
def replace(a,b):
 global s
 assert s.count(a)==1,(a[:160],s.count(a))
 s=s.replace(a,b,1)
replace('.tile-map .tile-layer{\n  position:absolute; inset:0; will-change:transform;\n}', '.tile-map .tile-layer{\n  position:absolute; inset:0; will-change:transform;\n}\n'+(p/'zoom-continuity.css').read_text())
replace('function revokeMapBlobUrls(root){\n  if (!root) return;', (p/'zoom-continuity.js').read_text()+'\nfunction revokeMapBlobUrls(root, preserveZoomRaster=false){\n  if (!root) return;\n  if(!preserveZoomRaster)gisZoomRasterDispose(root);')
replace('''  disposeGisPanTileContinuity(root, true);
  if (root._tileLoadMonitorCancel) root._tileLoadMonitorCancel();
  revokeMapBlobUrls(root);''','''  // Capture the old decoded raster before the pan plane and blob URLs are released.
  const zoomRasterCarry=gisZoomRasterCapture(root,zoom);
  disposeGisPanTileContinuity(root, true);
  if (root._tileLoadMonitorCancel) root._tileLoadMonitorCancel();
  revokeMapBlobUrls(root,true);''')
replace('''  ensureGisPanTileContinuity(root, {layerId:mapLayerId,zoom,generation:__mapTileGen,originX,originY,width:W,height:H});
  void hydrateMapTiles''','''  ensureGisPanTileContinuity(root, {layerId:mapLayerId,zoom,generation:__mapTileGen,originX,originY,width:W,height:H});
  gisZoomRasterPresent(root,{layerId:mapLayerId,zoom,generation:__mapTileGen,originX,originY,width:W,height:H},zoomRasterCarry);
  void hydrateMapTiles''')
out=p/'build333-release.html'
assert not out.exists()
assert s.count('const APP_BUILD_DETAIL = "Pannello REC adattivo, qualità posizione e comandi espliciti.";')==1
s=s.replace('const APP_BUILD_DETAIL = "Pannello REC adattivo, qualità posizione e comandi espliciti.";','const APP_BUILD_DETAIL = "Pannello REC adattivo e continuità raster durante lo zoom.";')
out.write_bytes(s.encode())
print('ZOOM_EXPERIMENT_SHA256='+hashlib.sha256(out.read_bytes()).hexdigest())
print('BYTES='+str(out.stat().st_size))
