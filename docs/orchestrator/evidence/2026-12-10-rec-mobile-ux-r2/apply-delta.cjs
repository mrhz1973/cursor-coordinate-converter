'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const [basePath,outPath]=process.argv.slice(2);
assert(basePath&&outPath&&path.resolve(basePath)!==path.resolve(outPath),'usage: node apply-delta.cjs BASE OUTPUT');
assert(!fs.existsSync(outPath),'output already exists');
const b=fs.readFileSync(basePath),d=JSON.parse(fs.readFileSync(path.join(__dirname,'DELTA.json'),'utf8')),m=JSON.parse(fs.readFileSync(path.join(__dirname,'INPUTS.json'),'utf8'));
assert.equal(sha(b),m.baseSha256);
let s=b.toString('utf8');
assert.equal(sha(Buffer.from(s)),m.baseSha256);
for(const x of d){assert.equal(s.split(x.before).length,2,'delta anchor');s=s.replace(x.before,()=>x.after);}
const out=Buffer.from(s);
assert.equal(sha(out),m.candidateSha256);
assert.equal(out.length,m.candidateBytes);
for(const x of [...d].reverse()){assert.equal(s.split(x.after).length,2,'reverse anchor');s=s.replace(x.after,()=>x.before);}
assert.equal(sha(Buffer.from(s)),m.baseSha256);
fs.writeFileSync(outPath,out,{flag:'wx'});
console.log('DELTA_VERIFIED '+m.candidateSha256);