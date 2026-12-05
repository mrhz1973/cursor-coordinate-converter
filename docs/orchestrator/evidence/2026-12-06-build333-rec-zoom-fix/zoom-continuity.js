/* MAP-ZOOM-TILE-CONTINUITY-A: display-only reuse of decoded basemap pixels.
 * No fetch, cache writes, coordinate-state edits, or retained object URLs.
 * Bound transient canvas storage; do not retain imagery across layer/policy changes. */
const GIS_ZOOM_RASTER_LIMIT = 80;
const GIS_ZOOM_RASTER_PX = 4000000;
function gisZoomRasterSignature(){
  return JSON.stringify([state.mapLayer || "osm",!!state.forceOffline,!!state.opsecStrict,
    !!state.showSeamarks,!!state.showHillshadeOverlay,!!state.showWaymarkedHiking,
    !!state.showStravaRunHeatmap,!!state.showSonarChart,
    typeof _dflightOverlayVisible !== "undefined" && !!_dflightOverlayVisible]);
}
function gisZoomRasterDispose(root){
  const scene=root && root._gisZoomRasterScene;
  if(!scene)return;
  root._gisZoomRasterScene=null;
  scene.stop?.();
  scene.atlas.clear();
}
function gisZoomRasterRemember(atlas,layerId,z,x,y,img){
  const n=Math.pow(2,z);
  if(!Number.isInteger(z)||z<0||z>30||!Number.isInteger(x)||!Number.isInteger(y)||y<0||y>=n||
      !img||!img.complete||!img.naturalWidth||!img.naturalHeight)return false;
  x=((x%n)+n)%n;
  const key=makeTileKey(layerId,z,x,y);
  let c;
  try{
    c=document.createElement("canvas");c.width=c.height=256;
    const ctx=c.getContext("2d");if(!ctx)return false;
    ctx.drawImage(img,0,0,256,256);
  }catch(_){return false}
  atlas.delete(key);atlas.set(key,{z,x,y,c});
  while(atlas.size>GIS_ZOOM_RASTER_LIMIT)atlas.delete(atlas.keys().next().value);
  return true;
}
function gisZoomRasterCapture(root,nextZoom){
  const old=root._gisZoomRasterScene;
  if(!old)return null;
  const layerId=state.mapLayer||"osm", layer=TILE_LAYERS[layerId]||TILE_LAYERS.osm;
  const z=gisNormalizeViewZoom(nextZoom,layer.maxZoom);
  const same=old.signature===gisZoomRasterSignature()&&old.layerId===layerId&&old.map===root.querySelector(".tile-map");
  const carry=same&&z!==old.zoom&&document.body.classList.contains("gis-mode")&&
    !old.map.classList.contains("gps-nav-rotated")&&!document.hidden;
  // Capture before releasing URLs or the existing pan-cache plane.
  if(carry){
    const pan=root._gisPanTileContinuity;
    if(pan&&pan.tileMap===old.map&&pan.layerId===layerId){
      const slots=[...pan.slots.values()].filter(a=>a.status==="ready"&&!a.released);
      const distance=a=>{
        const tilePx=256*Math.pow(2,old.zoom-a.z);
        return Math.hypot((a.x+.5)*tilePx-old.originX-old.width/2,(a.y+.5)*tilePx-old.originY-old.height/2);
      };
      slots.sort((a,b)=>distance(a)-distance(b));
      for(const a of slots.slice(0,32)){
        const key=makeTileKey(layerId,a.z,((a.x%2**a.z)+2**a.z)%2**a.z,a.y);
        if(a.tkey===key&&!old.atlas.has(key))gisZoomRasterRemember(old.atlas,layerId,a.z,a.x,a.y,a.img);
      }
    }
    for(const wrap of old.map.querySelectorAll(".tile-layer > .tile-wrap")){
      const img=wrap.querySelector("img.tile");
      const z=Number(wrap.dataset.z),x=Number(wrap.dataset.xw),y=Number(wrap.dataset.y);
      if(!wrap.classList.contains("tile-missing")&&img?.getAttribute("data-layer")===layerId&&wrap.dataset.tkey===makeTileKey(layerId,z,x,y)){
        gisZoomRasterRemember(old.atlas,layerId,z,x,y,img);
      }
    }
  }
  root._gisZoomRasterScene=null;old.stop?.();
  if(!carry){old.atlas.clear();return null}
  return old.atlas;
}
function gisZoomRasterRects(scene,a){
  const world=256*Math.pow(2,scene.zoom),w=world/Math.pow(2,a.z);
  const x0=a.x*w-scene.originX,y=a.y*w-scene.originY;
  if(!Number.isFinite(w)||w<=0||y>=scene.height||y+w<=0)return [];
  const lo=Math.floor((-w-x0)/world)+1,hi=Math.ceil((scene.width-x0)/world)-1;
  const rects=[];
  for(let k=lo;k<=hi;k++){
    const x=x0+k*world;
    if(x<scene.width&&x+w>0)rects.push({x,y,w,h:w});
  }
  return rects;
}
function gisZoomRasterCovered(rect,rects){
  if(rect.r<=rect.l||rect.b<=rect.t)return false;
  const clipped=rects.map(a=>({l:Math.max(rect.l,a.x),r:Math.min(rect.r,a.x+a.w),t:Math.max(rect.t,a.y),b:Math.min(rect.b,a.y+a.h)})).filter(a=>a.r>a.l&&a.b>a.t);
  const xs=[...new Set([rect.l,rect.r,...clipped.flatMap(a=>[a.l,a.r])])].sort((a,b)=>a-b);
  for(let i=1;i<xs.length;i++){
    if(xs[i]-xs[i-1]<1e-6)continue;
    const mid=(xs[i]+xs[i-1])/2,ys=clipped.filter(a=>a.l<=mid&&a.r>=mid).sort((a,b)=>a.t-b.t);
    let end=rect.t;
    for(const a of ys){if(a.t>end+1e-5)break;end=Math.max(end,a.b)}
    if(end<rect.b-1e-5)return false;
  }
  return true;
}
function gisZoomRasterWarmParent(scene,live){
  // Prepare an adjacent wider view from the existing local tile cache only.
  // The target is never used as a fake exact tile and is never fetched.
  const z=Math.floor(scene.zoom)-1;
  if(z<2||scene.map.dataset.gpsNavOverscan==="1")return;
  const world=2**z,viewZoom=scene.zoom-1,tilePx=256*2**(viewZoom-z);
  const cx=(scene.originX+scene.width/2)/2,cy=(scene.originY+scene.height/2)/2;
  const jobs=[],seen=new Set();
  for(let y=Math.max(0,Math.floor((cy-scene.height*.75)/tilePx));y<=Math.min(world-1,Math.floor((cy+scene.height*.75)/tilePx));y++){
    for(let x=Math.floor((cx-scene.width*.75)/tilePx);x<=Math.floor((cx+scene.width*.75)/tilePx);x++){
      const xw=((x%world)+world)%world,key=makeTileKey(scene.layerId,z,xw,y);
      if(seen.has(key))continue;seen.add(key);
      jobs.push({key,x:xw,y,distance:Math.hypot((x+.5)*tilePx-cx,(y+.5)*tilePx-cy)});
    }
  }
  jobs.sort((a,b)=>a.distance-b.distance);
  jobs.length=Math.min(40,jobs.length);
  let index=0;
  const valid=()=>live()&&!document.hidden&&!scene.map.classList.contains("gps-nav-rotated");
  const rememberBlob=async(blob,row)=>{
    const img=new Image(),url=URL.createObjectURL(blob);
    try{
      const loaded=await new Promise(resolve=>{
        let done=false;
        const finish=ok=>{if(done)return;done=true;clearTimeout(timer);img.onload=img.onerror=null;resolve(ok)};
        const timer=setTimeout(()=>finish(false),2000);
        img.onload=()=>finish(true);img.onerror=()=>finish(false);img.src=url;
      });
      if(!loaded||!valid())return null;
      if(typeof img.decode==="function"){
        // load already provides a decoded image on engines without decode().
        let timer=null;
        const decoded=await Promise.race([img.decode().then(()=>true,()=>false),new Promise(r=>{timer=setTimeout(()=>r(false),2000)})]).finally(()=>clearTimeout(timer));
        if(!decoded||!valid())return null;
      }
      if(valid())gisZoomRasterRemember(scene.atlas,scene.layerId,z,row.x,row.y,img);
    }catch(_){return null}
    finally{URL.revokeObjectURL(url)}
  };
  const root=scene.root,shared=root._gisZoomRasterWarmJobs||(root._gisZoomRasterWarmJobs={active:0});
  const worker=async()=>{
    while(valid()&&index<jobs.length){
      if(shared.active>=2)return;
      const row=jobs[index++];
      if(scene.atlas.has(row.key))continue;
      shared.active++;
      try{
        const blob=await getTileBlobByKey(row.key);
        if(!valid())return;
        if(!blob||blob.size>4*1024*1024)continue;
        await rememberBlob(blob,row);
      }catch(_){}
      finally{shared.active--}
    }
  };
  const timer=setTimeout(()=>{
    scene.timers.delete(timer);if(!valid())return;
    void worker();void worker();
  },180);
  scene.timers.add(timer);
}
function gisZoomRasterPresent(root,context,atlas){
  const map=root.querySelector(".tile-map"),layer=map?.querySelector(".tile-layer");
  if(!map||!layer||!document.body.classList.contains("gis-mode")){atlas?.clear();return}
  const scene={...context,root,map,layer,atlas:atlas||new Map(),signature:gisZoomRasterSignature(),disposed:false,plane:null,records:[],timers:new Set(),rects:[]};
  root._gisZoomRasterScene=scene;
  const live=()=>!scene.disposed&&root._gisZoomRasterScene===scene&&root._mapTileGen===scene.generation&&map.isConnected&&scene.signature===gisZoomRasterSignature();
  scene.stop=()=>{
    if(scene.disposed)return;scene.disposed=true;
    for(const r of scene.records){r.img.removeEventListener("load",r.onLoad);r.img.removeEventListener("error",r.onError);r.img.classList.remove("gis-zoom-enter","gis-zoom-reveal")}
    for(const id of scene.timers)clearTimeout(id);scene.timers.clear();
    scene.plane?.remove();scene.plane=null;
  };
  const warmKey=scene.signature+"|"+Math.floor(scene.zoom)+"|"+Math.floor((scene.originX+scene.width/2)/512)+"|"+Math.floor((scene.originY+scene.height/2)/512);
  const recent=root._gisZoomRasterWarmLast;
  if(atlas||!recent||recent.key!==warmKey||Date.now()-recent.at>3000){
    root._gisZoomRasterWarmLast={key:warmKey,at:Date.now()};
    gisZoomRasterWarmParent(scene,live);
  }
  if(!atlas||!atlas.size||map.dataset.gpsNavOverscan==="1")return;
  const ratio=Math.min(1,Math.sqrt(GIS_ZOOM_RASTER_PX/(scene.width*scene.height)));
  if(!Number.isFinite(ratio)||ratio<=0)return;
  const c=document.createElement("canvas");c.className="gis-zoom-raster-underlay";c.setAttribute("aria-hidden","true");
  c.width=Math.max(1,Math.floor(scene.width*ratio));c.height=Math.max(1,Math.floor(scene.height*ratio));
  const ctx=c.getContext("2d");if(!ctx)return;
  const sx=c.width/scene.width,sy=c.height/scene.height;
  // Round shared boundaries in backing pixels, not each width independently:
  // prevents translucent antialiased seams between contiguous raster tiles.
  for(const a of [...atlas.values()].sort((a,b)=>a.z-b.z)){
    for(const q of gisZoomRasterRects(scene,a)){
      const x0=Math.round(q.x*sx),x1=Math.round((q.x+q.w)*sx);
      const y0=Math.round(q.y*sy),y1=Math.round((q.y+q.h)*sy);
      if(x1<=x0||y1<=y0)continue;
      try{ctx.drawImage(a.c,x0,y0,x1-x0,y1-y0);scene.rects.push(q)}catch(_){}
    }
  }
  if(!scene.rects.length)return;
  scene.plane=c;layer.insertBefore(c,layer.firstChild);
  const finish=()=>{
    if(!live()||!scene.plane)return;
    if(scene.records.length&&scene.records.every(r=>r.ready&&!r.wrap.classList.contains("tile-missing"))){
      scene.plane.remove();scene.plane=null;
      for(const r of scene.records){r.img.removeEventListener("load",r.onLoad);r.img.removeEventListener("error",r.onError);r.img.classList.remove("gis-zoom-enter","gis-zoom-reveal")}
      scene.records=[];
    }
  };
  const {tilePx}=gisRasterZoomModel(scene.zoom);
  for(const wrap of layer.querySelectorAll(":scope > .tile-wrap")){
    const img=wrap.querySelector("img.tile");if(!img)continue;
    const x=parseFloat(wrap.style.left),y=parseFloat(wrap.style.top);
    const rect={l:Math.max(0,x),r:Math.min(scene.width,x+tilePx),t:Math.max(0,y),b:Math.min(scene.height,y+tilePx)};
    if(rect.r<=rect.l||rect.b<=rect.t)continue;
    const covered=gisZoomRasterCovered(rect,scene.rects);
    const r={img,wrap,ready:false,covered,loading:false,src:"",onLoad:null,onError:null};
    scene.records.push(r);
    if(covered)img.classList.add("gis-zoom-enter","gis-zoom-reveal");
    r.onError=()=>{r.ready=false;img.classList.remove("gis-zoom-enter","gis-zoom-reveal")};
    r.onLoad=()=>{
      const src=img.getAttribute("src")||"";
      if(!live()||!src||!img.complete||!img.naturalWidth||r.loading&&r.src===src)return;
      r.loading=true;r.src=src;
      Promise.resolve().then(()=>typeof img.decode==="function"?img.decode():undefined).then(()=>{
        if(!live()||r.src!==src||img.getAttribute("src")!==src||!img.naturalWidth)return;
        const reveal=()=>{
          if(!live()||r.src!==src)return;
          img.classList.remove("gis-zoom-enter");
          const timer=setTimeout(()=>{scene.timers.delete(timer);if(!live()||r.src!==src)return;r.ready=true;img.classList.remove("gis-zoom-reveal");finish()},r.covered?220:0);
          scene.timers.add(timer);
        };
        if(r.covered)requestAnimationFrame(()=>requestAnimationFrame(reveal));else reveal();
      }).catch(()=>{if(live()&&r.src===src)r.onError()});
    };
    img.addEventListener("load",r.onLoad);img.addEventListener("error",r.onError);
    if(img.complete&&img.naturalWidth)r.onLoad();
  }
  // All exact tiles are allowed to render through the existing hydration path.
  // A missing exact tile keeps the underlay and the existing hatch/question mark.
}
