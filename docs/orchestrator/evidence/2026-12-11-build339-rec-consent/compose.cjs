'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),vm=require('node:vm');
const repo=process.argv[2],out=process.argv[3],data=JSON.parse(fs.readFileSync(process.argv[4],'utf8'));
const git='C:\\Program Files\\Git\\cmd\\git.exe',g=(...a)=>cp.execFileSync(git,['-C',repo,...a],{windowsHide:true,maxBuffer:32*1024*1024});
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),ok=(v,m)=>{if(!v)throw Error(m)};
const expectedHead='fc0e7d8456812494073a2e16db1e8e1bc33ebd0d';
ok(g('rev-parse','HEAD').toString().trim()===expectedHead,'base HEAD');
ok(g('branch','--show-current').toString().trim()==='candidate/gis-rec-consent-339','branch guard');
ok(g('status','--porcelain').toString().trim()==='','clean workspace required');
const runtime=path.join(repo,'coordinate_converter Claude.html'),base=fs.readFileSync(runtime),baseText=base.toString('utf8');
ok(Buffer.from(baseText).equals(base)&&sha(base)===data.compass.baseSha256,'base runtime identity');
function replaceExact(s,before,after){ok(typeof before==='string'&&typeof after==='string'&&before!==after,'invalid delta');ok(s.split(before).length===2,'replacement not unique: '+before.slice(0,100));return s.replace(before,()=>after)}
const compose=(s,d)=>d.reduce((t,x)=>replaceExact(t,x.before,x.after),s);
const reverse=(s,d)=>[...d].reverse().reduce((t,x)=>replaceExact(t,x.after,x.before),s);
const prior=data.prior;
ok(prior.length===25,'prior delta count');
const baselineText=reverse(baseText,prior),baseline=Buffer.from(baselineText);
ok(sha(baseline)==='40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960'&&baseline.length===11557899,'prior bundle reverse not exact');
ok(compose(baselineText,prior)===baseText,'prior forward not exact');
const compass=data.compass.replacements;
ok(compass.length===1&&compass[0].before.replace('   enableCompassForRecorder();\n','')===compass[0].after,'compass scope not exact');
const experiment=compose(baseText,compass);
ok(sha(Buffer.from(experiment))===data.compass.candidateSha256,'qualified experimental bytes differ');
const metadata=[
 {before:'const APP_BUILD_NUM = 338;',after:'const APP_BUILD_NUM = 339;'},
 {before:'const APP_BUILD_DETAIL = "REC mobile: comandi e campionamento; continuit\u00e0 zoom out da cache.";',after:'const APP_BUILD_DETAIL = "REC mobile: apertura senza sensori; continuit\u00e0 zoom out da cache.";'}
];
const delta=[...compass,...metadata],final=compose(baseText,delta),candidate=Buffer.from(final);
ok(reverse(final,delta)===baseText&&reverse(reverse(final,delta),prior)===baselineText,'full bundle reverse mismatch');
ok(reverse(final,metadata)===experiment,'metadata-only qualification mismatch');
let inline=0;
for(const m of final.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)){
 if(/type\s*=\s*['"](?:application\/(?:json|ld\+json)|importmap)/i.test(m[1]))continue;
 ok(!/\bsrc\s*=/i.test(m[1]),'external script');
 new vm.Script(m[2],{filename:'inline-'+(++inline)+'.js'});
}
ok(inline===2,'inline script count');
const invariants=['fetch','watchPosition','getCurrentPosition','localStorage.setItem','indexedDB.open','state.mapWaypoints'];
const counts={};
for(const k of invariants){const count=s=>s.split(k).length-1;counts[k]={old:count(baseText),new:count(final)};ok(counts[k].old===counts[k].new,'unexpected reference count '+k)}
const receipt={schema:'TMAR_GIS_RELEASE_COMPOSITION_V1',block:'GPS-REC-HUD-A',build:339,previousBuild:338,baseHead:expectedHead,baseSha256:sha(base),baseBytes:base.length,liveBaselineSha256:sha(baseline),liveBaselineBytes:baseline.length,qualifiedCompassSha256:sha(Buffer.from(experiment)),candidateSha256:sha(candidate),candidateBytes:candidate.length,priorReplacementCount:prior.length,deltaReplacementCount:delta.length,fullReverseExact:true,metadataReverseExact:true,inlineSyntaxPass:2,referenceCounts:counts,scope:'Only verified compass-open fix and build metadata over exact Build338. Previous full delta reversed to Build337.',releaseAuthorized:false};
fs.mkdirSync(out,{recursive:false});
fs.writeFileSync(path.join(out,'COMPOSITION.json'),JSON.stringify(receipt,null,2)+'\n');
fs.writeFileSync(path.join(out,'DELTA.json'),JSON.stringify(delta,null,2)+'\n');
fs.writeFileSync(runtime,candidate);
ok(g('status','--porcelain').toString().trim()==='M "coordinate_converter Claude.html"','scope mismatch');
g('diff','--check');
fs.writeFileSync(path.join(out,'RUNTIME.patch'),g('diff','--no-ext-diff','--','coordinate_converter Claude.html'));
console.log('COMPOSITION '+JSON.stringify(receipt));
