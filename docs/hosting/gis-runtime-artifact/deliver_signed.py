"""Shared delivery client for a signed, immutable GIS release. No privileged operations.

Run from the canonical checkout after the signed decision is on main.
The issuer timer only approves. Wait for a complete fresh issuer run with
the same cached HEAD on both sides, then send exactly one framed request.
"""
import os
from pathlib import Path
import stat
import subprocess
import sys
import time

# Only the fixed, installed modules may be imported by the host worker.
if __name__ == "__main__" and len(sys.argv) == 3:
    if sys.platform != "linux" or not sys.flags.isolated or not sys.flags.no_site or os.getuid() == 0:
        raise SystemExit("ordinary isolated VPS worker required")
    sys.path.insert(0, "/opt/tmar-gis-artifact")

import artifact_publisher as store
import endpoint_readiness as readiness
import git_authority
import prepare_artifact as prep
import publication_model as model
import release_authority as authority
import release_intake as intake

ROOT = "docs/hosting/gis-runtime-artifact/"
TRUST = ROOT + "production-candidate/release-allowed-signers.public-candidate"
TRUST_SHA = "cfbdc7fe87e822f4c78e375524ff33b20e8aa25467cf283f3b52083a11b09450"
RELAY = "/usr/bin/python3 -EsSB /opt/tmar-gis-artifact/release_entrypoint.py relay"
SUCCESS = b"TECHNICAL_RELEASE_VERIFIED\n"
require = model.require

# Fixed observation only. The proposer has no access to the private
# approval directory. Never use an inbound frame as a readiness probe.
OBSERVE = r"""
import os,json,subprocess,time,stat,pathlib,hashlib
def check(ok):
    if not ok: raise SystemExit(2)
def cmd(*args):
    return subprocess.check_output(args,stdin=subprocess.DEVNULL,stderr=subprocess.DEVNULL,
        env=dict(LC_ALL="C",PATH="/usr/bin:/bin",GIT_CONFIG_NOSYSTEM="1",
                 GIT_TERMINAL_PROMPT="0",HOME="/opt/tmar-gis-artifact/git-home"),
        timeout=8,text=True).strip()
def rootfile(name,mode):
    f=pathlib.Path(name)
    for d in f.parents:
        s=d.lstat()
        check(stat.S_ISDIR(s.st_mode) and s.st_uid==0 and not s.st_mode&0o022)
    s=f.lstat()
    check(stat.S_ISREG(s.st_mode) and s.st_uid==0 and s.st_nlink==1 and stat.S_IMODE(s.st_mode)==mode)
    return f.read_bytes()
code="/opt/tmar-gis-artifact/"
unit="tmar-gis-artifact-issuer.service"
def sha(data): return hashlib.sha256(data).hexdigest()
roles=json.loads(rootfile(code+"config.json",0o444))
check(os.geteuid()==roles["proposer_uid"]>0)
check(cmd("/usr/bin/systemctl","is-active","tmar-gis-artifact-issuer.timer")=="active")
check(cmd("/usr/bin/systemctl","is-active","tmar-gis-artifact-publisher.socket")=="active")
props=cmd("/usr/bin/systemctl","show",unit,"--all","--no-pager",
    "-p","ActiveState,Result,ExecMainStatus,ExecMainCode,ExecMainStartTimestampMonotonic,"
         "ExecMainExitTimestampMonotonic,FragmentPath,DropInPaths,NeedDaemonReload,User,Type")
p=dict(line.split("=",1) for line in props.splitlines())
check(p["Type"]=="oneshot" and p["User"]=="tmar-gis-issuer" and
      p["FragmentPath"]=="/etc/systemd/system/"+unit and not p["DropInPaths"] and
      p["NeedDaemonReload"]=="no")
src="/var/lib/tmar-gis-artifact/source"
def rev(ref): return cmd("/usr/bin/git","-C",src,"rev-parse","--verify",ref)
print(json.dumps(dict(boot=pathlib.Path("/proc/sys/kernel/random/boot_id").read_text().strip(),
    head=rev("refs/heads/main"),tracking=rev("refs/remotes/origin/main"),
    state=p["ActiveState"],result=p["Result"],status=p["ExecMainStatus"],exitcode=p["ExecMainCode"],
    start=int(p["ExecMainStartTimestampMonotonic"]),end=int(p["ExecMainExitTimestampMonotonic"]),
    trust=sha(rootfile(code+"release-allowed-signers",0o444)),
    config=rootfile(code+"qualified-configuration.sha256",0o444).decode("ascii").strip(),
    issuer=sha(rootfile(code+"release_authority.py",0o444)),unit=sha(rootfile(p["FragmentPath"],0o644)),
    relay=sha(rootfile(code+"release_entrypoint.py",0o444)),now=time.monotonic_ns()//1000)))
"""


