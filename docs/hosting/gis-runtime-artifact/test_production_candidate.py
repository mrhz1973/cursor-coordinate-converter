"""Delta tests for the candidate production boundary. No host changes."""
from dataclasses import replace
import http.client
import json
import os
from pathlib import Path
import socket
import tempfile
import threading
import time
import unittest
from unittest.mock import Mock,patch

import approval_issuer as issuer
import maintenance_policy as maint
import publication_model as m
import release_config as c
import release_entrypoint as ingress
import static_runtime as static
import static_service as service

HERE=Path(__file__).resolve().parent
OLD=m.Snapshot(m.Identity("1"*40,"2"*40,m.sha(b"old"),3,337,"GPS-REC-HUD-A"),b"old")
NEW=m.Identity("3"*40,"4"*40,m.sha(b"new"),3,338,"GPS-REC-HUD-A")
PROOF=m.EndpointProof(200,200,OLD.identity.sha256,OLD.identity.sha256,3,3,True,True)


class RelayBoundaryTests(unittest.TestCase):
    def test_relay_checks_path_before_and_after_connect(self):
        conn=Mock()
        with patch.object(ingress,"socket_identity",return_value=(1,2)) as check, \
             patch.object(ingress,"peer_uid",return_value=0):
            ingress.connect_relay(conn)
        self.assertEqual(check.call_count,2)
        conn.connect.assert_called_once_with(c.SOCKET)

    def test_relay_refuses_nonroot_listener(self):
        conn=Mock()
        with patch.object(ingress,"socket_identity",return_value=(1,2)), \
             patch.object(ingress,"peer_uid",return_value=123):
            with self.assertRaises(m.Stop):ingress.connect_relay(conn)

    def test_relay_refuses_replaced_socket(self):
        conn=Mock()
        with patch.object(ingress,"socket_identity",side_effect=[(1,2),(1,3)]), \
             patch.object(ingress,"peer_uid",return_value=0):
            with self.assertRaises(m.Stop):ingress.connect_relay(conn)

    def test_relay_refuses_path_before_connect(self):
        conn=Mock()
        with patch.object(ingress,"socket_identity",side_effect=m.Stop("unsafe path")):
            with self.assertRaises(m.Stop):ingress.connect_relay(conn)
        conn.connect.assert_not_called()


class RecoveryBoundaryTests(unittest.TestCase):
    def results(self,socket_changes=None,service_changes=None):
        from types import SimpleNamespace
        base=dict(LoadState="loaded",ActiveState="inactive",SubState="dead",
                  ControlPID="0",Job="")
        values=[dict(base,**(socket_changes or {})),
                dict(base,MainPID="0",**(service_changes or {}))]
        return [SimpleNamespace(returncode=0,stdout=
                 ("\n".join(f"{k}={v}" for k,v in row.items())+"\n").encode())
                for row in values]

    def test_recovery_quiescent(self):
        with patch.object(ingress.subprocess,"run",side_effect=self.results()) as run, \
             patch.object(ingress.os,"lstat",side_effect=FileNotFoundError):
            ingress.recovery_quiescence()
        self.assertEqual(run.call_count,2)
        for call in run.call_args_list:
            self.assertEqual(call.args[0][:4],["/usr/bin/systemctl","show","--all","--no-pager"])

    def test_recovery_refuses_active_or_pending(self):
        for changes in ({"ActiveState":"active"},{"Job":"123"},{"ControlPID":"4"},
                        {"LoadState":"not-found"},{"SubState":"stop-sigterm"}):
            with self.subTest(changes=changes), \
                 patch.object(ingress.subprocess,"run",side_effect=self.results(socket_changes=changes)):
                with self.assertRaises(m.Stop):ingress.recovery_quiescence()

    def test_recovery_refuses_remaining_socket(self):
        with patch.object(ingress.subprocess,"run",side_effect=self.results()), \
             patch.object(ingress.os,"lstat",return_value=Mock()):
            with self.assertRaises(m.Stop):ingress.recovery_quiescence()

    def test_recovery_refuses_missing_or_unexpected_properties(self):
        from types import SimpleNamespace
        for output in (b"ActiveState=inactive\n",b"unexpected\n",b"Job=\nJob=\n"):
            with self.subTest(output=output), \
                 patch.object(ingress.subprocess,"run",return_value=SimpleNamespace(
                     returncode=0,stdout=output)):
                with self.assertRaises(m.Stop):ingress.recovery_quiescence()


