from __future__ import annotations
import hashlib, http.client, json, os, socket, ssl, subprocess, sys, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import gis_same_origin_proxy as proxy

Q=Path.cwd()
HOST="gis-tile-fixture.invalid"
EXPECTED={
"/opt/goi-gis-https443/gis_same_origin_proxy.py":"ae32a22ac5b66fc4771e3d19d5fe7f89b34ce6ccfec0e1c02dc792a4165dc06d",
"/etc/nginx/snippets/goi-gis-https443.locations.conf":"f01bba43f03d3b90aa35da4f70cd60d9ef7b1e75b8b4084796197abf938e9ab6",
"/etc/nginx/snippets/goi-gis-https443.common.conf":"35702da28f71a7ab59574784af6ed1dc430e60d80c26e4bd8f31f31284f0f5c5"}
FILES={"gis_same_origin_proxy.py":"9b5043243988ba8dfe53921cd13c9929ad6682072d877ef926dbbee4381dc430",
"goi-gis-https443.locations.conf":"4d6ea66262160fdee8b49fe05e19c86916d1c88eb0253e8895d9a73e663b499b",
"baseline-common.conf":EXPECTED["/etc/nginx/snippets/goi-gis-https443.common.conf"]}
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
for p,h in FILES.items():assert sha(p)==h,p
def production():
    r={p:sha(p) for p in EXPECTED}
    assert r==EXPECTED,"production baseline drift"
    r["services"]=subprocess.check_output(["systemctl","is-active","nginx","goi-gis-https443-proxy","goi-gis-app","goi-nav-proxy"],text=True).split()
    assert r["services"]==["active"]*4,r
    return r
before=production()
state={"mode":"ok","calls":[]}
JPEG=b"\xff\xd8\xff"+b"synthetic-jpeg-payload"+b"\xff\xd9"
PNG=b"\x89PNG\r\n\x1a\n"+b"synthetic-png-payload"+b"IEND\xaeB\x60\x82"
class Stub(BaseHTTPRequestHandler):
    protocol_version="HTTP/1.1"
    def log_message(self,*args):pass
    def do_GET(self):
        state["calls"].append((self.path,{k:self.headers.get(k) for k in ("Cookie","Authorization","Origin","Accept","If-None-Match")}))
        is_tile=self.path.startswith(("/gsat/","/bsat/","/tiles/","/sonar/"))
        body=JPEG if self.path.endswith(".jpg") else PNG
        typ="image/jpeg" if self.path.endswith(".jpg") else "image/png"
        code=200;extra={}
        if not is_tile:
            body=b"<html>synthetic GIS</html>" if self.path.startswith("/coordinate_converter") else b'{"fixture":true}'
            typ="text/html" if self.path.startswith("/coordinate_converter") else "application/json"
        elif state["mode"]=="redirect":code=302;extra["Location"]="https://outside-fixture.invalid/";body=b""
        elif state["mode"]=="html":typ="text/html";body=b"<script>fixture()</script>"
        elif state["mode"]=="signature":body=b"invalid image"
        elif state["mode"]=="oversize":body=JPEG[:-2]+b"x"*(2*1024*1024)+JPEG[-2:]
        elif state["mode"]=="upstream502":code=502;typ="application/json";body=b'{"private":"synthetic-not-for-client"}'
        elif state["mode"]=="encoded":extra["Content-Encoding"]="gzip"
        self.send_response(code);self.send_header("Content-Type",typ)
        for k,v in extra.items():self.send_header(k,v)
        self.send_header("Content-Length",str(len(body)));self.send_header("Connection","close");self.end_headers()
        try:self.wfile.write(body)
        except (OSError,ConnectionError):pass
    do_HEAD=do_GET
def spawn_server(s):
    t=threading.Thread(target=s.serve_forever,daemon=True);t.start();return t
def free_port():
    with socket.socket() as s:s.bind(("127.0.0.1",0));return s.getsockname()[1]
