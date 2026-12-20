"""GIS-only owner enrollment on IONOS, run by the owner from a pinned, isolated bundle.
No SSH authorizations, changes to GIS data/app, key export, or unsigned trust rotation.
"""
import base64, json, os, sys, grp, pwd, re, secrets, signal, stat, subprocess, tempfile, time
from pathlib import Path
import phase2_337 as p
import service_enrollment as en
from service_enrollment import require, sha, encode, decode
from check_signer_possession import fingerprint

SVC="tmar-gis-web-signer.service"
TIMER="tmar-gis-web-signer.timer"
ACCT="tmar-gis-signer"
ROOT=Path("/opt/tmar-gis-web-signer")
KEYDIR=Path("/etc/credstore.encrypted/tmar-gis-web")
TRUST=p.CODE/"release-allowed-signers"
QUAL=p.CODE/"qualified-configuration.sha256"
RESULT=Path("/var/lib/tmar-gis-web-signer")
PROGRAM=("service_policy.py","service_enrollment.py","check_signer_possession.py",SVC,TIMER)
def message(**fields):
    sys.stdout.buffer.write(encode(fields))
    sys.stdout.buffer.flush()
def receive():
    b=sys.stdin.buffer.readline(32769)
    return decode(b,32768)
def b64(data): return base64.b64encode(data).decode("ascii")
def un(s): return base64.b64decode(s,validate=True)
def unit_files():
    return (p.UNITS/SVC,p.UNITS/TIMER)

def lineage(spec, paths, roles):
    conf=p.effective(True)
    fixed={name:conf[name] for name in ("FragmentPath","DropInPaths","User","Group","DynamicUser",
        "NoNewPrivileges","WorkingDirectory","ProtectSystem","ProtectHome","ReadOnlyPaths","InaccessiblePaths")}
    return encode(dict(manifest=p.MANIFEST,files=paths,roles=roles,gateway=p.NGINX,effective=fixed,
                 unit=spec["legacy"]["unit_sha256"],inventory=p.INVENTORY))

def validate_base(spec, files, head):
    require(os.geteuid()==os.getuid()==0 and sys.platform=="linux" and sys.flags.isolated
            and sys.flags.no_site and not sys.flags.optimize and re.fullmatch("[a-f0-9]{40}",head),"system")
    for d in (p.CODE,p.UNITS,p.ARCHIVE,KEYDIR.parent,ROOT.parent,RESULT.parent,Path("/run")):
        p.root_path(d)
    require(p.execute(["/usr/bin/findmnt","-no","FSTYPE","/run"]).stdout.strip()==b"tmpfs","volatile staging")
    require(not any(os.path.lexists(f) for f in (*unit_files(),ROOT,KEYDIR,RESULT)),
            "existing service or enrollment")
    require(not any(a.pw_name==ACCT for a in pwd.getpwall())
            and not any(g.gr_name==ACCT for g in grp.getgrall()),"existing service user")
    require(not os.path.lexists(KEYDIR.parent/"tmar-gis-web-registration"),"registration already pending")
    require(p.ctl("is-active",p.SOCKET)=="active" and p.ctl("is-active",p.TIMER)=="active","release units")
    p.canonical(head,p.PROPOSER)
    p.parity(spec)
    p.empty_state(spec)
    roles=p.staged_roles()
    paths=p.installed(spec,files,roles,True)
    p.checked(QUAL,sha((en.CONFIG+"\n").encode()),0o444)
    original=lineage(spec,paths,roles)
    require(sha(original)==en.CONFIG,"historical configuration")
    p.check_users(roles)
    p.source_check(p.PROPOSER,head)
    require(p.worker(p.PROPOSER,'''import release_config as c,verify_build345_evidence as v
c.configure_git_environment()
receipt=v.verify(c.SOURCE,sys.argv[1])
assert receipt["release_authorized"] is False and len(v.REQUIRED_SIGNED_FILES)==86
print("QA_OK")''',head,seconds=120)==b"QA_OK\n","first QA")
    return roles,original

def create_identity():
    # Key generation inside an isolated child. The parent only receives the
    # public record and encrypted systemd credential. No plaintext on disk.
    program=r'''
import subprocess,sys,resource,base64,json
from cryptography.hazmat.primitives import serialization as s
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
resource.setrlimit(resource.RLIMIT_CORE,(0,0))
key=Ed25519PrivateKey.generate()
pub=key.public_key().public_bytes(s.Encoding.OpenSSH,s.PublicFormat.OpenSSH)
encrypted=subprocess.run(["/usr/bin/systemd-creds","encrypt","--with-key=host","--name=release-key","-","-"],
     input=key.private_bytes(s.Encoding.PEM,s.PrivateFormat.OpenSSH,s.NoEncryption()),
     check=True,capture_output=True,timeout=25).stdout
print(json.dumps([pub.decode("ascii"),base64.b64encode(encrypted).decode("ascii")]))
'''
    pub,cipher=json.loads(p.execute(["/usr/bin/python3","-I","-B","-c",program]).stdout)
    proposed=(en.PRINCIPAL+" "+pub+"\n").encode("ascii")
    fingerprint(proposed)
    encrypted=un(cipher)
    require(80<len(encrypted)<20000,"protected credential")
    return proposed,encrypted

