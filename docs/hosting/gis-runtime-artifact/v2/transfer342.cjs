'use strict';
// Compare transferred representations in memory. No web server, cache or
// filesystem content changes. Results are not production timing predictions.
const cp=require('node:child_process');
const z=require('node:zlib');
const {createHash}=require('node:crypto');
const assert=require('node:assert/strict');
const {source,sha}=require('./profile342.cjs');
const info={node:process.version,platform:process.platform,verified:[]};
for(const [build,ref,pin] of [
  [337,'02b5a7b80305057300b66047eaa940a59127281e','40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960'],
  [342,source,sha]
]){
  const b=cp.execFileSync('git',['--no-lazy-fetch','show',ref+':coordinate_converter Claude.html'],
    {maxBuffer:16*1024*1024,windowsHide:true});
  assert.equal(createHash('sha256').update(b).digest('hex'),pin);
  const scripts=[...b.toString('utf8').matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
  const igm=scripts.find(s=>s.includes('Istituto Geografico Militare')&&s.trim().startsWith('{"attribution"'));
  const row={build,ref,sha256:pin,html:b.length,igm:Buffer.byteLength(igm.trim()),variants:[]};
  for(const [format,level] of [['gzip',1],['gzip',6],['gzip',9],['br',6],['br',9],['br',11]]){
    const data=format==='gzip'?z.gzipSync(b,{level}):z.brotliCompressSync(b,{params:{
      [z.constants.BROTLI_PARAM_MODE]:z.constants.BROTLI_MODE_TEXT,
      [z.constants.BROTLI_PARAM_QUALITY]:level
    }});
    const restored=format==='gzip'?z.gunzipSync(data):z.brotliDecompressSync(data);
    assert.ok(restored.equals(b));
    row.variants.push({format,level,bytes:data.length,identical:true});
  }
  info.verified.push(row);
}
console.log(JSON.stringify(info,null,2));
