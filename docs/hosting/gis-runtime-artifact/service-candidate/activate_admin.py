"""GIS-only activation for an already signed owner mandate. No private material leaves systemd.
Requires the pinned registration bundle, dual public comparison and original no-release state.
"""
import base64, json, os, re, secrets, stat, sys, pwd, grp, time, signal
from pathlib import Path
import phase2_337 as p
import enroll_admin as e
import service_enrollment as en
import rotation as rot
import transition_plan as plan
from service_enrollment import require,sha,encode,decode
from enroll_admin import ROOT,TRUST,QUAL,RESULT,ACCT,SVC,TIMER,KEYDIR

PENDING=KEYDIR.parent/"tmar-gis-web-registration"
PINS={"signer_sha256":"330c1aa5053634563e4170d4baef55948904d8491bcbcce9600ef7e2aedb7017",
      "configuration_sha256":"618bc2e9351e3d1c732ea75208a8166e2f90c03053a3a9b4a12905bb1a41f94e",
      "previous_receipt_sha256":en.RECEIPT,"client_sha256":"24e89efdd9547b1db4cf8d72330e000bd2c653200fbd9d8f3f938d7b50c946fb",
      "launcher_sha256":"fe0fa1debe7a141b9ffb0d3ea5225744ae2a5bf521fbfc061ce757c1e271a4cb"}
BIND="a0c54e7dc7a5b0835a4ce2326b379529efe4659e7de978a0bad6a5d14d7fcc99"
OLD_CALLER="edccfe3bbfc6573069d3aa3d5683bcde8e9ee5d06158cbd38c5bef65bfb4f30a"
POLICY="9ab33d9001e4d2d93de6aaf0247d661ecec72877415997fca2ce1f3aa625c2f8"
RECORDS={
    "owner": "cfbdc7fe87e822f4c78e375524ff33b20e8aa25467cf283f3b52083a11b09450",
    "service": "330c1aa5053634563e4170d4baef55948904d8491bcbcce9600ef7e2aedb7017",
    "mandate.json": "a0c54e7dc7a5b0835a4ce2326b379529efe4659e7de978a0bad6a5d14d7fcc99",
    "approval": "309bb09443169a3c1d9329a0465f3f4fc87e29b40c328ad4fc81e5e86ed60a84",
    "challenge": "401ccf2807b1f9d144b845dcadae8a8a8fa71d10cfafd2cbcec56ec2c45516ec",
    "proof": "2709877626d4fc4ca44b82a979394e3bced4533860feb545e0f16bdc5485bbc7",
    "accepted.json": "c6cbb312ba74153cba530de81f86b2bcfbc5880eac84c489aa93a316af18311f"
}
BASE=plan.HISTORY
PROFILES={"authority":TRUST,"config":QUAL}
def stage(tag):
    try:print("GIS_STAGE",tag,flush=True)
    except (BrokenPipeError,OSError):pass
def live(unit):
    return p.props(unit,"ActiveState")["ActiveState"]
def quiet(unit):
    end=time.monotonic()+325
    while True:
        t=p.props(unit,"ActiveState,Job,MainPID,ControlPID")
        if t['ActiveState'] in ('inactive','failed') and t.get('Job') in ('','0') and all(
           t.get(k,'0')=='0' for k in ('MainPID','ControlPID')):return
        require(time.monotonic()<end,"unit busy")
        time.sleep(2)

def read_once(path,mode,limit,uid=0,gid=0):
    fd=os.open(path,os.O_NOFOLLOW|os.O_NONBLOCK|os.O_RDONLY)
    with os.fdopen(fd,"rb") as f:
        s=os.fstat(fd)
        require(stat.S_ISREG(s.st_mode) and s.st_nlink==1 and s.st_uid==uid and s.st_gid==gid and
                stat.S_IMODE(s.st_mode)==mode and 0<s.st_size<=limit,"unexpected protected record")
        b=f.read(limit+1)
        require(s.st_size==len(b) and os.fstat(fd).st_ctime_ns==s.st_ctime_ns,"short record")
    return p.checked(path,sha(b),mode,uid,gid)

