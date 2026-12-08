from __future__ import annotations
import hashlib, http.client, ssl, gzip, importlib.util, json, os, random, socket, subprocess, sys, threading, time
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

Q=Path.cwd()
HOST="gis-cache-fixture.invalid"
DOC="/coordinate_converter%20Claude.html"
CACHE="private, no-cache, max-age=0, must-revalidate"
EXPECTED={
"baseline-proxy.py":"ae32a22ac5b66fc4771e3d19d5fe7f89b34ce6ccfec0e1c02dc792a4165dc06d",
"baseline-locations.conf":"f01bba43f03d3b90aa35da4f70cd60d9ef7b1e75b8b4084796197abf938e9ab6",
"baseline-common.conf":"35702da28f71a7ab59574784af6ed1dc430e60d80c26e4bd8f31f31284f0f5c5",
"candidate-proxy.py":"f66d79a00ba5e2e68d985b80fab6063da2946c02b2ed3879d152f1725ab3dd49",
"candidate-locations.conf":"61eebc8692c396b8bf3b328a5a00b50d0986c108f2282af41c5d0b396b2ceeb9"}
LIVE={
"/opt/goi-gis-https443/gis_same_origin_proxy.py":EXPECTED["baseline-proxy.py"],
"/etc/nginx/snippets/goi-gis-https443.locations.conf":EXPECTED["baseline-locations.conf"],
"/etc/nginx/snippets/goi-gis-https443.common.conf":EXPECTED["baseline-common.conf"]}
def digest(x): return hashlib.sha256(x).hexdigest()
def filehash(p): return digest(Path(p).read_bytes())
def production():
    out={p:{"sha256":filehash(p),"writable":os.access(p,os.W_OK)} for p in LIVE}
    assert all(out[p]["sha256"]==v for p,v in LIVE.items()),"production drift"
    out["services"]=subprocess.check_output(["systemctl","is-active","goi-gis-https443-proxy","nginx"],text=True).split()
    assert out["services"]==["active","active"]
    return out
for f,h in EXPECTED.items(): assert filehash(Q/f)==h,f
before=production()
fixture=b"<!doctype html><html><body><script>/*"+random.Random(337).randbytes(1900000).hex().encode()+b"*/</script>"+b"x"*7800000+b"</body></html>"
state={"body":fixture,"status":200,"calls":[]}
class Stub(BaseHTTPRequestHandler):
    protocol_version="HTTP/1.1"
    def log_message(self,*args): pass
    def do_GET(self):
        path=self.path.split("?",1)[0]
        state["calls"].append({"path":path,"method":self.command,"has_validator":self.headers.get("If-None-Match") is not None,"has_cookie":self.headers.get("Cookie") is not None,"has_authorization":self.headers.get("Authorization") is not None})
        body=state["body"] if path==DOC else b'{"fixture":true}'
        code=state["status"] if path==DOC else 200
        self.send_response(code)
        self.send_header("Content-Type","text/html; charset=utf-8" if path==DOC else "application/json")
        self.send_header("Content-Length",str(len(body)))
        self.send_header("Connection","close")
        self.end_headers()
        if self.command!="HEAD": self.wfile.write(body)
    do_HEAD=do_GET

def port():
    with socket.socket() as s:
        s.bind(("127.0.0.1",0))
        return s.getsockname()[1]

def load(name,path):
    spec=importlib.util.spec_from_file_location(name,path)
    m=importlib.util.module_from_spec(spec);sys.modules[name]=m;spec.loader.exec_module(m)
    return m

def run_checked(args):
    r=subprocess.run(args,capture_output=True,text=True,timeout=20)
    if r.returncode: raise RuntimeError("command failed: "+args[0]+" "+r.stderr[-1600:])
    return (r.stdout+r.stderr).strip()

