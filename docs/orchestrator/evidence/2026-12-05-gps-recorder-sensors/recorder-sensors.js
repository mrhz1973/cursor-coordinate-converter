'use strict';
// Experimental recorder sensor adapter; standalone vanilla JS, no auto-init.
function createRecorderSensors(env, options={}) {
  const finite=(v)=>typeof v==='number'&&Number.isFinite(v);
  const validRange=(v,min,max)=>finite(v)&&v>=min&&v<=max;
  const normal=a=>((a%360)+360)%360;
  const rad=a=>a*Math.PI/180;
  const deg=a=>a*180/Math.PI;
  const visible=()=>env.document?.visibilityState==='visible';
  const secure=()=>env.isSecureContext===true;
  const now=options.now||(()=>Date.now());
  let mode='idle',generation=0,last=null,listener=null,hiddenListener=null,pagehideListener=null,pendingSince=null;
  let status='inactive',gps=null;
  const ttl=5000;
  function screenAngle() {
    const a=env.screen?.orientation?.angle;
    if(validRange(a,0,359)&&a%90===0)return a;
    const legacy=env.orientation;
    return finite(legacy)&&legacy%90===0?normal(legacy):null;
  }
  function capability() {
    return {secureContext:secure(),geolocationAPI:secure()&&typeof env.navigator?.geolocation?.watchPosition==='function',
      orientationAPI:secure()&&typeof env.DeviceOrientationEvent==='function',
      barometricAPI:'not-qualified-in-standard-web-runtime'};
  }
  function absoluteScreenHeading(e,angle) {
    if(e?.absolute!==true||!validRange(e.alpha,0,360)||!validRange(e.beta,-180,180)||!validRange(e.gamma,-90,90)||angle===null)return null;
    // Rz(alpha) Rx(beta) Ry(gamma), project screen-top vector to Earth x/y.
    const a=rad(e.alpha),b=rad(e.beta),g=rad(e.gamma),s=rad(angle);
    const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cg=Math.cos(g),sg=Math.sin(g);
    const vx=Math.sin(s),vy=Math.cos(s);
    const x=(ca*cg-sa*sb*sg)*vx-sa*cb*vy;
    const y=(sa*cg+ca*sb*sg)*vx+ca*cb*vy;
    if(Math.hypot(x,y)<0.17)return null;
    return normal(deg(Math.atan2(x,y)));
  }
  function parseOrientation(e) {
    const angle=screenAngle();
    // Apple's nonstandard magnetic heading is admitted for natural display
    // orientation only until device-specific landscape semantics are qualified.
    if(validRange(e?.webkitCompassHeading,0,360)&&angle===0){
      const acc=e.webkitCompassAccuracy;
      if(finite(acc)&&acc<0)return null;
      return {degrees:normal(e.webkitCompassHeading),source:'webkitCompassHeading',reference:'magnetic',accuracy:finite(acc)&&acc>=0?acc:null};
    }
    const d=absoluteScreenHeading(e,angle);
    return d===null?null:{degrees:d,source:'deviceorientationabsolute',reference:'earth-frame',accuracy:null};
  }
  function receive(e,epoch){
    if(mode!=='active'||epoch!==generation||!visible())return;
    const v=parseOrientation(e);
    if(!v)return;
    const timestamp=now();
    // Prefer fresh magnetic reading; never blend different reference frames.
    if(last&&timestamp-last.timestamp<=ttl&&last.reference==='magnetic'&&v.reference!=='magnetic')return;
    let smoothed=v.degrees;
    if(last&&last.source===v.source&&last.reference===v.reference&&timestamp-last.timestamp<=ttl){
      const d=((v.degrees-last.degrees+540)%360)-180;
      smoothed=normal(last.degrees+0.35*d);
    }
    last={...v,degrees:smoothed,timestamp};status='available';
  }
  function stop(reason='inactive'){
    generation++;
    if(listener){env.removeEventListener('deviceorientation',listener);env.removeEventListener('deviceorientationabsolute',listener);listener=null;}
    if(hiddenListener){env.document.removeEventListener('visibilitychange',hiddenListener);hiddenListener=null;}
    if(pagehideListener){env.removeEventListener('pagehide',pagehideListener);pagehideListener=null;}
    mode='idle';status=reason;last=null;pendingSince=null;
  }
  async function enableCompassFromGesture(){
    if(mode==='active'||mode==='requesting')return false;
    if(!secure()||!visible()||typeof env.DeviceOrientationEvent!=='function'){status='unavailable';return false;}
    // Must be called synchronously from an explicit user click; no auto permission requests.
    if(env.navigator?.userActivation&&env.navigator.userActivation.isActive!==true){status='gesture-required';return false;}
    const epoch=++generation;mode='requesting';status='requesting';
    hiddenListener=()=>{if(!visible())stop('paused-hidden')};
    pagehideListener=()=>stop('paused-hidden');
    env.document.addEventListener('visibilitychange',hiddenListener);
    env.addEventListener('pagehide',pagehideListener);
    try{
      if(typeof env.DeviceOrientationEvent.requestPermission==='function'){
        const result=await env.DeviceOrientationEvent.requestPermission(true);
        if(epoch!==generation)return false;
        if(result!=='granted'){stop('permission-denied');return false;}
      }
      if(epoch!==generation)return false;
      if(!visible()){stop('paused-hidden');return false;}
      listener=e=>receive(e,epoch);
      env.addEventListener('deviceorientationabsolute',listener);
      env.addEventListener('deviceorientation',listener);
      mode='active';status='waiting-for-reading';pendingSince=now();return true;
    }catch(e){if(epoch===generation)stop(e?.name==='NotAllowedError'?'permission-denied':'unavailable');return false;}
  }
  function readCompass(){
    if(last&&now()-last.timestamp<=ttl&&mode==='active'&&visible())return {...last,status:'available'};
    if(mode==='active'&&visible()){
      if(last||pendingSince!==null&&now()-pendingSince>ttl)return {status:'no-fresh-reading',degrees:null};
      return {status:'waiting-for-reading',degrees:null};
    }
    return {status,degrees:null};
  }
  function ingestPosition(pos){
    const c=pos?.coords;
    if(!c||!finite(pos.timestamp)||pos.timestamp<0||!validRange(c.latitude,-90,90)||!validRange(c.longitude,-180,180)||!finite(c.accuracy)||c.accuracy<0)return false;
    if(gps&&pos.timestamp<=gps.timestamp)return false;
    const altitude=finite(c.altitude)?c.altitude:null;
    gps={timestamp:pos.timestamp,altitude,altitudeAccuracy:altitude!==null&&finite(c.altitudeAccuracy)&&c.altitudeAccuracy>=0?c.altitudeAccuracy:null,
      altitudeReference:altitude!==null?'WGS84-ellipsoid-web-api':null,
      speed:finite(c.speed)&&c.speed>=0?c.speed:null,
      course:validRange(c.heading,0,359.99999999999994)&&c.speed!==0?c.heading:null,
      courseReference:'true-north',barometricAltitude:null,pressureHpa:null,barometricStatus:'not-qualified'};
    return true;
  }
  function readAltitude(){return gps?{...gps}:{altitude:null,altitudeAccuracy:null,altitudeReference:null,barometricAltitude:null,pressureHpa:null,barometricStatus:'not-qualified'}}
  return {capability,enableCompassFromGesture,stop,readCompass,ingestPosition,readAltitude,clearPosition:()=>{gps=null},absoluteScreenHeading,parseOrientation};
}
function elevationStats(segments,source){
  // A source-specific raw calculation, not a terrain accuracy claim.
  if(!Array.isArray(segments)||!['gps','barometric'].includes(source))return null;
  let up=0,down=0,pairs=0,valid=0,missing=0,lo=null,hi=null;
  for(const seg of segments){
    if(!Array.isArray(seg))return null;
    let prior=null;
    for(const point of seg){
      const z=source==='gps'?point?.altitude:point?.barometricAltitude;
      if(typeof z!=='number'||!Number.isFinite(z)){prior=null;missing++;continue;}
      valid++;lo=lo===null?z:Math.min(lo,z);hi=hi===null?z:Math.max(hi,z);
      if(prior!==null){const d=z-prior;if(d>0)up+=d;else down-=d;pairs++;}
      prior=z;
    }
  }
  return {source,minimum:lo,maximum:hi,ascent:pairs?up:null,descent:pairs?down:null,pairs,valid,missing};
}
