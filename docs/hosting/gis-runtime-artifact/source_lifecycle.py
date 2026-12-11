"""Candidate nonprivileged maintenance of the independent source object cache.

No checkout of executable files, merge, reset, installer, privilege change,
or VPS operation. Production configuration/activation remain separately gated.
"""
import os
from pathlib import Path
import stat
import subprocess

import approval_issuer
import git_authority as a
import publication_model as m
import release_config as c

MAIN="refs/heads/main"
TRACKING="refs/remotes/origin/main"
INCOMING="refs/tmar-gis-source/incoming"
GIT="/usr/bin/git"


def command(repo,*args,data=None,timeout=30,allowed=(0,)):
    result=subprocess.run(
        [GIT,"-C",str(repo),"-c","core.hooksPath=/dev/null",
         "-c","core.fsmonitor=false","-c","http.sslVerify=true",
         "-c","http.followRedirects=false","-c","protocol.file.allow=never",
         "-c","protocol.ext.allow=never",*args],
        input=data,stdout=subprocess.PIPE,stderr=subprocess.PIPE,
        timeout=timeout,check=False)
    m.require(result.returncode in allowed,"source Git operation failed: "+args[0])
    return result.stdout


def text(run,*args):
    return run(*args).decode("ascii").strip()


def synchronize(run,observe):
    """Fixed ref transaction; run/observe are trusted service adapters.

    The source cache is a no-checkout repository, not the runtime or code
    directory. A refused/diverged fetch never changes the accepted refs.
    """
    m.require(text(run,"symbolic-ref","HEAD")==MAIN,"source branch mismatch")
    m.require(text(run,"rev-parse","--is-shallow-repository")=="false",
              "source history incomplete")
    old=text(run,"rev-parse",MAIN)
    m.require(m.hexid(old,40) and text(run,"rev-parse",TRACKING)==old,
              "source ref disagreement")
    fresh=observe()
    m.require(m.hexid(fresh,40),"remote identity")
    if old==fresh:
        return "SOURCE_CURRENT"
    run("fetch","--no-tags","--no-recurse-submodules","--no-auto-maintenance",
        "--no-write-fetch-head","--refmap=",a.CANONICAL_URL,
        MAIN+":"+INCOMING,timeout=180)
    received=text(run,"rev-parse",INCOMING)
    m.require(received==fresh and observe()==fresh,"remote moved during fetch")
    # A force-push or divergence is never repaired automatically.
    run("merge-base","--is-ancestor",old,received)
    txn=("start\nupdate "+MAIN+" "+received+" "+old+
         "\nupdate "+TRACKING+" "+received+" "+old+
         "\ndelete "+INCOMING+" "+received+
         "\nprepare\ncommit\n").encode("ascii")
    run("update-ref","--stdin",data=txn)
    m.require(text(run,"rev-parse",MAIN)==received and
              text(run,"rev-parse",TRACKING)==received,"source transaction mismatch")
    m.require(observe()==received,"source advanced after synchronization")
    return "SOURCE_ADVANCED"


def sync():
    roles=c.load_config()
    m.require(os.geteuid()==roles.issuer_uid and roles.issuer_uid>0,
              "independent non-root source owner required")
    c.configure_git_environment()
    with c.protected_directory(c.SOURCE,roles.issuer_uid,(0o755,)):
        repo=Path(c.SOURCE)
        m.require(set(os.listdir(repo))=={".git"},"source must have no checkout")
        meta=repo/".git"
        s=meta.lstat()
        m.require(stat.S_ISDIR(s.st_mode) and s.st_uid==roles.issuer_uid and
                  not stat.S_IMODE(s.st_mode)&0o022,"source metadata owner")
        for path in ("objects/info/alternates","objects/info/http-alternates",
                     "info/grafts","shallow"):
            p=meta/path
            m.require(not p.exists() and not p.is_symlink(),"external or incomplete object source")
        def run(*args,**kwargs):
            return command(repo,*args,**kwargs)
        m.require(text(run,"rev-parse","--show-toplevel")==str(repo),
                  "source checkout identity")
        m.require(run("remote","get-url","--all","origin").decode().splitlines()
                  ==[a.CANONICAL_URL],"source origin")
        authority=a.GitAuthority(repo)
        authority._guard_context()
        # Same issuer lock as record emission. The reader remains read-only.
        with c.protected_directory(c.APPROVALS,roles.issuer_uid,(0o2750,)) as fd:
            with approval_issuer.issuer_lock(fd):
                # Git objects must remain readable by the separately isolated
                # publisher. The service's private approval records stay 0640.
                previous=os.umask(0o022)
                try:
                    return synchronize(run,authority.fresh_main)
                finally:
                    os.umask(previous)


if __name__=="__main__":
    import sys
    m.require(len(sys.argv)==1,"no source synchronization arguments")
    print(sync())
