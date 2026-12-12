'use strict';
// Offline QA of the exact 341 URL constructors and admission checks. No DNS,
// browser, HTTP, helper, app boot, provider or system configuration access.
// Run from the canonical repo after fetching the isolated candidate branch.
const {execFileSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const ref = 'refs/remotes/origin/candidate/gis-v2-offline-341';
const source = '834dd3f4a20f3c63f3a6ba1434c7b9b30854f640';
const blob = 'af89071bb5dcd35b7c2016a49b9f118c73432c16';
const sha256 = 'd4c3692e985c2f7248d32e9817048249a7c68979715ae29fbf04b0cfb545118b';
const git = (...args)=>execFileSync('git', ['--no-lazy-fetch',...args],
  {windowsHide:true,maxBuffer:16*1024*1024,encoding:'utf8'});
assert.equal(git('rev-parse',ref).trim(),source);
assert.equal(git('rev-parse',source+':coordinate_converter Claude.html').trim(),blob);
const html=git('cat-file','blob',blob);
assert.equal(createHash('sha256').update(html).digest('hex'),sha256);
const lines=html.split(/\r?\n/);
const functions=[
  'routingLoopbackAllowedInForcedOffline','routingEndpointIsValidatedLoopback',
  'isEffectivelyOnline','routingSameOriginHttpsProxyIsActive','routingSameOriginHttps443ProxyIsActive',
  'routingSameOriginGraphhopperProxyIsActive','routingLegacyHttpOriginIsActive',
  'routingRemoteProviderOriginIsAllowed','routingProviderNormalize','routingEndpointForProvider',
  'routingNetworkGateGraphhopper','routingOrsEndpoint','routingOrsStatusUrl',
  'routingOrsDirectionsUrl','routingNetworkGateOrs','dflightHelperBaseUrl',
  'dflightClientNetworkAllowed','getNavProxyHost','isPrivateEoxHostAllowed'
];
const constants=[
  'ROUTING_GRAPHHOPPER_ENDPOINT','ROUTING_GRAPHHOPPER_ENDPOINT_LOCAL',
  'ROUTING_SAME_ORIGIN_HTTPS_PROXY_ORIGIN','ROUTING_SAME_ORIGIN_HTTPS_443_PROXY_ORIGIN',
  'ROUTING_ORS_GATEWAY_BASE','ROUTING_ORS_STATUS_PATH','ROUTING_ORS_DIRECTIONS_PATH',
  'DFLIGHT_HELPER_PORT','NAV_PROXY_PORT'
];
function one(prefix){
  const found=lines.filter(line=>line.startsWith(prefix));
  assert.equal(found.length,1,prefix);
  return found[0];
}
function fn(name){
  const start=lines.indexOf(one('function '+name+'('));
  const end=lines.indexOf('}',start);
  assert.ok(end>start && end-start<60,name);
  return lines.slice(start,end+1).join('\n');
}
const tileUrls=lines.filter(line=>line.includes('getNavProxyHost()}:') && line.includes('=>'))
  .map(line=>line.trim().replace(/^url:\s*/,'').replace(/,$/,''));
assert.equal(tileUrls.length,6);
const code=[
  ...constants.map(name=>one('const '+name+' = ')),
  one('let _dflightHelperBaseUrlOverride = '),...functions.map(fn),
  'const gh=routingEndpointForProvider("vps");',
  'const gate=endpoint=>routingNetworkGateGraphhopper({provider:"vps",endpoint});',
  '({gh, graph:gate(gh), forcedLive:gate(ROUTING_SAME_ORIGIN_HTTPS_443_PROXY_ORIGIN+"/_routing/gh"),',
  'ors:routingOrsEndpoint(), status:routingOrsStatusUrl(), directions:routingOrsDirectionsUrl("foot-hiking"),',
  'gateOrs:routingNetworkGateOrs(), allowed:routingRemoteProviderOriginIsAllowed(),',
  'helper:dflightHelperBaseUrl(), helperAllowed:dflightClientNetworkAllowed(), eox:isPrivateEoxHostAllowed(),',
  'tiles:['+tileUrls.join(',')+'].map(f=>f(1,0,0))})'
].join('\n');
const script=new vm.Script(code);
// The optional dedicated name selects the new authority only. Never echo it.
const dedicated=process.env.GIS_V2_TEST_NAME;
if(dedicated!==undefined && !/^gis-test-[a-f0-9]{8}\.internal$/.test(dedicated))
  throw Error('Invalid TEST fixture name');
const sibling=process.argv[2]==='--tailnet';
assert.ok(!sibling||!dedicated,'select one authority only');
const original=!dedicated&&!sibling;
const host=sibling?'qa-synthetic.tailc01234.ts.net':dedicated??'ionos-n8n-new.tailc01234.ts.net';
const report={source,blob,sha256,scope:'offline functions only, no endpoint reached',cases:[]};
if(sibling)report.authority='synthetic sibling under same tailnet';
if(dedicated)report.authority='dedicated TEST name, including controls for both legacy ports';
for(const port of [443,8443,9443]){
  const location=new URL('https://'+host+':'+port+'/gis');
  const base=location.origin;
  const proxied=original&&(port===443||port===8443);
  const ors=!proxied?'':port===443?base:base+'/_routing';
  for(const [mode,forceOffline,opsecStrict,onLine] of [
    ['boot',true,false,true],['consent',false,false,true],
    ['strict',false,true,true],['disconnected',false,false,false]
  ]){
    const r=script.runInNewContext({location,URL,state:{forceOffline,opsecStrict},navigator:{onLine}},
                                   {timeout:750});
    assert.equal(r.gh,proxied?base+'/_routing/gh':'');
    assert.equal(r.ors,ors);
    assert.equal(r.status,ors?ors+'/ors/status':'');
    assert.equal(r.directions,ors?ors+'/ors/v2/directions/foot-hiking/geojson':'');
    assert.equal(r.allowed,proxied);
    const allowed=mode==='consent'&&proxied;
    assert.equal(r.graph.ok,allowed);
    assert.equal(r.gateOrs.ok,allowed);
    assert.equal(r.forcedLive.ok,allowed&&port===443);
    assert.equal(r.helper,'https://'+host+':8010');
    assert.equal(r.helperAllowed,mode==='consent');
    assert.equal(r.eox,false);
    for(const url of r.tiles)assert.equal(new URL(url).origin,'http://'+host+':5000');
    report.cases.push({port,mode,graphhopper:r.graph.errKey||'allowed',
      ors:r.gateOrs.errKey||'allowed',explicit443:r.forcedLive.ok,
      helperPolicy:r.helperAllowed});
  }
}
report.test9443={remoteGraphhopper:false,remoteOrs:false,implicit443Fallback:false,
  dflightTarget:'same hostname HTTPS 8010',tileTargets:'six same-host HTTP 5000',eox:false};
console.log(JSON.stringify(report,null,2));
