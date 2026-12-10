#!/usr/bin/env python3
"""One-time, operator-reviewed cartography-only infrastructure change.
Run apply only from a separately authorized administrator session.
No sudoers, credentials, ACL, TLS, firewall or runtime changes.
"""
from __future__ import annotations
import hashlib
import json
import os
import stat
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT=Path(__file__).resolve().parent
TARGETS=[
    (Path("/opt/goi-gis-https443/gis_same_origin_proxy.py"),"gis_same_origin_proxy.py",
     "ae32a22ac5b66fc4771e3d19d5fe7f89b34ce6ccfec0e1c02dc792a4165dc06d",
     "9b5043243988ba8dfe53921cd13c9929ad6682072d877ef926dbbee4381dc430"),
    (Path("/etc/nginx/snippets/goi-gis-https443.locations.conf"),"goi-gis-https443.locations.conf",
     "f01bba43f03d3b90aa35da4f70cd60d9ef7b1e75b8b4084796197abf938e9ab6",
     "4d6ea66262160fdee8b49fe05e19c86916d1c88eb0253e8895d9a73e663b499b"),
]
COMMON=Path("/etc/nginx/snippets/goi-gis-https443.common.conf")
COMMON_SHA="35702da28f71a7ab59574784af6ed1dc430e60d80c26e4bd8f31f31284f0f5c5"
RUNTIME_SHA="40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960"
ORIGIN="https://ionos-n8n-new.tailc01234.ts.net"
SERVICES=("goi-gis-https443-proxy","nginx","goi-gis-app","goi-nav-proxy")
UNCHANGED=("goi-gis-app","goi-nav-proxy")
def digest(b):return hashlib.sha256(b).hexdigest()
def require(condition,message):
    if not condition:raise RuntimeError(message)
def read_regular(p):
    fd=os.open(p,os.O_RDONLY|os.O_NOFOLLOW)
    with os.fdopen(fd,"rb") as f:
        s=os.fstat(f.fileno())
        require(stat.S_ISREG(s.st_mode),f"not regular: {p}")
        return f.read(),s
def check(p,expected):
    b,s=read_regular(p)
    require(digest(b)==expected,f"SHA mismatch: {p}")
    return b,s
def command(args,timeout=30):
    r=subprocess.run(args,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=timeout,check=False)
    require(r.returncode==0,f"command failed: {args[0]} {' '.join(args[1:3])}: {r.stderr.decode(errors='replace')[-500:]}")
    return r.stdout
def active():
    require(command(["systemctl","is-active",*SERVICES]).decode().split()==["active"]*len(SERVICES),"services not active")
def pids():
    return {s:command(["systemctl","show","--property=MainPID","--value",s]).decode().strip() for s in UNCHANGED}
def preflight():
    for target,name,before,after in TARGETS:
        check(target,before);check(ROOT/name,after)
    check(COMMON,COMMON_SHA)
    active()
    print("PREFLIGHT_HASHES_AND_SERVICES_PASS",flush=True)
def replace_exact(target,expected,payload,source_stat):
    # Only replace a regular file in its existing directory, with original owner and mode.
    _,s=check(target,expected)
    require((s.st_uid,s.st_gid,stat.S_IMODE(s.st_mode))==(source_stat.st_uid,source_stat.st_gid,stat.S_IMODE(source_stat.st_mode)),"metadata drift")
    fd,temp=tempfile.mkstemp(prefix=".tmar-gis-carto-",dir=target.parent)
    try:
        with os.fdopen(fd,"wb") as f:
            f.write(payload);f.flush()
            if os.geteuid()==0:os.fchown(f.fileno(),s.st_uid,s.st_gid)
            os.fchmod(f.fileno(),stat.S_IMODE(s.st_mode));os.fsync(f.fileno())
        _,now=check(target,expected)
        require((now.st_dev,now.st_ino,now.st_uid,now.st_gid,stat.S_IMODE(now.st_mode))==(s.st_dev,s.st_ino,s.st_uid,s.st_gid,stat.S_IMODE(s.st_mode)),"target changed during replacement")
        os.replace(temp,target)
        dfd=os.open(target.parent,os.O_RDONLY|os.O_DIRECTORY)
        try:os.fsync(dfd)
        finally:os.close(dfd)
        check(target,digest(payload))
    finally:
        if os.path.exists(temp):os.unlink(temp)
def fetch(url):
    return command(["curl","--fail","--silent","--show-error","--compressed",
        "--proto","=https","--connect-timeout","5","--max-time","35",
        "--max-filesize","12582912",url],timeout=40)
def smoke_runtime():
    b=fetch(ORIGIN+"/gis?v=40e2c85f")
    require(len(b)==11557899 and digest(b)==RUNTIME_SHA,"LIVE runtime mismatch")
