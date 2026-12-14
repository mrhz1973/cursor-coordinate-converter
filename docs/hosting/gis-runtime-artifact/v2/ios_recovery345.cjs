'use strict';
// Compose only the measurement functions. No LAB code or layout manipulation.
const assert=require('node:assert/strict');
const field=require('./field341.cjs');
const scenario=require('./ios_field344.cjs');
const interruption=require('./ios_pause344.cjs');
const retry=require('./ios_retry.cjs');
const args=process.argv.slice(2);
assert.ok(args.length===1&&['field','phone','tablet'].includes(args[0]));
const helpers=Object.entries({sensors:field.sensors,...field.fixtures})
  .map(([k,fn])=>k+':'+fn.toString()).join(',');
const run=(fn,param)=>'('+fn.toString()+')({'+helpers+'},'+param+');\n';
const identity="345,'GIS-GPS-RECOVERY-A'";
let js=run(scenario,identity);
if(args[0]!=='field')js+=run(interruption,identity);
if(args[0]==='phone')js+=run(retry,"'345'");
assert.doesNotMatch(js,/hudTrial|MutationObserver|\.append\(|\.insertBefore\(|\.after\(|\.before\(|innerHTML/);
process.stdout.write(js);