def fixed_projection(folder, records):
    require({k:sha(v) for k,v in records.items()}==RECORDS,"exact public enrollment")
    spec,files=p.unpack((folder/"bundle").read_bytes())
    program={k:(folder/k).read_bytes() for k in plan.PROGRAM}
    require(plan.verify_receipt(records,program)==POLICY and sha(records["mandate.json"])==BIND,
            "owner authorization")
    code={k:sha(files[k]) for k in spec["code_files"]}
    require(code=={k:v for k,v in json.loads(files["inventory"])["files"].items()
                   if k.endswith(".py")} and len(code)==21,"module inventory")
    old=[(folder/k).read_bytes() for k in ("receipt","client","caller")]
    require(sha(old[-1])==OLD_CALLER and sha((folder/"phase2_337.py").read_bytes())==plan.OLD_INSTALLER,
            "launcher or installer")
    view=plan.projected(records,program,code,*old)
    require({k:view[k] for k in PINS}==PINS and sha(view["client"])==PINS["client_sha256"] and
            sha(view["launcher"])==PINS["launcher_sha256"] and sha(view["record"])==PINS["configuration_sha256"],
            "Mac or Windows projection")
    return spec,files,program,view

def require_account():
    user=pwd.getpwnam(ACCT)
    group=grp.getgrnam(ACCT)
    require(user.pw_uid>0 and user.pw_gid==group.gr_gid and not group.gr_mem and
        user.pw_shell=="/usr/sbin/nologin" and user.pw_dir=="/nonexistent" and
        set(os.getgrouplist(ACCT,user.pw_gid))=={user.pw_gid} and
        [u.pw_name for u in pwd.getpwall() if u.pw_gid==user.pw_gid or u.pw_uid==user.pw_uid]==[ACCT],
        "service principal")
    return user.pw_uid,user.pw_gid

def validate_loaded(props):
    require(props["User"]==props["Group"]==ACCT and props["Type"]=="oneshot"
        and props["WorkingDirectory"]==str(ROOT) and props["UMask"]=="0077"
        and props["ProtectSystem"]=="strict" and props["ProtectProc"]=="invisible"
        and all(props[k]=="yes" for k in ("NoNewPrivileges","PrivateTmp","PrivateDevices",
            "ProtectHome","ProtectKernelTunables","ProtectControlGroups","ProtectKernelModules",
            "LockPersonality","RestrictSUIDSGID","ProtectKernelLogs","ProtectClock"))
        and not any(props.get(k) for k in ("AmbientCapabilities","CapabilityBoundingSet",
            "SupplementaryGroups","ExecStartPre","ExecStartPost","ExecCondition","ExecStop","ExecStopPost",
            "ExecReload","ReadWritePaths"))
        and props["ReadOnlyPaths"]==str(p.SOURCE)
        and set(props["InaccessiblePaths"].split())=={str(p.PRIVATE),str(p.DATA/"authority"),str(p.DATA/"decisions")}
        and props["ExecStart"].count("argv[]=")==1 and
            "argv[]=/usr/bin/python3 -ISB /opt/tmar-gis-web-signer/service_policy.py ;" in props["ExecStart"],
            "service isolation")
def check_unit(program):
    for name in (TIMER,SVC):
        p.checked(p.UNITS/name,sha(program[name]),0o644)
        info=p.props(name,"LoadState,NeedDaemonReload,FragmentPath,DropInPaths")
        require(info==dict(LoadState="loaded",NeedDaemonReload="no",
                FragmentPath=str(p.UNITS/name),DropInPaths=""),"effective unit")
    require(p.props(TIMER,"Unit,Triggers")==dict(Unit=SVC,Triggers=SVC),"timer scope")
    props=p.props(SVC,"Type,User,Group,WorkingDirectory,UMask,ProtectSystem,ProtectProc,NoNewPrivileges,"
        "PrivateTmp,PrivateDevices,ProtectHome,ProtectKernelTunables,ProtectControlGroups,ProtectKernelModules,"
        "LockPersonality,RestrictSUIDSGID,ProtectKernelLogs,ProtectClock,AmbientCapabilities,"
        "CapabilityBoundingSet,SupplementaryGroups,ExecStartPre,ExecStartPost,ExecCondition,ExecStop,"
        "ExecStopPost,ExecReload,ReadWritePaths,ReadOnlyPaths,InaccessiblePaths,ExecStart")
    validate_loaded(props)