cert=Q/"fixture.crt"; key=Q/"fixture.key"
run_checked(["/usr/bin/openssl","req","-x509","-newkey","rsa:2048","-nodes","-days","1","-subj","/CN=localhost","-addext","subjectAltName=DNS:localhost,IP:127.0.0.1","-keyout",str(key),"-out",str(cert)])
ctx=ssl.create_default_context(cafile=str(cert))
up=ThreadingHTTPServer(("127.0.0.1",0),Stub)
up_thread=threading.Thread(target=up.serve_forever,daemon=True); up_thread.start()
results=[]
def run_mode(mode):
    m=load("fixture_"+mode,Q/(mode+"-proxy.py"))
    stub_port=up.server_address[1]
    proxy=m.create_server("https://"+HOST,targets={"gis":("http","127.0.0.1",stub_port),"gh":("http","127.0.0.1",stub_port),"ors":("https","127.0.0.1",stub_port)})
    thread=threading.Thread(target=proxy.serve_forever,daemon=True);thread.start()
    d=Q/mode;d.mkdir()
    for folder in ["client_body","proxy","fastcgi","uwsgi","scgi"]:(d/folder).mkdir()
    common=(Q/"baseline-common.conf").read_text()
    (d/"common.conf").write_text(common)
    loc=(Q/(mode+"-locations.conf")).read_text()
    assert loc.count("127.0.0.1:18080")==4
    loc=loc.replace("/etc/nginx/snippets/goi-gis-https443.common.conf",str(d/"common.conf")).replace("127.0.0.1:18080",f"127.0.0.1:{proxy.server_address[1]}")
    (d/"locations.conf").write_text(loc)
    nport=port()
    config=f"""worker_processes 1;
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
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_proxied any;
    gzip_comp_level 1;
    server {{
        listen 127.0.0.1:{nport} ssl;
        server_name {HOST};
        ssl_certificate {cert};
        ssl_certificate_key {key};
        include {d}/locations.conf;
        location / {{ return 404; }}
    }}
}}
"""
    cfg=d/"nginx.conf";cfg.write_text(config)
    args=["/usr/sbin/nginx","-p",str(d)+"/","-c",str(cfg)]
    process=None
    def req(method="GET",path="/gis",headers=None):
        hs={"Host":HOST,"Accept-Encoding":"gzip",**(headers or {})}
        c=http.client.HTTPSConnection("127.0.0.1",nport,context=ctx,timeout=15)
        start=time.monotonic()
        try:
            c.request(method,path,headers=hs)
            r=c.getresponse()
            h={}
            for k,v in r.getheaders():h[k.lower()]=h.get(k.lower(),"") + (", " if k.lower() in h else "") + v
            body=r.read()
            encoded=len(body)
            decoded=gzip.decompress(body) if body and h.get("content-encoding")=="gzip" else body
            return {"status":r.status,"headers":h,"encoded_bytes":encoded,"decoded_bytes":len(decoded),"sha256":digest(decoded),"elapsed_ms":round((time.monotonic()-start)*1000,1)}
        finally:c.close()
    def record(name,r):
        keep={k:v for k,v in r.items() if k!="headers"}
        keep["headers"]={k:v for k,v in r["headers"].items() if k in ["cache-control","etag","vary","content-type","content-encoding","content-length","transfer-encoding"]}
        results.append({"mode":mode,"case":name,**keep})
    def cold(r,body):
        assert r["status"]==200 and r["sha256"]==digest(body) and r["decoded_bytes"]==len(body),r
    def cached(r,tag):
        assert r["status"]==304 and r["encoded_bytes"]==r["decoded_bytes"]==0,r
        assert r["headers"].get("etag")==tag and r["headers"].get("cache-control")==CACHE,r
    try:
        print("NGINX_CONFIG_TEST",mode,run_checked(args+["-t"]),flush=True)
        process=subprocess.Popen(args+["-g","daemon off;"],stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
        for _ in range(60):
            if process.poll() is not None:raise RuntimeError("nginx startup failure "+process.stderr.read().decode(errors="replace"))
            try:
                with socket.create_connection(("127.0.0.1",nport),.2):break
            except OSError:time.sleep(.1)
        else:raise RuntimeError("isolated nginx did not listen")
        state.update(body=fixture,status=200)
        r=req();record("cold_gzip",r);cold(r,fixture)
        assert r["headers"].get("content-encoding")=="gzip",r
        if mode=="baseline":
            assert r["headers"].get("cache-control")=="no-store",r
            r=req(headers={"If-None-Match":'"old"'});record("second_gzip",r);cold(r,fixture)
            assert r["encoded_bytes"]>0 and r["headers"].get("cache-control")=="no-store"
            return
        tag='W/"sha256-'+digest(fixture)+'"'
        assert r["headers"].get("etag")==tag and r["headers"].get("cache-control")==CACHE,r
        assert "accept-encoding" in r["headers"].get("vary","").lower(),r
        r=req(headers={"If-None-Match":tag});record("warm_gzip",r);cached(r,tag)
        r=req(headers={"If-None-Match":tag.removeprefix("W/")});record("weak_comparison",r);cached(r,tag)
        r=req(headers={"Accept-Encoding":"identity"});record("identity",r);cold(r,fixture);assert r["headers"].get("etag")==tag and r["headers"].get("content-encoding") is None,r
        r=req(method="HEAD",headers={"Accept-Encoding":"identity"});record("head_identity",r);assert r["status"]==200 and r["encoded_bytes"]==0 and r["headers"].get("etag")==tag and int(r["headers"]["content-length"])==len(fixture),r
        r=req(method="HEAD",headers={"If-None-Match":tag,"Accept-Encoding":"identity"});record("head_conditional",r);cached(r,tag)
        r=req(path="/gis?v=fixture",headers={"If-None-Match":tag});record("cachebuster",r);cached(r,tag)
        changed=fixture+b"<!--synthetic-new-release-->"
        state["body"]=changed
        r=req(headers={"If-None-Match":tag});record("changed_release",r);cold(r,changed)
        newtag='W/"sha256-'+digest(changed)+'"';assert r["headers"].get("etag")==newtag
        r=req(headers={"If-None-Match":newtag});record("changed_warm",r);cached(r,newtag)
        state["body"]=fixture
        r=req(headers={"If-None-Match":newtag});record("rollback",r);cold(r,fixture);assert r["headers"].get("etag")==tag
        state["status"]=404
        r=req(headers={"If-None-Match":tag});record("upstream_error",r);assert r["status"]==404 and r["headers"].get("cache-control")=="no-store" and "etag" not in r["headers"],r
        state["status"]=200
        r=req(path="/_routing/gh/info",headers={"If-None-Match":tag});record("api_no_store",r);assert r["status"]==200 and r["headers"].get("cache-control")=="no-store" and "etag" not in r["headers"],r
        r=req(path="/_routing/gh/info",headers={"Origin":"https://wrong.invalid","If-None-Match":tag});record("api_origin_rejected",r);assert r["status"]==403 and r["headers"].get("cache-control")=="no-store",r
        r=req(headers={"Host":"wrong.invalid","If-None-Match":tag});record("host_rejected",r);assert r["status"]==421 and r["headers"].get("cache-control")=="no-store",r
        r=req(headers={"If-None-Match":tag,"Cookie":"fixture=yes","Authorization":"fixture"});record("credentials_not_forwarded",r);cached(r,tag)
        assert not any(x["has_validator"] or x["has_cookie"] or x["has_authorization"] for x in state["calls"])
    finally:
        if process is not None and process.poll() is None:
            process.terminate()
            try:process.wait(timeout=8)
            except subprocess.TimeoutExpired:process.kill();process.wait()
        proxy.shutdown();proxy.server_close();thread.join(2)

status="INCOMPLETE";error=None
try:
    run_mode("baseline")
    run_mode("candidate")
    status="PASS"
except Exception as e:
    error=repr(e)
finally:
    up.shutdown();up.server_close();up_thread.join(2)
    after=production()
    assert before==after,"production state changed during test"
    result={"status":status,"scope":"isolated unprivileged VPS Nginx TLS loopback only; synthetic HTML; production configuration hashes and active status unchanged","nginx":run_checked(["/usr/sbin/nginx","-v"]),"fixture_sha256":digest(fixture),"fixture_bytes":len(fixture),"test_cases":len(results),"results":results,"production_before":before,"production_after":after,"error":error}
    print("RESULT_JSON="+json.dumps(result,separators=(",",":")),flush=True)
    if status!="PASS":sys.exit(2)
