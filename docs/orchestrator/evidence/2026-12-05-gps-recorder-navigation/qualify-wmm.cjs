'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
const d=__dirname,oldPath=path.join(d,'..','GPS-SENSOR-SPIKE-20261205','wmm-build331-reference.js');
const old=fs.readFileSync(oldPath,'utf8'),sha=s=>crypto.createHash('sha256').update(s).digest('hex');
if(sha(old)!=='c39dfed8f15dab82f35d884cca74efb255f862dd2a00e922dbabb4cead350327')throw Error('WMM base SHA mismatch');
// Official NOAA WMM2025_TEST_VALUES.txt, lines 19-30. Synthetic reference locations, WGS84 ellipsoid height km.
// Columns: decimal year, km, lat, lon, X, Y, Z, H, F, I, D.
const vectors=[
[2025,0,80,0,6521.6,145.9,54791.5,6523.2,55178.5,83.21,1.28],
[2025,0,0,120,39677.8,-109.6,-10580.2,39677.9,41064.3,-14.93,-.16],
[2025,0,-80,240,6117.5,15751.9,-52022.5,16898.1,54698.2,-72,68.78],
[2025,100,80,0,6216,92.4,52598.8,6216.7,52964.9,83.26,.85],
[2025,100,0,120,37688.6,-96.2,-10152.1,37688.7,39032.1,-15.08,-.15],
[2025,100,-80,240,5907.6,14780.3,-49540.7,15917.1,52035,-72.19,68.21],
[2027.5,0,80,0,6500.8,294.5,54869.4,6507.5,55253.9,83.24,2.59],
[2027.5,0,0,120,39701.6,-167.4,-10381.8,39702,41036.9,-14.65,-.24],
[2027.5,0,-80,240,6200.7,15730.3,-51783.7,16908.3,54474.2,-71.92,68.49],
[2027.5,100,80,0,6196.7,233.8,52670.5,6201.1,53034.3,83.29,2.16],
[2027.5,100,0,120,37711.5,-148.7,-9969.8,37711.8,39007.4,-14.81,-.23],
[2027.5,100,-80,240,5984,14760.1,-49317.7,15927,51825.7,-72.1,67.93]
];
const anchor='dpcup[i] = x * dpcup[i2] - z * dpcup[i2] - k * dpcup[i1];';
const replacement='dpcup[i] = x * dpcup[i2] - z * pcup[i2] - k * dpcup[i1];';
if(old.split(anchor).length!==2)throw Error('WMM derivative anchor mismatch');
const updated=old.replace(anchor,replacement);
function qualify(src){
 const ctx=vm.createContext({Date,Math});vm.runInContext(src+';this.point=(t,lat,lon,alt)=>wmmGetModel(t).point(lat,lon,alt);',ctx);
 const fields=['x','y','z','h','f','incl','decl'];
 return vectors.map(([year,km,lat,lon,...expect])=>{
  const y=Math.floor(year),date=new Date(Date.UTC(y,0,1)+(year-y)*365.25*86400000);
  const v=ctx.point(date,lat,lon>180?lon-360:lon,km*1000),checks=fields.map((key,i)=>({key,reference:expect[i],actual:v[key],absError:Math.abs(v[key]-expect[i]),tolerance:i<5?.11:.011,pass:Math.abs(v[key]-expect[i])<=(i<5?.11:.011)}));
  return {year,km,lat,lon,checks,pass:checks.every(c=>c.pass)};
 });
}
const before=qualify(old),after=qualify(updated);
const summary=rows=>({vectors:rows.length,passed:rows.filter(r=>r.pass).length,componentPassed:rows.flatMap(r=>r.checks).filter(c=>c.pass).length,componentTotal:rows.length*7,maxErrorNT:Math.max(...rows.flatMap(r=>r.checks.filter(c=>c.tolerance>.1).map(c=>c.absError))),maxErrorDeg:Math.max(...rows.flatMap(r=>r.checks.filter(c=>c.tolerance<.1).map(c=>c.absError)))});
const report={status:after.every(r=>r.pass)?'PASS':'FAIL',source:'https://www.ncei.noaa.gov/sites/default/files/2025-02/WMM2025_TEST_VALUES.txt',sourceConsulted:'2026-12-05',oldSha256:sha(old),patchedSha256:sha(updated),change:{anchor,replacement},before:summary(before),after:summary(after),vectors:after,scope:'isolated WMM model slice; 12 NOAA reference vectors, seven field components; no device readings or deployment'};
fs.writeFileSync(path.join(d,'wmm-qualified-local.js'),updated,{flag:'wx'});
fs.writeFileSync(path.join(d,'WMM-QUALIFICATION.json'),JSON.stringify(report,null,2),{flag:'wx'});
console.log(JSON.stringify({status:report.status,before:report.before,after:report.after,patchedSha256:report.patchedSha256,failed:after.filter(x=>!x.pass).map(r=>({year:r.year,lat:r.lat,lon:r.lon,failures:r.checks.filter(c=>!c.pass)}))}));
process.exitCode=report.status==='PASS'?0:2;
