"""One integrated fixture of source lifecycle; no production Git or VPS."""
from pathlib import Path
import os
import subprocess
import tempfile
import unittest

import git_authority as a
import publication_model as m
import source_lifecycle as life


class LifecycleIntegration(unittest.TestCase):
    def test_source_fast_forward_doc_only_new_runtime_and_rewrite_denial(self):
        with tempfile.TemporaryDirectory(prefix="tmar-source-test-") as tmp:
            root=Path(tmp)
            upstream=root/"upstream"
            upstream.mkdir()
            def git(repo,*args,data=None):
                return subprocess.check_output(["/usr/bin/git","-C",str(repo),*args],
                        input=data,stderr=subprocess.PIPE)
            git(upstream,"init","-b","main")
            git(upstream,"config","user.name","Fixture")
            git(upstream,"config","user.email","fixture@example.invalid")
            def commit(path,content):
                (upstream/path).write_bytes(content)
                git(upstream,"add",path)
                git(upstream,"commit","-m","fixture")
                return git(upstream,"rev-parse","HEAD").decode().strip()
            old=commit(m.RUNTIME,b"fixture runtime 337")
            cache=root/"cache"
            git(root,"clone","--no-checkout",str(upstream),str(cache))
            self.assertEqual(set(os.listdir(cache)),{".git"})
            def observed():
                return git(upstream,"rev-parse","HEAD").decode().strip()
            def run(*args,**kwargs):
                # Replace only the canonical URL in this explicitly isolated
                # fixture. Production adapter forbids file transport.
                args=tuple(str(upstream) if x==a.CANONICAL_URL else x for x in args)
                result=subprocess.run(["/usr/bin/git","-C",str(cache),
                    "-c","core.hooksPath=/dev/null",*args],input=kwargs.get("data"),
                    stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=10)
                m.require(result.returncode==0,"fixture Git failed: "+args[0])
                return result.stdout
            self.assertEqual(life.synchronize(run,observed),"SOURCE_CURRENT")
            docs=commit("README.md",b"documentation changed")
            self.assertEqual(life.synchronize(run,observed),"SOURCE_ADVANCED")
            self.assertEqual(git(cache,"show","HEAD:"+m.RUNTIME),b"fixture runtime 337")
            self.assertEqual(git(cache,"rev-parse","HEAD").decode().strip(),docs)
            new=commit(m.RUNTIME,b"fixture runtime 338")
            self.assertEqual(life.synchronize(run,observed),"SOURCE_ADVANCED")
            self.assertEqual(git(cache,"show","HEAD:"+m.RUNTIME),b"fixture runtime 338")
            self.assertEqual(set(os.listdir(cache)),{".git"})
            git(upstream,"reset","--hard",old)
            with self.assertRaises(m.Stop):life.synchronize(run,observed)
            self.assertEqual(git(cache,"rev-parse","HEAD").decode().strip(),new)
            self.assertEqual(git(cache,"rev-parse","refs/remotes/origin/main").decode().strip(),new)
            self.assertEqual(set(os.listdir(cache)),{".git"})