class StaticServiceTests(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory(prefix="tmar-static-service-test-")
        self.addCleanup(tmp.cleanup)
        root=Path(tmp.name)
        root.chmod(0o755)
        assets=root/"assets";assets.mkdir();assets.chmod(0o755)
        for path,content in ((root/m.RUNTIME,b"fixture html"),
                            (assets/"coverage-tiles.svg",b"fixture svg")):
            path.write_bytes(content);path.chmod(0o644)
        self.files=static.StaticFiles(root,os.geteuid())
        self.addCleanup(self.files.close)

    def start(self,connections=2,seconds=3):
        self.server=service.BoundedStaticServer(("127.0.0.1",0),self.files,
                                               connections,seconds)
        self.thread=threading.Thread(target=self.server.serve_forever,
                                     kwargs={"poll_interval":.02},daemon=True)
        self.thread.start()
        def close():
            self.server.shutdown();self.thread.join(2);self.server.server_close()
            self.assertFalse(self.thread.is_alive())
        self.addCleanup(close)

    def get(self,path,method="GET"):
        c=http.client.HTTPConnection("127.0.0.1",self.server.server_port,timeout=2)
        try:
            c.request(method,path)
            r=c.getresponse()
            return r.status,r.read(),r.getheader("Content-Length")
        finally:c.close()

    def test_fixed_bind_and_limits(self):
        self.assertEqual(service.BIND,("100.99.54.93",8000))
        self.assertEqual(service.CONNECTIONS,4)
        self.assertEqual(service.BACKLOG,8)
        self.assertEqual(service.NETWORK_SECONDS,45)

    def test_get_head_asset_and_private_denial(self):
        self.start()
        self.assertEqual(self.get(static.RUNTIME_PATH),(200,b"fixture html","12"))
        self.assertEqual(self.get(static.RUNTIME_PATH,"HEAD"),(200,b"","12"))
        self.assertEqual(self.get("/assets/coverage-tiles.svg")[0:2],(200,b"fixture svg"))
        self.assertEqual(self.get("/.git/config")[0],404)
        self.assertEqual(self.get("/")[0],404)

    def test_admission_before_thread_and_total_header_deadline(self):
        self.start(connections=1,seconds=.75)
        slow=socket.create_connection(("127.0.0.1",self.server.server_port),timeout=2)
        self.addCleanup(slow.close)
        slow.sendall(b"GET /")
        end=time.monotonic()+.5
        while time.monotonic()<end:
            if not self.server.slots.acquire(blocking=False):break
            self.server.slots.release();time.sleep(.01)
        else:self.fail("slow connection did not acquire slot")
        extra=socket.create_connection(("127.0.0.1",self.server.server_port),timeout=2)
        try:
            try:
                extra.sendall(b"GET / HTTP/1.0\r\n\r\n")
                self.assertEqual(extra.recv(64),b"")
            except (BrokenPipeError,ConnectionResetError):
                pass
        finally:extra.close()
        # A partial header cannot keep the only admitted slot indefinitely.
        slow.settimeout(2)
        self.assertEqual(slow.recv(64),b"")
        end=time.monotonic()+2
        while time.monotonic()<end:
            if self.server.slots.acquire(blocking=False):
                self.server.slots.release();break
            time.sleep(.01)
        else:self.fail("slot was not released after deadline")
        self.assertEqual(self.get(static.RUNTIME_PATH)[0:2],(200,b"fixture html"))

    def test_wrong_static_uid_before_binding(self):
        roles=c.Roles(101,102,os.geteuid()+1,104)
        with patch.object(c,"load_config",return_value=roles), \
             patch.object(service.sys,"argv",["static_service.py"]), \
             patch.object(service,"BoundedStaticServer") as server:
            with self.assertRaises(m.Stop):service.main()
        server.assert_not_called()


class MaintenanceTests(unittest.TestCase):
    def setUp(self):
        self.obs=maint.MaintenanceObservation(
            socket_stopped=True,publisher_stopped=True,recovery_stopped=True,
            open_requests=0,configuration_verified=True,journal_present=False,
            latch_present=True,latch_valid=True,permit_present=False,
            approval_present=False,evidence_present=False,records_archived=True,
            current=OLD.identity,active=OLD,readiness=PROOF,independent_review=True)

    def test_rearm_only_recognized_verified_state(self):
        self.assertEqual(maint.rearm_eligible(self.obs,(OLD.identity,NEW)),
                         "REARM_ELIGIBLE_SCOPED")

    def test_revocation_keeps_pending_journal_eligible(self):
        obs=replace(self.obs,journal_present=True,permit_present=True,
                    approval_present=True,evidence_present=True)
        self.assertEqual(maint.revoke_eligible(obs),"REVOCATION_ELIGIBLE_SCOPED")

    def test_requires_quiescence(self):
        for field,value in (("socket_stopped",False),("publisher_stopped",False),
                            ("recovery_stopped",False),("open_requests",1),
                            ("open_requests",False),("configuration_verified",False),
                            ("independent_review",False)):
            with self.subTest(field=field,value=value):
                obs=replace(self.obs,**{field:value})
                with self.assertRaises(m.Stop):maint.rearm_eligible(obs,(OLD.identity,))
                with self.assertRaises(m.Stop):maint.revoke_eligible(obs)

    def test_requires_archival(self):
        obs=replace(self.obs,records_archived=False)
        with self.assertRaises(m.Stop):maint.revoke_eligible(obs)
        with self.assertRaises(m.Stop):maint.rearm_eligible(obs,(OLD.identity,))

    def test_rearm_rejects_unresolved_journal_or_latch(self):
        for field,value in (("journal_present",True),("latch_present",False),
                            ("latch_valid",False)):
            with self.subTest(field=field):
                with self.assertRaises(m.Stop):
                    maint.rearm_eligible(replace(self.obs,**{field:value}),(OLD.identity,))

    def test_rearm_rejects_old_authority_records(self):
        for field in ("permit_present","approval_present","evidence_present"):
            with self.subTest(field=field):
                with self.assertRaises(m.Stop):
                    maint.rearm_eligible(replace(self.obs,**{field:True}),(OLD.identity,))

    def test_rearm_rejects_unrecognized_current(self):
        with self.assertRaises(m.Stop):maint.rearm_eligible(self.obs,(NEW,))

    def test_rearm_rejects_changed_active_bytes(self):
        with self.assertRaises(m.Stop):
            maint.rearm_eligible(replace(self.obs,active=m.Snapshot(OLD.identity,b"bad")),
                                 (OLD.identity,))

    def test_rearm_rejects_bad_readiness(self):
        with self.assertRaises(m.Stop):
            maint.rearm_eligible(replace(self.obs,readiness=replace(PROOF,https_status=503)),
                                 (OLD.identity,))


class ManifestTests(unittest.TestCase):
    def setUp(self):
        self.manifest=json.loads((HERE/"production-candidate"/"MANIFEST.json").read_text())

    def test_candidate_not_authorization(self):
        self.assertFalse(self.manifest["production_authorized"])
        self.assertEqual(self.manifest["baseline"],vars(issuer.BASELINE))
        self.assertTrue(self.manifest["required_resolution"])
        self.assertEqual(self.manifest["runtime_bind"],{"host":service.BIND[0],"port":8000})

    def test_fixed_code_set_excludes_test_and_fixture(self):
        expected={"artifact_publisher.py","publication_model.py","release_intake.py",
                  "endpoint_readiness.py","git_authority.py","prepare_artifact.py",
                  "verify_build338_evidence.py","static_runtime.py","release_config.py",
                  "approval_issuer.py","release_entrypoint.py","static_service.py",
                  "source_lifecycle.py","release_authority.py","verify_build339_evidence.py",
                  "verify_build341_evidence.py","verify_build342_evidence.py",
                  "verify_build343_evidence.py","verify_build344_evidence.py",
                  "verify_build345_evidence.py","emergency_337.py"}
        files=self.manifest["code_files"]
        self.assertEqual(len(files),len(expected))
        self.assertEqual(set(files),expected)
        for name in files:self.assertTrue((HERE/name).is_file())

    def test_fixed_units_and_dropin(self):
        units=self.manifest["unit_files"]
        self.assertEqual(set(units),{
            "goi-gis-app.service.d/90-tmar-artifact.conf",
            "tmar-gis-artifact-publisher.socket","tmar-gis-artifact-publisher.service",
            "tmar-gis-artifact-issuer.service","tmar-gis-artifact-recovery.service",
            "tmar-gis-artifact-issuer.timer"})
        for name in units:self.assertTrue((HERE/"production-candidate"/"units"/name).is_file())
        socket_unit=(HERE/"production-candidate"/"units"/"tmar-gis-artifact-publisher.socket").read_text()
        self.assertIn("ListenStream="+c.SOCKET,socket_unit)
        self.assertIn("SocketMode=0660",socket_unit)
        for key in ("SocketUser=root","SocketGroup=tmar-gis-deploy","Accept=no","RemoveOnStop=yes"):
            self.assertIn(key,socket_unit)

    def test_only_six_public_paths(self):
        paths={x["path"] for x in self.manifest["public_files"]}
        self.assertEqual(paths,{m.RUNTIME,*[x.lstrip("/") for x in m.COMPAT_ASSETS],"data/carto/igm/NOTICE.md"})
        notice=next(x for x in self.manifest["public_files"] if x["path"]=="data/carto/igm/NOTICE.md")
        self.assertEqual(notice["storage_path"],"assets/igm-notice.md")
        self.assertEqual(self.manifest["public_files"][0]["sha256"],issuer.BASELINE.sha256)

    def test_scope_no_shared_objects(self):
        for row in self.manifest["directories"]:
            path=row["path"]
            self.assertTrue(any(path==x or path.startswith(x+"/") for x in (
                "/opt/tmar-gis-artifact","/var/lib/tmar-gis-artifact",
                "/var/backups/tmar-gis-artifact","/run/tmar-gis-artifact",
                "/etc/systemd/system/goi-gis-app.service.d")))
        self.assertEqual(self.manifest["legacy"]["service"],"goi-gis-app.service")
        self.assertFalse(self.manifest["legacy"]["modify_helper"])
        self.assertFalse(self.manifest["legacy"]["modify_checkout"])


if __name__=="__main__":
    unittest.main()
