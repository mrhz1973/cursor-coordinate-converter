'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto');
const root=__dirname,git=path.join(process.env.ProgramFiles,'Git','cmd','git.exe'),h='73dae3caac35888d44842eb0d4c96458b820718f',dir='docs/orchestrator/evidence/2026-12-07-rec-hud-337/';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function get(p){return cp.execFileSync(git,['cat-file','blob',h+':'+p],{cwd:root,maxBuffer:40*1024*1024,windowsHide:true,env:{...process.env,GIT_TERMINAL_PROMPT:'0'}})}
const b=get('coordinate_converter Claude.html'),expected='40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960';
if(sha(b)!==expected||b.length!==11557899)throw Error('runtime identity mismatch');
fs.writeFileSync(path.join(root,'gps-integration-local.html'),b);
fs.writeFileSync(path.join(root,'BUILD-RECEIPT.json'),JSON.stringify({experimentSha256:expected,sourceHead:h}));
const edge=path.join(process.env['ProgramFiles(x86)'],'Microsoft','Edge','Application','msedge.exe');
if(!fs.existsSync(edge))throw Error('Edge missing');
const receipt={head:h,runtimeSha256:expected,runtimeBytes:b.length,edge,inputs:{}};
for(const [kind,test] of [['hud','hud-tests.js'],['finish','finish-tests.js']]){
 const tb=get(dir+test);fs.writeFileSync(path.join(root,test),tb);
 if(kind==='hud'&&sha(tb)!=='698eb1b74749b0deced83133892b89dc31861933b7618d5035603ca2e304b115')throw Error('HUD test hash mismatch');
 const name='run-'+kind+'-live337-r2.cjs',original=get(dir+name);let src=original.toString('utf8');
 function replace(a,b){if(src.split(a).length!==2)throw Error('adapter anchor '+a);src=src.replace(a,()=>b)}
 replace("'/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'",JSON.stringify(edge));
 replace('isolated macOS Edge','isolated Windows Edge');
 replace('blockedSecondary:0','blockedSecondary:0,interceptErrors:[]');
 replace(".catch(()=>{})}\n if(m.method==='Network.responseReceived'",".catch(e=>report.interceptErrors.push(String(e).slice(0,180)))}\n if(m.method==='Network.responseReceived'");
 replace('&&!report.consoleErrors.length&&report.verifiedDocuments','&&!report.consoleErrors.length&&!report.interceptErrors.length&&report.verifiedDocuments');
 const out='run-'+kind+'-win.cjs';
 fs.writeFileSync(path.join(root,out),src);
 receipt.inputs[kind]={testSha256:sha(tb),originalRunnerSha256:sha(original),windowsRunnerSha256:sha(Buffer.from(src))};
}
fs.writeFileSync(path.join(root,'WIN-INPUTS.json'),JSON.stringify(receipt,null,2));console.log('PINNED_INPUTS '+JSON.stringify(receipt));