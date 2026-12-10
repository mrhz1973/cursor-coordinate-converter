'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process'),assert=require('node:assert/strict');
const root=__dirname,head='c0b2ac0c8fe23575fdec28ed6a0a9eb020d0092e',git=path.join(process.env.ProgramFiles,'Git','cmd','git.exe');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const get=p=>cp.execFileSync(git,['cat-file','blob',head+':'+p],{cwd:root,maxBuffer:40*1024*1024,windowsHide:true,env:{...process.env,GIT_TERMINAL_PROMPT:'0'}});
const base=get('coordinate_converter Claude.html'),baseSha='40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960',zoomSha='d19a17dcb74acddfa50cc7c3ecfcc262e8b65914f97bf99acbb2c194edc7257c',mobileSha='6d9a1c8df1999569b8e2d642d5518bf457f8595925b97682a90ad2908299093b';
assert.equal(sha(base),baseSha);
const zDir='docs/orchestrator/evidence/2026-12-10-zoom-out-continuity-r2/',mDir='docs/orchestrator/evidence/2026-12-10-rec-mobile-ux-r2/',fDir='docs/orchestrator/evidence/2026-12-07-rec-hud-337/';
const out=path.join(root,'build338-combined-candidate');assert(!fs.existsSync(out));fs.mkdirSync(out);
const zPrep=get(zDir+'prepare-zoom-r2.cjs'),zPrepSrc=zPrep.toString('utf8'),zAnchor="const b=Buffer.from(h);";
assert.equal(zPrepSrc.split(zAnchor).length,2);
const instrument=zPrepSrc.replace(zAnchor,"fs.writeFileSync(path.join(root,'ZOOM-OPS.json'),JSON.stringify(ops.map(([before,after])=>({before,after})),null,2)+'\\n');\n"+zAnchor);
fs.writeFileSync(path.join(out,'extract-zoom-ops.cjs'),instrument);
fs.writeFileSync(path.join(out,'gps-integration-local.html'),base);
cp.execFileSync(process.execPath,[path.join(out,'extract-zoom-ops.cjs')],{cwd:out,windowsHide:true});
const z=JSON.parse(fs.readFileSync(path.join(out,'ZOOM-OPS.json'),'utf8')),m=JSON.parse(get(mDir+'DELTA.json').toString('utf8')),mReceipt=JSON.parse(get(mDir+'INPUTS.json').toString('utf8'));
assert.equal(z.length,9);assert.equal(m.length,12);assert.equal(mReceipt.baseSha256,baseSha);assert.equal(mReceipt.candidateSha256,mobileSha);
function apply(s,ops){for(const x of ops){assert.equal(s.split(x.before).length,2,'anchor '+x.before.slice(0,90));s=s.replace(x.before,()=>x.after)}return s}
function reverse(s,ops){return apply(s,[...ops].reverse().map(x=>({before:x.after,after:x.before})))}
const b=base.toString('utf8');assert.equal(sha(Buffer.from(b)),baseSha);
const zz=apply(b,z),mm=apply(b,m);assert.equal(sha(Buffer.from(zz)),zoomSha);assert.equal(sha(Buffer.from(mm)),mobileSha);assert.equal(reverse(zz,z),b);assert.equal(reverse(mm,m),b);
const zm=apply(zz,m),mz=apply(mm,z);assert.equal(zm,mz,'overlap or order conflict');assert.equal(reverse(reverse(zm,m),z),b);
const meta=[{before:'const APP_BUILD_NUM = 337;',after:'const APP_BUILD_NUM = 338;'},{before:'const APP_BUILD_DETAIL = "REC: HUD mobile, timer compatto e tema condiviso.";',after:'const APP_BUILD_DETAIL = "REC mobile: comandi e campionamento; continuità zoom out da cache.";' }];
const final=apply(zm,meta);assert.equal(reverse(reverse(reverse(final,meta),m),z),b);
const candidate=Buffer.from(final),candidateSha=sha(candidate);
fs.writeFileSync(path.join(out,'gps-integration-local.html'),candidate);
fs.writeFileSync(path.join(out,'COMBINED-DELTA.json'),JSON.stringify([...z,...m,...meta],null,2)+'\n');
fs.writeFileSync(path.join(out,'BUILD-RECEIPT.json'),JSON.stringify({experimentSha256:candidateSha,build:338},null,2)+'\n');
const adapted=[];
function adaptFile(p,n,transform){const original=get(p),s=original.toString('utf8'),a=transform(s);const buf=Buffer.from(a);fs.writeFileSync(path.join(out,n),buf);adapted.push({path:p,output:n,sourceSha256:sha(original),adaptedSha256:sha(buf)});}
function one(s,a,b){assert.equal(s.split(a).length,2,'test anchor '+a);return s.replace(a,()=>b)}
adaptFile(mDir+'hud-tests.js','hud-tests.js',s=>one(s,'APP_BUILD_NUM===337','APP_BUILD_NUM===338'));
adaptFile(fDir+'finish-tests.js','finish-tests.js',s=>one(s,'eq(APP_BUILD_NUM,337)','eq(APP_BUILD_NUM,338)'));
for(const n of ['run-mobile-ux.cjs','run-mobile-finish.cjs'])adaptFile(mDir+n,n,s=>one(s,'Build337','Build338'));
for(const [dir,n] of [[zDir,'qa-zoom-r2.cjs'],[zDir,'qa-zoom-r2-supplement.cjs'],['docs/orchestrator/evidence/2026-12-10-zoom-out-regression-r2/','qa-zoom-r2-regression.cjs'],['docs/orchestrator/evidence/2026-12-10-zoom-out-regression-r2/','qa-zoom-r2-gesture.cjs']]){
 adaptFile(dir+n,n,s=>{
   // R2 source guards expect two separate pre-release files. The release runner uses the same combined file for both reads.
   s=one(s,"'"+baseSha+"'","'"+candidateSha+"'");
   s=one(s,"'"+zoomSha+"'","'"+candidateSha+"'");
   s=one(s,"'zoom-out-candidate-r2.html'","'gps-integration-local.html'");
   s=one(s,'APP_BUILD_NUM===337','APP_BUILD_NUM===338');
   if(s.includes("const mode=process.argv[2]||'baseline';"))s=one(s,"const mode=process.argv[2]||'baseline';","const mode='r2';");
   if(n==='qa-zoom-r2-supplement.cjs'&&s.includes("'ZOOM-'+mode.toUpperCase()+'-RESULTS.json'"))s=one(s,"'ZOOM-'+mode.toUpperCase()+'-RESULTS.json'","'ZOOM-R2-SUPPLEMENT-RESULTS.json'");
   return s;
 });
}
const manifest={head,baseSha256:baseSha,zoomSha256:zoomSha,mobileSha256:mobileSha,combinedDiagnosticSha256:sha(Buffer.from(zm)),releaseCandidateSha256:candidateSha,releaseCandidateBytes:candidate.length,build:338,block:'GPS-REC-HUD-A',deltaCount:{zoom:z.length,mobile:m.length,metadata:meta.length},composition:'both application orders produce identical bytes; reverse restores base',adapted,excluded:['cartography HTTPS','private HTTP cache'],status:'CANDIDATE_LOCAL_NOT_DEPLOYED'};
fs.writeFileSync(path.join(out,'MANIFEST.json'),JSON.stringify(manifest,null,2)+'\n');console.log('BUILD338_COMPOSITION_PASS '+JSON.stringify(manifest));