def ssh(command, data, timeout):
    return subprocess.run(["/usr/bin/ssh", "-T", "-F", str(Path.home()/".ssh"/"tmar-gis-deploy.conf"),
        "-o", "BatchMode=yes", "-o", "StrictHostKeyChecking=yes", "-o", "ConnectionAttempts=1",
        "-o", "ClearAllForwardings=yes", "-o", "ForwardAgent=no", "-o", "ConnectTimeout=10",
        "-o", "ControlMaster=no", "-o", "ControlPath=none", "tmar-gis-deploy", command],
        input=data, capture_output=True, timeout=timeout, check=False)


def probe():
    result = ssh("/usr/bin/python3 -IB -", OBSERVE.encode("ascii"), 35)
    require(result.returncode == 0 and len(result.stdout) <= 4096, "issuer observation failed")
    return store.decoded(result.stdout)


def wait_issuer(head, expected, expires, observe=probe, pause=time.sleep):
    # A previous success or an in-progress run is insufficient. Once the
    # source has reached HEAD it can only fast-forward. A later successful
    # invocation on that same HEAD must have verified the signed decision.
    deadline = time.monotonic() + 620
    floor = boot = None
    while time.monotonic() < deadline:
        observed = observe()
        require(all(observed[k] == v for k, v in expected.items()), "installed configuration changed")
        require(int(time.time()) + 300 < expires, "insufficient approval lifetime")
        if boot is None:
            boot = observed["boot"]
        require(boot and observed["boot"] == boot, "VPS reboot during observation")
        same = observed["head"] == observed["tracking"] == head
        if floor is None:
            if same:
                floor = observed["now"]
        else:
            require(same and observed["now"] >= floor, "source advanced or monotonic clock changed")
            if observed["start"] > floor and observed["state"] in ("inactive", "failed"):
                require(observed["state"] == "inactive" and observed["result"] == "success"
                        and observed["exitcode"] == "1" and observed["status"] == "0"
                        and observed["start"] <= observed["end"] <= observed["now"],
                        "issuer failed or incomplete")
                return
        pause(10)
    raise model.Stop("issuer deadline reached")


def claim(directory, decision_id, head, request):
    require(model.hexid(decision_id, 32) and model.hexid(head, 40), "invalid claim identity")
    flags = os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW
    parent = os.open(directory.parent, flags)
    try:
        try:
            os.mkdir(directory.name, mode=0o700, dir_fd=parent)
        except FileExistsError:
            pass
        # Persist the directory entry even if a concurrent process created it.
        os.fsync(parent)
        fd = os.open(directory.name, flags, dir_fd=parent)
    finally:
        os.close(parent)
    try:
        s = os.fstat(fd)
        require(s.st_uid == os.geteuid() and stat.S_IMODE(s.st_mode) == 0o700, "private claim directory")
        handle = os.open(decision_id, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW,
                         0o600, dir_fd=fd)
        with os.fdopen(handle, "wb") as target:
            target.write(store.encoded(dict(head=head, frame_sha256=model.sha(request))))
            target.flush()
            os.fsync(target.fileno())
        os.fsync(fd)
    finally:
        os.close(fd)


def deliver(directory, decision_id, head, request, transport=ssh):
    # Never clear a claim on failure, timeout, rollback or loss of the reply.
    claim(directory, decision_id, head, request)
    result = transport(RELAY, request, 415)
    require(result.returncode == 0 and result.stdout == SUCCESS,
            "delivery unconfirmed, check the private journal and live version before further action")


