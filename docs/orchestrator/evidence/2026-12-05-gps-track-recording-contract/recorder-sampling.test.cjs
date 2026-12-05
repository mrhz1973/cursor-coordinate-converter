'use strict';
const assert=require('node:assert/strict');
const modes=new Set(['time','distance','and','or']);
function validated(p){if(!p||!modes.has(p.mode)||!Number.isFinite(p.seconds)||p.seconds<1||p.seconds>3600||!Number.isFinite(p.metres)||p.metres<1||p.metres>100000||!(p.accuracy===null||Number.isFinite(p.accuracy)&&p.accuracy>0&&p.accuracy<=10000))throw Error('invalid settings');return {...p}}
function distance(a,b){const r=Math.PI/180,h=Math.sin((b.lat-a.lat)*r/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin((b.lon-a.lon)*r/2)**2;return 6371000*2*Math.asin(Math.sqrt(Math.max(0,Math.min(1,h))))}
function create(p){const cfg=validated(p);let last=null,latest=-Infinity;return {newSegment(){last=null},consider(f){if(!f||!Number.isFinite(f.lat)||Math.abs(f.lat)>90||!Number.isFinite(f.lon)||Math.abs(f.lon)>180||!Number.isFinite(f.ts)||f.ts<0||f.ts<=latest||!Number.isFinite(f.accuracy)||f.accuracy<0)return 'invalid';latest=f.ts;if(cfg.accuracy!==null&&f.accuracy>cfg.accuracy)return 'accuracy';if(last===null){last={...f};return 'record'}let t=f.ts-last.ts>=cfg.seconds*1000,d=distance(last,f)>=cfg.metres;let keep={time:t,distance:d,and:t&&d,or:t||d}[cfg.mode];if(keep){last={...f};return 'record'}return 'interval'}}}
const fix=(ts,m=0,accuracy=3)=>({ts,lat:0,lon:m/111194.92664455874,accuracy});
const mk=(mode,accuracy=null)=>create({mode,seconds:5,metres:5,accuracy});
const tests=[];const test=(name,fn)=>{fn();tests.push({name,pass:true})};
test('time uses elapsed interval',()=>{const r=mk('time');assert.equal(r.consider(fix(0)),'record');assert.equal(r.consider(fix(4000,100)),'interval');assert.equal(r.consider(fix(5000)),'record')});
test('distance independent of elapsed time',()=>{const r=mk('distance');r.consider(fix(0));assert.equal(r.consider(fix(1000,3)),'interval');assert.equal(r.consider(fix(2000,6)),'record')});
test('AND requires both intervals',()=>{const r=mk('and');r.consider(fix(0));assert.equal(r.consider(fix(1000,10)),'interval');assert.equal(r.consider(fix(5000,2)),'interval');assert.equal(r.consider(fix(6000,6)),'record')});
test('OR accepts either and resets baseline',()=>{const r=mk('or');r.consider(fix(0));assert.equal(r.consider(fix(1000,6)),'record');assert.equal(r.consider(fix(5000,7)),'interval');assert.equal(r.consider(fix(6000,7)),'record')});
test('quality gate applies to first fix too',()=>{const r=mk('time',10);assert.equal(r.consider(fix(0,0,12)),'accuracy');assert.equal(r.consider(fix(1000,0,10)),'record')});
test('quality gate optional',()=>{const r=mk('time');assert.equal(r.consider(fix(0,0,900)),'record')});
test('resume begins new segment without interpolation',()=>{const r=mk('and');r.consider(fix(0));r.newSegment();assert.equal(r.consider(fix(1,1000)),'record')});
test('invalid and stale timestamps rejected',()=>{const r=mk('time');r.consider(fix(100));assert.equal(r.consider(fix(100)),'invalid');assert.equal(r.consider(fix(99)),'invalid');assert.equal(r.consider({...fix(101),lat:91}),'invalid');assert.equal(r.consider({...fix(101),accuracy:NaN}),'invalid')});
test('settings reject coercion and unsupported values',()=>{for(const p of [{mode:'auto',seconds:5,metres:5,accuracy:null},{mode:'time',seconds:'5',metres:5,accuracy:null},{mode:'and',seconds:0,metres:5,accuracy:null},{mode:'or',seconds:5,metres:5,accuracy:-1}])assert.throws(()=>create(p))});
test('antimeridian distance remains finite and short',()=>{const m=distance({lat:0,lon:179.999},{lat:0,lon:-179.999});assert.ok(m>200&&m<250)});
console.log(JSON.stringify({status:'PASS',tests,passed:tests.length,total:tests.length,scope:'synthetic sampling policy only; no GPS, runtime, sensors, storage or map mutations'},null,2));
