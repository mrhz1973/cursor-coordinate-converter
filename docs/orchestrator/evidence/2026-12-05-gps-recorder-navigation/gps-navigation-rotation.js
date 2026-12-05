/* Explicit offline navigation orientation. Legacy editing remains north-up.
 * The raster and geographic overlays rotate together. Pointer editing in
 * rotated view is deliberately unavailable; its only map action is North.
 * No geolocation, sensor activation, tile request or storage write here.
 */
function gpsNavRotateVector(x,y,degrees){
  const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  return {x:c*x-s*y,y:s*x+c*y};
}
function gpsNavOverscan(width,height){
  if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return {x:0,y:0};
  const d=Math.hypot(width,height);
  return {x:Math.ceil((d-width)/2),y:Math.ceil((d-height)/2)};
}
function gpsNavMagneticToTrue(compass,fix,now,model){
  const f=v=>typeof v==="number"&&Number.isFinite(v);
  if(!compass||compass.reference!=="magnetic"||compass.source!=="webkitCompassHeading"||
     !f(compass.degrees)||compass.degrees<0||compass.degrees>=360||!f(compass.timestamp)||
     now-compass.timestamp<0||now-compass.timestamp>5000)return {ok:false,reason:"navCompassUnavailable"};
  if(!f(compass.accuracy)||compass.accuracy<0||compass.accuracy>30)return {ok:false,reason:"navCompassAccuracy"};
  if(!fix||!f(fix.ts)||now-fix.ts< -1000||now-fix.ts>20000||!f(fix.lat)||Math.abs(fix.lat)>85.05||
     !f(fix.lon)||Math.abs(fix.lon)>180||!f(fix.altitude)||fix.altitude< -1000||fix.altitude>850000||
     fix.altitudeReference!=="WGS84-ellipsoid-web-api")return {ok:false,reason:"navNeedAltitude"};
  const date=new Date(fix.ts);
  if(!f(date.getTime())||date.getUTCFullYear()<2025||date.getUTCFullYear()>2029)return {ok:false,reason:"navWmmDate"};
  try{
    const v=model(date).point(fix.lat,fix.lon,fix.altitude);
    if(!v||!f(v.decl)||Math.abs(v.decl)>180||!f(v.h)||v.h<6000)return {ok:false,reason:"navWmmWeak"};
    return {ok:true,bearing:((compass.degrees+v.decl)%360+360)%360,declination:v.decl};
  }catch(_){return {ok:false,reason:"navWmmUnavailable"}}
}
function createGpsNavigationRotation(env,opts){
  let mode="north",angle=null,lastMap=null,lastLayer=null,lastCanvas=null,shield=null,observer=null,scheduled=false;
  const modified=new Map(),f=v=>typeof v==="number"&&Number.isFinite(v);
  const tr=k=>opts.translate(k),root=()=>env.document.getElementById("miniMap");
  const select=()=>env.document.getElementById("gpsOrientation"),status=()=>env.document.getElementById("gpsOrientationStatus");
  const allowed=()=>opts.offline()&&opts.recording()&&!env.document.hidden&&!opts.toolBusy()&&env.CSS?.supports?.("rotate","1deg")===true;
  function reason(k){
    const el=status();if(el)el.textContent=tr(k);
    if(select()&&select().value!==mode)select().value=mode;
  }
  function restoreChildren(){
    for(const [el,prior] of modified){if(el.isConnected)el.inert=prior}
    modified.clear();
  }
  function clearVisual(){
    if(observer){observer.disconnect();observer=null}
    restoreChildren();
    if(lastLayer)lastLayer.style.removeProperty("rotate");
    if(lastCanvas)lastCanvas.style.removeProperty("rotate");
    if(lastMap){lastMap.classList.remove("gps-nav-rotated");delete lastMap.dataset.gpsNavBearing;}
    if(shield){shield.remove();shield=null}
    angle=null;lastMap=lastLayer=lastCanvas=null;
  }
  function north(why="navNorth"){
    mode="north";clearVisual();reason(why);
  }
  function bearing(){
    if(mode==="north")return {ok:false,reason:"navNorth"};
    if(!opts.offline())return {ok:false,reason:"navOfflineRequired"};
    if(!opts.recording()||env.document.hidden)return {ok:false,reason:"navStartRequired"};
    if(opts.toolBusy())return {ok:false,reason:"navToolBusy"};
    if(env.CSS?.supports?.("rotate","1deg")!==true||!("inert" in env.HTMLElement.prototype))return {ok:false,reason:"navUnavailable"};
    const p=opts.fix();
    if(mode==="course"){
      if(!p||!f(p.heading)||p.heading<0||p.heading>=360||!f(p.speed)||p.speed<.5)return {ok:false,reason:"navWaitingCourse"};
      return {ok:true,bearing:p.heading,reason:"navCourseActive"};
    }
    const r=gpsNavMagneticToTrue(opts.compass(),p,Date.now(),opts.model);
    return r.ok?{...r,reason:"navCompassActive"}:r;
  }
  function scheduleRender(){
    if(scheduled)return;scheduled=true;
    env.requestAnimationFrame(()=>{scheduled=false;if(mode!=="north"&&allowed())opts.render()});
  }
  function choose(value){
    if(!["north","course","compass"].includes(value)){north();return}
    if(value==="north"){north();return}
    if(!opts.offline()){north("navOfflineRequired");return}
    if(opts.toolBusy()){north("navToolBusy");return}
    mode=value;const r=bearing();reason(r.reason);
    if(r.ok)scheduleRender();
    else clearVisual();
  }
  function padding(w,h){
    // Expand only the existing offline tile render, not the coordinate origin.
    return mode!=="north"&&allowed()?gpsNavOverscan(w,h):{x:0,y:0};
  }
  function inertChildren(map){
    for(const el of map.children){
      if(el===shield||modified.has(el))continue;
      modified.set(el,el.inert===true);el.inert=true;
    }
  }
  function makeShield(map){
    shield=env.document.createElement("div");shield.className="gps-nav-shield";
    const bar=env.document.createElement("div");bar.className="gps-nav-bar";
    const label=env.document.createElement("span");label.className="gps-nav-label";label.textContent=tr("navReadOnly");
    const button=env.document.createElement("button");button.type="button";button.className="gps-nav-north";button.textContent=tr("navReturnNorth");button.setAttribute("aria-label",tr("navReturnNorth"));
    bar.append(label,button);shield.append(bar);map.append(shield);
    inertChildren(map);
    observer=new env.MutationObserver(()=>{if(shield&&lastMap===map)inertChildren(map)});
    observer.observe(map,{childList:true});
  }
  function apply(map,canvas){
    const r=bearing();
    if(!r.ok){clearVisual();reason(r.reason);return}
    if(!map||!canvas||map.classList.contains("dragging")){clearVisual();reason("navToolBusy");return}
    const layer=map.querySelector(":scope > .tile-layer");
    if(!layer||layer.style.transform&&layer.style.transform!=="none"){clearVisual();reason("navToolBusy");return}
    if(map.dataset.gpsNavOverscan!=="1"){clearVisual();reason("navLoading");scheduleRender();return}
    if(lastMap!==map||lastLayer!==layer||lastCanvas!==canvas){clearVisual();lastMap=map;lastLayer=layer;lastCanvas=canvas;makeShield(map)}
    angle=((r.bearing%360)+360)%360;
    const css=(-angle)+"deg";layer.style.rotate=css;canvas.style.rotate=css;
    map.classList.add("gps-nav-rotated");map.dataset.gpsNavBearing=String(angle);
    const text=shield?.querySelector(".gps-nav-label"),b=shield?.querySelector(".gps-nav-north");
    if(text)text.textContent=tr("navReadOnly")+" · "+Math.round(angle)%360+"° T";
    if(b){b.textContent=tr("navReturnNorth");b.setAttribute("aria-label",tr("navReturnNorth"))}
    reason(r.reason);
  }
  function inverseDelta(map,x,y){
    return map===lastMap&&f(angle)?gpsNavRotateVector(x,y,angle):{x,y};
  }
  function refresh(){
    if(mode==="north"){if(lastMap)clearVisual();reason("navNorth");return}
    if(!opts.offline()||opts.toolBusy()||!opts.recording()||env.document.hidden){
      north(!opts.offline()?"navOfflineRequired":opts.toolBusy()?"navToolBusy":"navStartRequired");return;
    }
    const map=root()?.querySelector(".tile-map"),canvas=map?.querySelector("canvas.gps-recording-overlay");
    apply(map,canvas);
  }
  // Window capture precedes all existing document/map coordinate handlers.
  // Only the explicit North button is actionable in a rotated map.
  const guardedEvents=["pointerdown","pointerup","pointermove","pointercancel","mousedown","mouseup","mousemove","click","dblclick","contextmenu","wheel","touchstart","touchmove","touchend","touchcancel","keydown","keyup","dragstart","drop"];
  function guard(e){
    if(!lastMap||angle===null)return;
    const el=e.target?.nodeType===1?e.target:e.target?.parentElement;
    if(el&&lastMap.contains(el)){
      const reset=!!el.closest(".gps-nav-north");
      const activate=reset&&(e.type==="click"||e.type==="keydown"&&(e.key==="Enter"||e.key===" "));
      e.stopImmediatePropagation();
      if(!reset||activate){if(e.cancelable)e.preventDefault()}
      if(activate)north();
      return;
    }
    if(el?.closest("#gpsRecorderDialog,#btnGpsRecorder"))return;
    // Other tools must see a north-up map before their event is delivered.
    if(["pointerdown","mousedown","touchstart","click","keydown","drop"].includes(e.type))north();
  }
  for(const type of guardedEvents)env.addEventListener(type,guard,{capture:true,passive:false});
  function close(){north();for(const type of guardedEvents)env.removeEventListener(type,guard,true)}
  return {choose,north,padding,apply,refresh,inverseDelta,close,mode:()=>mode,bearing:()=>angle};
}
