'use strict';
// Exact committed candidate. Reuse the sensor and data checks without enabling
// the 343 preview transformer or substituting any HTML in the browser.
const assert=require('node:assert/strict');
const gps=require('./gps_start343.cjs');
exports.source='ba8d6ae2d8647e31d8f8a391e054ba630921cce1';
exports.sha='83322445e21d1862f2363458da85683c080705cc7bd5890d8026fa1b8144ab5a';
exports.build=344;
exports.sensors=gps.sensors;
exports.pin=git=>{
  const id=(...a)=>git(...a).toString().trim();
  const old='c3c2ccda268862946906acfcd1b89170cb644a76', f='coordinate_converter Claude.html';
  assert.equal(id('show','-s','--format=%P',exports.source),old);
  assert.equal(id('diff','--name-only',old,exports.source),f);
  assert.equal(id('rev-parse',old+':'+f),'f607854efd37748f09f7d8ff4c3150ae08d6342b');
  assert.equal(id('rev-parse',exports.source+':'+f),'a61e0d019d15b1db91a0f50e4e5981937e691a8d');
};
exports.run=async ctx=>{
  assert.ok(['--gps-start-344','--restore-344'].includes(ctx.scenario));
  const suite=ctx.scenario==='--restore-344'?require('./restore343.cjs'):gps;
  await suite.run({...ctx,candidate:exports});
  assert.equal(ctx.result.sha256,exports.sha);
  assert.equal(ctx.result.source,exports.source);
  for(const key of ['previewSha256','experimentalResponse','inputSha256','patchSha256']){
    assert.ok(!Object.hasOwn(ctx.result,key));
  }
};
