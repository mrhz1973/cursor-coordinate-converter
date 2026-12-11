#!/usr/bin/env python3
"""GIS-only legacy grant retirement. Owner-authorized, no service restarts.
Run on the VPS as its administrator; --self-test uses only a local fixture.
The previous artifact installer is not involved.
"""
import hashlib
import json
import os
from pathlib import Path
import re
import stat
import subprocess
import sys
import tempfile

GRANT = Path("/etc/sudoers.d/tmar-gis-deploy")
BACKUP = Path("/var/backups/tmar-gis-legacy-retirement-20261212")
USER = "tmar-gis-deploy"
EXPECTED = b"tmar-gis-deploy ALL=(root) NOPASSWD: NOSETENV: /usr/local/sbin/tmar-gis-release"
HELPER = Path("/usr/local/sbin/tmar-gis-release")
HELPER_SHA = "0944d2e356a08862c22822d130f4679045fc199355a816812fcfb5f3180944cd"
RUNTIME = Path("/opt/tmar-gis-static-phase1/public/coordinate_converter Claude.html")
RUNTIME_SHA = "40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960"
DROPIN = Path("/etc/systemd/system/goi-gis-app.service.d/90-tmar-gis-static-phase1.conf")
DROPIN_SHA = "f53ebc94dc5b5cf5dfd8e2eab0fba3f4a506a63efd7df27fc0500bdd5b542ab0"
ENV = {"PATH":"/usr/sbin:/usr/bin:/sbin:/bin","LANG":"C","LC_ALL":"C"}
ACL = {"system.posix_acl_access","system.posix_acl_default"}

class Stop(RuntimeError):
    pass

def require(ok, reason):
    if not ok:
        raise Stop(reason)

def sha(data):
    return hashlib.sha256(data).hexdigest()

def exists(path):
    return os.path.lexists(path)

def cmd(*args):
    return subprocess.run(args,env=ENV,stdin=subprocess.DEVNULL,
                          capture_output=True,text=True,timeout=30)

def valid_listing(text):
    header = re.search(r"^User tmar-gis-deploy may run the following commands on [^\n]+:\s*\n",
                       text, re.M)
    if not header:
        return False
    entries = [line.strip() for line in text[header.end():].splitlines() if line.strip()]
    return len(entries)==1 and entries[0] in (
        "(root) NOSETENV: NOPASSWD: /usr/local/sbin/tmar-gis-release",
        "(root) NOPASSWD: NOSETENV: /usr/local/sbin/tmar-gis-release")

def sudo_listing(allowed):
    r = cmd("/usr/bin/sudo","-l","-U",USER)
    if allowed:
        require(r.returncode==0 and valid_listing(r.stdout),"unexpected effective sudo grants")
    else:
        combined = r.stdout+"\n"+r.stderr
        require(r.returncode==1 and re.search(
            r"^User tmar-gis-deploy is not allowed to run sudo on [^\n]+\.$",combined,re.M)
            and not re.search(r"may run the following commands",combined),
            "complete withdrawal of the legacy sudo grant not verified")

def syntax():
    require(cmd("/usr/sbin/visudo","-c").returncode==0,"sudoers validation failed")

def safe_parent(path):
    s=path.lstat()
    require(stat.S_ISDIR(s.st_mode) and s.st_uid==0 and s.st_gid==0
            and not stat.S_IMODE(s.st_mode)&0o022, "unsafe parent: "+str(path))
    require(not ACL.intersection(os.listxattr(path,follow_symlinks=False)),
            "unexpected ACL: "+str(path))

def grant_info(path,uid,gid):
    fd=os.open(path,os.O_RDONLY|os.O_NOFOLLOW|os.O_NONBLOCK)
    try:
        a=os.fstat(fd)
        require(stat.S_ISREG(a.st_mode) and a.st_uid==uid and a.st_gid==gid
                and a.st_nlink==1 and stat.S_IMODE(a.st_mode) in (0o440,0o400),
                "unexpected grant file metadata")
        require(a.st_size<=256,"grant file is not the dedicated single-rule file")
        data=os.read(fd,257)
        b=os.fstat(fd)
        require((a.st_dev,a.st_ino,a.st_size,a.st_ctime_ns,a.st_mtime_ns)==
                (b.st_dev,b.st_ino,b.st_size,b.st_ctime_ns,b.st_mtime_ns),
                "grant changed during inspection")
        require(data==EXPECTED+b"\n" and len(data)==80 and sha(data)=="8206596d8c057c698f2eba5998cced90e0867619b169ae2fae5162a776629068","unexpected grant file contents")
        if sys.platform.startswith("linux"):
            require(not ACL.intersection(os.listxattr(fd)),"unexpected grant ACL")
        return data,a
    finally:
        os.close(fd)

