async function runCapProbe(){
 const result={cap:TRACK_POINTS_CAP,tests:[]};
 const mark=()=>performance.now();
 const elapsed=t=>Math.round(performance.now()-t);
 const sizes=[4096,19650,50000,50001];
 function gpx(n){let parts=['<?xml version="1.0"?><gpx version="1.1" creator="synthetic" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>Synthetic cap probe</name><trkseg>'];for(let i=0;i<n;i++){const lat=(0.01+(i%10000)*0.00000123456789),lon=(0.02+i*0.00000134567891);parts.push('<trkpt lat="'+lat+'" lon="'+lon+'"><ele>'+(100+i/1000)+'</ele><time>'+new Date(Date.UTC(2026,0,1)+i*2000).toISOString()+'</time></trkpt>')}parts.push('</trkseg></trk></gpx>');return parts.join('')}
 function reset(){state.track={points:[],closed:false,pickMode:false};state.savedTracks=[];state._trackEditSession=null;state._trackEditingSavedId=null;state._trackPromptName=null;state._trackCompleted=false;state._savedTracksSelectedIds=[];state.mapWaypoints=[];state.forceOffline=true;state.opsecStrict=true;state.geocodeEnabled=false;state.geocodeReverseAuto=false;state.geocodeBatchLoc=false;saveStore();}
 function stored(){try{const raw=localStorage.getItem(STORAGE_KEY);const d=JSON.parse(raw);return {chars:raw.length,utf8:new TextEncoder().encode(raw).length,draft:d.track?.points?.length??null,saved:d.savedTracks?.map(t=>t.points?.length??null)||[]}}catch(e){return {error:String(e)}}}
 for(const n of sizes){
   reset();let q={n};try{
     let t=mark();const fc=spatialGpxToFeatureCollection(gpx(n));q.parseMs=elapsed(t);q.parsed=fc.features[0]?.geometry?.coordinates?.length;
     t=mark();spatialApplyFeatureCollectionToTrackMerge(fc,{filename:'synthetic.gpx'});q.importMs=elapsed(t);q.draft=state.track.points.length;q.afterImport=stored();
     if(n<=TRACK_POINTS_CAP){
       q.saveStore=saveStoreReported().ok;q.afterSaveStore=stored();q.firstPointChars=JSON.stringify(state.track.points[0]).length;
       q.draftPayloadChars=JSON.stringify(state.track.points).length;
       t=mark();q.archiveSave=saveCurrentTrackToLibrary('Synthetic '+n);q.archiveMs=elapsed(t);q.afterArchiveSave=stored();q.archiveCount=state.savedTracks.length;q.archivePoints=state.savedTracks[0]?.points?.length??null;
       if(q.archiveSave){const st=state.savedTracks[0];q.verify=trackVerifyPersistedSavedTrack(st);q.originalElevations=st.importedElevations?.heights?.length??null;t=mark();const ex=savedTrackToFeatureCollection(st);q.exportMs=elapsed(t);q.exported=ex?.features?.[0]?.geometry?.coordinates?.length??null;}
     }
   }catch(e){q.error=String(e.stack||e).slice(0,700)}
   result.tests.push(q);
   console.log('CAP_PROBE '+JSON.stringify(q));
 }
 reset();
 return result;
}