"""Temporary drop-ins and injected failures. Never invokes a real service."""
import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import zlib

import phase2_337 as m


class Migration(unittest.TestCase):
    def setUp(self):
        work = tempfile.TemporaryDirectory(prefix="gis-p2-test-")
        self.addCleanup(work.cleanup)
        self.root = Path(work.name)
        self.drop = self.root/"app.service.d"
        self.drop.mkdir()
        self.a, self.b = self.drop/"old.conf", self.drop/"new.conf"
        self.uid, self.gid = os.geteuid(), os.getegid()
        m.write_new(self.a, b"old", 0o644, self.uid, self.gid)

    def toggle(self, forward):
        m.bind_directory(self.drop, self.a, self.b, b"old", b"new", forward, self.uid, self.gid)

    def expect(self, active, data):
        self.assertEqual(list(self.drop.iterdir()), [active])
        self.assertEqual(active.read_bytes(), data)
        self.assertEqual(active.stat().st_mode & 0o777, 0o644)

    def test_one_file_throughout_both_directions(self):
        real_replace, real_rename = os.replace, os.rename
        events = []
        def check(fn):
            def intercept(src, dest):
                self.assertEqual(len(list(self.drop.iterdir())), 1)
                fn(src, dest)
                self.assertEqual(len(list(self.drop.iterdir())), 1)
                events.append(dest.read_bytes())
            return intercept
        with patch.object(m.os, "replace", check(real_replace)), patch.object(m.os, "rename", check(real_rename)):
            self.toggle(True)
            self.expect(self.b, b"new")
            self.toggle(False)
        self.expect(self.a, b"old")
        self.assertEqual(events, [b"new", b"new", b"old", b"old"])

    def test_interruption_after_content_or_name_change(self):
        for function in ("replace", "rename"):
            real = getattr(os, function)
            def interrupted(a, b):
                real(a, b)
                raise InterruptedError()
            with patch.object(m.os, function, interrupted), self.assertRaises(InterruptedError):
                self.toggle(True)
            self.expect(self.a if function == "replace" else self.b, b"new")
            self.toggle(False)
            self.expect(self.a, b"old")

    def test_refuse_collision_or_drift(self):
        self.b.write_bytes(b"other")
        with self.assertRaises(m.Stop):
            self.toggle(True)
        self.assertEqual(self.b.read_bytes(), b"other")
        self.b.unlink()
        self.toggle(True)
        self.b.write_bytes(b"drift")
        with self.assertRaises(m.Stop):
            self.toggle(False)
        self.expect(self.b, b"drift")

    def test_symlinks_and_malformed_package(self):
        self.a.rename(self.root/"moved")
        self.a.symlink_to(self.root/"moved")
        with self.assertRaises((m.Stop, OSError)):
            self.toggle(True)
        for obj in (b"x", b"x"*500001, zlib.compress(b'{"manifest":"dGVzdA=="}')):
            with self.assertRaises((m.Stop, zlib.error, KeyError)):
                m.unpack(obj)

    def test_restore_after_every_switch_or_final_check(self):
        trace = []
        for point in (1, 2, 3, 4):
            trace.clear()
            def step(spec, prior, candidate, second):
                trace.append(second)
                self.toggle(second)
                if len(trace) == point:
                    raise RuntimeError("interruption")
            def verify(*args):
                raise RuntimeError("post-check")
            with patch.multiple(m, CODE=self.root, check_legacy=lambda *a: None, empty_state=lambda *a: None,
                                checked=lambda *a: b"old", announce=lambda *a: None,
                                canonical=lambda *a: None, inactive=lambda: None,
                                installed=lambda *a: None, stop_ingress=lambda *a: None,
                                inventory=lambda: {}, originals=lambda *a: None,
                                switch=step, qualify=verify), self.assertRaises(RuntimeError):
                m.transition({}, {m.PREFIX+m.GIS+".d/"+m.FINAL.name:b"new"},
                             "d"*40, {}, self.root, {})
            self.assertFalse(trace[-1])
            self.expect(self.a, b"old")

    def test_busy_publisher_blocks_maintenance(self):
        latch = self.root/"entrypoint-inflight"
        latch.write_bytes(b"busy")
        with patch.object(m, "ctl") as controller, self.assertRaises(m.Stop):
            m.stop_ingress({"not_initially_present":[str(latch)]})
        controller.assert_not_called()
        self.assertEqual(latch.read_bytes(), b"busy")

    def test_retired_archive_integrity(self):
        path = self.root/"archive"
        path.mkdir(mode=0o700)
        with self.assertRaises(m.Stop):
            m.retired_copy(path, False, self.uid, self.gid)
        pin = m.sha(b"old permission")
        meta = dict(sha256=pin, uid=self.uid, gid=self.gid, mode="0o440",
                    original_path="/etc/sudoers.d/tmar-gis-deploy")
        with patch.object(m, "GRANT_PIN", pin):
            m.write_new(path/"metadata.json", (json.dumps(meta, indent=2)+"\n").encode(),
                        0o600, self.uid, self.gid)
            m.write_new(path/"grant.backup", b"old permission", 0o440, self.uid, self.gid)
            self.assertEqual(m.retired_copy(path, False, self.uid, self.gid), 0o440)
            with self.assertRaises(m.Stop):
                m.retired_copy(path, True, self.uid, self.gid)
            m.write_new(path/"retired-original", b"old permission", 0o440, self.uid, self.gid)
            self.assertEqual(m.retired_copy(path, True, self.uid, self.gid), 0o440)
            with self.assertRaises(m.Stop):
                m.retired_copy(path, False, self.uid, self.gid)
            (path/"metadata.json").write_bytes(b"{}")
            with self.assertRaises(m.Stop):
                m.retired_copy(path, True, self.uid, self.gid)

    def test_rollback_after_marker_is_written(self):
        events = []
        dest = self.root/"backup"
        dest.mkdir()
        marker = self.root/"qualified-configuration.sha256"
        config = b"configuration"
        expected = (m.sha(config)+"\n").encode()
        withdraw = m.invalidate
        def fail(*args):
            m.write_new(dest/"configuration.json", config, 0o600, self.uid, self.gid)
            m.write_new(marker, expected, 0o444, self.uid, self.gid)
            raise m.Stop("failure after marker")
        def step(spec, prior, candidate, second):
            self.toggle(second)
        m.write_new(dest/"original.conf", b"old", 0o600, self.uid, self.gid)
        actual = m.checked
        def read(path, digest, mode, *args):
            return actual(path, digest, mode, *(args or (self.uid, self.gid)))
        with patch.multiple(m, CODE=self.root, checked=read, announce=events.append,
                            HISTORICAL={m.INITIAL.name:m.sha(b"old")}, canonical=lambda *a: None,
                            inactive=lambda: None, installed=lambda *a: None, inventory=lambda: {},
                            originals=lambda *a: None, switch=step, qualify=fail,
                            check_legacy=lambda *a: events.append("CHECK_R3"),
                            stop_ingress=lambda *a: events.append("CLOSED"),
                            invalidate=lambda d: withdraw(d, self.uid, self.gid)), self.assertRaisesRegex(
                                m.Stop, "failure after marker"):
            m.transition({"not_initially_present":[]}, {m.PREFIX+m.GIS+".d/"+m.FINAL.name:b"new"},
                         "d"*40, {}, dest, {})
        self.expect(self.a, b"old")
        self.assertFalse(marker.exists())
        self.assertEqual((dest/"invalidated.sha256").read_bytes(), expected)
        self.assertEqual(events[-5:], ["CLOSED", "GIS_QUALIFICATION_WITHDRAWN", "CHECK_R3",
                                       "GIS_PHASE1_RESTORED_337", "GIS_ROLLBACK_VERIFIED"])

    def observation(self, ticks=(7, 7), timer=None, **changes):
        status = dict(ActiveState="inactive", Result="success", TriggeredBy=m.TIMER, ExecMainCode="1",
                      ExecMainStatus="0", ExecMainStartTimestampMonotonic="8", ExecMainExitTimestampMonotonic="10")
        state = dict(ActiveState="active", Result="success", Unit=m.ISSUE, Triggers=m.ISSUE)
        with patch.object(m, "trigger_us", side_effect=ticks), \
                patch.object(m, "props", side_effect=[{**status, **changes}, {**state, **(timer or {})}]):
            return m.issuer_observation()

    def test_timer_requires_distinct_execution_and_trigger(self):
        self.assertEqual(self.observation(), (7, 8, 10))
        self.assertIsNone(self.observation(ticks=(7, 14)))
        self.assertIsNone(self.observation(ticks=(0, 0), ExecMainCode="0", ExecMainExitTimestampMonotonic="0"))
        self.assertIsNone(self.observation(ticks=(14, 14)))
        self.assertIsNone(self.observation(ActiveState="activating"))
        with patch.object(m, "issuer_observation", return_value=(7, 8, 10)), patch.object(m.time, "sleep"), \
                patch.object(m.time, "monotonic", side_effect=[0, 0, 20]), self.assertRaises(m.Stop):
            m.timer_run(10, seconds=10)
        with patch.object(m, "issuer_observation", side_effect=[None, (7, 8, 10), (12, 14, 16)]), \
                patch.object(m.time, "sleep"):
            self.assertEqual(m.timer_run(10), (12, 14, 16))

    def test_timer_rejects_bad_exit_and_wrong_reference(self):
        for change in (dict(ExecMainCode="0"), dict(ExecMainStatus="1"), dict(TriggeredBy=""),
                       dict(Result="exit-code"), dict(ActiveState="failed"), dict(ExecMainExitTimestampMonotonic="8"),
                       dict(timer={"Unit":"other"}), dict(timer={"ActiveState":"inactive"})):
            with self.assertRaises(m.Stop):
                self.observation(**change)

    def test_dbus_timestamp_must_be_unsigned_microseconds(self):
        for raw in (b"t 1358383583184\n", b"s 1h 2min\n", b"t 41\nt 42\n", b"t -2\n"):
            with patch.object(m, "execute") as read:
                read.return_value.stdout = raw
                if raw.startswith(b"t 1358"):
                    self.assertEqual(m.trigger_us(), 1358383583184)
                else:
                    with self.assertRaises(m.Stop):
                        m.trigger_us()

    def test_two_real_firings_before_enabling(self):
        runs = [(7, 8, 10), (21, 22, 23)]
        idle = dict(ActiveState="inactive", UnitFileState="disabled")
        with patch.multiple(m, empty_state=lambda *a: None, source_check=lambda *a: None,
                            canonical=lambda *a: None, props=lambda *a: idle), \
                patch.object(m.time, "monotonic_ns", return_value=5000), patch.object(m, "ctl") as start:
            with patch.object(m, "timer_run", side_effect=runs) as wait, \
                    patch.object(m, "issuer_observation", return_value=runs[1]):
                self.assertEqual(m.double_timer({}, "head"), tuple(runs))
                self.assertEqual([x.args[0] for x in wait.call_args_list], [5, 10])
                start.assert_called_once_with("start", m.TIMER)
            for stale in ([(1, 2, 4), runs[1]], runs[:1]*2, [runs[0], (11, 9, 15)]):
                with patch.object(m, "timer_run", side_effect=stale), self.assertRaisesRegex(m.Stop, "sequence"):
                    m.double_timer({}, "head")
            with patch.object(m, "timer_run", side_effect=runs), \
                    patch.object(m, "issuer_observation", return_value=None), self.assertRaises(m.Stop):
                m.double_timer({}, "head")

    def test_withdrawn_config_binds_all_files_and_mounts(self):
        spec = {"legacy":{"unit_sha256":"a"*64}}
        roles, paths = {"static_uid":984}, {str(m.FINAL):["b"*64, 420]}
        fixed = dict(FragmentPath=str(m.UNITS/m.GIS), DropInPaths=str(m.FINAL), User=m.STATIC, Group=m.STATIC,
                     DynamicUser="no", NoNewPrivileges="yes", WorkingDirectory=str(m.CODE), ProtectSystem="strict",
                     ProtectHome="yes", ReadOnlyPaths=str(m.PUBLIC),
                     InaccessiblePaths=" ".join(map(str, (m.PRIVATE, m.SOURCE, m.DATA/"decisions", m.DATA/"authority"))))
        data = dict(manifest=m.MANIFEST, files=paths, roles=roles, gateway=m.NGINX, effective=fixed,
                    unit=spec["legacy"]["unit_sha256"], inventory=m.INVENTORY)
        raw = m.encode(data)
        self.assertEqual(m.withdrawn_material(raw, spec, roles, paths), (m.sha(raw)+"\n").encode())
        for change in ({"roles":{}}, {"files":{}}, {"unit":""}, {"effective":{**fixed, "User":"root"}},
                       {"effective":{**fixed, "InaccessiblePaths":str(m.PRIVATE)}}):
            with self.assertRaises(m.Stop):
                m.withdrawn_material(m.encode({**data, **change}), spec, roles, paths)

    def test_resume_only_known_staged_verifier(self):
        target = self.root/m.VERIFIER
        archive = self.root/"archive"
        archive.mkdir()
        old, new = b"staged", b"fixed"
        m.write_new(target, old, 0o444, self.uid, self.gid)
        with patch.object(m, "OLD_VERIFIER", m.sha(old)):
            with self.assertRaises(m.Stop):
                m.replace_verifier(self.root, archive, b"wrong", new, self.uid, self.gid)
            self.assertEqual(list(archive.iterdir()), [])
            m.replace_verifier(self.root, archive, old, new, self.uid, self.gid)
            self.assertEqual(target.read_bytes(), new)
            self.assertEqual((archive/"before-verifier.py.bak").read_bytes(), old)
            with self.assertRaises(m.Stop):
                m.replace_verifier(self.root, archive, old, new, self.uid, self.gid)

    def test_resume_rejects_unexpected_objects(self):
        m.exact_entries(self.drop, [self.a.name])
        self.b.write_bytes(b"unknown")
        with self.assertRaises(m.Stop):
            m.exact_entries(self.drop, [self.a.name])
        self.assertEqual(self.b.read_bytes(), b"unknown")

    def test_historical_reconciliation_requires_all_services_and_listeners(self):
        def service(name, pid, when):
            return ["Id="+name, "MainPID="+pid, "ActiveState=active", "ActiveEnterTimestampMonotonic="+when]
        before = dict(services=[service("nginx.service", "3", "100"),
                                service("goi-gis-https443-proxy.service", "4", "101")],
                      listeners=[["tcp", "100.99.54.93:8000"]])
        after = dict(services=[tuple(s) for s in before["services"]], listeners=[("tcp", "100.99.54.93:8000")])
        old_gis = dict(ActiveEnterTimestamp=m.RETURN_TIME, MainPID="3461753",
                       ActiveState="active", Result="success")
        m.previous_inventory(before, after, old_gis)
        new_gis = {**old_gis, "ActiveEnterTimestamp":m.ISSUER_RETURN_TIME, "MainPID":"3736132"}
        m.previous_inventory(before, after, new_gis, latest=True)
        for override in (old_gis, {**new_gis, "MainPID":"123"}, {**new_gis, "Result":"failed"}):
            with self.assertRaises(m.Stop):
                m.previous_inventory(before, after, override, latest=True)
        for override in (dict(listeners=[]), dict(listeners=after["listeners"]*2),
                         dict(services=after["services"]+[service("other.service", "7", "60")]),
                         dict(services=before["services"]+[service("fwupd.service", "3461474", "1348962571908")]),
                         dict(services=before["services"][:1]),
                         dict(services=[service("nginx.service", "3", "101")]+after["services"][1:]),
                         dict(services=[service("nginx.service", "8", "100")]+after["services"][1:])):
            with self.assertRaises(m.Stop):
                m.previous_inventory(before, {**after, **override}, old_gis)
        with self.assertRaises(m.Stop):
            m.previous_inventory(before, after, {**old_gis, "MainPID":"123"})

    def test_subsequent_refresh_does_not_invalidate_matching_inventory(self):
        import calendar
        now = calendar.timegm((2026, 12, 20, 12, 54, 0))
        timer = dict(LastTriggerUSec="Sun 2026-12-20 12:46:13 UTC", Triggers="fwupd-refresh.service",
                     NextElapseUSecRealtime="Sun 2026-12-20 13:29:27 UTC", ActiveState="active", Result="success")
        idle = dict(ActiveState="inactive", MainPID="0", Result="success")
        active = dict(ActiveState="active", MainPID="1234", Result="success")
        self.assertTrue(m.quiet_refresh(timer, idle, idle, now))
        self.assertFalse(m.quiet_refresh(timer, idle, active, now))
        self.assertFalse(m.quiet_refresh(timer, active, idle, now))
        self.assertFalse(m.quiet_refresh(timer, idle, idle, now+2000))
        with self.assertRaises(m.Stop):
            m.quiet_refresh({**timer, "NextElapseUSecRealtime":"unknown"}, idle, idle, now)
        with self.assertRaises(m.Stop):
            m.quiet_refresh(timer, idle, {**idle, "Result":"failed"}, now)

    def test_wait_is_bounded_and_never_acts_on_service(self):
        with patch.object(m, "ctl") as controller, self.assertRaises(m.Stop):
            m.wait_quiet(seconds=0)
        controller.assert_not_called()
        with patch.object(m, "props", return_value={}) as read, \
                patch.object(m, "quiet_refresh", side_effect=[False, True]), patch.object(m.time, "sleep"):
            m.wait_quiet()
            self.assertEqual(read.call_count, 6)

    def test_baseline_cannot_change_after_reconciliation(self):
        reference = dict(services=[("MainPID=1",)], listeners=[("tcp", "host:80")])
        with patch.object(m, "inventory", return_value=dict(reference)):
            self.assertIs(m.confirmed_baseline(reference), reference)
        for override in (dict(services=[("MainPID=2",)]), dict(listeners=[])):
            with patch.object(m, "inventory", return_value={**reference, **override}), self.assertRaises(m.Stop):
                m.confirmed_baseline(reference)

    def test_recheck_before_switch_rejects_drift_after_wait(self):
        order = []
        with patch.multiple(m, checked=lambda *a: b"old",
                            wait_quiet=lambda: order.append("wait"),
                            canonical=lambda *a: order.append("head"),
                            inactive=lambda: order.append("inactive"),
                            inventory=lambda: order.append("snapshot") or {"changed":True},
                            switch=lambda *a: self.fail("service changed despite drift")), \
                self.assertRaisesRegex(m.Stop, "baseline changed"):
            m.transition({}, {m.PREFIX+m.GIS+".d/"+m.FINAL.name:b"new"},
                         "d"*40, {}, self.root, {}, returned=True)
        self.assertEqual(order, ["wait", "head", "inactive", "snapshot"])

    def test_existing_object_not_replaced(self):
        with self.assertRaises(FileExistsError):
            m.write_new(self.a, b"new", 0o644, self.uid, self.gid)
        self.expect(self.a, b"old")


if __name__ == "__main__":
    unittest.main()
