'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process');
const root=__dirname,base=path.join(root,'NAVIGATION-R2'),out=path.join(root,'NAVIGATION-R3');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),b=fs.readFileSync(path.join(base,'gps-integration-local.html'));
if(sha(b)!=='f3aa1174724db304aac4c5a6fc978daefc206e9caf010b20b17b936a2c22b5b3')throw Error('R2 exact base mismatch');
let s=b.toString('utf8');const changes=[];
function patch(a,z,label){let n=s.split(a).length-1;if(!n&&a.includes('\n')){a=a.replace(/\r?\n/g,'\r\n');n=s.split(a).length-1}if(n!==1)throw Error('anchor '+label+' count '+n);s=s.replace(a,()=>z);changes.push(label)}
patch('  function guard(e){\n    if(!lastMap||angle===null)return;\n    const el=e.target?.nodeType===1?e.target:e.target?.parentElement;',
'  function guard(e){\n    if(mode==="north")return;\n    const el=e.target?.nodeType===1?e.target:e.target?.parentElement;\n    if(!lastMap||angle===null){\n      // A fresh heading must not re-arm rotation in the middle of a north-up gesture.\n      if(el?.closest("#gpsRecorderDialog,#btnGpsRecorder"))return;\n      if(["pointerdown","mousedown","touchstart","click","keydown","wheel","drop"].includes(e.type))north();\n      return;\n    }','cancel pending orientation before legacy interaction');
if(fs.existsSync(out))throw Error('R3 exists');fs.mkdirSync(out);
fs.writeFileSync(path.join(out,'gps-integration-local.html'),s,{flag:'wx'});
const tail=s.lastIndexOf('\n</script>'),init=s.lastIndexOf('document.addEventListener("DOMContentLoaded", init);',tail),starts=[...s.matchAll(/^<script(?: [^>\r\n]*)?>\r?$/gm)].map(m=>({index:m.index,end:m.index+m[0].length})),start=starts.filter(v=>v.index<init).at(-1);
if(init<0||!start||tail<=start.end)throw Error('script marker');
const js=path.join(out,'main-check.js');fs.writeFileSync(js,s.slice(start.end,tail));cp.execFileSync(process.execPath,['--check',js],{stdio:'inherit'});fs.unlinkSync(js);
const receipt={scope:'local navigation experiment R3; not candidate/deploy',baseSha256:sha(b),experimentSha256:sha(Buffer.from(s)),bytes:Buffer.byteLength(s),changes};
fs.writeFileSync(path.join(out,'BUILD-RECEIPT.json'),JSON.stringify(receipt,null,2));console.log(JSON.stringify(receipt));
