"""Local integrated delta: actual 337/345 bytes, phase1 legal parity, new unit contract.
No privileged operations, production endpoint calls, real approval, or systemd activation.
"""
import hashlib
import http.client
import json
import os
from pathlib import Path
import subprocess
import tempfile
import threading
import unittest

import publication_model as m
import verify_build345_evidence as first
import static_runtime as static
from static_service import BoundedStaticServer

HERE = Path(__file__).resolve().parent
REPO = Path(os.environ.get("TMAR_FIXTURE_SOURCE", HERE.parents[2])).resolve(strict=True)
PC = HERE / "production-candidate"
BASE = "02b5a7b80305057300b66047eaa940a59127281e"
ENTRY = "913ebd23356a961b74c462893a22f8d2684a210a"

def sha(data):
    return hashlib.sha256(data).hexdigest()

def git(*args):
    return subprocess.check_output(["git", "-C", str(REPO), *args], timeout=90)

class Phase2Transition(unittest.TestCase):
    def test_exact_live_baseline_layout_switch_restore(self):
        self.assertNotEqual(os.geteuid(), 0)
        manifest = json.loads((PC / "MANIFEST.json").read_text())
        inventory = json.loads((PC / "SHA256.json").read_text())
        self.assertIs(manifest["production_authorized"], False)
        self.assertIs(manifest["first_release"]["authorization"], False)
        self.assertIs(inventory["production_authorized"], False)
        self.assertEqual(manifest["baseline"]["source_commit"], BASE)
        pin = manifest["first_release"]
        self.assertEqual(m.Identity(**manifest["baseline"]), first.BASELINE)
        self.assertEqual(pin, dict(vars(first.FIRST), evidence_commit=first.EVIDENCE_COMMIT,
                                   supersedes_build=344, authorization=False))
        recovery = manifest["emergency_recovery"]
        self.assertEqual(recovery, dict(identity=vars(first.EMERGENCY), original=vars(first.BASELINE),
                                        applies_to=vars(first.FIRST), recipe="emergency_337.py",
                                        private_mode="0600", ordinary_target=False, automatic_retry=False,
                                        independent_new_approval_required=True, authorization=False))
        expected_files = set(manifest["code_files"]) | {
            "production-candidate/units/" + name for name in manifest["unit_files"]}
        self.assertEqual(len(inventory["files"]), 27)
        self.assertEqual(set(inventory["files"]), expected_files)
        for name, digest in inventory["files"].items():
            self.assertEqual(sha((HERE / name).read_bytes()), digest, name)
        transition = manifest["phase2_transition"]
        self.assertEqual(transition["phase1_live_receipt_commit"], ENTRY)
        self.assertEqual(sha((HERE/"phase1-static/90-tmar-gis-static-phase1.conf").read_bytes()),
                         transition["phase1_dropin_sha256"])
        self.assertTrue(transition["release_hold"])
        unit = (PC/"units/goi-gis-app.service.d/90-tmar-artifact.conf").read_text()
        self.assertIn("\nDynamicUser=no\n", unit)
        self.assertIn("\nExecStartPre=\nExecStart=\n", unit)
        self.assertIn("\nProtectHome=yes\n", unit)
        self.assertIn("\nUser=tmar-gis-static\n", unit)
        self.assertIn("/usr/bin/python3 -E -s -S -B /opt/tmar-gis-artifact/static_service.py", unit)
        self.assertNotIn("phase1_static.py", unit)
        expected = {m.RUNTIME, *[x.lstrip("/") for x in m.COMPAT_ASSETS],
                    "data/carto/igm/NOTICE.md"}
        self.assertEqual({r["path"] for r in manifest["public_files"]}, expected)
        self.assertEqual(len(manifest["public_files"]), 6)
        self.assertEqual(set(static.ASSETS),
                         {*m.COMPAT_ASSETS, "/data/carto/igm/NOTICE.md"})
        candidate = git("show", first.SOURCE + ":" + m.RUNTIME)
        self.assertEqual((len(candidate), sha(candidate)), (pin["size_bytes"], pin["sha256"]))
        self.assertEqual(git("rev-parse", first.SOURCE + ":" + m.RUNTIME).decode().strip(),
                         pin["git_blob_oid"])
        with tempfile.TemporaryDirectory(prefix="tmar-phase2-local-") as tmp:
            root = Path(tmp)
            public = root / "public"
            public.mkdir(mode=0o755)
            expected_routes = {}
            for row in manifest["public_files"]:
                path = row["path"]
                data = git("show", BASE + ":" + path)
                self.assertEqual((len(data), sha(data)), (row["bytes"], row["sha256"]), path)
                dest = public / row.get("storage_path", path)
                self.assertTrue(dest.is_relative_to(public))
                dest.parent.mkdir(mode=0o755, parents=True, exist_ok=True)
                dest.write_bytes(data)
                dest.chmod(0o644)
                route = static.RUNTIME_PATH if path == m.RUNTIME else "/" + path
                expected_routes[route] = data
            notice_path = "/data/carto/igm/NOTICE.md"
            self.assertEqual(static.ASSETS[notice_path],
                             ("igm-notice.md", "text/plain; charset=utf-8"))
            (public / "unrelated.txt").write_bytes(b"private fixture")
            files = static.StaticFiles(public, os.geteuid())
            try:
                with BoundedStaticServer(("127.0.0.1", 0), files) as server:
                    thread = threading.Thread(target=server.serve_forever,
                                              kwargs={"poll_interval":.02}, daemon=True)
                    thread.start()
                    def get(route, method="GET"):
                        c = http.client.HTTPConnection("127.0.0.1", server.server_port, timeout=8)
                        try:
                            c.request(method, route)
                            response = c.getresponse()
                            return response.status, response.read(), response.getheader("Content-Type"), response.getheader("Content-Length")
                        finally:
                            c.close()
                    def replace(data):
                        pending = root / "pending.html"
                        pending.write_bytes(data)
                        pending.chmod(0o644)
                        os.replace(pending, public / m.RUNTIME)
                    try:
                        for route, data in expected_routes.items():
                            status, body, mime, length = get(route + "?v=fixture")
                            self.assertEqual((status, len(body), sha(body), length),
                                             (200, len(data), sha(data), str(len(data))))
                            self.assertEqual(get(route, "HEAD"), (200, b"", mime, str(len(data))))
                        self.assertEqual(get(notice_path)[2], "text/plain; charset=utf-8")
                        denied = ("/", "/.git/config", "/docs/FRONTIER.md", "/assets/",
                                  "/assets/igm-notice.md", "/data/carto/igm/", "/unrelated.txt",
                                  "/assets/../unrelated.txt", "/assets/%2e%2e/unrelated.txt")
                        for path in denied:
                            self.assertEqual(get(path)[0], 404, path)
                        self.assertEqual(get(static.RUNTIME_PATH, "POST")[0], 405)
                        baseline = expected_routes[static.RUNTIME_PATH]
                        replace(candidate)
                        self.assertEqual(sha(get(static.RUNTIME_PATH)[1]), pin["sha256"])
                        self.assertEqual(get(notice_path)[1], expected_routes[notice_path])
                        # Use the offline recovery image for artifact failure.
                        # A separate return to the administrative phase 1
                        # baseline must still reproduce its exact bytes.
                        rescue = first.emergency.reconstruct(m.Snapshot(first.BASELINE, baseline))
                        replace(rescue.content)
                        self.assertEqual(sha(get(static.RUNTIME_PATH)[1]), first.EMERGENCY.sha256)
                        self.assertEqual(get(notice_path)[1], expected_routes[notice_path])
                        replace(baseline)
                        self.assertEqual(sha(get(static.RUNTIME_PATH)[1]), manifest["baseline"]["sha256"])
                        self.assertEqual(get(notice_path)[1], expected_routes[notice_path])
                        # Notice must retain the existing static backend's protections.
                        notice = public / "assets/igm-notice.md"
                        notice.unlink()
                        notice.symlink_to(public / "unrelated.txt")
                        self.assertEqual(get(notice_path)[0], 503)
                    finally:
                        server.shutdown()
                        thread.join(5)
                        self.assertFalse(thread.is_alive())
            finally:
                files.close()
        print(json.dumps({"status":"PASS_SCOPED","baseline":first.BASELINE.build,"candidate":pin["build"],
              "manifest_files":len(inventory["files"]),"public_paths":len(expected),"get_head":12,
              "denied_paths":9,"post_denied":True,"atomic_switch_restore":True,
              "rescue_sha256":first.EMERGENCY.sha256,"original_retained":True,
              "notice_persistent":True,"notice_symlink_denied":True,
              "scope":"Mac non-root loopback; actual Git bytes; no production authority or systemd activation"}))

if __name__ == "__main__":
    unittest.main()
