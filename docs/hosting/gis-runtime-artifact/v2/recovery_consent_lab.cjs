'use strict';
// Isolated experiment. No file output, version number, publishable identity or
// browser storage edits. Reconstruct the consent logic only from pinned Git bytes.
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const sha=b=>createHash('sha256').update(b).digest('hex');
const name=':coordinate_converter Claude.html';
const old=exports.baseline='02b5a7b80305057300b66047eaa940a59127281e';
const control='1bb37c5520874126e9f01e4ea7b1231e7c9fe845';
const consent='834dd3f4a20f3c63f3a6ba1434c7b9b30854f640';
const original=exports.inputSha='40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960';
const expected=exports.labSha='8095d00abb73624610028bf5206b4862b73f17434d3770c5e81582b9dd4407ce';
// Baseline offset, removed, old control offset, consent offset, added.
// Exclude the two version declarations of the donor.
const spans=[
  [7,0,7,7,1],
  [13,1,13,14,0],
  [13890,1,13909,13909,1],
  [19937,1,19955,19955,3],
  [25632,1,25650,25652,3],
  [29600,1,29618,29622,1],
  [79934,1,79994,79998,1],
  [83344,0,83404,83408,18],
  [83797,5,83857,83879,1],
  [83826,7,83886,83904,1],
  [106076,0,106136,106148,1],
  [106085,1,106145,106158,1],
  [106088,0,106148,106161,2],
  [106097,0,106157,106172,1],
  [106101,1,106161,106177,2],
  [108912,1,108972,108989,1],
];
exports.preview=(git,bytes)=>{
  assert.ok(['--lab-recovery-consent','--lab-recovery-data'].includes(process.argv[2]));
  assert.equal(sha(bytes),original);
  assert.ok(bytes.equals(git('show',old+name)));
  assert.equal(git('rev-parse',consent+'^').toString().trim(),control);
  const prior=git('show',control+name),next=git('show',consent+name);
  assert.equal(sha(prior),'305d1e9939aec320413a36f03baefdacff308d0793db15f89adf20a426ba0608');
  assert.equal(sha(next),'d4c3692e985c2f7248d32e9817048249a7c68979715ae29fbf04b0cfb545118b');
  const lines=b=>b.toString('utf8').split('\n');
  const src=lines(bytes),a=lines(prior),b=lines(next),out=src.slice();
  const edits=spans.map(([at,n,i,j,m])=>{
    assert.deepEqual(src.slice(at-4,at+n+4),a.slice(i-4,i+n+4));
    return [at,n,b.slice(j,j+m)];
  });
  edits.push([27159,2,['const APP_BUILD_ID = "GIS-LAB-RECOVERY-ONLY";',
    'const APP_BUILD_DETAIL = "Solo prova locale di recupero. Nessuna pubblicazione.";']],
    [27162,1,['const APP_BUILD_NUM = "LAB";']]);
  edits.sort((a,b)=>a[0]-b[0]);
  for(const [start,count,parts] of edits.slice().reverse())out.splice(start,count,...parts);
  const preview=Buffer.from(out.join('\n'));
  assert.equal(sha(preview),expected);
  assert.equal(preview.length,11558881);
  for(const [start,count,parts] of edits)out.splice(start,parts.length,...src.slice(start,start+count));
  assert.ok(Buffer.from(out.join('\n')).equals(bytes));
  return preview;
};
