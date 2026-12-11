"""Offline tests using a synthetic Git repository; no production access."""
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile
import unittest
import prepare_artifact as a


def git(repo, *args):
    return subprocess.check_output(
        ["git", "-C", str(repo), *args], stderr=subprocess.DEVNULL
    ).decode().strip()


class ArtifactTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.repo = self.root / "repo"
        self.repo.mkdir()
        git(self.repo, "init", "-b", "main")
        git(self.repo, "config", "user.name", "Synthetic GIS test")
        git(self.repo, "config", "user.email", "test@example.invalid")
        git(self.repo, "remote", "add", "origin",
            "https://github.com/mrhz1973/cursor-coordinate-converter.git")
        self.data = b"<!doctype html><title>synthetic GIS fixture</title>\n"
        (self.repo / a.RUNTIME).write_bytes(self.data)
        git(self.repo, "add", "--", a.RUNTIME)
        git(self.repo, "commit", "-m", "synthetic runtime")
        self.source = git(self.repo, "rev-parse", "HEAD")
        self.blob = git(self.repo, "rev-parse", "HEAD:" + a.RUNTIME)
        self.sync()
        self.args = dict(repo=self.repo, source=self.source, main=self.main,
                         blob=self.blob, sha256=hashlib.sha256(self.data).hexdigest(),
                         size=len(self.data), build=1, block="TEST-FIXTURE")

    def sync(self):
        self.main = git(self.repo, "rev-parse", "HEAD")
        git(self.repo, "update-ref", "refs/remotes/origin/main", self.main)

    def pack(self, **overrides):
        return a.prepare(**(self.args | overrides), output_parent=self.root)

    def commit(self, name, data):
        (self.repo / name).write_bytes(data)
        git(self.repo, "add", "--", name)
        git(self.repo, "commit", "-m", "synthetic update")
        self.sync()

    def test_exact_artifact(self):
        packet, metadata = self.pack()
        self.assertEqual((packet / a.RUNTIME).read_bytes(), self.data)
        self.assertEqual(set(x.name for x in packet.iterdir()), {a.RUNTIME, a.MANIFEST})
        self.assertFalse(metadata["release_authorized"])
        self.assertTrue(a.verify_packet(packet, metadata))

    def test_docs_only_change(self):
        self.commit("README.md", b"method-only change")
        _, metadata = self.pack(main=self.main)
        self.assertEqual(metadata["git_blob_oid"], self.blob)

    def test_root_rename_does_not_affect_candidate(self):
        self.commit("README.md", b"method-only change")
        git(self.repo, "mv", "README.md", "GUIDE.md")
        git(self.repo, "commit", "-m", "rename method")
        self.sync()
        self.pack(main=self.main)

    def test_different_runtime_rejected(self):
        self.commit(a.RUNTIME, b"different candidate")
        with self.assertRaises(a.Stop):
            self.pack(main=self.main)

    def test_wrong_hash(self):
        with self.assertRaises(a.Stop):
            self.pack(sha256="0" * 64)

    def test_wrong_size(self):
        with self.assertRaises(a.Stop):
            self.pack(size=len(self.data)+1)

    def test_wrong_blob(self):
        with self.assertRaises(a.Stop):
            self.pack(blob="0" * 40)

    def test_wrong_main(self):
        with self.assertRaises(a.Stop):
            self.pack(main="0" * 40)

    def test_missing_source(self):
        with self.assertRaises(a.Stop):
            self.pack(source="0" * 40)

    def test_nonancestor_source(self):
        git(self.repo, "checkout", "-b", "other")
        self.commit("OTHER.md", b"other branch")
        other = self.main
        git(self.repo, "checkout", "main")
        self.sync()
        with self.assertRaises(a.Stop):
            self.pack(source=other, main=self.main)

    def test_wrong_origin(self):
        git(self.repo, "remote", "set-url", "origin",
            "https://example.invalid/unrelated.git")
        with self.assertRaises(a.Stop):
            self.pack()

    def test_wrong_branch(self):
        git(self.repo, "checkout", "-b", "other")
        with self.assertRaises(a.Stop):
            self.pack()

    def test_untracked_worktree_bytes_not_packaged(self):
        (self.repo / a.RUNTIME).write_bytes(b"uncommitted modification")
        packet, _ = self.pack()
        self.assertEqual((packet / a.RUNTIME).read_bytes(), self.data)

    def test_executable_blob_rejected(self):
        git(self.repo, "update-index", "--chmod=+x", a.RUNTIME)
        git(self.repo, "commit", "-m", "changed file mode")
        self.sync()
        with self.assertRaises(a.Stop):
            self.pack(main=self.main, source=self.main)

    def test_packet_tamper(self):
        packet, metadata = self.pack()
        (packet / a.RUNTIME).write_bytes(b"x" * len(self.data))
        with self.assertRaises(a.Stop):
            a.verify_packet(packet, metadata)

    def test_metadata_does_not_grant_approval(self):
        packet, metadata = self.pack()
        modified = dict(metadata, release_authorized=True)
        (packet / a.MANIFEST).write_text(json.dumps(modified))
        with self.assertRaises(a.Stop):
            a.verify_packet(packet, metadata)

    def test_extra_file_rejected(self):
        packet, metadata = self.pack()
        (packet / "extra.sh").write_text("synthetic unrelated file")
        with self.assertRaises(a.Stop):
            a.verify_packet(packet, metadata)

    def test_symlink_rejected(self):
        packet, metadata = self.pack()
        path = packet / a.RUNTIME
        path.unlink()
        path.symlink_to(self.repo / a.RUNTIME)
        with self.assertRaises(a.Stop):
            a.verify_packet(packet, metadata)


if __name__ == "__main__":
    unittest.main(verbosity=2)
