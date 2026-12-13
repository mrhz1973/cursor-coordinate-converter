'use strict';
// In-memory experiment only, served by the isolated CDP fixture. The derived
// response must not enter a package, an approval or the baseline evidence.
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const digest=data=>createHash('sha256').update(data).digest('hex');

module.exports=(html,result)=>{
  assert.equal(result.scope,'LAB_ONLY_ERASURE_VARIABLE_343');
  assert.equal(result.releaseAuthorized,false);
  assert.equal(digest(html),require('./gps_start343.cjs').sha);
  let src=html.toString('utf8');
  function replace(before,after){
    assert.equal(src.split(before).length,2,before.slice(0,70));
    src=src.replace(before,()=>after);
  }
  replace('    gisProfile.forWrite().setItem(STORAGE_KEY, JSON.stringify(payload));',`    const locationForRestart = gisGpsStart.snapshot();
    if (locationForRestart) payload.gpsReopenLab = locationForRestart;
    gisProfile.forWrite().setItem(STORAGE_KEY, JSON.stringify(payload));`);
  replace('  let enabled = false, point = null;',`  let enabled = false, point = null, loaded = false;
  function snapshot(){
    if (!loaded) {
      const saved = loadStore()?.gpsReopenLab;
      return valid(saved) ? {lat:saved.lat, lon:saved.lon, ts:saved.ts} : null;
    }
    return enabled && state.persist ? point : null;
  }`);
  replace(`      if (!on) storage.setItem(GPS_START_KEY, "off");
      else if (next) storage.setItem(GPS_START_KEY, JSON.stringify(next));
      else storage.removeItem(GPS_START_KEY);`,`      const raw = storage.getItem(STORAGE_KEY);
      const record = raw === null ? {} : JSON.parse(raw);
      if (!record || typeof record !== "object" || Array.isArray(record)) throw Error("bad record");
      if (next) record.gpsReopenLab = next;
      else delete record.gpsReopenLab;
      storage.setItem(STORAGE_KEY, JSON.stringify(record));
      if (!on) storage.setItem(GPS_START_KEY, "off");
      else if (storage.getItem(GPS_START_KEY) !== null) storage.removeItem(GPS_START_KEY);`);
  replace('    enabled = raw !== "off";',`    if (raw !== null && raw !== "off") throw Error("fixture requires a clean profile");
    if (raw === null) raw = JSON.stringify(loadStore()?.gpsReopenLab) ?? null;
    loaded = true;
    enabled = raw !== "off";`);
  replace('return Object.freeze({bind, remember, center, forget, sync});',
          'return Object.freeze({bind, remember, center, forget, sync, snapshot});');
  // Visible identity even if an assertion stops the test mid-session.
  replace('const gisGpsStart = (function(){',`if (location.origin !== "https://tmar-handover.invalid") throw Error("lab only");
document.documentElement.dataset.gisLab = "erasure";
const gisGpsStart = (function(){`);
  const derived=Buffer.from(src);
  const sha=digest(derived);
  assert.notEqual(sha,digest(html));
  if(result.experimentalResponse)assert.equal(result.experimentalResponse,sha);
  result.experimentalResponse=sha;
  return derived;
};