def file_sha(path,expected):
    require(path.is_file() and not path.is_symlink(),"missing protected file")
    require(sha(path.read_bytes())==expected,"unexpected file hash: "+str(path))

def gis_state():
    file_sha(HELPER,HELPER_SHA)
    file_sha(RUNTIME,RUNTIME_SHA)
    file_sha(DROPIN,DROPIN_SHA)
    result={}
    for name in ("goi-gis-app.service","goi-gis-https443-proxy.service"):
        r=cmd("/usr/bin/systemctl","show",name,"--no-pager",
              "-p","ActiveState","-p","MainPID","-p","WorkingDirectory",
              "-p","DynamicUser","-p","DropInPaths")
        require(r.returncode==0,"cannot inspect GIS service")
        vals=dict(line.split("=",1) for line in r.stdout.splitlines() if "=" in line)
        require(vals.get("ActiveState")=="active" and int(vals.get("MainPID","0"))>0,
                "GIS service or gateway not active")
        result[name]=vals
    live=result["goi-gis-app.service"]
    require(live.get("WorkingDirectory")=="/opt/tmar-gis-static-phase1"
            and live.get("DynamicUser")=="yes" and live.get("DropInPaths")==str(DROPIN),
            "unexpected active GIS backend")
    return result

def fsync_dir(path):
    if sys.platform.startswith("linux"):
        fd=os.open(path,os.O_RDONLY|os.O_DIRECTORY|os.O_NOFOLLOW)
        try:
            os.fsync(fd)
        finally:
            os.close(fd)

def write_exclusive(path,data,mode):
    fd=os.open(path,os.O_CREAT|os.O_EXCL|os.O_WRONLY|os.O_NOFOLLOW,mode)
    with os.fdopen(fd,"wb") as f:
        os.fchmod(f.fileno(),mode)
        f.write(data)
        f.flush()
        os.fsync(f.fileno())

def transaction(grant,backup,uid,gid,post_check,restore_check):
    data,original=grant_info(grant,uid,gid)
    require(not exists(backup),"backup destination already exists; no retry")
    require(grant.parent.stat().st_dev==backup.parent.stat().st_dev,
            "retirement and backup must share a filesystem")
    backup.mkdir(mode=0o700)
    retired=backup/"retired-original"
    copy=backup/"grant.backup"
    write_exclusive(copy,data,stat.S_IMODE(original.st_mode))
    require(sha(copy.read_bytes())==sha(data),"backup verification failed")
    write_exclusive(backup/"metadata.json",(
        json.dumps({"sha256":sha(data),"uid":uid,"gid":gid,
                    "mode":oct(stat.S_IMODE(original.st_mode)),
                    "original_path":str(grant)},indent=2)+"\n").encode(),0o600)
    fsync_dir(backup)
    fsync_dir(backup.parent)
    current,s=grant_info(grant,uid,gid)
    require(current==data and (s.st_dev,s.st_ino,s.st_ctime_ns)==
            (original.st_dev,original.st_ino,original.st_ctime_ns),
            "grant changed after backup")
    moved=False
    try:
        os.rename(grant,retired)
        moved=True
        fsync_dir(grant.parent)
        fsync_dir(backup)
        require(not exists(grant),"grant unexpectedly reappeared")
        archived,a=grant_info(retired,uid,gid)
        require(archived==data and (a.st_dev,a.st_ino)==
                (original.st_dev,original.st_ino),"archive identity mismatch")
        post_check()
        require(not exists(grant),"grant changed after verification")
    except BaseException:
        if moved:
            try:
                require(not exists(grant),"unexpected grant path; no overwrite")
                archived,a=grant_info(retired,uid,gid)
                require(archived==data and (a.st_dev,a.st_ino)==
                        (original.st_dev,original.st_ino),"archive mismatch; no blind restore")
                # Exclusive link avoids overwriting an unexpected file at the original path.
                os.link(retired,grant,follow_symlinks=False)
                os.unlink(retired)
                fsync_dir(grant.parent)
                fsync_dir(backup)
                restored,b=grant_info(grant,uid,gid)
                require(restored==data and (b.st_dev,b.st_ino)==
                        (original.st_dev,original.st_ino),"restoration identity mismatch")
                restore_check()
                print("FAILURE_ROLLBACK_VERIFIED",flush=True)
            except BaseException as error:
                raise Stop("RESTORE_NOT_VERIFIED: "+str(error)) from error
        raise
    return sha(data)

