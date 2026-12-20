"""Temporary drop-ins and injected failures. Never invokes a real service."""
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
            with patch.multiple(m, checked=lambda *a: b"old", announce=lambda *a: None,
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

    def test_existing_object_not_replaced(self):
        with self.assertRaises(FileExistsError):
            m.write_new(self.a, b"new", 0o644, self.uid, self.gid)
        self.expect(self.a, b"old")


if __name__ == "__main__":
    unittest.main()
