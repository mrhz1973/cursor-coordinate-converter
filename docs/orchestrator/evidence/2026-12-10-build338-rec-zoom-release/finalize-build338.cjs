'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),a=require('node:assert/strict');
const root=__dirname,q=path.join(root,'build338-combined-candidate'),d=path.join(root,'build338-release-candidate'),sha=b=>crypto.createHash('sha256').update(b).digest('hex'),read=f=>fs.readFileSync(path.join(q,f));
a(!fs.existsSync(d));fs.mkdirSync(d);
const m=JSON.parse(read('MANIFEST.json')),pre=read('gps-integration-local.html');a.equal(sha(pre),m.releaseCandidateSha256);
const ops=[
{before:'body.gis-mode.gps-rec-hud #gpsRecorderDialog #gpsRecorderHead #gpsHudReturn{width:44px;height:44px;min-width:44px;min-height:44px;padding:0}',after:'body.gis-mode.gps-rec-hud #gpsRecorderDialog #gpsRecorderHead #gpsHudReturn{width:44px;height:44px;min-width:44px;min-height:44px;max-width:44px;max-height:44px;margin:0;padding:0}\nbody.gis-mode.gps-rec-hud #gpsRecorderDialog #gpsRecorderHead #gpsHudReturn.app-modal-close::before{content:"\u00d7"!important;display:block!important;color:var(--text);font-size:17px}'},
{before:'<button type="button" id="gpsHudReturn" class="gps-head-control" hidden data-gps-aria="hudReturn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>',after:'<button type="button" id="gpsHudReturn" class="gps-head-control app-modal-close" hidden data-gps-aria="hudReturn"></button>'}
];
function apply(s,ops){for(const o of ops){a.equal(s.split(o.before).length,2,'anchor '+o.before.slice(0,80));s=s.replace(o.before,()=>o.after)}return s}
const s=apply(pre.toString('utf8'),ops),b=Buffer.from(s),h=sha(b),all=JSON.parse(read('COMBINED-DELTA.json')).concat(ops);
const base=fs.readFileSync(path.join(root,'gps-integration-local.html'));a.equal(sha(base),m.baseSha256);a.equal(apply(base.toString('utf8'),all),s);a.equal(apply(s,[...all].reverse().map(x=>({before:x.after,after:x.before}))),base.toString('utf8'));
fs.writeFileSync(path.join(d,'gps-integration-local.html'),b);
fs.writeFileSync(path.join(d,'FINAL-DELTA.json'),JSON.stringify(all,null,2)+'\n');
fs.writeFileSync(path.join(d,'BUILD-RECEIPT.json'),JSON.stringify({experimentSha256:h,build:338},null,2)+'\n');
const files=['hud-tests.js','finish-tests.js','run-mobile-ux.cjs','run-mobile-finish.cjs','check-inline.cjs','qa-zoom-r2.cjs','qa-zoom-r2-supplement.cjs','qa-zoom-r2-regression-qualified.cjs','qa-zoom-r2-gesture-qualified.cjs'];
const inputs=[];
for(const f of files){
 const original=read(f);let t=original.toString('utf8');
 if(f.startsWith('qa-zoom-')){a.equal(t.split(m.releaseCandidateSha256).length,3);t=t.split(m.releaseCandidateSha256).join(h)}
 if(f==='hud-tests.js'){
   const anchor='const x=H$("gpsHudReturn"),r=x.getBoundingClientRect(),head=H$("gpsRecorderHead").getBoundingClientRect();';
   a.equal(t.split(anchor).length,2);
   t=t.replace(anchor,anchor+'\n   ha(x.classList.contains("app-modal-close")&&x.type==="button"&&!x.querySelector("svg")&&getComputedStyle(x,"::before").content.includes("\\u00d7")&&getComputedStyle(x,"::before").display!=="none","canonical close glyph");');
 }
 const output=Buffer.from(t);fs.writeFileSync(path.join(d,f),output);inputs.push({file:f,sourceSha256:sha(original),adaptedSha256:sha(output)});
}
const manifest={...m,preReviewCandidateSha256:m.releaseCandidateSha256,releaseCandidateSha256:h,releaseCandidateBytes:b.length,deltaCount:{...m.deltaCount,reviewClose:2},reviewClose:'standard app-modal-close CSS pseudo-element, no SVG, dedicated existing handler, 44px geometry',finalRunnerInputs:inputs,reviewStatus:'PENDING_FINAL_QA'};
fs.writeFileSync(path.join(d,'MANIFEST.json'),JSON.stringify(manifest,null,2)+'\n');
console.log('FINAL_BUILD338_SHA='+h+' BYTES='+b.length+' DELTA='+all.length);