def checked(args):
    p=subprocess.run(args,capture_output=True,text=True,timeout=20)
    if p.returncode:raise RuntimeError((p.stdout+p.stderr)[-1400:])
    return (p.stdout+p.stderr).strip()
up=ThreadingHTTPServer(("127.0.0.1",0),Stub);ut=spawn_server(up);port=up.server_address[1]
srv=proxy.create_server("https://"+HOST,targets={"gis":("http","127.0.0.1",port),"gh":("http","127.0.0.1",port),"ors":("https","127.0.0.1",port)},tile_target=("http","127.0.0.1",port))
pt=spawn_server(srv)
d=Q/"nginx";d.mkdir()
for folder in ["client_body","proxy","fastcgi","uwsgi","scgi"]:(d/folder).mkdir()
cert=Q/"fixture.crt";key=Q/"fixture.key"
checked(["/usr/bin/openssl","req","-x509","-newkey","rsa:2048","-nodes","-days","1","-subj","/CN=localhost","-addext","subjectAltName=DNS:localhost,IP:127.0.0.1","-keyout",str(key),"-out",str(cert)])
ctx=ssl.create_default_context(cafile=str(cert))
(d/"common.conf").write_bytes((Q/"baseline-common.conf").read_bytes())
loc=(Q/"goi-gis-https443.locations.conf").read_text()
assert loc.count("127.0.0.1:18080")==5
loc=loc.replace("/etc/nginx/snippets/goi-gis-https443.common.conf",str(d/"common.conf")).replace("127.0.0.1:18080",f"127.0.0.1:{srv.server_address[1]}")
(d/"locations.conf").write_text(loc)
np=free_port()
cfg=d/"nginx.conf"
cfg.write_text(f"""worker_processes 1;
pid {d}/nginx.pid;
lock_file {d}/nginx.lock;
error_log {d}/error.log notice;
events {{ worker_connections 64; }}
http {{
access_log off;
client_body_temp_path {d}/client_body;
proxy_temp_path {d}/proxy;
fastcgi_temp_path {d}/fastcgi;
uwsgi_temp_path {d}/uwsgi;
scgi_temp_path {d}/scgi;
server {{
listen 127.0.0.1:{np} ssl;
server_name {HOST};
ssl_certificate {cert};
ssl_certificate_key {key};
include {d}/locations.conf;
location / {{ return 404; }}
}}
}}
""")
args=["/usr/sbin/nginx","-p",str(d)+"/","-c",str(cfg)]
process=None;results=[];error=None;status="INCOMPLETE"
def req(path,method="GET",headers=None,body=None):
    c=http.client.HTTPSConnection("127.0.0.1",np,context=ctx,timeout=12)
    try:
        c.request(method,path,body=body,headers={"Host":HOST,**(headers or {})})
        r=c.getresponse();return r.status,{k.lower():v for k,v in r.getheaders()},r.read()
    finally:c.close()
def record(name,fn):
    fn();results.append(name)
def success(path,typ,expected,upstream_path):
    n=len(state["calls"]);r,h,b=req(path,headers={"Sec-Fetch-Site":"same-origin","Cookie":"fixture=yes","Authorization":"synthetic","If-None-Match":"synthetic"})
    assert r==200 and b==expected and h["content-type"]==typ and h["cache-control"]=="no-store" and h["x-content-type-options"]=="nosniff",(r,h)
    assert len(state["calls"])==n+1 and state["calls"][-1][0]==upstream_path
    sent=state["calls"][-1][1];assert all(sent[k] is None for k in ("Cookie","Authorization","Origin","If-None-Match")),sent
    assert sent["Accept"]=="image/jpeg, image/png"
def denied(path,allowed=(400,403,404,405,421),method="GET",headers=None,body=None):
    n=len(state["calls"]);r,h,b=req(path,method,headers,body)
    assert r in allowed and len(state["calls"])==n,(path,r,n,len(state["calls"]))
