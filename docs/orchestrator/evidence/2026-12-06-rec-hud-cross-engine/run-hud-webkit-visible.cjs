const fs=require('node:fs'),http=require('node:http'),cp=require('node:child_process'),crypto=require('node:crypto');
const b=fs.readFileSync('gps-integration-local.html'),sha=crypto.createHash('sha256').update(b).digest('hex');
if(sha!=='9f6a8badc605f41af56caf42983da66870da277a5fa4e22a30c227c9f15d909f')throw Error('candidate hash');
const server=http.createServer((req,res)=>{if(req.url==='/gis'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; worker-src blob:; connect-src 'none'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'",'Cache-Control':'no-store'});res.end(b)}else{res.writeHead(404);res.end()}});
server.listen(0,'127.0.0.1',()=>{
 let out='',err='';const p=cp.spawn('./hud-webkit-visible',['http://127.0.0.1:'+server.address().port+'/gis','hud-tests.js'],{stdio:['ignore','pipe','pipe']});
 p.stdout.on('data',d=>out+=d);p.stderr.on('data',d=>err+=d);
 p.on('close',code=>{let r;try{r=JSON.parse(out.trim().split('\n').at(-1))}catch{r={status:'INCOMPLETE',error:'driver result unavailable',stderr:err.slice(-1000)}}Object.assign(r,{sha,engine:'WKWebView macOS',scope:'HUD R2 exact HTML, nonpersistent WKWebView, synthetic GPS, resized viewport; not physical iOS Safari',processExit:code});fs.writeFileSync('HUD-WEBKIT-VISIBLE-RESULTS.json',JSON.stringify(r,null,2));console.log(JSON.stringify(r));server.close();process.exit(r.status==='PASS'&&code===0?0:2)});
});