def smoke_tiles():
    for route in ("gsat","bsat"):
        # Public synthetic fixture used in prior authorized tests; no operator location.
        b=fetch(ORIGIN+"/_gis_tiles/"+route+"/10/160/375.jpg")
        require(4<len(b)<=2*1024*1024 and b.startswith(b"\xff\xd8\xff") and b.endswith(b"\xff\xd9"),"invalid JPEG: "+route)
        print("HTTPS_TILE_PASS",route,len(b),flush=True)
def selftest():
    with tempfile.TemporaryDirectory(prefix="tmar-carto-replace-fixture-") as td:
        p=Path(td)/"file";p.write_bytes(b"before");p.chmod(0o640)
        old,s=check(p,digest(b"before"))
        replace_exact(p,digest(old),b"after",s);check(p,digest(b"after"))
        require(stat.S_IMODE(p.stat().st_mode)==0o640,"mode changed")
        try:replace_exact(p,digest(old),b"unexpected",s)
        except RuntimeError:pass
        else:raise RuntimeError("stale SHA not rejected")
        check(p,digest(b"after"))
        replace_exact(p,digest(b"after"),old,s);check(p,digest(old))
        q=Path(td)/"link";q.symlink_to(p)
        try:read_regular(q)
        except OSError:pass
        else:raise RuntimeError("symlink not rejected")
    print("SELFTEST_PASS atomic replacement, stale hash rejection, rollback, symlink rejection",flush=True)
def apply():
    require(os.geteuid()==0,"apply requires an existing authorized administrator session")
    require(ROOT.stat().st_uid==0 and stat.S_IMODE(ROOT.stat().st_mode)&0o077==0,"packet must be copied into a private administrator-owned directory")
    for p in [Path(__file__).resolve(),*(ROOT/name for _,name,_,_ in TARGETS)]:
        _,s=read_regular(p);require(s.st_uid==0 and not s.st_mode&0o022,"packet file must be administrator-owned and non-writable to others")
    preflight()
    command(["/usr/sbin/nginx","-t"])
    smoke_runtime()
    unchanged=pids()
    backup=Path(tempfile.mkdtemp(prefix="goi-gis-cartography-",dir="/var/backups"))
    backup.chmod(0o700)
    saved=[]
    for target,name,before,after in TARGETS:
        old,s=check(target,before);new,_=check(ROOT/name,after)
        dest=backup/name;dest.write_bytes(old);dest.chmod(0o600)
        check(dest,before)
        saved.append((target,name,before,after,s,new))
    (backup/"manifest.json").write_text(json.dumps([
        {"target":str(t),"backup":n,"old_sha256":b,"new_sha256":a,"uid":s.st_uid,"gid":s.st_gid,"mode":stat.S_IMODE(s.st_mode)}
        for t,n,b,a,s,_ in saved],indent=2)+"\n")
    print("BACKUP_VERIFIED",backup,flush=True)
    activation_attempted=False
    try:
        for t,n,b,a,s,new in saved:
            replace_exact(t,b,new,s);print("REPLACED",t,a,flush=True)
        check(COMMON,COMMON_SHA)
        command(["/usr/sbin/nginx","-t"])
        activation_attempted=True
        command(["systemctl","restart","goi-gis-https443-proxy"],timeout=45)
        command(["systemctl","reload","nginx"],timeout=45)
        active();require(pids()==unchanged,"unrelated service PID changed")
        smoke_runtime();smoke_tiles()
        for t,n,b,a,s,new in saved:check(t,a)
        check(COMMON,COMMON_SHA)
        print("CARTOGRAPHY_INFRA_APPLIED_PASS",flush=True)
    except BaseException as exc:
        print("APPLY_FAILED",str(exc),flush=True)
        try:
            for t,n,b,a,s,new in saved:
                live,ls=read_regular(t);h=digest(live)
                require(h in (a,b),f"rollback conflict, do not overwrite {t}")
                if h==a:replace_exact(t,a,check(backup/n,b)[0],s)
            for t,n,b,a,s,new in saved:check(t,b)
            check(COMMON,COMMON_SHA)
            command(["/usr/sbin/nginx","-t"])
            if activation_attempted:
                command(["systemctl","restart","goi-gis-https443-proxy"],timeout=45)
                command(["systemctl","reload","nginx"],timeout=45)
            active();smoke_runtime()
            print("CARTOGRAPHY_INFRA_ROLLBACK_PASS",backup,flush=True)
        except BaseException as rollback_error:
            print("ROLLBACK_NOT_CONFIRMED",str(rollback_error),backup,flush=True)
        raise
if __name__=="__main__":
    require(len(sys.argv)==2 and sys.argv[1] in ("selftest","preflight","apply"),"usage: selftest | preflight | apply")
    {"selftest":selftest,"preflight":preflight,"apply":apply}[sys.argv[1]]()