def bad_response(mode,expected=502):
    state["mode"]=mode
    try:
        r,h,b=req("/_gis_tiles/gsat/10/160/375.jpg")
        assert r==expected and h.get("cache-control")=="no-store" and h.get("content-type","").startswith("application/json"),(mode,r,h)
        assert b"synthetic-not-for-client" not in b and "location" not in h
    finally:state["mode"]="ok"
try:
    print("NGINX_CONFIG",checked(args+["-t"]),flush=True)
    process=subprocess.Popen(args+["-g","daemon off;"],stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
    for _ in range(60):
        if process.poll() is not None:raise RuntimeError("nginx startup failure")
        try:
            with socket.create_connection(("127.0.0.1",np),.2):break
        except OSError:time.sleep(.1)
    else:raise RuntimeError("nginx did not listen")
    for route,typ,img,ext in [("gsat","image/jpeg",JPEG,"jpg"),("bsat","image/jpeg",JPEG,"jpg"),("tiles","image/png",PNG,"png"),("sonar","image/png",PNG,"png")]:
        p=f"/{route}/10/160/375.{ext}"
        record(route+" same-origin image",lambda p=p,typ=typ,img=img:success("/_gis_tiles"+p,typ,img,p))
    for name,p in [("unknown provider","/_gis_tiles/evil/10/160/375.jpg"),("query","/_gis_tiles/gsat/10/160/375.jpg?a=1"),("wrong extension","/_gis_tiles/gsat/10/160/375.png"),("bad zoom","/_gis_tiles/gsat/21/0/0.jpg"),("bad y","/_gis_tiles/bsat/10/160/1024.jpg"),("bad x","/_gis_tiles/tiles/10/1024/0.png"),("nav zoom","/_gis_tiles/sonar/19/0/0.png"),("encoded path","/_gis_tiles/%67sat/10/160/375.jpg"),("leading zero","/_gis_tiles/gsat/10/0160/375.jpg")]:
        record(name,lambda p=p:denied(p))
    path="/_gis_tiles/gsat/10/160/375.jpg"
    record("wrong origin",lambda:denied(path,headers={"Origin":"https://outside-fixture.invalid"}))
    record("cross-site fetch",lambda:denied(path,headers={"Sec-Fetch-Site":"cross-site"}))
    record("wrong Host",lambda:denied(path,headers={"Host":"wrong.invalid"}))
    record("POST rejected",lambda:denied(path,method="POST",body=b"fixture"))
    record("GET body rejected",lambda:denied(path,method="GET",body=b"fixture"))
    for mode in ["redirect","html","signature","oversize","upstream502","encoded"]:
        record(mode,lambda mode=mode:bad_response(mode))
    def old_routes():
        r,h,b=req("/gis");assert r==200 and b==b"<html>synthetic GIS</html>" and h["cache-control"]=="no-store"
        r,h,b=req("/_routing/gh/info");assert r==200 and b==b'{"fixture":true}' and h["cache-control"]=="no-store"
    record("GIS and GH unchanged",old_routes)
    status="PASS"
except Exception as e:error=repr(e)
finally:
    if process is not None and process.poll() is None:
        process.terminate()
        try:process.wait(timeout=8)
        except subprocess.TimeoutExpired:process.kill();process.wait()
    srv.shutdown();srv.server_close();pt.join(2);up.shutdown();up.server_close();ut.join(2)
    after=production()
    assert before==after,"production changed"
    print("RESULT_JSON="+json.dumps({"status":status,"error":error,"scope":"VPS unprivileged loopback TLS Nginx; synthetic image payloads; no provider contact; no production changes","candidate_proxy_sha256":sha("gis_same_origin_proxy.py"),"candidate_locations_sha256":sha("goi-gis-https443.locations.conf"),"tests":results,"passed":len(results),"production_before":before,"production_after":after},separators=(",",":")),flush=True)
    if status!="PASS":sys.exit(2)