def self_test():
    # No sudo, systemd, real grant paths or privilege changes in this fixture.
    with tempfile.TemporaryDirectory(prefix="tmar-grant-fixture-") as d:
        root=Path(d)
        live=root/"live"; live.mkdir()
        backups=root/"backups"; backups.mkdir()
        grant=live/"grant"
        uid=os.geteuid(); gid=os.getegid()
        def create(data):
            grant.write_bytes(data)
            grant.chmod(0o440)
        create(EXPECTED+b"\n")
        require(valid_listing("User tmar-gis-deploy may run the following commands on host:\n    (root) NOSETENV: NOPASSWD: /usr/local/sbin/tmar-gis-release\n"),"listing test")
        require(not valid_listing("User tmar-gis-deploy may run the following commands on host:\n    (root) NOSETENV: NOPASSWD: /usr/local/sbin/tmar-gis-release\n    (ALL) ALL\n"),"extra grant test")
        original=grant.stat().st_ino
        def injected_failure():
            raise Stop("fixture postcondition failure")
        try:
            transaction(grant,backups/"failed",uid,gid,injected_failure,lambda:None)
        except Stop as error:
            require(str(error)=="fixture postcondition failure","wrong fixture error")
        else:
            raise Stop("rollback fixture did not fail")
        require(grant.stat().st_ino==original and grant.read_bytes()==EXPECTED+b"\n",
                "rollback did not preserve exact original")
        digest=transaction(grant,backups/"ok",uid,gid,lambda:None,lambda:None)
        require(not exists(grant) and (backups/"ok"/"retired-original").stat().st_ino==original
                and sha((backups/"ok"/"grant.backup").read_bytes())==digest,
                "retirement backup not exact")
        create(EXPECTED+b"\n# unexpected extra content\n")
        try:
            transaction(grant,backups/"invalid",uid,gid,lambda:None,lambda:None)
        except Stop:
            pass
        else:
            raise Stop("unexpected file accepted")
        require(exists(grant) and not exists(backups/"invalid"),"unsafe fixture mutated")
    print("LOCAL_FIXTURE_PASS: exact retirement, backup, failure rollback, unexpected content and extra grants rejected")

def main():
    require(sys.argv[1:]==["retire"],"expected retire")
    require(sys.platform.startswith("linux") and os.geteuid()==0,
            "run only in the VPS administrator session")
    os.umask(0o077)
    for path in map(Path,("/","/etc","/etc/sudoers.d","/var","/var/backups")):
        safe_parent(path)
    require(not exists(BACKUP),"backup already exists; inspect previous result")
    syntax()
    sudo_listing(True)
    state=gis_state()
    def after():
        syntax()
        sudo_listing(False)
        require(gis_state()==state,"GIS service/gateway changed")
    def restored():
        syntax()
        sudo_listing(True)
        require(gis_state()==state,"GIS service/gateway changed after rollback")
    digest=transaction(GRANT,BACKUP,0,0,after,restored)
    print("LEGACY_GIS_GRANT_RETIRED")
    print("SUDOERS_VALID=YES")
    print("PROPOSER_EFFECTIVE_SUDO_DENIED=YES")
    print("GIS_AND_HTTPS_SERVICE_STATE_UNCHANGED=YES")
    print("BACKUP="+str(BACKUP))
    print("RETIRED_GRANT_SHA256="+digest)
    print("NO_NEW_GRANTS_NO_SERVICE_RESTART_NO_RELEASE")

if __name__=="__main__":
    try:
        if sys.argv[1:]==["--self-test"]:
            self_test()
        else:
            main()
    except BaseException as error:
        print("STOP: "+str(error),file=sys.stderr)
        sys.exit(1)