def unit_success(name):
    t0=time.monotonic_ns()//1000
    p.ctl("start",name,seconds=315)
    quiet(name)
    st=p.props(name,"Result,ExecMainCode,ExecMainStatus,ExecMainExitTimestampMonotonic")
    # systemd can unload unreferenced oneshot units immediately on success.
    if int(st.get("ExecMainExitTimestampMonotonic") or 0):
        require(p.issuer_success(st) and int(st["ExecMainExitTimestampMonotonic"])>=t0,"service result")
    require(live(name)=="inactive","oneshot failed")

class Ops:
    def __init__(self,folder,records):
        self.folder=folder
        self.records=records
        self.spec,self.files,self.program,self.view=fixed_projection(folder,records)
        self.old=dict(authority=self.files["signer"],config=(en.CONFIG+"\n").encode())
        self.new=dict(authority=records["service"],config=(PINS["configuration_sha256"]+"\n").encode())
        self.content={**self.program,**records,"qualified.json":self.view["record"]}
        self.dest=p.ARCHIVE/("signer-"+BIND[:16])
        self.origin=self.dest/"original"
        self.journal=self.dest/"journal"
        self.roles=p.staged_roles()
        self.verify_registration()
    def verify_registration(self):
        p.root_path(PENDING)
        require(stat.S_IMODE(PENDING.stat().st_mode)==0o700,"registration protection")
        p.exact_entries(PENDING,set(plan.PUBLIC)|{"release-key"})
        for k,b in self.records.items():p.checked(PENDING/k,sha(b),0o600)
        require(sha(self.records["owner"])==en.OWNER and self.records["owner"]==self.files["signer"],"owner")
        require(plan.verify_receipt(self.records,self.program)==POLICY,"registration")
    def start_checks(self):
        self.no_pending()
        require(live(p.CONSUMER)=="inactive","busy publisher")
        for d in (p.CODE,p.UNITS,p.ARCHIVE,KEYDIR.parent,ROOT.parent,RESULT.parent,Path("/run")):
            p.root_path(d)
        require(p.ctl("is-active",p.SOCKET)=="active" and p.ctl("is-active",p.TIMER)=="active",
                "existing channel")
        for unit in (p.SOCKET,p.TIMER):
            require(p.ctl("is-enabled",unit)=="enabled","prior boot state")
        self.verify_original()
        p.source_check(p.PROPOSER,BASE)
        require(p.worker(p.PROPOSER,'''import release_config as c,verify_build345_evidence as v
c.configure_git_environment()
receipt=v.verify(c.SOURCE,sys.argv[1])
assert receipt["release_authorized"] is False and len(v.REQUIRED_SIGNED_FILES)==86
print("QA_OK")''',BASE,seconds=135)==b"QA_OK\n","first QA")
        require(not any(os.path.lexists(f) for f in (*e.unit_files(),ROOT,KEYDIR,RESULT,self.dest)),
            "existing installation")
        require(not any(x.pw_name==ACCT for x in pwd.getpwall())
                and not any(x.gr_name==ACCT for x in grp.getgrall()),"existing account")
        for name in (SVC,TIMER):
            require(p.props(name,"LoadState")["LoadState"]=="not-found","installed service")
        self.verify_public_projection()
        stage("BASE_VERIFIED")
    def backup(self):
        p.mkdir(self.dest)
        p.write_new(self.dest/"staging",encode(dict(head=BASE,mandate=BIND,initial=en.CONFIG)))
        p.mkdir(self.origin)
        for k,b in self.old.items():
            p.write_new(self.origin/k,p.checked(PROFILES[k],sha(b),0o444))
        p.write_new(self.origin/"receipt",p.checked(self.folder/"receipt",en.RECEIPT,0o600))
        p.write_new(self.origin/"lineage",self.material)
        p.write_new(self.origin/"registration",encode({k:sha(v) for k,v in self.records.items()}))
        self.backup_matches(self.old)
        stage("BACKUP_VERIFIED")
    def backup_matches(self,old):
        for d in (self.dest,self.origin):
            p.root_path(d)
            require(stat.S_IMODE(d.stat().st_mode)==0o700,"backup permissions")
        p.exact_entries(self.origin,{"authority","config","receipt","lineage","registration"})
        for k,b in old.items():p.checked(self.origin/k,sha(b),0o600)
        p.checked(self.origin/"receipt",en.RECEIPT,0o600)
        p.checked(self.origin/"lineage",en.CONFIG,0o600)
        p.checked(self.origin/"registration",sha(encode({k:sha(v) for k,v in self.records.items()})),0o600)
    def provision(self):
        p.execute(["/usr/sbin/useradd","--system","--user-group","--home-dir","/nonexistent",
                   "--no-create-home","--shell","/usr/sbin/nologin",ACCT])
        uid,gid=require_account()
        require(uid not in self.roles.values(),"distinct signer")
        p.mkdir(ROOT,0o755)
        for k,b in self.content.items():p.write_new(ROOT/k,b,0o444)
        p.mkdir(KEYDIR)
        cipher=read_once(PENDING/"release-key",0o600,20000)
        p.write_new(KEYDIR/"release-key",cipher)
        for name in (SVC,TIMER):p.write_new(p.UNITS/name,self.program[name],0o644)
        p.ctl("daemon-reload")
        self.check_installed()
        require(live(TIMER)==live(SVC)=="inactive","inactive only")
        p.source_check(ACCT,BASE)
        stage("CUSTODY_STAGED")
    def check_installed(self):
        self.verify_registration()
        p.root_path(ROOT)
        p.root_path(KEYDIR)
        p.exact_entries(KEYDIR,{"release-key"})
        p.exact_entries(ROOT,set(self.content))
        require(stat.S_IMODE(KEYDIR.stat().st_mode)==0o700,"credential directory")
        p.checked(KEYDIR/"release-key",sha(read_once(PENDING/"release-key",0o600,20000)),0o600)
        for k,b in self.content.items():p.checked(ROOT/k,sha(b),0o444)
        check_unit(self.program)
        uid,gid=require_account()
        for user in (*p.ROLES,p.PROPOSER,ACCT):
            require(p.worker(user,'''import os
for path in ["/etc/credstore.encrypted/tmar-gis-web/release-key",
             "/etc/credstore.encrypted/tmar-gis-web-registration/release-key"]:
    assert not os.access(path,os.R_OK)
for path in ["/opt/tmar-gis-web-signer","/opt/tmar-gis-artifact","/etc/systemd/system"]:
    assert not os.access(path,os.W_OK)
print("OK")''')==b"OK\n","custody control")
        require(p.worker(ACCT,'''import os,release_config as c
assert not os.getgroups()
for path in (c.STATE+"/private",c.APPROVALS,c.DECISIONS):
    assert not os.access(path,os.R_OK)
for path in (c.STATE+"/public",c.SOCKET,c.SOURCE,c.SOURCE+"/.git"):
    assert not os.access(path,os.W_OK)
print("OK")''')==b"OK\n","signer permissions")
    def no_pending(self):
        p.empty_state(self.spec)
        p.checked(p.PRIVATE/"current.json",sha(encode(self.spec["baseline"])),0o600,
                  self.roles["publisher_uid"],self.roles["publisher_uid"])
    def last(self):
        if not os.path.lexists(self.journal):return None
        return read_once(self.journal,0o600,4096)
    def record(self,data):
        old=self.last()
        tmp=self.dest/("journal-"+secrets.token_hex(12))
        p.write_new(tmp,data)
        require(old==self.last(),"journal conflict")
        os.replace(tmp,self.journal)
        p.sync(self.dest)
        require(self.last()==data,"journal persistence")
        stage(decode(data)["phase"])
    def verify_prepared(self,serial):
        require(serial==BIND,"scope of activation")
        self.check_installed()
        self.verify_public_projection()
        self.verify_original()
    def verify_public_projection(self):
        require(fixed_projection(self.folder,self.records)[3]==self.view,"independent project")
        p.canonical(BASE,p.PROPOSER)
        p.source_check(p.PROPOSER,BASE)
        script='''import release_authority as a,release_config as c,hashlib
c.configure_git_environment()
root="docs/hosting/gis-runtime-artifact/"
for k,pin in zip(("deliver_signed.py","deliver_signed.sh","production/MIGRATION-337-RECEIPT.json",
              "production-candidate/release-allowed-signers.public-candidate"),sys.argv[2:]):
 b=a.blob(c.SOURCE,sys.argv[1],root+k,80000)
 assert hashlib.sha256(b).hexdigest()==pin
assert a.blob(c.SOURCE,sys.argv[1],root+"production/RELEASE-REQUEST.json",8192,optional=True) is None
print("OK")'''
        require(p.worker(p.PROPOSER,script,BASE,plan.OLD_CLIENT,OLD_CALLER,en.RECEIPT,en.OWNER)==b"OK\n",
                "existing public files")
    def close_inputs(self):
        # Only the release channel. Never restart GIS, nginx, map services or SSH.
        self.no_pending()
        require(live(p.CONSUMER)=="inactive","publisher changed")
        for name in (TIMER,p.TIMER,p.SOCKET):
            if live(name)=="active":p.ctl("stop",name)
            require(live(name)=="inactive","channel still active")
        for unit in (p.ISSUE,p.CONSUMER,p.RECOVER,SVC):quiet(unit)
        for unit,parent in ((TIMER,"timers.target.wants"),(p.TIMER,"timers.target.wants"),
                            (p.SOCKET,"sockets.target.wants")):
            link=p.UNITS/parent/unit
            if os.path.lexists(link):
                require(link.is_symlink() and link.resolve(strict=True)==p.UNITS/unit,"boot link")
                p.ctl("--no-reload","disable",unit)
        p.ctl("daemon-reload")
        self.no_pending()
    def require_idle(self):
        p.inactive()
        require(live(TIMER)=="inactive" and live(SVC) in ("inactive","failed"),"signer busy")
        for unit in (TIMER,p.TIMER,p.SOCKET):
            require(p.props(unit,"UnitFileState")["UnitFileState"]=="disabled","boot state")
    def read(self,key):
        return read_once(PROFILES[key],0o444,256)
    def replace_checked(self,key,prior,after):
        self.require_idle()
        self.no_pending()
        self.backup_matches(self.old)
        require({prior,after}=={self.old[key],self.new[key]} and prior!=after,"profile values")
        path=PROFILES[key]
        p.root_path(path.parent)
        pending=path.with_name(".gis-trust-"+secrets.token_hex(16))
        p.write_new(pending,after,0o444)
        require(self.read(key)==prior and p.checked(pending,sha(after),0o444)==after,"profile drift")
        os.replace(pending,path)
        p.sync(path.parent)
        require(self.read(key)==after,"installation readback")
    def assert_profile(self,expected):
        require(expected in (self.old,self.new) and all(self.read(k)==b for k,b in expected.items()),
                "profile readback")
    def verify_original(self):
        self.assert_profile(self.old)
        self.no_pending()
        verified=p.installed(self.spec,self.files,self.roles,True)
        self.material=e.lineage(self.spec,verified,self.roles)
        require(sha(self.material)==en.CONFIG,"historical configuration")
        p.parity(self.spec)
        p.check_users(self.roles)
    def verify_credential(self):
        self.assert_profile(self.old)
        self.check_installed()
        self.require_idle()
        nonce=secrets.token_hex(32)
        challenge=encode(dict(schema="TMAR_GIS_INSTALLED_KEY_TEST_V1",nonce=nonce,mandate=BIND,
            issued=int(time.time()),fingerprint=en.fingerprint(self.records["service"])))
        verify=ROOT/"verify-only"
        p.write_new(verify,challenge,0o444)
        try:
            unit_success(SVC)
            uid,gid=require_account()
            st=RESULT.lstat()
            require(stat.S_ISDIR(st.st_mode) and st.st_uid==uid and st.st_gid==gid and
                    stat.S_IMODE(st.st_mode)==0o755,"result directory")
            p.no_acl(RESULT)
            p.exact_entries(RESULT,{"proof-"+nonce})
            signature=read_once(RESULT/("proof-"+nonce),0o444,4096,uid,gid)
            en.verify(challenge,signature,self.records["service"],en.PROOF)
            p.write_new(self.dest/"installed-challenge",challenge)
            p.write_new(self.dest/"installed-proof",signature)
            self.proof="proof-"+nonce
        finally:
            p.checked(verify,sha(challenge),0o444)
            verify.unlink()
            p.sync(ROOT)
        stage("UNIT_CREDENTIAL_OK")
    def qualify_isolated(self):
        self.require_idle()
        self.assert_profile(self.new)
        self.check_installed()
        self.verify_public_projection()
        paths=p.installed(self.spec,dict(self.files,signer=self.new["authority"]),self.roles,True)
        require(paths[str(TRUST)]==[PINS["signer_sha256"],0o444],"trust readback")
        paths[str(TRUST)]=[en.OWNER,0o444]
        require(e.lineage(self.spec,paths,self.roles)==self.material,"unrelated change")
        p.check_users(self.roles)
        p.parity(self.spec)
        unit_success(SVC)
        unit_success(p.ISSUE)
        p.exact_entries(RESULT,{self.proof})
        self.no_pending()
        self.require_idle()
        stage("ISOLATED_337_OK")
    def check_projected_worker(self):
        # The pinned replacement worker may only observe the live service as
        # the ordinary proposer. It cannot authorize or submit a release here.
        data=self.view["client"]
        require(sha(data)==PINS["client_sha256"],"reviewed proposer program")
        probe=data.decode("utf8").split('\nif __name__ == "__main__":\n    if len(sys.argv) == 3:')[0]
        require(probe.endswith('\n') and 'def observe_host():' in probe and
                len(data)-len(probe)<260 and len(data)>len(probe),"read-only probe")
        probe+='\nstate=observe_host()\nassert state["trust"]==TRUST_SHA and state["config"]==sys.argv[1]\n'
        probe+='assert state["head"]==state["tracking"]==sys.argv[2]\nprint("PROFILE_OK")\n'
        require(p.worker(p.PROPOSER,probe,PINS["configuration_sha256"],BASE)==b"PROFILE_OK\n","proposer probe")
    def enable_original(self):
        self.assert_profile(self.old)
        self.enable(False)
    def enable(self,signer):
        self.no_pending()
        units=[p.SOCKET,p.TIMER]+([TIMER] if signer else [])
        p.ctl("enable",*units)
        p.ctl("start",*units)
        for unit in units:
            require(live(unit)=="active" and p.ctl("is-enabled",unit)=="enabled","enable failed")
    def verify_original_ready(self):
        require(live(TIMER)=="inactive" and live(p.TIMER)==live(p.SOCKET)=="active","restored readiness")
        self.assert_profile(self.old)
        p.parity(self.spec)
    def open_verified(self):
        self.check_installed()
        self.assert_profile(self.new)
        self.backup_matches(self.old)
        self.verify_public_projection()
        self.open_fence=time.monotonic_ns()//1000
        self.enable(True)
    def confirm_live(self):
        fence=self.open_fence
        self.assert_profile(self.new)
        self.check_installed()
        self.no_pending()
        p.parity(self.spec)
        # Observe a timer-driven signature service pass with no live request.
        deadline=time.monotonic()+210
        while time.monotonic()<deadline:
            st=p.props(SVC,"ActiveState,Result,ExecMainCode,ExecMainStatus,ExecMainExitTimestampMonotonic,"
                           "ExecMainStartTimestampMonotonic,TriggeredBy")
            require(st["ActiveState"]!="failed","signer timer")
            if st["ActiveState"]=="inactive" and p.issuer_success(st) and int(
                  st["ExecMainStartTimestampMonotonic"])>fence and st["TriggeredBy"]==TIMER:break
            time.sleep(2)
        else:raise ValueError("no signer timer observation")
        require(live(p.TIMER)==live(p.SOCKET)==live(TIMER)=="active","channel readiness")
        observed=p.timer_run(fence)
        require(fence<observed[0]<=observed[1]<observed[2],"fresh issuer")
        self.check_projected_worker()
        self.no_pending()
        p.exact_entries(RESULT,{self.proof})
        self.verify_public_projection()
        self.assert_profile(self.new)
        self.check_installed()
        self.backup_matches(self.old)
        self.observation=dict(schema="TMAR_GIS_LIVE_ROTATION_CHECK_V1",configuration=PINS["configuration_sha256"],
            signer=PINS["signer_sha256"],client=PINS["client_sha256"],launcher=PINS["launcher_sha256"],
            original=en.CONFIG,backup_verified=True,installed_isolation=True,installed_possession=True,
            issuer_checked=True,readiness_337=True,rollback_verified=True)
        plan.compare_live(self.view,p.checked(ROOT/"qualified.json",PINS["configuration_sha256"],0o444),self.observation)
        p.write_new(self.dest/"verified.json",encode(self.observation))