def observe_url(base, identity):
    url = base + "?v=" + identity.sha256[:12]
    result = subprocess.run(["/usr/bin/curl", "-q", "--noproxy", "*", "--silent", "--show-error",
        "--connect-timeout", "6", "--max-time", "50", "--max-filesize", str(identity.size_bytes),
        "--header", "Accept-Encoding: identity", "--write-out", "\n%{http_code}|%{ssl_verify_result}|%{content_type}",
        url], stdin=subprocess.DEVNULL, capture_output=True, timeout=55)
    data, sep, meta = result.stdout.rpartition(b"\n")
    require(result.returncode == 0 and sep and meta.split(b";", 1)[0] == b"200|0|text/html",
            "HTTP or certificate verification failed")
    return model.sha(data), len(data)


def parity(snapshot):
    snapshot.validate()
    i = snapshot.identity
    h, hs = observe_url(readiness.HTTP_RUNTIME, i)
    s, ss = observe_url(readiness.HTTPS_RUNTIME, i)
    ready = h == s == i.sha256 and hs == ss == i.size_bytes
    return model.EndpointProof(200, 200, h, s, hs, ss, True, ready)


def prepare(repo, head):
    authority_git = git_authority.GitAuthority(repo)
    require(model.hexid(head, 40) and authority_git.fresh_main() == head, "remote moved")
    raw = authority.blob(repo, head, authority.DECISION, store.MAX_JSON)
    sig = authority.blob(repo, head, authority.SIGNATURE, authority.MAX_SIGNATURE)
    trust = authority.blob(repo, head, TRUST, 256)
    require(model.sha(trust) == TRUST_SHA, "unknown signer")
    signed = store.decoded(raw)
    cfg = signed["configuration_sha256"]
    proof = parity
    approval, _ = authority.authorize_decision(repo, head, raw, sig, trust, cfg, proof)
    target = approval.identity
    data, manifest = prep.candidate(repo, target.source_commit, head, target.git_blob_oid,
                                    target.sha256, target.size_bytes, target.build, target.block_id)
    request = intake.encode_request(manifest, data)
    expected = dict(trust=TRUST_SHA, config=cfg)
    for label, path in (("unit", "production-candidate/units/tmar-gis-artifact-issuer.service"),
                        ("issuer", "release_authority.py"), ("relay", "release_entrypoint.py")):
        expected[label] = model.sha(authority.blob(repo, head, ROOT+path, 128*1024))
    return signed, expected, request, model.Snapshot(target, data), approval.baseline


def observe_host():
    # Same observation as the remote SSH client. This child runs locally on
    # the VPS, with the regular proposer UID, no secret or privileged command.
    p = subprocess.run(["/usr/bin/python3", "-ISB", "-"], input=OBSERVE.encode("ascii"),
                       capture_output=True, timeout=35)
    require(p.returncode == 0 and len(p.stdout) <= 4096, "host observation failed")
    return store.decoded(p.stdout)


def submit_host(command, data, timeout):
    require(command == RELAY, "fixed relay only")
    return subprocess.run(["/usr/bin/python3", "-EsSB",
                           "/opt/tmar-gis-artifact/release_entrypoint.py", "relay"],
                          input=data, capture_output=True, check=False, timeout=timeout)


def host_wait(repo, head, seconds=420):
    end = time.monotonic() + seconds
    while time.monotonic() < end:
        require(git_authority.GitAuthority(repo).fresh_main() == head, "remote moved")
        current = observe_host()
        require(current["trust"] == TRUST_SHA, "unknown host signer")
        if current["head"] == current["tracking"] == head:
            return current
        time.sleep(8)
    raise model.Stop("trusted source synchronization timeout")


def host_context():
    import pwd
    import release_config as c
    require(sys.platform == "linux" and sys.flags.isolated and sys.flags.no_site
            and sys.dont_write_bytecode and os.geteuid() == os.getuid() > 0, "host only")
    roles = c.load_config()
    account = pwd.getpwuid(os.getuid())
    require(roles.proposer_uid == os.getuid() and account.pw_name == "tmar-gis-deploy",
            "expected ordinary proposer")
    home = Path(account.pw_dir)
    require(home == Path("/home/tmar-gis-deploy") and home.resolve(strict=True) == home, "proposer home")
    with c.protected_directory(str(home), roles.proposer_uid, (0o700, 0o750)):
        pass
    os.umask(0o077)
    c.configure_git_environment()
    repo = Path(c.SOURCE)
    with c.protected_directory(c.SOURCE, roles.issuer_uid, (0o755,)):
        require(not os.access(repo, os.W_OK) and not os.access(repo/".git", os.W_OK), "read-only cache")
    return repo, home/".tmar-gis-signed-delivery"


