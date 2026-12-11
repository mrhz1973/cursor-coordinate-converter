"""Unprivileged loopback tests for the read-only static backend."""
import http.client
import os
from pathlib import Path
import tempfile
import threading
import unittest
import static_runtime as s
import publication_model as m


class StaticTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory(prefix="tmar-static-candidate-")
        self.addCleanup(self.temp.cleanup)
        self.root=Path(self.temp.name)
        self.public=self.root/"public";self.public.mkdir(mode=0o755)
        self.assets=self.public/"assets";self.assets.mkdir(mode=0o755)
        self.active=self.public/m.RUNTIME
        self.put(self.active,b"old HTML")
        for path,(name,mime) in s.ASSETS.items():
            self.put(self.assets/name,name.encode())
        self.put(self.root/"private.json",b"not public")
        self.put(self.public/"unrelated.txt",b"not allowlisted")
        self.files=s.StaticFiles(self.public,os.geteuid())
        self.addCleanup(self.files.close)
        self.server=s.FixtureServer(self.files)
        self.thread=threading.Thread(target=self.server.serve_forever,
                                     kwargs={"poll_interval":0.02},daemon=True)
        self.thread.start()
        self.addCleanup(self.close_server)

    def put(self,path,data):
        path.write_bytes(data);path.chmod(0o644)

    def close_server(self):
        self.server.shutdown();self.server.server_close();self.thread.join(3)

    def request(self,path,method="GET"):
        conn=http.client.HTTPConnection("127.0.0.1",self.server.server_port,timeout=3)
        try:
            conn.request(method,path)
            resp=conn.getresponse()
            return resp.status,dict(resp.getheaders()),resp.read()
        finally:
            conn.close()

    def test_runtime_and_query(self):
        for path in [s.RUNTIME_PATH,s.RUNTIME_PATH+"?v=abcd"]:
            status,headers,body=self.request(path)
            self.assertEqual((status,body),(200,b"old HTML"))
            self.assertEqual(headers["Content-Type"],"text/html")

    def test_head_exact_length(self):
        status,headers,body=self.request(s.RUNTIME_PATH,"HEAD")
        self.assertEqual((status,body),(200,b""))
        self.assertEqual(headers["Content-Length"],str(len(b"old HTML")))

    def test_fixed_assets_and_notice(self):
        for path,(name,mime) in s.ASSETS.items():
            status,headers,body=self.request(path)
            self.assertEqual((status,body),(200,name.encode()))
            self.assertEqual(headers["Content-Type"],mime)

    def test_unrelated_paths_not_exposed(self):
        for path in ("/","/gis","/.git/config","/docs/README.md","/private.json",
                     "/unrelated.txt","/assets/","/assets/../unrelated.txt",
                     "/assets/%2e%2e/unrelated.txt","/assets/other.png","/assets/igm-notice.md"):
            with self.subTest(path=path):
                self.assertEqual(self.request(path)[0],404)

    def test_ambiguous_request_target_rejected(self):
        for path in ("//"+s.RUNTIME_PATH.lstrip("/"),
                     "http://example.invalid"+s.RUNTIME_PATH,
                     s.RUNTIME_PATH+"#fragment"):
            with self.subTest(path=path):
                self.assertEqual(self.request(path)[0],404)

    def test_post_rejected(self):
        self.assertEqual(self.request(s.RUNTIME_PATH,"POST")[0],405)

    def test_atomic_runtime_switch(self):
        pending=self.root/"pending.html";self.put(pending,b"new HTML")
        os.replace(pending,self.active)
        self.assertEqual(self.request(s.RUNTIME_PATH)[2],b"new HTML")

    def test_runtime_symlink_rejected(self):
        other=self.root/"other";self.put(other,b"not public")
        self.active.unlink();self.active.symlink_to(other)
        self.assertEqual(self.request(s.RUNTIME_PATH)[0],503)

    def test_runtime_hardlink_rejected(self):
        os.link(self.active,self.root/"other")
        self.assertEqual(self.request(s.RUNTIME_PATH)[0],503)

    def test_runtime_writable_mode_rejected(self):
        self.active.chmod(0o666)
        self.assertEqual(self.request(s.RUNTIME_PATH)[0],503)

    def test_asset_symlink_rejected(self):
        path=self.assets/"measure-polygon.png"
        path.unlink();path.symlink_to(self.root/"private.json")
        self.assertEqual(self.request("/assets/measure-polygon.png")[0],503)

    def test_asset_missing_rejected(self):
        (self.assets/"measure-polygon.png").unlink()
        self.assertEqual(self.request("/assets/measure-polygon.png")[0],404)

    def test_root_unsafe_mode_rejected(self):
        self.public.chmod(0o777)
        with self.assertRaises(m.Stop):s.StaticFiles(self.public,os.geteuid())

    def test_asset_directory_symlink_rejected(self):
        other=self.root/"other-assets"
        self.assets.rename(other);self.assets.symlink_to(other,target_is_directory=True)
        with self.assertRaises(OSError):s.StaticFiles(self.public,os.geteuid())


if __name__=="__main__":
    unittest.main(verbosity=2)
