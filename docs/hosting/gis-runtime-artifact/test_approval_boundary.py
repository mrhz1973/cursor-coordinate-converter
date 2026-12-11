"""Authority boundary tests; positive foreign-UID metadata is simulated.

No real UID, ACL, mount, service, privilege or VPS changes are attempted.
Existing same-UID filesystem tests use the explicitly test-only adapter.
"""
from dataclasses import asdict
import os
import stat
from types import SimpleNamespace
import unittest
from unittest.mock import patch

import artifact_publisher as p
import publication_model as m
from test_artifact_publisher import OLD, NEW, EVIDENCE_BYTES, make_approval


def directory(uid, mode):
    return SimpleNamespace(st_mode=stat.S_IFDIR | mode, st_uid=uid)


def file_meta(uid, mode, links=1, size=4):
    return SimpleNamespace(st_mode=stat.S_IFREG | mode, st_uid=uid,
                           st_nlink=links, st_size=size,
                           st_dev=1, st_ino=2, st_mtime_ns=3, st_ctime_ns=4)


class ApprovalBoundaryTests(unittest.TestCase):
    def reader(self, path="/opt/gis/authority", issuer=2002):
        with patch.object(p.os, "geteuid", return_value=2001):
            return p.ProtectedApprovalReader(path, issuer)

    def test_same_uid_rejected(self):
        with patch.object(p.os, "geteuid", return_value=2001):
            with self.assertRaises(m.Stop):
                p.ProtectedApprovalReader("/opt/gis/authority", 2001)

    def test_root_publisher_rejected(self):
        with patch.object(p.os, "geteuid", return_value=0):
            with self.assertRaises(m.Stop):
                p.ProtectedApprovalReader("/opt/gis/authority", 2002)

    def test_ambiguous_path_rejected(self):
        for path in ("relative", "/opt//gis", "/opt/../gis", "/opt/./gis", "/"):
            with self.subTest(path=path):
                with self.assertRaises(m.Stop):
                    self.reader(path)

    def test_invalid_issuer_rejected(self):
        for uid in (-1, True, "2002"):
            with self.subTest(uid=uid):
                with self.assertRaises(m.Stop):
                    self.reader(issuer=uid)

    def test_writable_ancestor_rejected(self):
        reader = self.reader()
        with patch.object(p.os, "fstat", return_value=directory(0,0o775)):
            with self.assertRaises(m.Stop): reader._directory_check(1)

    def test_publisher_owned_ancestor_rejected(self):
        reader = self.reader()
        with patch.object(p.os, "fstat", return_value=directory(2001,0o755)):
            with self.assertRaises(m.Stop): reader._directory_check(1)

    def test_wrong_leaf_owner_rejected(self):
        reader = self.reader()
        with patch.object(p.os, "fstat", return_value=directory(0,0o755)):
            with self.assertRaises(m.Stop): reader._directory_check(1,leaf=True)

    def test_protected_directory_metadata(self):
        reader = self.reader()
        with patch.object(p.os, "fstat", return_value=directory(0,0o755)):
            reader._directory_check(1)
        with patch.object(p.os, "fstat", return_value=directory(2002,0o750)):
            reader._directory_check(2,leaf=True)

    def test_authority_path_walk_and_records(self):
        reader = self.reader()
        record = p.encoded(make_approval())
        metadata = {10:directory(0,0o755),11:directory(0,0o755),
                    12:directory(0,0o755),13:directory(2002,0o750)}
        with patch.object(p.os, "open", side_effect=[10,11,12,13]) as op, \
             patch.object(p.os, "fstat", side_effect=lambda fd:metadata[fd]), \
             patch.object(p.os, "close") as close, \
             patch.object(p,"read_owned_record",side_effect=[record,EVIDENCE_BYTES]) as rd:
            result=reader()
            self.assertEqual(result.identity,NEW.identity)
            self.assertEqual(result.baseline,OLD.identity)
            self.assertEqual([x.args[0] for x in op.call_args_list],
                             ["/","opt","gis","authority"])
            self.assertEqual([x.kwargs.get("dir_fd") for x in op.call_args_list],
                             [None,10,11,12])
            self.assertTrue(all(x.args[1]&os.O_NOFOLLOW for x in op.call_args_list))
            self.assertEqual([x.args[0] for x in close.call_args_list],[10,11,12,13])
            self.assertEqual([x.args[1] for x in rd.call_args_list],[p.APPROVAL,p.EVIDENCE])

    def test_unexpected_record_name_rejected(self):
        with patch.object(p.os, "open") as op:
            with self.assertRaises(m.Stop):
                p.read_owned_record(1,"../private",2002,(0o644,),100)
            op.assert_not_called()

    def test_record_bad_metadata_rejected(self):
        for metadata in (file_meta(2001,0o644),file_meta(2002,0o664),
                         file_meta(2002,0o644,links=2),
                         file_meta(2002,0o644,size=101),
                         SimpleNamespace(st_mode=stat.S_IFIFO|0o644,st_uid=2002,
                                         st_nlink=1,st_size=4)):
            with self.subTest(metadata=metadata):
                with patch.object(p.os,"open",return_value=14), \
                     patch.object(p.os,"fstat",return_value=metadata), \
                     patch.object(p.os,"close"),patch.object(p.os,"read") as rd:
                    with self.assertRaises(m.Stop):
                        p.read_owned_record(13,p.APPROVAL,2002,(0o644,),100)
                    rd.assert_not_called()

    def test_record_exact_bytes(self):
        metadata=file_meta(2002,0o644)
        with patch.object(p.os,"open",return_value=14), \
             patch.object(p.os,"fstat",return_value=metadata), \
             patch.object(p.os,"close"),patch.object(p.os,"read",side_effect=[b"test",b""]):
            self.assertEqual(p.read_owned_record(13,p.APPROVAL,2002,(0o644,),100),b"test")

    def test_record_changed_metadata_rejected(self):
        a=file_meta(2002,0o644);b=file_meta(2002,0o644);b.st_ctime_ns=5
        with patch.object(p.os,"open",return_value=14), \
             patch.object(p.os,"fstat",side_effect=[a,b]), \
             patch.object(p.os,"close"),patch.object(p.os,"read",side_effect=[b"test",b""]):
            with self.assertRaises(m.Stop):
                p.read_owned_record(13,p.APPROVAL,2002,(0o644,),100)

    def test_reader_required_no_private_fallback(self):
        with self.assertRaises(m.Stop):
            p.Publisher("/unused",None,None,None)


if __name__=="__main__":
    unittest.main(verbosity=2)
