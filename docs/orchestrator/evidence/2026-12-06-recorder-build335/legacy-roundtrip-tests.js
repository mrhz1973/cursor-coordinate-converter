async function runIntegrationTests(){
 const tests=[],wait=async(f,ms=90000)=>{const end=Date.now()+ms;while(!await f()){if(Date.now()>end)throw Error("WAIT_TIMEOUT");await new Promise(r=>setTimeout(r,25))}};
 const eq=(a,b,m="values differ")=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(m+": "+JSON.stringify(a).slice(0,120)+" != "+JSON.stringify(b).slice(0,120))},ok=(v,m="assertion failed")=>{if(!v)throw Error(m)};
 const $=id=>document.getElementById(id),idle=()=>!$("gpsArchiveImport").disabled;
 async function test(name,fn){await fn();tests.push({name,pass:true});console.log("TEST_PASS "+name)}
 const j=createGpsJournal(window);await j.open();
 state.forceOffline=true;state.opsecStrict=true;state.geocodeEnabled=false;state.geocodeReverseAuto=false;state.geocodeBatchLoc=false;updateNetStatus();
 const fixture={type:"FeatureCollection",features:[
 {type:"Feature",properties:{name:"Legacy waypoint"},geometry:{type:"Point",coordinates:[.005,.006]}},
 {type:"Feature",properties:{name:"Legacy track"},geometry:{type:"LineString",coordinates:[[.01,.02,-5],[.0101,.0201,0],[.0102,.0202,12.25]]}},
 {type:"Feature",properties:{name:"Legacy polygon",color:"#2266aa",fillColor:"#22aa66",fillOpacity:.3,lineWidth:3,lineOpacity:.8},geometry:{type:"Polygon",coordinates:[[[.012,.022],[.013,.022],[.013,.023],[.012,.022]]]}}
 ]};
 async function legacyImport(fc,name){
  const row=await gisImportHubParseOneFile(new File([JSON.stringify(fc)],name));
  ok(!row.error&&row.payload,"parse: "+row.error);
  const h=gisImportHubEnsureState();h.files=[row];h.phase="preview";h.selection={waypoints:true,savedTracks:true,polygons:true};gisImportHubSyncSelectionToDom();
  const r=gisImportHubApplyPreview();ok(r.ok,"legacy import "+JSON.stringify(r));return r;
 }
 let original,extended;
 const legacySnapshot=()=>({saved:state.savedTracks.map(s=>savedTrackPersistShapeForVerify(s)),polys:gisSanitizeFeatureArray(state.gisPolygons,"polygon"),wp:state.mapWaypoints.map(p=>({id:p.id,lat:p.lat,lon:p.lon,name:p.name}))});
 const trackGeometry=st=>savedTrackToFeatureCollection(st).features[0].geometry.coordinates;
 await test("legacy mixed import commits waypoint, 3D track and styled polygon",async()=>{
   const r=await legacyImport(fixture,"legacy-fixture.geojson");eq(r.added.waypoints,1);eq(r.added.tracks,1);eq(r.added.polygons,1);
   ensureSavedTracksState();ensureGisState();original=legacySnapshot();
   eq(original.saved.length,1);eq(original.polys.length,1);eq(original.wp.length,1);
   eq(state.savedTracks[0].importedElevations.heights,[-5,0,12.25]);
   eq(original.polys[0].geometry.coordinates,fixture.features[2].geometry.coordinates);
   eq(original.polys[0].properties.fillColor,"#22aa66");eq(original.polys[0].properties.fillOpacity,.3);
   ok(trackVerifyPersistedSavedTrack(state.savedTracks[0]));
 });
 await test("extended 50k import coexists with nonempty legacy archive",async()=>{
   const xml='<gpx xmlns="http://www.topografix.com/GPX/1/1"><trk><name>Extended coexistence</name><trkseg>'+Array.from({length:50000},(_,i)=>'<trkpt lat="'+(.02+(i%1000)/1000000)+'" lon="'+(.01+i/10000000)+'"><ele>'+i/1000+'</ele></trkpt>').join("")+'</trkseg></trk></gpx>';
   await wait(idle);const dt=new DataTransfer();dt.items.add(new File([xml],"coexistence.gpx"));$("gpsArchiveFile").files=dt.files;$("gpsArchiveFile").dispatchEvent(new Event("change",{bubbles:true}));await wait(idle);
   extended=(await j.list()).find(r=>r.config.name==="Extended coexistence");ok(extended,$("gpsArchiveStatus").textContent);eq(extended.pointCount,50000);
   eq(legacySnapshot(),original);ok(trackVerifyPersistedSavedTrack(state.savedTracks[0]));
 });
 await test("extended overlay and legacy geometry overlays coexist",async()=>{
   state.viewCenter={lat:.02,lon:.01};state.mapZoom=14;renderTileMap(.02,.01,14);
   await wait(()=>document.querySelector("canvas.gps-recording-overlay")?.dataset.visibleTracks==="1");
   ok(document.querySelector(".saved-tracks-overlay"));ok(document.querySelector(".gis-polygons-overlay"));ok(document.querySelector(".waypoints-overlay"));
   const map=$("miniMap").querySelector(".tile-map");const times=[];
   for(let i=0;i<12;i++){const t=performance.now();tmarGpsIntegration.renderOverlay(map);times.push(performance.now()-t)}
   const ordered=times.slice().sort((a,b)=>a-b);window.__gpsOverlayPerf={points:50000,redraws:times.length,medianMs:(ordered[5]+ordered[6])/2,maxMs:Math.max(...times),viewport:{width:map.clientWidth,height:map.clientHeight}};
 });
 j.close();return {tests,expected:{legacy:original,extended:extended.id},points:50003,performance:window.__gpsOverlayPerf};
}
async function checkIntegrationReload(expected){
 const wait=async(f,ms=30000)=>{const end=Date.now()+ms;while(!await f()){if(Date.now()>end)throw Error("RELOAD_TIMEOUT");await new Promise(r=>setTimeout(r,25))}};
 const eq=(a,b,m="values differ")=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(m+": "+JSON.stringify(a).slice(0,120)+" != "+JSON.stringify(b).slice(0,120))};
 await wait(()=>!document.getElementById("gpsArchiveImport").disabled);
 ensureSavedTracksState();ensureGisState();
 const actual={saved:state.savedTracks.map(s=>savedTrackPersistShapeForVerify(s)),polys:gisSanitizeFeatureArray(state.gisPolygons,"polygon"),wp:state.mapWaypoints.map(p=>({id:p.id,lat:p.lat,lon:p.lon,name:p.name}))};
 eq(actual,expected.legacy,"legacy reload");
 const j=createGpsJournal(window);await j.open();eq((await j.snapshot(expected.extended)).segments[0].points.length,50000);
 const track=savedTrackToFeatureCollection(state.savedTracks[0]),polygon=polygonBuildGeoJson();
 const originalTrack=track.features[0].geometry.coordinates,originalPoly=polygon.features[0].geometry.coordinates;
 const combined={type:"FeatureCollection",features:[...track.features,...polygon.features]};
 const row=await gisImportHubParseOneFile(new File([JSON.stringify(combined)],"legacy-roundtrip.geojson"));if(row.error||!row.payload)throw Error("roundtrip parse "+row.error);
 const h=gisImportHubEnsureState();h.files=[row];h.phase="preview";h.selection={waypoints:true,savedTracks:true,polygons:true};gisImportHubSyncSelectionToDom();
 const r=gisImportHubApplyPreview();if(!r.ok)throw Error("roundtrip import "+JSON.stringify(r));
 eq(r.added.tracks,1);eq(r.added.polygons,1);eq(r.added.waypoints,0);
 const copyTrack=state.savedTracks.find(s=>s.id!==expected.legacy.saved[0].id);
 const copyPoly=state.gisPolygons.find(s=>s.id!==expected.legacy.polys[0].id);
 eq(savedTrackToFeatureCollection(copyTrack).features[0].geometry.coordinates,originalTrack);
 eq(copyTrack.importedElevations.heights,[-5,0,12.25]);eq(copyPoly.geometry.coordinates,originalPoly);
 for(const key of ["color","fillColor","fillOpacity","lineWidth","lineOpacity"])eq(copyPoly.properties[key],expected.legacy.polys[0].properties[key],key);
 eq((await j.snapshot(expected.extended)).segments[0].points.length,50000);j.close();
 return {name:"legacy save/reload/export/reimport roundtrip preserves track elevation, polygon style, extended archive",pass:true};
}