def possess(cred, challenge):
    # systemd makes the credential available to an isolated one-shot process.
    code='''import os,sys,subprocess
key=os.path.join(os.environ["CREDENTIALS_DIRECTORY"],"release-key")
os.execv("/usr/bin/ssh-keygen",["ssh-keygen","-Y","sign","-n","tmar-gis-web-enrollment-v1","-f",key,"-"])'''
    return p.execute(["/usr/bin/systemd-run","--quiet","--pipe","--wait","--collect",
        "-p","DynamicUser=yes","-p","ProtectHome=yes","-p","PrivateNetwork=yes","-p","PrivateTmp=yes",
        "-p","CapabilityBoundingSet=","-p","NoNewPrivileges=yes","-p","ProtectSystem=strict","-p","LimitCORE=0",
        "-p","RuntimeMaxSec=25","-p","LoadCredentialEncrypted=release-key:"+str(cred),
        "/usr/bin/python3","-ISB","-c",code],data=challenge).stdout

def register(owner,head,files):
    policy=sha(encode({k:sha(files[k]) for k in PROGRAM}))
    public,cipher=create_identity()
    with tempfile.TemporaryDirectory(prefix="tmar-gis-proof-",dir="/run") as tmp:
        f=Path(tmp)/"release-key"
        p.write_new(f,cipher)
        message(stage="IDENTITY",public=b64(public),fingerprint=fingerprint(public),policy=policy)
        ch=un(receive()["challenge"])
        raw=decode(ch,4096)
        now=int(time.time())
        require(raw["purpose"]=="possession-only" and raw["issued_at"]<=now<raw["expires_at"]
            and raw["proposed_fingerprint"]==fingerprint(public) and raw['head']==head
            and raw['signing_policy_sha256']==policy,"challenge identity")
        require(type(raw["issued_at"]) is int and re.fullmatch("[a-f0-9]{64}",raw["nonce"]) and
           encode(dict(schema="TMAR_GIS_WEB_KEY_POSSESSION_V1",repository=en.CONTEXT,purpose="possession-only",
             scope="GIS-web",ref="refs/heads/main",nonce=raw["nonce"],issued_at=raw["issued_at"],
             expires_at=raw["issued_at"]+300,head=head,active_fingerprint=fingerprint(owner),
             proposed_fingerprint=fingerprint(public),configuration_sha256=en.CONFIG,
             migration_receipt_sha256=en.RECEIPT,signing_policy_sha256=policy))==ch,"challenge binding")
        proof=possess(f,ch)
        mandate=en.grant(owner,public,ch,proof,policy,head)
        message(stage="POSSESSION",proof=b64(proof))
        response=receive()
        approval=un(response["approval"])
        en.verify_enrollment(owner,public,ch,proof,policy,head,mandate,approval,registration=True)
        require(sha(mandate)==response["document"],"approval mismatch")
        return public,cipher,policy,{"owner":owner,"challenge":ch,"proof":proof,
                                    "mandate.json":mandate,"approval":approval}


def run(folder,head):
    """Stage an encrypted identity and dual proof. Keep all active trust untouched."""
    require(sys.flags.isolated and os.geteuid()==0,"isolated owner administration only")
    os.umask(0o077)
    signal.alarm(3000)
    spec,files=p.unpack((folder/"bundle").read_bytes())
    for name in PROGRAM: files[name]=(folder/name).read_bytes()
    roles,material=validate_base(spec,files,head)
    message(stage="CHECKS_PASS")
    public,cipher,policy,grant=register(files["signer"],head,files)
    p.canonical(head,p.PROPOSER)
    p.empty_state(spec)
    p.parity(spec)
    paths=p.installed(spec,files,roles,True)
    require(lineage(spec,paths,roles)==material,"configuration changed")
    p.checked(QUAL,sha((en.CONFIG+"\n").encode()),0o444)
    # No trust file, unit, user, timer, service or application is changed during staging.
    # An interrupted stage cannot activate. Final rename happens only after readback.
    pending=KEYDIR.parent/"tmar-gis-web-registration"
    require(not os.path.lexists(pending),"pending already exists")
    draft=KEYDIR.parent/(".gis-staging-"+secrets.token_hex(16))
    p.mkdir(draft)
    try:
        accepted=encode(dict(issuer=fingerprint(public),head=head,policy=policy,mandate=sha(grant["mandate.json"]),
            received=int(time.time()),configuration=sha(material),schema="TMAR_GIS_PENDING_V1"))
        window=decode(grant["mandate.json"])
        require(window["registration_from"]<=decode(accepted)["received"]<window["registration_before"],"window")
        proposed={**grant,"service":public,"release-key":cipher,"accepted.json":accepted}
        for name,val in proposed.items():
            p.write_new(draft/name,val)
            p.checked(draft/name,sha(val),0o600)
        p.exact_entries(draft,set(proposed))
        p.sync(draft)
        require(not os.path.lexists(pending),"concurrent enrollment")
        os.rename(draft,pending)
        p.sync(pending.parent)
    finally:
        if draft.exists():
            for item in draft.iterdir():
                if item.is_file() and not item.is_symlink(): item.unlink()
            draft.rmdir()
    message(stage="STAGED_NOT_ACTIVE",accepted=b64(accepted))
