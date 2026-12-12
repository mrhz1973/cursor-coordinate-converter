'use strict';
// Process-local experiment only. This responder understands just the queries
// of the test client. It is NOT an operational resolver, CA or web server.
const assert = require('node:assert/strict');
const cp = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const tls = require('node:tls');
const net = require('node:net');
const dgram = require('node:dgram');
const {Resolver} = require('node:dns/promises');
const {once} = require('node:events');
const name = process.env.GIS_V2_TEST_NAME;
assert.match(name,/^gis-test-[a-f0-9]{8}\.internal$/);
const openssl=process.platform==='win32'?'C:\\Program Files\\Git\\usr\\bin\\openssl.exe':'openssl';
const loop='127.0.0.1',outside='unrelated.invalid',sub='nested.'+name;
const output={scope:'LOOPBACK_ONLY / ephemeral trust and synthetic DNS / no OS changes',
  start:new Date(),platform:process.platform,node:process.version,tests:[],status:'INCOMPLETE'};
const pass=s=>output.tests.push(s);
const B=Buffer;
function word(n){const b=B.alloc(2);b.writeUInt16BE(n);return b}
function dnsAnswer(b,tcp){
  assert.ok(b.length>=17&&b.length<512);
  assert.equal(b.readUInt16BE(4),1);
  let i=12;
  const labels=[];
  while(i<b.length && b[i]){
    const len=b[i++];assert.ok(len<=63 && i+len<b.length);
    labels.push(b.toString('ascii',i,i+len));i+=len;
  }
  assert.ok(i+5<=b.length);i++;
  const owner=labels.join('.').toLowerCase(), type=b.readUInt16BE(i);
  assert.equal(b.readUInt16BE(i+2),1);
  const question=b.subarray(12,i+4);
  // First A answer is truncated deliberately, testing TCP retry on this
  // single configured server. AAAA = no data. Unrelated names = REFUSED.
  const known=owner===name && [1,28].includes(type);
  const value=known&&type===1&&tcp;
  const flags=!known?0x8005:type===1&&!tcp?0x8600:0x8400;
  const header=B.concat([b.subarray(0,2),word(flags|(b.readUInt16BE(2)&0x100)),
    word(1),word(value?1:0),word(0),word(0)]);
  const a=B.from([0xc0,12,0,1,0,1,0,0,0,60,0,4,127,0,0,1]);
  return B.concat([header,question,value?a:B.alloc(0)]);
}
async function checkDNS(){
  const udp=dgram.createSocket('udp4');
  let truncated=0,fallback=0;
  const tcp=net.createServer(socket=>{
    socket.setTimeout(2000,()=>socket.destroy());
    let data=B.alloc(0);
    socket.on('error',()=>socket.destroy());
    socket.on('data',part=>{
      data=B.concat([data,part]);
      if(data.length<2||data.length<2+data.readUInt16BE(0))return;
      try{
        const answer=dnsAnswer(data.subarray(2),true);
        fallback++;
        socket.end(B.concat([word(answer.length),answer]));
      }catch{socket.destroy()}
    });
  });
  tcp.listen(0,loop);await once(tcp,'listening');
  try{
    const port=tcp.address().port;
    udp.on('message',(packet,peer)=>{
      if(peer.address!==loop)return;
      try{
        const answer=dnsAnswer(packet,false);
        if(answer[2]&2)truncated++;
        udp.send(answer,peer.port,loop);
      }catch{}
    });
    udp.bind(port,loop);await once(udp,'listening');
    const r=new Resolver({tries:1,timeout:3500});
    r.setServers([loop+':'+port]);
    const answers=await r.resolve4(name,{ttl:true});
    assert.deepEqual(answers,[{address:loop,ttl:60}]);
    assert.ok(truncated>0&&fallback>0);pass('A only to fixture, UDP truncation followed by TCP');
    await assert.rejects(r.resolve6(name),{code:'ENODATA'});pass('no AAAA');
    await assert.rejects(r.resolve4(outside),{code:'EREFUSED'});pass('unrelated zone refused');
    await assert.rejects(r.resolve4(sub),{code:'EREFUSED'});pass('no wildcard');
    return answers[0].address;
  }finally{udp.close();tcp.close()}
}
function ephemeral(){
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'gis-issuer-'));
  function run(...args){
    cp.execFileSync(openssl,args,{cwd:tmp,windowsHide:true,timeout:12000,
      stdio:['ignore','ignore','pipe']});
  }
  const read=id=>fs.readFileSync(path.join(tmp,id));
  const key=['-nodes','-newkey','ec','-pkeyopt','ec_paramgen_curve:prime256v1'];
  let serial=1;
  function issue(id,parent,extensions){
    run('req','-new',...key,'-subj','/CN=Ephemeral GIS '+id,'-keyout',id+'.key','-out',id+'.csr');
    fs.writeFileSync(path.join(tmp,id+'.ext'),extensions.join('\n')+'\n',{mode:0o600});
    run('x509','-req','-in',id+'.csr','-CA',parent+'.crt','-CAkey',parent+'.key',
      '-set_serial',String(++serial),'-days','1','-sha256','-extfile',id+'.ext','-out',id+'.crt');
  }
  try{
    run('req','-new','-x509',...key,'-subj','/CN=Ephemeral GIS lab root','-days','1',
      '-addext','basicConstraints=critical,CA:TRUE,pathlen:1',
      '-addext','keyUsage=critical,keyCertSign,cRLSign','-keyout','root.key','-out','root.crt');
    issue('issuer','root',['basicConstraints=critical,CA:TRUE,pathlen:0',
      'keyUsage=critical,keyCertSign,cRLSign','extendedKeyUsage=serverAuth',
      'nameConstraints=critical,permitted;DNS:'+name+',excluded;DNS:.'+name+
        ',excluded;IP:0.0.0.0/0.0.0.0,excluded;IP:0:0:0:0:0:0:0:0/0:0:0:0:0:0:0:0']);
    const items={};
    for(const [id,alt] of [['test','DNS:'+name],['sibling','DNS:'+outside],
                            ['child','DNS:'+sub],['addr','IP:127.0.0.1']]){
      issue(id,'issuer',['basicConstraints=critical,CA:FALSE','keyUsage=critical,digitalSignature',
        'extendedKeyUsage=serverAuth','subjectAltName='+alt]);
      items[id]={key:read(id+'.key'),cert:B.concat([read(id+'.crt'),read('issuer.crt')])};
    }
    return {items,ca:read('root.crt')};
  }finally{
    assert.equal(path.dirname(tmp),path.resolve(os.tmpdir()));
    assert.match(path.basename(tmp),/^gis-issuer-[a-zA-Z0-9]+$/);
    fs.rmSync(tmp,{recursive:true,force:true,maxRetries:3,retryDelay:150});
    assert.ok(!fs.existsSync(tmp));output.keysRemovedFromDisk=true;
  }
}
async function handshake(address,leaf,ca,serverName){
  assert.equal(address,loop);
  const srv=tls.createServer({...leaf,minVersion:'TLSv1.2'},socket=>{
    socket.on('error',()=>socket.destroy());
    socket.end('fixture');
  });
  srv.listen(0,loop);await once(srv,'listening');
  try{
    const client=tls.connect({host:address,port:srv.address().port,servername:serverName,
      rejectUnauthorized:true,ca,minVersion:'TLSv1.2'});
    client.setTimeout(5000,()=>client.destroy(Error('timeout')));
    try{
      await once(client,'secureConnect');
      assert.ok(client.authorized);
      assert.equal(client.getPeerCertificate().subjectaltname,'DNS:'+name);
      let body='';for await(const chunk of client)body+=chunk;
      assert.equal(body,'fixture');
    }finally{client.destroy()}
  }finally{srv.close()}
}
async function main(){
  const address=await checkDNS();
  const {ca,items}=ephemeral();
  await handshake(address,items.test,ca,name);pass('exact DNS SAN and explicit in-process CA');
  await assert.rejects(handshake(address,items.test,ca,outside),{code:'ERR_TLS_CERT_ALTNAME_INVALID'});
  pass('wrong client hostname refused');
  await assert.rejects(handshake(address,items.test,[],name),
    e=>/unable to get (local )?issuer certificate|unable to verify|self.signed/i.test(e.message));
  pass('untrusted issuer refused');
  // These leaves have matching subject names. The intermediate must still
  // prevent the client from trusting any name except the designated one.
  for(const [id,sni,why] of [['sibling',outside,/permitted subtree violation/i],
                             ['child',sub,/excluded subtree violation/i],
                             ['addr',undefined,/excluded subtree violation/i]]){
    await assert.rejects(handshake(address,items[id],ca,sni),e=>why.test(e.message));
    pass(id+' outside constraints refused');
  }
  for(const item of Object.values(items))item.key.fill(0);
  output.status='PASS_SCOPED';
}
main().catch(e=>{
  output.error=String(e.code||e.name);
  // No key bytes, proposed hostname, profile paths or raw subprocess output.
  if(e.code==='ERR_ASSERTION')output.diagnostic=String(e.message).replaceAll(name,'[test]').slice(0,195);
  process.exitCode=1;
}).finally(()=>{output.end=new Date();console.log(JSON.stringify(output,null,2))});
