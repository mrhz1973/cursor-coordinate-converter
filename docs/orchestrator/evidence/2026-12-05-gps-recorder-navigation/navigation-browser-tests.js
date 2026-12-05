async function runIntegrationTests(){
 const tests=[],wait=async(f,ms=30000)=>{const end=Date.now()+ms;while(!await f()){if(Date.now()>end)throw Error("WAIT_TIMEOUT "+document.getElementById("gpsOrientationStatus")?.textContent);await new Promise(r=>setTimeout(r,25))}};
 const eq=(a,b,m="values differ")=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(m+": "+JSON.stringify(a).slice(0,160)+" != "+JSON.stringify(b).slice(0,160))};
 const ok=(x,m="assertion failed")=>{if(!x)throw Error(m)},near=(x,y,t=1e-7)=>ok(Math.abs(x-y)<=t,x+" != "+y+" tol="+t);
 const $=id=>document.getElementById(id),click=id=>$(id).click(),idle=()=>!$("gpsArchiveImport").disabled;
 const root=$("miniMap"),map=()=>root.querySelector(".tile-map"),layer=()=>map()?.querySelector(".tile-layer"),overlay=()=>map()?.querySelector("canvas.gps-recording-overlay"),rotated=()=>map()?.classList.contains("gps-nav-rotated")===true;
 const j=createGpsJournal(window);await j.open();const fake=window.__tmarFakeGps;
 const select=v=>{$("gpsOrientation").value=v;$("gpsOrientation").dispatchEvent(new Event("change",{bubbles:true}))};
 async function test(name,fn){await fn();tests.push({name,pass:true});console.log("TEST_PASS "+name)}
 async function bearing(h){await wait(()=>rotated()&&Math.abs(Number(map().dataset.gpsNavBearing)-h)<.000001);eq(layer().style.rotate,(-h)+"deg");eq(overlay().style.rotate,(-h)+"deg")}
 let ts=Date.now(),lastFix=null;
 function emit(h,speed=2,altitude=100){ts=Math.max(Date.now(),ts+1);lastFix={timestamp:ts,coords:{latitude:0.01,longitude:0.02,accuracy:3,altitude,altitudeAccuracy:altitude===null?null:2,speed,heading:h}};fake.emit(lastFix);return lastFix}
 await test("WMM corrected model in actual monolith matches independent NOAA vector",()=>{
   const v=wmmGetModel(new Date(Date.UTC(2025,0,1))).point(-80,-120,0);
   near(v.x,6117.5,.11);near(v.y,15751.9,.11);near(v.z,-52022.5,.11);near(v.h,16898.1,.11);near(v.f,54698.2,.11);near(v.incl,-72,.011);near(v.decl,68.78,.011);
 });
 await test("orientation opt-in: boot and panel open do not activate sensors",async()=>{
   await wait(idle);eq(APP_BUILD_ID,"GPS-TRACK-RECORDING-A-NAV-LOCAL");
   state.forceOffline=true;state.opsecStrict=true;state.geocodeEnabled=false;state.geocodeReverseAuto=false;state.geocodeBatchLoc=false;updateNetStatus();
   mapToolDeactivateAll();ensureTrackState();state.track.pickMode=false;state.viewCenter={lat:.01,lon:.02};state.mapZoom=13;renderTileMap(.01,.02,13);
   click("btnGpsRecorder");eq(fake.watches,0);eq(fake.gets,0);eq($("gpsOrientation").value,"north");ok($("gpsOrientation").disabled);
   click("gpsRecorderConfigBtn");$("gpsName").value="Synthetic nav";$("gpsMode").value="time";$("gpsSeconds").value="1";
 });
 await test("explicit recording permits course mode and offline diagonal coverage",async()=>{
   click("gpsStart");await wait(()=>fake.active===1&&!$("gpsOrientation").disabled);emit(90);select("course");await bearing(90);
   eq(map().dataset.gpsNavOverscan,"1");ok(layer().inert&&overlay().inert);
   const W=map().clientWidth,H=map().clientHeight,pad=gpsNavOverscan(W,H);
   ok(overlay().clientWidth>=W+2*pad.x-1);ok(overlay().clientHeight>=H+2*pad.y-1);
   const wraps=[...layer().querySelectorAll(":scope > .tile-wrap")],tilePx=gisRasterZoomModel(state.mapZoom).tilePx;
   const xs=wraps.map(t=>parseFloat(t.style.left)),ys=wraps.map(t=>parseFloat(t.style.top));ok(wraps.length>0);
   ok(Math.min(...xs)<=-pad.x+.01&&Math.max(...xs)+tilePx>=W+pad.x-.01,"tile X extent");
   ok(Math.min(...ys)<=-pad.y+.01&&Math.max(...ys)+tilePx>=H+pad.y-.01,"tile Y extent");
 });
 await test("rotation visual and inverse coordinates agree at 45/90/180/270 degrees",async()=>{
   for(const h of [45,90,180,270]){
     emit(h);await bearing(h);const m=map(),r=m.getBoundingClientRect(),dx=67,dy=-43,expected=gpsNavRotateVector(dx,dy,-h);
     const q=document.createElement("div");q.style.cssText="position:absolute;left:"+(m.clientWidth/2+dx)+"px;top:"+(m.clientHeight/2+dy)+"px;width:0;height:0";layer().append(q);
     const v=q.getBoundingClientRect();near(v.left,r.left+r.width/2+expected.x,1.1);near(v.top,r.top+r.height/2+expected.y,1.1);q.remove();
     const actual=mapClientToLatLonMap(root,.01,.02,state.mapZoom,r.left+r.width/2+expected.x,r.top+r.height/2+expected.y);
     const vc=state.viewCenter,z=state.mapZoom,lat=tileY2Lat(latToTileY(vc.lat,z)+dy/256,z),lon=normalizeLon(tileX2Lon(lonToTileX(normalizeLon(vc.lon),z)+dx/256,z));
     near(actual.lat,lat,1e-7);near(actual.lon,lon,1e-7);
   }
 });
 await test("rotated view blocks all legacy map clicks before capture handlers",()=>{
   let captured=0,bubbled=0;const m=map(),s=m.querySelector(".gps-nav-shield");
   const a=()=>captured++,b=()=>bubbled++;document.addEventListener("click",a,true);m.addEventListener("click",b);
   const before=JSON.stringify({waypoints:state.mapWaypoints,track:state.track.points,polygons:state.gisPolygons});
   s.dispatchEvent(new MouseEvent("click",{bubbles:true,cancelable:true,clientX:100,clientY:100}));
   document.removeEventListener("click",a,true);m.removeEventListener("click",b);eq(captured,0);eq(bubbled,0);eq(JSON.stringify({waypoints:state.mapWaypoints,track:state.track.points,polygons:state.gisPolygons}),before);
 });
 await test("North button restores controls without stopping the recording",async()=>{
   map().querySelector(".gps-nav-north").click();await wait(()=>!rotated());eq(layer().style.rotate,"");eq(overlay().style.rotate,"");ok(!layer().inert);eq(fake.active,1);eq($("gpsOrientation").value,"north");
 });
 await test("course loss falls back to north without inventing a heading",async()=>{
   emit(90);select("course");await bearing(90);emit(90,0);await wait(()=>!rotated());ok(!layer().inert);eq(fake.active,1);
   emit(270);await bearing(270);
 });
 await test("pending orientation cancels before a north-up map gesture",async()=>{
   emit(90,0);await wait(()=>!rotated());eq($("gpsOrientation").value,"course");
   const b=document.createElement("button");b.type="button";b.className="tz-btn";map().append(b);let seen=false;b.addEventListener("click",()=>{seen=$("gpsOrientation").value==="north"});
   b.dispatchEvent(new MouseEvent("click",{bubbles:true,cancelable:true}));b.remove();ok(seen);eq($("gpsOrientation").value,"north");
   emit(270);await new Promise(r=>setTimeout(r,100));ok(!rotated(),"heading rearmed rotation during map gesture");
   select("course");await bearing(270);
 });
 await test("external GIS action sees north-up before its own listener",async()=>{
   let saw=false;const b=document.createElement("button");document.body.append(b);b.addEventListener("click",()=>{saw=!rotated()});
   b.click();b.remove();ok(saw);eq($("gpsOrientation").value,"north");eq(fake.active,1);
 });
 await test("forced-offline policy guard disables rotation without changing policy",async()=>{
   emit(45);select("course");await bearing(45);state.forceOffline=false;tmarGpsIntegration.navigationPolicyChanged();await wait(()=>!rotated());eq(state.forceOffline,false);eq(state.opsecStrict,true);eq($("gpsOrientation").value,"north");state.forceOffline=true;tmarGpsIntegration.navigationPolicyChanged();
 });
 await test("magnetic correction rejects invalid reference, missing altitude, date and weak field",()=>{
   const now=Date.now(),c={degrees:359,source:"webkitCompassHeading",reference:"magnetic",accuracy:4,timestamp:now};
   const p={lat:0,lon:0,altitude:100,altitudeReference:"WGS84-ellipsoid-web-api",ts:now},model=()=>({point:()=>({decl:4,h:20000})});
   eq(gpsNavMagneticToTrue(c,p,now,model).bearing,3);
   eq(gpsNavMagneticToTrue({...c,reference:"earth-frame"},p,now,model).ok,false);
   eq(gpsNavMagneticToTrue({...c,accuracy:null},p,now,model).ok,false);
   eq(gpsNavMagneticToTrue({...c,timestamp:now-5001},p,now,model).ok,false);
   eq(gpsNavMagneticToTrue(c,{...p,altitude:null},now,model).ok,false);
   const year=Date.UTC(2030,0,1);eq(gpsNavMagneticToTrue({...c,timestamp:year},{...p,ts:year},year,model).reason,"navWmmDate");
   eq(gpsNavMagneticToTrue(c,p,now,()=>({point:()=>({decl:4,h:5999})})).reason,"navWmmWeak");
 });
 await test("explicit mocked magnetic compass drives corrected true bearing",async()=>{
   emit(30);click("gpsCompassEnable");await new Promise(r=>setTimeout(r,100));
   const e=new Event("deviceorientation");Object.defineProperties(e,{webkitCompassHeading:{value:35},webkitCompassAccuracy:{value:4}});window.dispatchEvent(e);
   select("compass");const f=lastFix,field=wmmGetModel(new Date(f.timestamp)).point(f.coords.latitude,f.coords.longitude,f.coords.altitude),h=((35+field.decl)%360+360)%360;
   await wait(()=>rotated()&&Math.abs(Number(map().dataset.gpsNavBearing)-h)<.000001);near(Number(map().dataset.gpsNavBearing),h);eq(fake.active,1);
 });
 await test("close panel stops watcher and resets orientation",async()=>{
   click("gpsRecorderCloseBtn");await wait(async()=> (await j.currentDraft())?.status==="paused");eq(fake.active,0);ok(!rotated());eq($("gpsOrientation").value,"north");
   click("btnGpsRecorder");click("gpsStop");await wait(async()=> (await j.currentDraft())?.status==="stopped");click("gpsSave");await wait(idle);await wait(async()=>!!(await j.list()).find(r=>r.config.name==="Synthetic nav"));
 });
 const rows=await j.list();eq(rows.length,1);const doc=await j.snapshot(rows[0].id);j.close();return {tests,expected:{id:rows[0].id,points:doc.samples.length},points:doc.samples.length};
}
async function checkIntegrationReload(expected){
 const wait=async(f,ms=30000)=>{const end=Date.now()+ms;while(!await f()){if(Date.now()>end)throw Error("RELOAD_TIMEOUT");await new Promise(r=>setTimeout(r,25))}};
 await wait(()=>!document.getElementById("gpsArchiveImport").disabled);
 const j=createGpsJournal(window);await j.open();const d=await j.snapshot(expected.id);if(d.samples.length!==expected.points||window.__tmarFakeGps.watches!==0||document.getElementById("gpsOrientation").value!=="north"||document.querySelector(".gps-nav-rotated"))throw Error("NAV_RELOAD_FAILED");j.close();
 return {name:"reload restores recording but never restarts GPS or rotation",pass:true};
}
