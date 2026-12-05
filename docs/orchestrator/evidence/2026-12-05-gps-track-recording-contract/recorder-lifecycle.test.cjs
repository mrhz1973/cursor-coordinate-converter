'use strict';
/* Isolated GPS lifecycle proof, no DOM, browser API or storage access. */
const assert=require('node:assert/strict');
const rad=x=>x*Math.PI/180;
function distance(a,b){const p=rad(b.lat-a.lat),q=rad(b.lon-a.lon);
  const h=Math.sin(p/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(q/2)**2;
  return 6371000*2*Math.asin(Math.sqrt(Math.min(1,Math.max(0,h))));}
function validFix(pos){const c=pos?.coords;
  if(!c||!Number.isFinite(pos.timestamp)||pos.timestamp<0||!Number.isFinite(c.latitude)||Math.abs(c.latitude)>90||!Number.isFinite(c.longitude)||Math.abs(c.longitude)>180||!Number.isFinite(c.accuracy)||c.accuracy<0)return null;
  const opt=(v,lo=-Infinity,hi=Infinity)=>Number.isFinite(v)&&v>=lo&&v<=hi?v:null;
  return {lat:c.latitude,lon:c.longitude,ts:pos.timestamp,accuracy:c.accuracy,altitude:opt(c.altitude),altitudeAccuracy:opt(c.altitudeAccuracy,0),speed:opt(c.speed,0),heading:opt(c.heading,0,359.99999999999994)};
}
function makeRecorder(geo,visible=()=>true){
 let mode='idle', watch=null, epoch=0, segments=[], points=0, metres=0,lastTs=-Infinity, rejected=0, reason='';
 function disarm(){epoch++;const w=watch;watch=null;if(w!==null)geo.clearWatch(w)}
 function pause(why='user'){if(mode!=='recording')return false;disarm();mode='paused';reason=why;return true}
 function arm(){if(!visible()||!['idle','paused'].includes(mode))return false;
  mode='recording';reason='';segments.push([]);const e=++epoch;
  const onFix=pos=>{if(mode!=='recording'||e!==epoch)return;
   if(!visible()){pause('hidden');return}
   const p=validFix(pos);if(!p||p.ts<=lastTs){rejected++;return}
   const seg=segments.at(-1);if(seg.length)metres+=distance(seg.at(-1),p);
   seg.push(p);points++;lastTs=p.ts;
  };
  const onError=err=>{if(mode==='recording'&&e===epoch)pause(err?.code===1?'permission':err?.code===3?'timeout':'unavailable')};
  try{const w=geo.watchPosition(onFix,onError,{enableHighAccuracy:true,maximumAge:0,timeout:20000});
      if(e!==epoch||mode!=='recording'){geo.clearWatch(w)}else watch=w;
  }catch{pause('unsupported')}
  return mode==='recording';
 }
 return {open:()=>true,start:arm,pause,resume:arm,stop(){if(!['recording','paused'].includes(mode))return false;disarm();mode='stopped';return true},
  hidden(){return pause('hidden')},close(){return pause('closed')},
  inspect:()=>JSON.parse(JSON.stringify({mode,segments,points,metres,rejected,reason,watch}))};
}
function fake(){let next=0;const handlers=new Map(),clears=[];return {handlers,clears,watchPosition(ok,fail,opts){const id=++next;handlers.set(id,{ok,fail,opts});return id},clearWatch(id){clears.push(id)}}}
const fix=(ts,lat=0,lon=0,extra={})=>({timestamp:ts,coords:{latitude:lat,longitude:lon,accuracy:5,altitude:null,altitudeAccuracy:null,speed:null,heading:null,...extra}});
const cases=[];function test(name,fn){fn();cases.push({name,pass:true});}
test('open does not arm GPS',()=>{const g=fake(),r=makeRecorder(g);r.open();assert.equal(g.handlers.size,0)});
test('explicit start creates one watcher; repeat does not',()=>{const g=fake(),r=makeRecorder(g);assert.equal(r.start(),true);assert.equal(r.start(),false);assert.equal(g.handlers.size,1);assert.equal(g.handlers.get(1).opts.maximumAge,0)});
test('hidden start rejected',()=>{const g=fake(),r=makeRecorder(g,()=>false);assert.equal(r.start(),false);assert.equal(g.handlers.size,0)});
test('finite bounds and optional metadata',()=>{const g=fake(),r=makeRecorder(g);r.start();g.handlers.get(1).ok(fix(1,91));g.handlers.get(1).ok(fix(2,0,0,{accuracy:-1}));g.handlers.get(1).ok(fix(3,0,0,{altitude:-12,speed:0,heading:0}));let a=r.inspect();assert.equal(a.points,1);assert.equal(a.rejected,2);assert.equal(a.segments[0][0].altitude,-12);assert.equal(a.segments[0][0].speed,0);assert.equal(a.segments[0][0].heading,0)});
test('missing metadata remains null; no invented zeros',()=>{const g=fake(),r=makeRecorder(g);r.start();g.handlers.get(1).ok(fix(10));assert.equal(r.inspect().segments[0][0].speed,null);assert.equal(r.inspect().segments[0][0].altitude,null)});
test('invalid optional values stay null',()=>{const g=fake(),r=makeRecorder(g);r.start();g.handlers.get(1).ok(fix(10,0,0,{speed:-1,heading:360,altitude:Infinity}));const p=r.inspect().segments[0][0];assert.equal(p.speed,null);assert.equal(p.heading,null);assert.equal(p.altitude,null)});
test('duplicate and out of order timestamps rejected',()=>{const g=fake(),r=makeRecorder(g);r.start();const h=g.handlers.get(1);h.ok(fix(10));h.ok(fix(10));h.ok(fix(9));assert.equal(r.inspect().points,1);assert.equal(r.inspect().rejected,2)});
test('pause clears watcher and rejects late callbacks',()=>{const g=fake(),r=makeRecorder(g);r.start();const h=g.handlers.get(1);h.ok(fix(1));r.pause();h.ok(fix(2,0,1));assert.deepEqual(g.clears,[1]);assert.equal(r.inspect().points,1)});
test('resume creates separate segment and excludes gap distance',()=>{const g=fake(),r=makeRecorder(g);r.start();g.handlers.get(1).ok(fix(1,0,0));g.handlers.get(1).ok(fix(2,0,0.001));r.pause();r.resume();g.handlers.get(2).ok(fix(3,30,40));g.handlers.get(2).ok(fix(4,30,40.001));const s=r.inspect();assert.deepEqual(s.segments.map(x=>x.length),[2,2]);assert.ok(s.metres>200&&s.metres<220)});
test('stop clears watcher; cannot restart same stopped session',()=>{const g=fake(),r=makeRecorder(g);r.start();r.stop();g.handlers.get(1).ok(fix(1));assert.equal(r.inspect().points,0);assert.equal(r.resume(),false);assert.deepEqual(g.clears,[1])});
test('visibility loss pauses; no automatic resume',()=>{const g=fake(),r=makeRecorder(g);r.start();r.hidden();assert.equal(r.inspect().mode,'paused');assert.equal(r.inspect().reason,'hidden');assert.deepEqual(g.clears,[1])});
test('close pauses active recorder',()=>{const g=fake(),r=makeRecorder(g);r.start();r.close();assert.equal(r.inspect().mode,'paused');assert.deepEqual(g.clears,[1])});
test('permission denied pauses, late fix ignored',()=>{const g=fake(),r=makeRecorder(g);r.start();const h=g.handlers.get(1);h.fail({code:1});h.ok(fix(1));assert.equal(r.inspect().mode,'paused');assert.equal(r.inspect().reason,'permission');assert.equal(r.inspect().points,0)});
test('timeout and unavailable are visible failure states',()=>{for(const code of [2,3]){const g=fake(),r=makeRecorder(g);r.start();g.handlers.get(1).fail({code});assert.equal(r.inspect().mode,'paused');assert.equal(r.inspect().reason,code===2?'unavailable':'timeout')}});
test('late callback from prior generation ignored on resume',()=>{const g=fake(),r=makeRecorder(g);r.start();const h=g.handlers.get(1);r.pause();r.resume();h.ok(fix(1));g.handlers.get(2).ok(fix(2));assert.equal(r.inspect().points,1)});
console.log(JSON.stringify({status:'PASS',tests:cases,passed:cases.length,total:cases.length,scope:'synthetic lifecycle spike only; no real GPS, no storage, no runtime modification'},null,2));
