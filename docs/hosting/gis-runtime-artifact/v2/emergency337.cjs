'use strict';
// Recovery-only identity. The original backup and this exact file are distinct.
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const source=exports.source='3a2e866072057d498ca21e8138790c40ab681f44';
const blob=exports.blob='9ba1ebdebe7acbee0062547c72b2ad00ee711e2b';
const sha=exports.sha='67a7f733c83b4641afba0f6d7b39e321df82b52e4c249ce209474f52d8ae9a6b';
exports.block='GIS-EMERGENCY-337E';
exports.bytes=git=>{
  const name='coordinate_converter Claude.html';
  const old='02b5a7b80305057300b66047eaa940a59127281e';
  const id=(...args)=>git(...args).toString().trim();
  assert.equal(id('show','-s','--format=%P',source),old);
  assert.equal(id('diff','--name-only',old,source),name);
  assert.equal(id('rev-parse',source+':'+name),blob);
  const data=git('show',source+':'+name);
  assert.equal(data.length,11558891);
  assert.equal(createHash('sha256').update(data).digest('hex'),sha);
  assert.ok(data.includes('const APP_BUILD_ID = "'+exports.block+'";'));
  return data;
};
