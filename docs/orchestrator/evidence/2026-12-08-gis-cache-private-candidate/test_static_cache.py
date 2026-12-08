from __future__ import annotations
import hashlib
import http.client
import json
from pathlib import Path
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from gis_same_origin_proxy import create_server

ROOT=Path(__file__).parent
RUNTIME=(ROOT/"runtime.html").read_bytes()
EXPECTED="40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960"
assert hashlib.sha256(RUNTIME).hexdigest()==EXPECTED
ORIGIN="https://gis-cache-fixture.invalid"
HOST="gis-cache-fixture.invalid"
DOC="/coordinate_converter%20Claude.html"
CACHE="private, no-cache, max-age=0, must-revalidate"
TAG='W/"sha256-'+EXPECTED+'"'

class TestCache(unittest.TestCase):
    def setUp(self):
        state=self.state={"body":RUNTIME,"type":"text/html; charset=utf-8","status":200,"length":None,"encoding":None,"calls":[]}
        class Upstream(BaseHTTPRequestHandler):
            protocol_version="HTTP/1.1"
            def log_message(self,*args): pass
            def do_GET(self):
                state["calls"].append({"path":self.path,"method":self.command,"if_none_match":self.headers.get("If-None-Match"),"cookie":self.headers.get("Cookie"),"authorization":self.headers.get("Authorization")})
                is_doc=self.path.split("?",1)[0]==DOC
                body=state["body"] if is_doc else b'{"fixture":true}'
                code=state["status"] if is_doc else 200
                self.send_response(code)
                self.send_header("Content-Type",state["type"] if is_doc else "application/json")
                length=state["length"] if is_doc else None
                if length!="absent":
                    self.send_header("Content-Length",str(len(body) if length is None else length))
                if is_doc and state["encoding"]: self.send_header("Content-Encoding",state["encoding"])
                self.send_header("Connection","close")
                self.end_headers()
                if self.command!="HEAD": self.wfile.write(body)
            do_HEAD=do_GET
        self.up=ThreadingHTTPServer(("127.0.0.1",0),Upstream)
        p=self.up.server_address[1]
        self.proxy=create_server(ORIGIN,targets={"gis":("http","127.0.0.1",p),"gh":("http","127.0.0.1",p),"ors":("https","127.0.0.1",p)})
        self.threads=[threading.Thread(target=x.serve_forever,daemon=True) for x in [self.up,self.proxy]]
        for t in self.threads:t.start()
    def tearDown(self):
        for x in [self.proxy,self.up]:x.shutdown();x.server_close()
        for t in self.threads:t.join(2)
    def req(self,path=DOC,method="GET",headers=None):
        c=http.client.HTTPConnection("127.0.0.1",self.proxy.server_address[1],timeout=8)
        try:
            c.request(method,path,headers={"Host":HOST,**(headers or {})})
            r=c.getresponse()
            return r.status,{k.lower():v for k,v in r.getheaders()},r.read()
        finally:c.close()
    def assert_cold(self,r,body=RUNTIME):
        status,h,b=r
        self.assertEqual(status,200)
        self.assertEqual(b,body)
        self.assertEqual(h["cache-control"],CACHE)
        self.assertEqual(h["etag"],'W/"sha256-'+hashlib.sha256(body).hexdigest()+'"')
        self.assertEqual(h["vary"],"Accept-Encoding")
        self.assertEqual(int(h["content-length"]),len(body))
        self.assertEqual(h["x-content-type-options"],"nosniff")
        return h["etag"]
    def assert_warm(self,r,tag=TAG):
        status,h,b=r
        self.assertEqual((status,b),(304,b""))
        self.assertEqual(h["etag"],tag)
        self.assertEqual(h["cache-control"],CACHE)
        self.assertEqual(h["vary"],"Accept-Encoding")
        self.assertNotIn("content-length",h)
    def test_cold_warm_actual_build(self):
        self.assert_cold(self.req())
        self.assert_warm(self.req(headers={"If-None-Match":TAG}))
        self.assert_warm(self.req(headers={"If-None-Match":TAG.removeprefix("W/")}))
        self.assert_warm(self.req(headers={"If-None-Match":'"other,tag", '+TAG}))
        self.assertEqual(len(self.state["calls"]),4)
        self.assertTrue(all(x["if_none_match"] is None for x in self.state["calls"]))
    def test_stale_tag_and_rollback(self):
        self.assert_cold(self.req(headers={"If-None-Match":'"old"'}))
        changed=RUNTIME+b"<!-- synthetic release fixture -->"
        self.state["body"]=changed
        new=self.assert_cold(self.req(headers={"If-None-Match":TAG}),changed)
        self.assertNotEqual(new,TAG)
        self.assert_warm(self.req(headers={"If-None-Match":new}),new)
        self.state["body"]=RUNTIME
        self.assert_cold(self.req(headers={"If-None-Match":new}))
    def test_cachebuster_and_head(self):
        self.assert_cold(self.req(DOC+"?v=40e2c85f"))
        status,h,b=self.req(method="HEAD")
        self.assertEqual((status,b),(200,b""))
        self.assertEqual(h["etag"],TAG)
        self.assertEqual(int(h["content-length"]),len(RUNTIME))
        self.assertEqual(h["cache-control"],CACHE)
        self.assert_warm(self.req(method="HEAD",headers={"If-None-Match":TAG}))
        self.assertTrue(all(x["method"]=="GET" for x in self.state["calls"]))
    def test_bad_validator_does_not_return_stale(self):
        self.assert_cold(self.req(headers={"If-None-Match":TAG+", invalid"}))
    def test_non_document_and_error_remain_no_store(self):
        status,h,b=self.req("/fixture.json",headers={"If-None-Match":TAG})
        self.assertEqual(status,200);self.assertEqual(h["cache-control"],"no-store");self.assertNotIn("etag",h)
        status,h,b=self.req("/_routing/gh/info",headers={"If-None-Match":TAG})
        self.assertEqual(h["cache-control"],"no-store");self.assertNotIn("etag",h)
        self.state["status"]=404
        status,h,b=self.req(headers={"If-None-Match":TAG})
        self.assertEqual(status,404);self.assertEqual(h["cache-control"],"no-store");self.assertNotIn("etag",h)
    def test_access_guard_and_no_credential_forward(self):
        status,h,b=self.req(headers={"Host":"wrong.invalid","If-None-Match":TAG})
        self.assertEqual(status,421);self.assertEqual(h["cache-control"],"no-store");self.assertNotIn("etag",h)
        self.assertEqual(self.state["calls"],[])
        self.assert_warm(self.req(headers={"If-None-Match":TAG,"Cookie":"synthetic=1","Authorization":"synthetic"}))
        self.assertIsNone(self.state["calls"][0]["cookie"]);self.assertIsNone(self.state["calls"][0]["authorization"])
    def test_invalid_media_and_empty_document_fail_closed(self):
        for body,media in [(b"wrong", "application/json"),(b"","text/html")]:
            self.state["body"]=body;self.state["type"]=media
            status,h,b=self.req(headers={"If-None-Match":TAG})
            self.assertEqual(status,502);self.assertEqual(h["cache-control"],"no-store");self.assertNotIn("etag",h)
    def test_missing_length_and_encoded_upstream_fail_closed(self):
        self.state["body"]=b"<!doctype html>fixture"
        self.state["length"]="absent"
        status,h,b=self.req(headers={"If-None-Match":TAG})
        self.assertEqual(status,502);self.assertEqual(h["cache-control"],"no-store");self.assertNotIn("etag",h)
        self.state["length"]=None;self.state["encoding"]="gzip"
        status,h,b=self.req(headers={"If-None-Match":TAG})
        self.assertEqual(status,502);self.assertEqual(h["cache-control"],"no-store");self.assertNotIn("etag",h)
if __name__=="__main__":unittest.main(verbosity=2)
