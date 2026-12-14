'use strict';
// Exact committed candidate. Reuse the sensor and data checks without enabling
// the 343 preview transformer or substituting any HTML in the browser.
const assert=require('node:assert/strict');
const gps=require('./gps_start343.cjs');
exports.source='1ed89672d82b1e6c1fa552da537775c89cc4349f';
exports.sha='96170c2bb917d9d2eec1028618760a971fe2fcbeb6a6193c3c5272b71783d6ee';
exports.build=345;
exports.sensors=gps.sensors;
exports.pin=git=>{
  const id=(...a)=>git(...a).toString().trim();
  const old='eb6fc36a006e45c64e35339ae5fb5fdb046f4534', f='coordinate_converter Claude.html';
  assert.equal(id('show','-s','--format=%P',exports.source),old);
  assert.equal(id('diff','--name-only',old,exports.source),f);
  assert.equal(id('rev-parse',old+':'+f),'a61e0d019d15b1db91a0f50e4e5981937e691a8d');
  assert.equal(id('rev-parse',exports.source+':'+f),'e46960b9cbf67061494da8f61af2447f26ad560d');
};
exports.run=async ctx=>{
  assert.ok(['--gps-start-345','--restore-345'].includes(ctx.scenario));
  const suite=ctx.scenario==='--restore-345'?require('./restore343.cjs'):gps;
  await suite.run({...ctx,candidate:exports});
  assert.equal(ctx.result.sha256,exports.sha);
  assert.equal(ctx.result.source,exports.source);
  for(const key of ['previewSha256','experimentalResponse','inputSha256','patchSha256']){
    assert.ok(!Object.hasOwn(ctx.result,key));
  }
};
