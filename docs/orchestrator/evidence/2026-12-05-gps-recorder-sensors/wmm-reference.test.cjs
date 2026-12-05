'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const ctx=vm.createContext({Date,Math,Number});
vm.runInContext(fs.readFileSync(path.join(__dirname,'wmm-build331-reference.js'),'utf8')+';this.model=wmmGetModel;this.cof=WMM2025_COF;',ctx);
const fixtures=[
[2025,0,80,0,1.28],[2025,0,0,120,-0.16],[2025,0,-80,-120,68.78],
[2025,100,80,0,0.85],[2025,100,0,120,-0.15],[2025,100,-80,-120,68.21],
[2027.5,0,80,0,2.59],[2027.5,0,0,120,-0.24],[2027.5,0,-80,-120,68.49],
[2027.5,100,80,0,2.16],[2027.5,100,0,120,-0.23],[2027.5,100,-80,-120,67.93]];
const cases=fixtures.map(([year,km,lat,lon,expected])=>{
const d=new Date(Date.UTC(Math.floor(year),0,1)+(year%1)*365.25*86400000);
const field=ctx.model(d).point(lat,lon,km*1000);
const error=Math.abs(field.decl-expected);
return {year,km,lat,lon,expected,observed:field.decl,error,pass:error<=0.02};
});
const result={source:'NOAA NCEI WMM2025_TEST_VALUES.txt, consulted 2026-12-05',sourceUrl:'https://www.ncei.noaa.gov/sites/default/files/2025-02/WMM2025_TEST_VALUES.txt',runtime:'Build331 exact WMM slice lines 32151-32391',toleranceDegrees:0.02,modelEpoch:ctx.cof.epoch,modelStart:ctx.cof.start_date,modelEnd:ctx.cof.end_date,cases,passed:cases.filter(c=>c.pass).length,total:cases.length,scope:'model declination only, no hardware sensor or field accuracy certification'};
console.log(JSON.stringify(result,null,2));if(result.passed!==result.total)process.exitCode=1;