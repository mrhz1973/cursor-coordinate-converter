from pathlib import Path
import hashlib,re,sys
d=Path(__file__).parent
base=d.parent/'qa/build332.html'
raw=base.read_bytes()
assert hashlib.sha256(raw).hexdigest()=='150753ccfa2f4cf19268a5ffc5208feedca52825b713e0c9f568b2f046b64938'
s=raw.decode('utf-8')
changes=[]
def rep(a,b,label=None):
 global s
 n=s.count(a)
 assert n==1,(label or a[:100],n)
 s=s.replace(a,b,1)
 changes.append(label or a[:60])
def subpart(start,end,transform,label):
 global s
 i=s.index(start)
 j=s.index(end,i)+len(end)
 old=s[i:j];new=transform(old)
 assert old!=new,label
 s=s[:i]+new+s[j:]
 changes.append(label)
rep('.tile-map.gps-nav-rotated > .tile-layer,.tile-map.gps-nav-rotated > canvas.gps-recording-overlay', (d/'panel.css').read_text()+'\n.tile-map.gps-nav-rotated > .tile-layer,.tile-map.gps-nav-rotated > canvas.gps-recording-overlay','scoped CSS')
# Markup: stable child nodes prevent restarting the REC animation on each sample.
old='title="Registra traccia GPS" aria-label="Registra traccia GPS" aria-pressed="false">REC</button>'
new='title="Registra traccia GPS" aria-label="Registra traccia GPS" aria-pressed="false"><span id="gpsRecMark" aria-hidden="true">●</span><span>REC</span><span id="gpsRecQuality" data-quality="idle" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 20h18M6 16v-3m6 3V9m6 7V4"/><path class="gps-fix-slash" d="M3 3l18 18"/></svg></span></button>'
rep(old,new,'REC markup')
def panel_markup(h):
 head=h.index('  <button type="button" id="gpsRecorderConfigBtn"')
 end=h.index('\n </div>',head)
 h=h[:head]+'''  <div class="gps-head-controls" data-no-drag>
   <button type="button" id="gpsRecorderConfigBtn" class="gps-head-control" data-gps-aria="settings" aria-expanded="false" aria-controls="gpsRecorderSettings"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4M5 5l3 3m8 8 3 3M5 19l3-3m8-8 3-3"/></svg></button>
   <button type="button" id="gpsRecorderScaleDown" class="gps-head-control" data-gps-aria="scaleDown">−</button>
   <button type="button" id="gpsRecorderScaleUp" class="gps-head-control" data-gps-aria="scaleUp">+</button>
   <button type="button" id="gpsRecorderMinBtn" class="gps-head-control" data-gps-aria="minimize"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 9 7 7 7-7"/></svg></button>
  </div>'''+h[end:]
 # Parse only known, uniquely anchored markup sections.
 stats0=h.index('  <div id="gpsRecorderStats">')
 stats1=h.index('  <div class="gps-row">',stats0)
 stats=h[stats0:stats1]
 act0=stats1; act1=h.index('  <div class="gps-row">',act0+5)
 actions=h[act0:act1]
 others0=act1
 set0=h.index('  <details id="gpsRecorderSettings" hidden>',others0)
 set1=h.index('  </details>',set0)+len('  </details>')
 others=h[others0:set0]
 settings=h[set0:set1].replace('<details id="gpsRecorderSettings" hidden>','<section id="gpsRecorderSettings" hidden aria-labelledby="gpsSettingsTitle">',1).replace('<summary data-gps-i="settings">Impostazioni</summary>','<h3 id="gpsSettingsTitle" data-gps-i="settings">Impostazioni</h3>',1).replace('</details>','</section>',1)
 ori0=settings.index('   <label><span data-gps-i="navOrientation">')
 ori1=settings.index('   <button type="button" id="gpsSavePrefs"',ori0)
 settings=settings[:ori0]+settings[ori1:]
 selector='<select id="gpsExportFormat" data-gps-aria="format"><option value="gpx">GPX</option><option value="json">JSON TMAR</option><option value="csv">CSV</option><option value="geojson">GeoJSON</option></select>'
 assert others.count(selector)==1
 others=others.replace('   '+selector+'\n','')
 others=others.replace('id="gpsExport" data-gps-i="export"','id="gpsExport" data-gps-i="export" aria-controls="gpsExportChooser" aria-expanded="false"')
 orientation='''  <div id="gpsRecorderOrientationRow"><label for="gpsOrientation" data-gps-i="navOrientation">Orientamento mappa</label><select id="gpsOrientation"><option value="north" data-gps-i="navNorth">Nord in alto</option><option value="direction" data-gps-i="navDirection">Direzione in alto</option></select></div>
  <div id="gpsOrientationStatus" role="status" aria-live="polite" class="gps-note">Nord in alto</div>
  <div class="gps-note" data-gps-i="orientationNote">Solo consultazione in vista orientata. Quota barometrica non qualificata.</div>
'''
 chooser='''  <section id="gpsExportChooser" hidden aria-labelledby="gpsExportTitle">
   <h3 id="gpsExportTitle" data-gps-i="format">Formato</h3>
   '''+selector+'''
   <div class="gps-row"><button type="button" id="gpsExportConfirm" data-gps-i="export">Esporta</button><button type="button" id="gpsExportCancel" data-gps-i="cancel">Annulla</button></div>
  </section>
'''
 quality='  <output id="gpsFixQuality" data-quality="idle" aria-live="off">Posizione inattiva</output>\n'
 return h[:stats0]+quality+actions+settings+'\n  <div id="gpsRecorderMain">\n'+stats+others+orientation+chooser+'  </div>'+h[set1:]
subpart('<dialog id="gpsRecorderDialog"','</dialog>',panel_markup,'panel markup')
# Keep the original marker until verification; change it on final assembly.
exec((d/'controller.py').read_text(),globals())
out=d/'build333.html'
assert not out.exists()
out.write_bytes(s.encode('utf-8'))
print('PATCH_ANCHORS',len(changes))
print('SHA256',hashlib.sha256(out.read_bytes()).hexdigest())
print('BYTES',out.stat().st_size)