def check_status(repo, head, current):
    # No issuer request, socket write, claim or deployment in inspection.
    require(current["trust"] == TRUST_SHA and current["head"] == current["tracking"] == head,
            "cache or trust mismatch")
    for key, path in (("unit", "production-candidate/units/tmar-gis-artifact-issuer.service"),
                      ("issuer", "release_authority.py"), ("relay", "release_entrypoint.py")):
        require(current[key] == model.sha(authority.blob(repo, head, ROOT+path, 128*1024)),
                "installed files differ")
    gate = store.decoded(authority.blob(repo, head, authority.records.GATE_PATH, store.MAX_JSON))
    require(gate["configuration_sha256"] == current["config"] and model.hexid(current["config"], 64),
            "configuration mismatch")
    raw = authority.blob(repo, head, authority.DECISION, store.MAX_JSON, optional=True)
    sig = authority.blob(repo, head, authority.SIGNATURE, authority.MAX_SIGNATURE, optional=True)
    if raw is None and sig is None:
        return "NO_SIGNED_DECISION"
    require(raw is not None and sig is not None, "incomplete signed pair")
    trust = authority.blob(repo, head, TRUST, 256)
    require(model.sha(trust) == current["trust"], "unexpected signer")
    authority.verify_signature(raw, sig, trust)
    return "SIGNATURE_PRESENT_NOT_AUTHORIZATION"


def dispatch(repo, head, directory, observe, transport):
    signed, expected, request, target, prior = prepare(repo, head)
    identity = signed["decision_id"]
    require(not os.path.lexists(directory/identity), "decision already attempted")
    wait_issuer(head, expected, signed["expires_at"], observe=observe)
    original = authority.first.BASELINE if prior == authority.first.EMERGENCY else prior
    snap = model.Snapshot(original, prep.git(repo, "cat-file", "blob", original.git_blob_oid))
    if prior == authority.first.EMERGENCY:
        snap = authority.emergency.reconstruct(snap)
    require(snap.identity == prior and parity(snap).matches(snap), "baseline changed")
    require(git_authority.GitAuthority(repo).fresh_main() == head, "HEAD changed")
    require(int(time.time()) + 300 < signed["expires_at"], "decision near expiry")
    deliver(directory, identity, head, request, transport)
    require(parity(target).matches(target), "delivery acknowledged but parity unconfirmed")
    print("GIS_CLIENT_VERIFIED", target.identity.build, target.identity.sha256, head)


def host_main(mode, head):
    require(mode in ("--host-check", "--host-deliver") and model.hexid(head, 40), "fixed host operation")
    repo, directory = host_context()
    current = host_wait(repo, head)
    state = check_status(repo, head, current)
    if mode == "--host-check":
        print("GIS_HOST_CHECK", head, state)
        return
    require(state == "SIGNATURE_PRESENT_NOT_AUTHORIZATION", "signed decision required")
    dispatch(repo, head, directory, observe_host, submit_host)


def run(repo, head):
    # The initiating Mac must not deliver independently of the Windows path.
    require(os.geteuid() > 0 and model.hexid(head, 40), "ordinary operator, full main commit")
    require(git_authority.GitAuthority(repo).fresh_main() == head, "remote moved")
    raw = authority.blob(repo, head, ROOT+"deliver_signed.py", 128*1024)
    require(Path(__file__).read_bytes() == raw, "client differs from canonical source")
    result = ssh("/usr/bin/python3 -ISB - --host-deliver "+head, raw, 1750)
    require(result.returncode == 0, "outcome unconfirmed, check host before any further action")
    parts = result.stdout.decode("ascii").strip().split()
    require(len(parts) == 4 and parts[0] == "GIS_CLIENT_VERIFIED" and parts[3] == head
            and parts[1].isdigit() and model.hexid(parts[2], 64), "bad delivery response")
    print(" ".join(parts))


if __name__ == "__main__":
    if len(sys.argv) == 3:
        host_main(sys.argv[1], sys.argv[2])
    else:
        require(len(sys.argv) == 2, "one full main commit required")
        run(Path.cwd(), sys.argv[1])
