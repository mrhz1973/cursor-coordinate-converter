"""Offline source authority tests; remote result simulated, Git blobs real."""
from dataclasses import replace
from pathlib import Path
import hashlib
import os
from unittest.mock import patch
import subprocess
import tempfile
import unittest

import git_authority as a
import prepare_artifact as p
import publication_model as m


def git(repo,*args):
    return subprocess.check_output(
        ["git","-C",str(repo),*args],stderr=subprocess.DEVNULL
    ).decode().strip()


class FixtureAuthority(a.GitAuthority):
    def __init__(self, checkout, heads):
        super().__init__(checkout)
        self.heads=iter(heads)
    def fresh_main(self):
        return next(self.heads)


class GitAuthorityTests(unittest.TestCase):
    def setUp(self):
        temp=tempfile.TemporaryDirectory(prefix="tmar-gis-authority-test-")
        self.addCleanup(temp.cleanup)
        self.repo=Path(temp.name)
        git(self.repo,"init","-b","main")
        git(self.repo,"config","user.name","Synthetic GIS authority")
        git(self.repo,"config","user.email","test@example.invalid")
        git(self.repo,"remote","add","origin",a.CANONICAL_URL)
        self.data=b"<!doctype html><title>fixture</title>\n"
        (self.repo/m.RUNTIME).write_bytes(self.data)
        git(self.repo,"add","--",m.RUNTIME)
        git(self.repo,"commit","-m","fixture runtime")
        self.source=git(self.repo,"rev-parse","HEAD")
        self.blob=git(self.repo,"rev-parse","HEAD:"+m.RUNTIME)
        self.sync()
        self.manifest=dict(schema=m.SCHEMA,filename=m.RUNTIME,
            source_commit=self.source,observed_local_main=self.head,
            git_blob_oid=self.blob,sha256=hashlib.sha256(self.data).hexdigest(),
            size_bytes=len(self.data),build=2,block_id="FIXTURE",
            release_authorized=False,scope="CANDIDATE_PREPARATION_ONLY")

    def sync(self):
        self.head=git(self.repo,"rev-parse","HEAD")
        git(self.repo,"update-ref","refs/remotes/origin/main",self.head)

    def observer(self,heads=None):
        return FixtureAuthority(self.repo,heads or [self.head,self.head])

    def test_exact_source(self):
        result=self.observer().observe(self.manifest,self.data)
        self.assertEqual(result.main_sha,self.head)
        self.assertEqual(result.identity.git_blob_oid,self.blob)
        self.assertTrue(result.source_is_ancestor)

    def test_docs_only_head(self):
        (self.repo/"README.md").write_text("documentation")
        git(self.repo,"add","README.md");git(self.repo,"commit","-m","docs")
        self.sync()
        result=self.observer().observe(dict(self.manifest,observed_local_main=self.head),self.data)
        self.assertEqual(result.identity.source_commit,self.source)
        self.assertEqual(result.identity.git_blob_oid,self.blob)

    def test_remote_drift_before(self):
        with self.assertRaises(m.Stop):
            self.observer(["f"*40]).observe(self.manifest,self.data)

    def test_remote_drift_during(self):
        with self.assertRaises(m.Stop):
            self.observer([self.head,"f"*40]).observe(self.manifest,self.data)

    def test_manifest_tamper(self):
        with self.assertRaises(m.Stop):
            self.observer().observe(dict(self.manifest,release_authorized=True),self.data)

    def test_payload_tamper(self):
        with self.assertRaises(m.Stop):
            self.observer().observe(self.manifest,self.data+b"x")

    def test_wrong_checkout_origin(self):
        git(self.repo,"remote","set-url","origin","https://example.invalid/unrelated")
        with self.assertRaises(p.Stop):
            self.observer().observe(self.manifest,self.data)

    def test_git_environment_override_rejected(self):
        with patch.dict(os.environ,{"GIT_SSL_NO_VERIFY":"1"}):
            with self.assertRaises(m.Stop):
                self.observer().observe(self.manifest,self.data)

    def test_replace_ref_rejected(self):
        git(self.repo,"update-ref","refs/replace/"+self.source,self.source)
        with self.assertRaises(m.Stop):
            self.observer().observe(self.manifest,self.data)

    def test_grafts_rejected(self):
        (self.repo/".git"/"info"/"grafts").write_text(self.source+"\n")
        with self.assertRaises(m.Stop):
            self.observer().observe(self.manifest,self.data)

    def test_canonical_url_rewrite_rejected(self):
        git(self.repo,"config","url.https://example.invalid/.insteadOf",
            "https://github.com/")
        with self.assertRaises(m.Stop):
            self.observer().observe(self.manifest,self.data)

    def test_changed_canonical_runtime(self):
        (self.repo/m.RUNTIME).write_bytes(b"other fixture runtime")
        git(self.repo,"add","--",m.RUNTIME);git(self.repo,"commit","-m","change runtime")
        self.sync()
        with self.assertRaises(p.Stop):
            self.observer().observe(dict(self.manifest,observed_local_main=self.head),self.data)


if __name__=="__main__":
    unittest.main(verbosity=2)