def _locked(folder):
    require(os.getuid()==os.geteuid()==0 and sys.platform=="linux" and sys.flags.isolated and
            sys.flags.no_site and not sys.flags.optimize and sys.dont_write_bytecode,"isolated admin")
    import fcntl
    os.umask(0o077)
    for d in (p.ARCHIVE,p.CODE,PENDING,folder):p.root_path(d)
    p.root_path(p.DROP)
    for directory in (p.DROP,PENDING):
        lock=os.open(directory,os.O_DIRECTORY|os.O_NOFOLLOW|os.O_RDONLY)
        fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
    # Complete this fixed transaction or its rollback on a transport disconnect.
    signal.signal(signal.SIGHUP,signal.SIG_IGN)
    signal.signal(signal.SIGPIPE,signal.SIG_IGN)
    records={k:read_once(folder/k,0o600,4096) for k in plan.PUBLIC}
    obj=Ops(folder,records)
    txn=rot.Rotation(obj,records["mandate.json"],obj.old,obj.new)
    return obj,txn

def reconcile_only(folder):
    """Explicit, owner-authenticated recovery only, never called during an installation."""
    obj,txn=_locked(folder)
    obj.no_pending()
    obj.verify_public_projection()
    p.checked(obj.dest/"staging",sha(encode(dict(head=BASE,mandate=BIND,initial=en.CONFIG))),0o600)
    if txn.phase() is None:
        obj.verify_original()
        require(live(p.TIMER)==live(p.SOCKET)=="active","check prior inputs")
        require(live(TIMER)=="inactive","unexpected signer")
        stage("INCOMPLETE_STAGING_OLD_UNCHANGED")
        return
    txn.recover()
    require(txn.phase()==rot.REVERTED,"recovery incomplete")

def run(folder):
    obj,txn=_locked(folder)
    obj.start_checks()
    obj.backup()
    obj.provision()
    txn.run()
    require(txn.phase()==rot.CONFIRMED,"final state")
    stage("SERVER_ONLY_CLIENTS_PENDING")
    print("GIS_RESULT "+base64.b64encode(encode(obj.observation)).decode("ascii"),flush=True)
