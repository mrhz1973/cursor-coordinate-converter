'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=__dirname,git=path.join(process.env.ProgramFiles,'Git','cmd','git.exe'),head='ec3e50dd20e1f63f54601196146fbd4e8bd59424',d='docs/orchestrator/evidence/2026-11-09-gpt-routing-280/infra/',r2='docs/orchestrator/evidence/2026-12-08-gis-cache-private-r2/gis_same_origin_proxy.py';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const get=p=>cp.execFileSync(git,['cat-file','blob',head+':'+p],{cwd:root,maxBuffer:40*1024*1024,windowsHide:true,env:{...process.env,GIT_TERMINAL_PROMPT:'0'}});
const out=path.join(root,'cartography-https-candidate');if(fs.existsSync(out)&&fs.readdirSync(out).length)throw Error("candidate directory not empty"); fs.mkdirSync(out,{recursive:true});
const runtime=fs.readFileSync(path.join(root,'gps-integration-local.html')),oldProxy=get(d+'proxy/gis_same_origin_proxy.py'),oldLoc=get(d+'nginx/goi-gis-https443.locations.conf'),common=get(d+'nginx/goi-gis-https443.common.conf'),r2Proxy=get(r2);
assert.equal(sha(runtime),'40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960');
assert.equal(sha(oldProxy),'ae32a22ac5b66fc4771e3d19d5fe7f89b34ce6ccfec0e1c02dc792a4165dc06d');
assert.equal(sha(oldLoc),'f01bba43f03d3b90aa35da4f70cd60d9ef7b1e75b8b4084796197abf938e9ab6');
assert.equal(sha(common),'35702da28f71a7ab59574784af6ed1dc430e60d80c26e4bd8f31f31284f0f5c5');
assert.equal(sha(r2Proxy),'ce9c316bf1cb72493568cde4525d97123a2e7d82026284587ff09206c1530561');
function replace(s,a,b){assert.equal(s.split(a).length,2,'anchor '+a.slice(0,110));return s.replace(a,()=>b)}
const origin='https://ionos-n8n-new.tailc01234.ts.net';
let html=runtime.toString('utf8');
const helper=[
'const NAV_PROXY_HTTPS_ORIGIN = "'+origin+'";',
'function buildNavProxyTileUrl(route, z, x, y){',
'  const ext = (route === "gsat" || route === "bsat") ? ".jpg" : ".png";',
'  const tilePath = "/" + route + "/" + z + "/" + x + "/" + y + ext;',
'  if (typeof location !== "undefined" && location.origin === NAV_PROXY_HTTPS_ORIGIN){',
'    return NAV_PROXY_HTTPS_ORIGIN + "/_gis_tiles" + tilePath;',
'  }',
'  return "http://" + getNavProxyHost() + ":" + NAV_PROXY_PORT + tilePath;',
'}',
''
].join('\n');
const marker='/** WU-0008 8d-B: fail-closed allowlist for EOX Sentinel-2 (CC BY-NC-SA / non-commercial). */';
html=replace(html,marker,helper+'\n'+marker);
for(const route of ['tiles','gsat','bsat','sonar']){
 const ext=['gsat','bsat'].includes(route)?'jpg':'png';
 const old='(z, x, y) => \x60http://\${getNavProxyHost()}:\${NAV_PROXY_PORT}/'+route+'/\${z}/\${x}/\${y}.'+ext+'\x60';
 html=replace(html,old,'(z, x, y) => buildNavProxyTileUrl("'+route+'", z, x, y)');
}
const before=runtime.toString('utf8');
function section(s,start,end){const a=s.indexOf(start);assert(a>=0);const b=s.indexOf(end,a);assert(b>a);return s.slice(a,b)}
for(const [a,b] of [['function tileFetchAllowed(layerId){','function sonarChartOverlayVisible'],['async function ensureProxyConsent(layerId){','const MAP_BASE_LAYER_IDS'],['async function hydrateMapTiles(','\n}\n'],['async function fetchAndStoreTile(','\n}\n']]){
 assert.equal(section(html,a,b),section(before,a,b),'OPSEC/delivery function drift '+a);
}
assert.equal(html.replace(helper+'\n','').replace(/buildNavProxyTileUrl\("(tiles|gsat|bsat|sonar)", z, x, y\)/g,(_,r)=>'\x60http://\${getNavProxyHost()}:\${NAV_PROXY_PORT}/'+r+'/\${z}/\${x}/\${y}.'+(['gsat','bsat'].includes(r)?'jpg':'png')+'\x60'),before,'runtime delta scope');
const jsContext=section(html,'const NAV_PROXY_PORT =','/** WU-0008 8d-B:');
const jsTests=[];
for(const [label,loc,base] of [
 ['canonical',{origin,hostname:'ionos-n8n-new.tailc01234.ts.net'},origin+'/_gis_tiles'],
 ['legacy HTTP',{origin:'http://127.0.0.1:8000',hostname:'127.0.0.1'},'http://127.0.0.1:5000'],
 ['standalone file',{origin:'null',hostname:''},'http://localhost:5000'],
 ['foreign HTTPS unchanged',{origin:'https://fixture.invalid',hostname:'fixture.invalid'},'http://fixture.invalid:5000']
]){
 const c=vm.createContext({location:loc});
 vm.runInContext(jsContext,c);
 for(const route of ['tiles','gsat','bsat','sonar']){
  const ext=['gsat','bsat'].includes(route)?'jpg':'png';
  assert.equal(c.buildNavProxyTileUrl(route,10,160,375),base+'/'+route+'/10/160/375.'+ext);
  jsTests.push(label+' '+route);
 }
}
let py=oldProxy.toString('utf8');
const wdStart='        def setup(self) -> None:',wdEnd='        def finish(self) -> None:';
py=replace(py,section(py,wdStart,wdEnd),section(r2Proxy.toString('utf8'),wdStart,wdEnd));
py=replace(py,'API_PREFIX = "/_routing"\n',[
'API_PREFIX = "/_routing"',
'TILE_PREFIX = "/_gis_tiles"',
'TILE_TARGET = ("http", GIS_HOST, 5000)',
'MAX_TILE_BYTES = 2 * 1024 * 1024',
'_TILE_ROUTE = re.compile(r"^/_gis_tiles/(gsat|bsat|tiles|sonar)/(0|[1-9][0-9]?)/(0|[1-9][0-9]{0,6})/(0|[1-9][0-9]{0,6})\\.(jpg|png)$")',
''
].join('\n'));
py=replace(py,'    connection_factory: Callable[..., http.client.HTTPConnection] | None = None,\n','    connection_factory: Callable[..., http.client.HTTPConnection] | None = None,\n    tile_target: tuple[str, str, int] | None = None,\n');
py=replace(py,'    target_map = _parse_targets(targets or PRODUCTION_TARGETS)\n',[
'    target_map = _parse_targets(targets or PRODUCTION_TARGETS)',
'    # The production tile destination is fixed. Test overrides cannot contact',
'    # the real tile backend; they must explicitly select a loopback fixture.',
'    if targets is None:',
'        if tile_target is not None:',
'            raise ValueError("tile override requires test targets")',
'        tile_backend = TILE_TARGET',
'    else:',
'        tile_backend = tile_target',
'        if tile_backend is not None and (tile_backend[0] != "http" or tile_backend[1] != "127.0.0.1" or not (1 <= tile_backend[2] <= 65535)):',
'            raise ValueError("tile fixture must use loopback HTTP")',
''
].join('\n'));
py=replace(py,'                headers = {"Accept": accept}\n','                if upstream.name == "tile":\n                    accept = "image/jpeg, image/png"\n                headers = {"Accept": accept}\n');
py=replace(py,'                if upstream.name.startswith("ors") and response.status >= 400:\n',[
'                if upstream.name == "tile" and response.status != 200:',
'                    status = response.status if response.status in (404, 429, 502, 503, 504) else 502',
'                    self._error(status, "tile_upstream_unavailable")',
'                    return',
'                if upstream.name.startswith("ors") and response.status >= 400:',
''
].join('\n'));
py=replace(py,'                payload = response.read(response_limit + 1)\n','                limit = min(response_limit, MAX_TILE_BYTES) if upstream.name == "tile" else response_limit\n                payload = response.read(limit + 1)\n');
py=replace(py,'                if len(payload) > response_limit:\n','                if len(payload) > limit:\n');
py=replace(py,'                if upstream.name == "ors_status" and 200 <= response.status < 300:\n',[
'                if upstream.name == "tile":',
'                    is_jpeg = upstream.path.endswith(".jpg")',
'                    expected_type = "image/jpeg" if is_jpeg else "image/png"',
'                    media_type = response.getheader("Content-Type", "").split(";", 1)[0].strip().lower()',
'                    encoding = response.getheader("Content-Encoding", "identity").strip().lower()',
'                    valid_signature = (payload.startswith(b"\\xff\\xd8\\xff") and payload.endswith(b"\\xff\\xd9")) if is_jpeg else (payload.startswith(b"\\x89PNG\\r\\n\\x1a\\n") and payload.endswith(b"IEND\\xaeB\\x60\\x82"))',
'                    length = response.getheader("Content-Length")',
'                    if (media_type != expected_type or encoding != "identity" or not valid_signature',
'                            or (length is not None and (not length.isascii() or not length.isdecimal() or int(length) != len(payload)))):',
'                        self._error(502, "tile_response_invalid")',
'                        return',
'                    self._reply(200, payload, expected_type)',
'                    return',
'                if upstream.name == "ors_status" and 200 <= response.status < 300:',
''
].join('\n'));
py=replace(py,'            is_api = path == API_PREFIX or path.startswith(API_PREFIX + "/")\n',[
'            if path == TILE_PREFIX or path.startswith(TILE_PREFIX + "/"):',
'                if self.command != "GET" or self.headers.get("Content-Length") not in (None, "0") or self.headers.get("Transfer-Encoding") is not None:',
'                    self.close_connection = True',
'                    self._error(405, "tile_method_or_body_rejected")',
'                    return',
'                if not self._valid_request_origin(is_post=False):',
'                    self._error(403, "origin_rejected")',
'                    return',
'                match = _TILE_ROUTE.fullmatch(path) if self.path == path and not query else None',
'                if match is None:',
'                    self._error(404, "tile_route_rejected")',
'                    return',
'                route, z0, x0, y0, ext = match.groups()',
'                z, x, y = int(z0), int(x0), int(y0)',
'                expected_ext = "jpg" if route in ("gsat", "bsat") else "png"',
'                max_zoom = 20 if expected_ext == "jpg" else 18',
'                if ext != expected_ext or z > max_zoom or x >= (1 << z) or y >= (1 << z):',
'                    self._error(404, "tile_coordinate_rejected")',
'                    return',
'                if tile_backend is None:',
'                    self._error(503, "tile_fixture_not_configured")',
'                    return',
'                scheme, backend_host, backend_port = tile_backend',
'                upstream = Upstream(scheme, backend_host, backend_port, f"/{route}/{z}/{x}/{y}.{ext}", "tile")',
'                self._forward(upstream, None)',
'                return',
'            is_api = path == API_PREFIX or path.startswith(API_PREFIX + "/")',
''
].join('\n'));
const snippet=[
'',
'# TMAR GIS cartography: fixed HTTPS paths, existing private tile backend.',
'location = /_gis_tiles {',
'    access_log off;',
'    error_log /dev/null crit;',
'    default_type application/json;',
'    return 404 \'{"error":"tile_route_rejected"}\';',
'}',
'location ^~ /_gis_tiles/ {',
'    include /etc/nginx/snippets/goi-gis-https443.common.conf;',
'    if ($request_uri !~ "^/_gis_tiles/(gsat|bsat|tiles|sonar)/(0|[1-9][0-9]?)/(0|[1-9][0-9]{0,6})/(0|[1-9][0-9]{0,6})[.](jpg|png)$") { return 404; }',
'    if ($http_transfer_encoding != "") { return 400; }',
'    if ($http_content_length !~ "^(0)?$") { return 400; }',
'    limit_except GET { deny all; }',
'    proxy_pass_request_body off;',
'    proxy_set_header Content-Length "";',
'    proxy_pass http://127.0.0.1:18080;',
'}',
''
].join('\n');
const loc=Buffer.concat([oldLoc,Buffer.from(snippet)]);
fs.writeFileSync(path.join(out,'runtime-candidate.html'),html);
fs.writeFileSync(path.join(out,'baseline-proxy.py'),oldProxy);
fs.writeFileSync(path.join(out,'baseline-locations.conf'),oldLoc);
fs.writeFileSync(path.join(out,'baseline-common.conf'),common);
fs.writeFileSync(path.join(out,'gis_same_origin_proxy.py'),py);
fs.writeFileSync(path.join(out,'goi-gis-https443.locations.conf'),loc);
const manifest={head,baseRuntimeSha256:sha(runtime),candidateRuntimeSha256:sha(Buffer.from(html)),candidateProxySha256:sha(Buffer.from(py)),candidateLocationsSha256:sha(loc),jsTests,scope:'diagnostic candidate; release build marker not changed; no production install; cache R2 separate; watchdog correction reused'};
fs.writeFileSync(path.join(out,'MANIFEST.json'),JSON.stringify(manifest,null,2));
console.log('FRONTEND_TESTS='+jsTests.length+'/'+jsTests.length);console.log('MANIFEST '+JSON.stringify(manifest));