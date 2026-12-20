"""One-time GIS 337 transition. No credential handling, signatures or releases.

The caller supplies the pinned candidate bundle on stdin and the approved
main commit. Only --activate-337, --resume-337 and --after-issuer-337 may change persistent state. --inspect is
the ordinary user's live read-only check. --bundle is completely offline.
"""
import base64
import contextlib
import fcntl
import grp
import hashlib
import json
import os
from pathlib import Path
import pwd
import re
import shutil
import signal
import stat
import subprocess
import sys
import tempfile
import time
import zlib

MANIFEST = "cdf2e44cf3d70b3a5f6e6e4f13e538afa930260c5b1015714ded1e86d1e83b58"
INVENTORY = "28063d76f48a7202a7bb16709ff6d441026934ee89ae9b0592b7603a14ab5e85"
TRUST = "cfbdc7fe87e822f4c78e375524ff33b20e8aa25467cf283f3b52083a11b09450"
NGINX = {
    "/etc/nginx/sites-available/goi-ors-gateway":
        "21230c6d00dc1ad9b256e1acf826b46531d283c29bc1c8a8f87a49d0fe7bb163",
    "/etc/nginx/snippets/goi-gis-https443.assets.conf":
        "20d2ea215763d5fd8fc55b50d9ed30b8a4cfb6a4d8c0a6a2f5ce676672db04e9",
    "/etc/nginx/snippets/goi-gis-https443.common.conf":
        "35702da28f71a7ab59574784af6ed1dc430e60d80c26e4bd8f31f31284f0f5c5",
    "/etc/nginx/snippets/goi-gis-https443.locations.conf":
        "f01bba43f03d3b90aa35da4f70cd60d9ef7b1e75b8b4084796197abf938e9ab6",
    "/opt/goi-gis-https443/gis_same_origin_proxy.py":
        "e1fe1de07af53890322d7326f639d9920b16a0da01979e9dd635d484ea8358ed",
}
HISTORICAL = {
    "phase1_static.py": "c948053ea78ecb752b1b2177dec3e39ecf60d6ca6cdd240c80f59560809f1ea5",
    "publication_model.py": "8b39ca01cbc0a485f6dbfb82bb61d7f55694e2fc92ec9af1acaa82cc77a05d3d",
    "static_runtime.py": "8d4e7168a066884904eb46ce75eead4781454229f3ee80c57a6cc777c4dc42e5",
    "90-tmar-gis-static-phase1.conf": "f53ebc94dc5b5cf5dfd8e2eab0fba3f4a506a63efd7df27fc0500bdd5b542ab0",
}
REPO = "https://github.com/mrhz1973/cursor-coordinate-converter.git"
ORIGIN = "https://ionos-n8n-new.tailc01234.ts.net"
DIRECT = "http://100.99.54.93:8000"
GIS = "goi-gis-app.service"
OLD = Path("/opt/tmar-gis-static-phase1")
CODE = Path("/opt/tmar-gis-artifact")
DATA = Path("/var/lib/tmar-gis-artifact")
PUBLIC = DATA/"state/public"
PRIVATE = DATA/"state/private"
SOURCE = DATA/"source"
ARCHIVE = Path("/var/backups/tmar-gis-artifact")
RUN = Path("/run/tmar-gis-artifact")
UNITS = Path("/etc/systemd/system")
DROP = UNITS/(GIS+".d")
INITIAL = DROP/"90-tmar-gis-static-phase1.conf"
FINAL = DROP/"90-tmar-artifact.conf"
PREFIX = "production-candidate/units/"
PROPOSER = "tmar-gis-deploy"
PUBLISHER = "tmar-gis-publisher"
ISSUER = "tmar-gis-issuer"
STATIC = "tmar-gis-static"
ROLES = (STATIC, PUBLISHER, ISSUER)
SOCKET = "tmar-gis-artifact-publisher.socket"
CONSUMER = "tmar-gis-artifact-publisher.service"
TIMER = "tmar-gis-artifact-issuer.timer"
ISSUE = "tmar-gis-artifact-issuer.service"
RECOVER = "tmar-gis-artifact-recovery.service"
AUX = (SOCKET, CONSUMER, TIMER, ISSUE, RECOVER)
ENV = dict(PATH="/usr/sbin:/usr/bin:/bin", LC_ALL="C", HOME="/nonexistent",
           SYSTEMD_PAGER="cat", GIT_TERMINAL_PROMPT="0", GIT_CONFIG_NOSYSTEM="1")


class Stop(Exception):
    pass


def require(ok, label):
    if not ok:
        raise Stop(label)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def encode(record):
    return (json.dumps(record, sort_keys=True, separators=(",", ":"))+"\n").encode()


def unpack(data):
    require(0 < len(data) <= 500000, "bundle length")
    decoder = zlib.decompressobj()
    raw = decoder.decompress(data, 1000000)
    require(decoder.eof and not decoder.unused_data, "bundle framing")
    decoded = json.loads(raw)
    files = {k: base64.b64decode(v, validate=True) for k, v in decoded.items()}
    for name, pin in (("manifest", MANIFEST), ("inventory", INVENTORY), ("signer", TRUST)):
        require(sha(files[name]) == pin, "bundle "+name)
    spec = json.loads(files["manifest"])
    pins = json.loads(files["inventory"])["files"]
    require(len(pins) == 27 and set(pins) == set(spec["code_files"]) |
            {PREFIX+i for i in spec["unit_files"]}, "unexpected inventory")
    require(set(files) == set(pins) | {"manifest", "inventory", "signer"}, "bundle keys")
    for key, pin in pins.items():
        require(sha(files[key]) == pin, "file "+key)
    return spec, files


def execute(args, *, data=None, codes=(0,), seconds=35, account=None, home=None, mask=0o077):
    env = dict(ENV)
    kwargs = {}
    if account:
        user = pwd.getpwnam(account)
        require(user.pw_uid > 0, "non-root worker")
        kwargs.update(user=user.pw_uid, group=user.pw_gid, extra_groups=[])
    if home:
        env.update(HOME=str(home), XDG_CONFIG_HOME=str(home))
    p = subprocess.run([str(s) for s in args], cwd="/", env=env, input=data or b"",
                       capture_output=True, timeout=seconds, umask=mask, **kwargs)
    label = str(args[2] if args[1] == "--no-pager" else args[1])
    if p.returncode not in codes and account and str(args[0]) == "/usr/bin/python3":
        # Report only module names, line numbers and a bounded exception type.
        stack = re.findall(rb'File "(?:/opt/tmar-gis-artifact/([a-z0-9_]+[.]py)|(<string>))", line ([0-9]+)',
                           p.stderr)
        where = " ".join((a or b).decode()+":"+n.decode() for a, b, n in stack[-2:])
        exc = re.findall(rb"^([A-Za-z.]{1,34}(?:Error|Stop|Exception)):", p.stderr, re.MULTILINE)
        raise Stop("worker "+account+" "+where+" "+(exc[-1].decode() if exc else "failed"))
    require(p.returncode in codes, Path(args[0]).name+" "+label[:44]+" failed "+str(p.returncode))
    return p


def ctl(*args, seconds=45):
    return execute(["/usr/bin/systemctl", "--no-pager", *args], seconds=seconds).stdout.decode().strip()


def props(unit, fields):
    lines = ctl("show", "--all", "-p", fields, unit).splitlines()
    return dict(line.split("=", 1) for line in lines if "=" in line)


def sync(path):
    fd = os.open(path, os.O_DIRECTORY | os.O_RDONLY | os.O_NOFOLLOW)
    try:
        os.fsync(fd)
    finally:
        os.close(fd)


def no_acl(path):
    if sys.platform != "linux" and os.geteuid() != 0:
        return  # macOS offline fixtures have no Linux ACL xattrs.
    require(not any(a.startswith("system.posix_acl_") for a in
                    os.listxattr(path, follow_symlinks=False)), "ACL "+path.name)


def root_path(path):
    for directory in (path, *path.parents):
        s = directory.lstat()
        require(stat.S_ISDIR(s.st_mode) and not s.st_uid and not s.st_gid and not s.st_mode & 0o022,
                "ancestor "+directory.name)
        no_acl(directory)


def checked(path, digest, mode=None, uid=0, gid=0):
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    with os.fdopen(fd, "rb") as stream:
        s = os.fstat(fd)
        require(stat.S_ISREG(s.st_mode) and 0 < s.st_size < 16000000 and
                (s.st_uid, s.st_gid, s.st_nlink) == (uid, gid, 1)
                and not s.st_mode & 0o022 and (mode is None or stat.S_IMODE(s.st_mode) == mode),
                "metadata "+path.name)
        data = stream.read(16000000)
        require(len(data) == s.st_size and sha(data) == digest, "digest "+path.name)
        require(os.path.samestat(s, path.lstat()) and os.fstat(fd).st_ctime_ns == s.st_ctime_ns,
                "changed "+path.name)
    no_acl(path)
    return data


def write_new(path, data, mode=0o600, uid=0, gid=0):
    fd = os.open(path, os.O_WRONLY | os.O_NOFOLLOW | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, "wb") as stream:
        stream.write(data)
        stream.flush()
        if (uid, gid) != (os.geteuid(), os.getegid()):
            os.fchown(fd, uid, gid)
        os.fchmod(fd, mode)
        os.fsync(fd)
    sync(path.parent)
    checked(path, sha(data), mode, uid, gid)


def mkdir(path, mode=0o700, uid=0, gid=0):
    path.mkdir(mode=0o700)
    os.chown(path, uid, gid, follow_symlinks=False)
    os.chmod(path, mode)
    sync(path.parent)
    s = path.lstat()
    require(stat.S_ISDIR(s.st_mode) and (s.st_uid, s.st_gid, stat.S_IMODE(s.st_mode)) ==
            (uid, gid, mode), "directory metadata")
    no_acl(path)


def gateway():
    require(Path("/etc/nginx/sites-enabled/goi-ors-gateway").resolve(strict=True) ==
            Path("/etc/nginx/sites-available/goi-ors-gateway"), "gateway target")
    for name, pin in NGINX.items():
        path = Path(name)
        root_path(path.parent)
        checked(path, pin, 0o644)


def parity(spec):
    gateway()
    for entry in spec["public_files"]:
        url = "/"+entry["path"]
        for base in (DIRECT, ORIGIN):
            route = ("/gis" if base == ORIGIN else "/coordinate_converter%20Claude.html") \
                    if url.endswith(".html") else url
            raw = execute(["/usr/bin/curl", "-q", "--noproxy", "*", "-sS", "--compressed",
                           "--connect-timeout", "4", "--max-time", "22", "--max-filesize", "13000000",
                           "-w", "\n%{http_code}|%{ssl_verify_result}|%{content_type}", base+route]).stdout
            content, _, info = raw.rpartition(b"\n")
            mime = {".html":"text/html", ".md":"text/plain", ".svg":"image/svg+xml",
                    ".png":"image/png"}[Path(entry["path"]).suffix]
            require(info.split(b";", 1)[0] == ("200|0|"+mime).encode() and
                    len(content) == entry["bytes"] and sha(content) == entry["sha256"],
                    "parity "+route)
    for route in ("/", "/.git/config", "/docs/FRONTIER.md", "/assets/igm-notice.md"):
        status = execute(["/usr/bin/curl", "-q", "--noproxy", "*", "-sS", "--max-time", "6",
                          "-o", "/dev/null", "-w", "%{http_code}", DIRECT+route]).stdout
        require(status == b"404", "unexpected public route")
    routing = execute(["/usr/bin/curl", "-q", "--noproxy", "*", "-fsS", "--max-time", "8",
                       "--max-filesize", "1500000", ORIGIN+"/_routing/gh/info"]).stdout
    require(isinstance(json.loads(routing), dict), "routing response")


def inventory():
    names = {line.split()[0] for line in ctl("list-units", "--type=service", "--state=running",
                                            "--plain", "--no-legend").splitlines() if line.strip()}
    names -= {GIS, CONSUMER, ISSUE, RECOVER}
    require({"nginx.service", "goi-gis-https443-proxy.service"} <= names, "production services")
    raw = ctl("show", "-p", "Id,ActiveState,MainPID,ActiveEnterTimestampMonotonic", *sorted(names))
    services = sorted(tuple(sorted(item.splitlines())) for item in raw.split("\n\n") if item.strip())
    listeners = execute(["/usr/bin/ss", "-H", "-ltnu"]).stdout.decode().splitlines()
    endpoints = sorted((row[0], row[4]) for row in map(str.split, listeners) if len(row) >= 5)
    require(any(address == "100.99.54.93:8000" for _, address in endpoints), "GIS bind")
    return {"services": services, "listeners": endpoints}


def effective(second, running=True):
    fields = ("Type,FragmentPath,DropInPaths,ActiveState,SubState,MainPID,User,Group,SupplementaryGroups,"
              "DynamicUser,NeedDaemonReload,WorkingDirectory,ExecStart,ExecStartPre,ExecStartPost,ExecStop,"
              "ExecCondition,ExecStopPost,ExecReload,NoNewPrivileges,PrivateDevices,UMask,ProtectSystem,"
              "ProtectHome,CapabilityBoundingSet,AmbientCapabilities,ReadWritePaths,ReadOnlyPaths,"
              "InaccessiblePaths,Requires,Wants,UnitFileState")
    p = props(GIS, fields)
    user = STATIC if second else "tmar-gis-static-phase1"
    wd = CODE if second else OLD
    script = wd/("static_service.py" if second else "phase1_static.py")
    require(p["Type"] == "simple" and p["FragmentPath"] == str(UNITS/GIS) and
            p["DropInPaths"] == str(FINAL if second else INITIAL) and
            p["NeedDaemonReload"] == "no" and p["UnitFileState"] == "enabled" and
            p["DynamicUser"] == ("no" if second else "yes") and p["WorkingDirectory"] == str(wd)
            and p["User"] == p["Group"] == user, "effective GIS identity")
    require(all(not p.get(k) for k in ("ExecStartPre", "ExecStartPost", "ExecStop", "ExecStopPost",
            "ExecReload", "ExecCondition", "SupplementaryGroups", "CapabilityBoundingSet",
            "AmbientCapabilities", "ReadWritePaths")), "unexpected inherited directives")
    start = p["ExecStart"]
    require(start.count("argv[]=") == 1 and
            "argv[]=/usr/bin/python3 -E -s -S -B "+str(script)+" ;" in start and
            p["ProtectSystem"] == "strict" and p["UMask"] == "0077" and
            p["PrivateDevices"] == p["NoNewPrivileges"] == p["ProtectHome"] == "yes" and
            set(p["Requires"].split()) == {"sysinit.target", "system.slice", "-.mount"} and
            set(p["Wants"].split()) == {"tailscaled.service", "tmp.mount", "network-online.target"},
            "effective start or isolation")
    if second:
        require(p["ReadOnlyPaths"] == str(PUBLIC) and set(p["InaccessiblePaths"].split()) ==
                {str(PRIVATE), str(DATA/"authority"), str(DATA/"decisions"), str(SOURCE)}, "static mounts")
    if running:
        pid = int(p["MainPID"])
        require(p["ActiveState"] == "active" and p["SubState"] == "running" and pid > 1, "GIS stopped")
        uid = Path("/proc", str(pid)).stat().st_uid
        require(uid != 0 and (not second or uid == pwd.getpwnam(STATIC).pw_uid), "GIS PID owner")
        if os.geteuid() == 0:
            bind = execute(["/usr/bin/ss", "-H", "-ltnp", "sport = :8000"]).stdout.decode().splitlines()
            require(len(bind) == 1 and bind[0].split()[3] == "100.99.54.93:8000" and
                    "pid="+str(pid)+"," in bind[0], "unexpected bind process")
            require(Path("/proc", str(pid), "cmdline").read_bytes().split(b"\0") ==
                    [b"/usr/bin/python3", b"-E", b"-s", b"-S", b"-B", bytes(script), b""], "GIS process")
    return p


GRANT_PIN = "8206596d8c057c698f2eba5998cced90e0867619b169ae2fae5162a776629068"


def retired_copy(path, original, uid=0, gid=0):
    # The R2 attempt rolled back. Only R3 retains the original plus a copy.
    s = path.lstat()
    require(stat.S_ISDIR(s.st_mode) and (s.st_uid, s.st_gid, stat.S_IMODE(s.st_mode)) ==
            (uid, gid, 0o700), "legacy backup directory")
    no_acl(path)
    names = {"grant.backup", "metadata.json"}
    if original:
        names.add("retired-original")
    require({item.name for item in path.iterdir()} == names, "legacy backup inventory")
    mode = stat.S_IMODE((path/"grant.backup").lstat().st_mode)
    require(mode in (0o440, 0o400), "legacy backup mode")
    checked(path/"grant.backup", GRANT_PIN, mode, uid, gid)
    expected = dict(sha256=GRANT_PIN, uid=uid, gid=gid, mode=oct(mode),
                    original_path="/etc/sudoers.d/tmar-gis-deploy")
    meta = (json.dumps(expected, indent=2)+"\n").encode()
    checked(path/"metadata.json", sha(meta), 0o600, uid, gid)
    if original:
        checked(path/"retired-original", GRANT_PIN, mode, uid, gid)
    return mode


def check_legacy(spec):
    require(not os.path.lexists("/etc/sudoers.d/tmar-gis-deploy"), "retired grant present")
    execute(["/usr/sbin/visudo", "-c"])
    result = execute(["/usr/bin/sudo", "-n", "-l", "-U", PROPOSER], codes=(0, 1))
    host = os.uname().nodename.split(".", 1)[0]
    expected = f"User {PROPOSER} is not allowed to run sudo on {host}.\n".encode()
    require(not result.stderr and result.stdout == expected, "sudo inventory")
    denied = execute(["/usr/bin/sudo", "-n", "-l", "-U", PROPOSER, "--", spec["legacy"]["helper_path"]],
                     codes=(1,))
    require(not denied.stdout and not denied.stderr, "retired helper check")
    modes = set()
    for suffix in ("20261212", "20261220-r3"):
        path = Path("/var/backups/tmar-gis-legacy-retirement-"+suffix)
        root_path(path)
        modes.add(retired_copy(path, suffix.endswith("-r3")))
    require(len(modes) == 1, "legacy metadata mismatch")
    path = Path(spec["legacy"]["checkout"])
    root_path(path)
    require((path/".git").is_dir() and not (path/".git").is_symlink(), "legacy metadata")
    args = ["/usr/bin/git", "--no-optional-locks", "-c", "core.fsmonitor=false",
            "-c", "core.hooksPath=/dev/null", "-C", path]
    require(execute(args+["rev-parse", "HEAD"]).stdout.strip().decode() ==
            spec["baseline"]["source_commit"] and
            not execute(args+["status", "--porcelain"]).stdout, "legacy checkout")
    for item in spec["public_files"]:
        checked(path/item["path"], item["sha256"])
    root_path(OLD/"admin-backup")
    checked(OLD/"admin-backup/original.service", spec["legacy"]["unit_sha256"], 0o400)


def originals(spec):
    root_path(OLD)
    root_path(DROP)
    root_path(Path(spec["legacy"]["helper_path"]).parent)
    checked(Path(spec["legacy"]["helper_path"]), spec["legacy"]["helper_sha256"], 0o755)
    unit = checked(UNITS/GIS, spec["legacy"]["unit_sha256"], 0o644)
    for name, pin in HISTORICAL.items():
        checked(OLD/name, pin, 0o444)
    assets = {}
    for item in spec["public_files"]:
        path = OLD/"public"/item["path"]
        root_path(path.parent)
        assets[item["path"]] = checked(path, item["sha256"], 0o444)
    return unit, assets


def canonical(head, account):
    out = execute(["/usr/bin/git", "-c", "http.sslVerify=true", "-c", "http.followRedirects=false",
                   "-c", "credential.helper=", "ls-remote", "--exit-code", REPO, "refs/heads/main"],
                  account=account).stdout
    require(out == (head+"\trefs/heads/main\n").encode(), "canonical HEAD moved")


def eligible(spec, head):
    require(sys.platform == "linux" and re.fullmatch("[a-f0-9]{40}", head), "Linux or HEAD")
    admin = os.geteuid() == 0
    proposer = pwd.getpwnam(PROPOSER)
    group = grp.getgrnam(PROPOSER)
    require(proposer.pw_uid == proposer.pw_gid == group.gr_gid == 1002 and not group.gr_mem and
            [p.pw_name for p in pwd.getpwall() if p.pw_gid == group.gr_gid] == [PROPOSER],
            "ordinary identity")
    require(admin or os.geteuid() == proposer.pw_uid, "wrong account")
    canonical(head, PROPOSER if admin else None)
    for role in ROLES:
        for query in (pwd.getpwnam, grp.getgrnam):
            try:
                query(role)
            except KeyError:
                continue
            raise Stop("existing role "+role)
    for parent in (CODE.parent, DATA.parent, ARCHIVE.parent, RUN.parent, DROP,
                   UNITS/"sockets.target.wants", UNITS/"timers.target.wants"):
        root_path(parent)
        fs = execute(["/usr/bin/findmnt", "-n", "-o", "TARGET,FSTYPE", "--target", parent]).stdout.split()
        require(fs == ([b"/run", b"tmpfs"] if parent == RUN.parent else [b"/", b"ext4"]), "mount")
    for path in (CODE, DATA, ARCHIVE, RUN, UNITS/"sockets.target.wants"/SOCKET,
                 UNITS/"timers.target.wants"/TIMER):
        require(not os.path.lexists(path), "collision "+str(path))
    require(list(DROP.iterdir()) == [INITIAL], "drop-in collision")
    for name in AUX:
        require(not os.path.lexists(UNITS/name), "unit file collision "+name)
        p = props(name, "LoadState,ActiveState,FragmentPath,DropInPaths")
        require(p["LoadState"] == "not-found" and p["ActiveState"] == "inactive" and
                not p.get("FragmentPath") and not p.get("DropInPaths"), "existing "+name)
    require(shutil.disk_usage(DATA.parent).free > 2*1024**3, "free space")
    unit, assets = originals(spec)
    drop = checked(INITIAL, HISTORICAL[INITIAL.name], 0o644)
    if admin:
        check_legacy(spec)
    config = effective(False)
    parity(spec)
    return unit, drop, assets, config, inventory()


def backup(spec, head, unit, drop, assets, config, services, resume=False):
    if not resume:
        mkdir(ARCHIVE)
    dest = Path(tempfile.mkdtemp(prefix="cutover-", dir=ARCHIVE))
    sync(ARCHIVE)
    root_path(dest)
    write_new(dest/"original.service", unit)
    write_new(dest/"original.conf", drop)
    for index, item in enumerate(spec["public_files"]):
        write_new(dest/("snapshot-"+str(index)), assets[item["path"]])
    record = dict(head=head, manifest=spec, effective=config, baseline=services,
                  retired_grant="absent", legacy_inventory="verified", gateway=NGINX,
                  recovery="Restore original.conf as sole phase1 drop-in. Never use bare base unit.")
    write_new(dest/"before.json", encode(record))
    return dest


def provision(spec, files, assets):
    # No login shells, home directories, membership changes or sudo grants.
    definitions = "".join('u '+name+' - "GIS service" /nonexistent /usr/sbin/nologin\n' for name in ROLES)
    execute(["/usr/bin/systemd-sysusers", "-"], data=definitions.encode())
    ids = {"root": 0}
    for name in ROLES:
        u, g = pwd.getpwnam(name), grp.getgrnam(name)
        require(u.pw_uid == u.pw_gid == g.gr_gid and 0 < u.pw_uid < 1000 and not g.gr_mem and
                u.pw_shell == "/usr/sbin/nologin" and u.pw_dir == "/nonexistent" and
                set(os.getgrouplist(name, u.pw_gid)) == {u.pw_gid}, "service user "+name)
        ids[name] = u.pw_uid
    require(len(set(ids.values())) == 4, "distinct roles")
    roles = dict(schema="TMAR_GIS_SERVICE_ROLES_V1", issuer_uid=ids[ISSUER],
                 publisher_uid=ids[PUBLISHER], static_uid=ids[STATIC], proposer_uid=1002)
    for entry in spec["directories"]:
        path = Path(entry["path"])
        if path not in (DROP, ARCHIVE):
            mkdir(path, int(entry["mode"], 8), ids[entry["owner"]], ids[entry["group"]])
    for name in spec["code_files"]:
        write_new(CODE/name, files[name], 0o444)
    write_new(CODE/"config.json", encode(roles), 0o444)
    write_new(CODE/"release-allowed-signers", files["signer"], 0o444)
    write_new(CODE/"git-home/.gitconfig", spec["git_config"]["content"].encode(), 0o444)
    pub = ids[PUBLISHER]
    for item in spec["public_files"]:
        write_new(PUBLIC/item.get("storage_path", item["path"]), assets[item["path"]], 0o644, pub, pub)
    write_new(PRIVATE/"current.json", encode(spec["baseline"]), 0o600, pub, pub)
    for name in AUX:
        write_new(UNITS/name, files[PREFIX+name], 0o644)
    return roles


def bind_directory(directory, first, second, old, new, forward, uid=0, gid=0):
    """Leave a recognized drop-in continuously present even between renames."""
    active = list(directory.iterdir())
    require(len(active) == 1 and active[0] in (first, second), "ambiguous drop-in")
    current = active[0]
    target, data = (second, new) if forward else (first, old)
    require(stat.S_ISREG(current.lstat().st_mode), "invalid active type")
    prior = sha(current.read_bytes())
    require(prior in (sha(old), sha(new)), "unknown drop-in")
    checked(current, prior, 0o644, uid, gid)
    if forward:
        require(current == first and prior == sha(old), "unexpected initial drop-in")
    if prior != sha(data):
        with tempfile.TemporaryDirectory(prefix=".gis-drop-", dir=directory.parent) as tmp:
            candidate = Path(tmp)/"candidate"
            write_new(candidate, data, 0o644, uid, gid)
            checked(current, prior, 0o644, uid, gid)
            require(list(directory.iterdir()) == [current], "concurrent change")
            os.replace(candidate, current)
            sync(directory)
    checked(current, sha(data), 0o644, uid, gid)
    if current != target:
        require(not os.path.lexists(target) and list(directory.iterdir()) == [current],
                "unexpected drop-in destination")
        os.rename(current, target)
        sync(directory)
    require(list(directory.iterdir()) == [target], "nonexclusive drop-in")
    checked(target, sha(data), 0o644, uid, gid)


def switch(spec, old, new, second):
    checked(UNITS/GIS, spec["legacy"]["unit_sha256"], 0o644)
    require(sha(old) == HISTORICAL[INITIAL.name], "original changed")
    bind_directory(DROP, INITIAL, FINAL, old, new, second)
    ctl("daemon-reload", seconds=90)
    effective(second, False)
    ctl("restart", GIS, seconds=100)
    for count in range(12):
        try:
            actual = effective(second)
            parity(spec)
            return actual
        except (Stop, FileNotFoundError):
            if count == 11:
                raise
            time.sleep(0.5)


def worker(account, code, *args, seconds=75):
    prelude = 'import sys; sys.path.insert(0,"/opt/tmar-gis-artifact")\n'
    return execute(["/usr/bin/python3", "-ISB", "-c", prelude+code, *args], account=account,
                   seconds=seconds, home=CODE/"git-home", mask=0o022).stdout


def source_check(account, head):
    code = """
import git_authority as git, release_config as c, os
from pathlib import Path
c.configure_git_environment()
root=Path(c.SOURCE)
ref=git.GitAuthority(root)
ref._guard_context()
assert os.listdir(root)==['.git']
assert not os.access(root,os.W_OK) and not os.access(root/'.git',os.W_OK)
for name in ('HEAD','refs/remotes/origin/main','refs/heads/main'):
    assert git.p.line(root,'rev-parse',name)==sys.argv[1]
import release_authority as a
for name in [a.DECISION,a.SIGNATURE]:
    assert a.blob(root,sys.argv[1],name,16384,optional=True) is None
import prepare_artifact as prep, verify_build345_evidence as v
i=v.FIRST
data,packet=prep.candidate(root,i.source_commit,sys.argv[1],i.git_blob_oid,i.sha256,
                           i.size_bytes,i.build,i.block_id)
assert git.p.line(root,'rev-parse','--verify',sys.argv[1]+'^{commit}')==sys.argv[1]
assert git.p.git(root,'cat-file','blob',sys.argv[1]+':docs/hosting/gis-runtime-artifact/production-candidate/phase2_337.py')
for path in root.rglob('*'):
    assert not os.access(path, os.W_OK)
assert ref.fresh_main()==sys.argv[1]
print('SOURCE_READ_ONLY_OK')
"""
    require(worker(account, code, head) == b"SOURCE_READ_ONLY_OK\n", "source reader "+account)


def seed_source(head):
    # Seed this *new, empty* Git cache at a known ancestor. No branch is
    # rewound. The real production updater must advance both refs itself.
    seed = "f5cba0c95a81bb94ae71620df14b0c332c002561"
    require(seed != head and not list(SOURCE.iterdir()), "fresh Git cache required")
    def as_issuer(*args):
        return execute(["/usr/bin/git", "-C", SOURCE, "-c", "core.hooksPath=/dev/null", "-c",
                        "credential.helper=", "-c", "http.sslVerify=true", "-c", "http.followRedirects=false",
                        "-c", "protocol.file.allow=never", "-c", "protocol.ext.allow=never", *args],
                       mask=0o022, home=CODE/"git-home", account=ISSUER, seconds=210).stdout
    as_issuer("init", "--quiet", "--initial-branch=main")
    as_issuer("remote", "add", "origin", REPO)
    as_issuer("fetch", "--quiet", "--no-tags", "--no-recurse-submodules", "--no-auto-maintenance",
              "--no-write-fetch-head", "--refmap=", REPO, seed+":refs/remotes/origin/main")
    as_issuer("update-ref", "refs/heads/main", seed, "0"*40)
    require(as_issuer("rev-parse", "HEAD").strip().decode()==seed, "source seed")
    owner = pwd.getpwnam(ISSUER).pw_uid
    require(len(list(SOURCE.iterdir())) == 1 and (SOURCE/".git").is_dir(), "no checkout")
    for path in SOURCE.rglob("*"):
        s = path.lstat()
        require(s.st_uid == owner and not s.st_mode & 0o022 and
                (stat.S_ISDIR(s.st_mode) or stat.S_ISREG(s.st_mode) and s.st_nlink == 1),
                "source mode or alias")
        no_acl(path)


def trusted_source(head, resume=False):
    if not resume:
        seed_source(head)
    require(worker(ISSUER, """
import source_lifecycle as life
import verify_build345_evidence as v
assert life.sync() == "SOURCE_ADVANCED"
assert life.sync() == "SOURCE_CURRENT"
r=v.verify(life.c.SOURCE,sys.argv[1])
assert r['release_authorized'] is False and len(v.REQUIRED_SIGNED_FILES)==86
print("ISSUER_OK")
""", head, seconds=250) == b"ISSUER_OK\n", "issuer source")
    for name in (PROPOSER, PUBLISHER):
        source_check(name, head)


def check_users(roles):
    # Read/execute as the actual isolated principals, never as the installer.
    code = """
import os, release_config as c, release_authority as a, endpoint_readiness as r
import publication_model as m, verify_build345_evidence as v
from pathlib import Path
s=c.load_config()
me=os.geteuid()
assert not os.getgroups() and me in (s.static_uid,s.issuer_uid,s.publisher_uid)
assert not os.access(c.CODE,os.W_OK)
a.validate_trust((Path(c.CODE)/c.TRUST_SIGNERS).read_bytes())
pub=Path(c.STATE)/'public'
priv=Path(c.STATE)/'private'
assert os.access(pub,os.W_OK)==(me==s.publisher_uid)
assert os.access(priv,os.R_OK)==(me==s.publisher_uid)
assert os.access(c.APPROVALS,os.W_OK)==(me==s.issuer_uid)
assert os.access(c.APPROVALS,os.R_OK)==(me!=s.static_uid)
assert os.access(c.DECISIONS,os.R_OK)==(me==s.issuer_uid)
assert os.access(c.SOURCE,os.W_OK)==(me==s.issuer_uid)
snap=m.Snapshot(v.BASELINE,(pub/m.RUNTIME).read_bytes())
snap.validate()
if me==s.static_uid:
    import static_runtime as st
    f=st.StaticFiles(str(pub),s.publisher_uid)
    try:
        assert f.read(st.RUNTIME_PATH)[0]==snap.content
        for path in st.ASSETS:
            assert f.read(path)[0]
    finally:
        f.close()
else:
    assert r.EndpointReadiness()(snap).matches(snap)
print(me)
"""
    for user in ROLES:
        require(int(worker(user, code)) == roles[user.split("-")[-1]+"_uid"], "role "+user)


def inactive():
    for name in AUX:
        p = props(name, "ActiveState,Job,MainPID,ControlPID")
        require(p["ActiveState"] in ("inactive", "failed") and p.get("Job") in ("", "0") and
                all(p.get(k, "0") == "0" for k in ("MainPID", "ControlPID")), "busy "+name)
    require(not os.path.lexists(RUN/"submit.sock"), "live socket")


def installed(spec, files, roles, second):
    paths = {}
    for name in spec["code_files"]:
        paths[CODE/name] = (files[name], 0o444)
    for name in AUX:
        paths[UNITS/name] = (files[PREFIX+name], 0o644)
        p = props(name, "FragmentPath,DropInPaths,NeedDaemonReload,LoadState,User,Group,ExecStart,"
                  "NoNewPrivileges,ProtectSystem,ProtectHome,SupplementaryGroups,CapabilityBoundingSet")
        require(p["LoadState"] == "loaded" and p["FragmentPath"] == str(UNITS/name) and
                not p.get("DropInPaths") and p["NeedDaemonReload"] == "no", "loaded "+name)
        if name.endswith(".service"):
            worker_name = ISSUER if name == ISSUE else PUBLISHER
            command = next(line[10:] for line in files[PREFIX+name].decode().splitlines()
                           if line.startswith("ExecStart="))
            require(p["User"] == p["Group"] == worker_name and "argv[]="+command+" ;" in p["ExecStart"]
                    and p["NoNewPrivileges"] == p["ProtectHome"] == "yes" and p["ProtectSystem"] == "strict"
                    and not p.get("SupplementaryGroups") and not p.get("CapabilityBoundingSet"),
                    "isolation "+name)
    if second:
        paths[FINAL] = (files[PREFIX+GIS+".d/"+FINAL.name], 0o644)
    paths[CODE/"config.json"] = (encode(roles), 0o444)
    paths[CODE/"git-home/.gitconfig"] = (spec["git_config"]["content"].encode(), 0o444)
    paths[CODE/"release-allowed-signers"] = (files["signer"], 0o444)
    for path, (content, mode) in paths.items():
        checked(path, sha(content), mode)
    pub = roles["publisher_uid"]
    for entry in spec["public_files"]:
        checked(PUBLIC/entry.get("storage_path", entry["path"]), entry["sha256"], 0o644, pub, pub)
    checked(PRIVATE/"current.json", sha(encode(spec["baseline"])), 0o600, pub, pub)
    for d in spec["directories"]:
        path = Path(d["path"])
        s = path.lstat()
        no_acl(path)
        require(stat.S_ISDIR(s.st_mode) and
                (s.st_uid, s.st_gid, stat.S_IMODE(s.st_mode)) ==
                (pwd.getpwnam(d["owner"]).pw_uid, grp.getgrnam(d["group"]).gr_gid, int(d["mode"], 8)),
                "directory "+path.name)
    require(all(not os.path.lexists(x) for x in spec["not_initially_present"]), "release state")
    return {str(k): [sha(v), mode] for k, (v, mode) in paths.items()}


def bootstrap(spec, files, head, roles, resume=False):
    trusted_source(head, resume)
    check_users(roles)
    ctl("daemon-reload", seconds=90)
    effective(False)
    installed(spec, files, roles, False)
    inactive()
    worker(PUBLISHER, "import release_entrypoint as e; e.recovery_quiescence()")
    require(set(p.name for p in PRIVATE.iterdir()) == {"current.json"}, "unexpected publisher state")
    require(not list((DATA/"decisions").iterdir()), "unexpected decision")
    require(not os.path.lexists(CODE/"qualified-configuration.sha256"), "pre-existing qualification")


def announce(label):
    try:
        print(label, flush=True)
    except (OSError, ValueError):
        pass


def empty_state(spec):
    require(all(not os.path.lexists(x) for x in spec["not_initially_present"]), "live transaction or approval")


def issuer_success(status):
    return (status.get("Result") == "success" and status.get("ExecMainCode") == "1"
            and status.get("ExecMainStatus") == "0" and
            int(status.get("ExecMainExitTimestampMonotonic") or 0) > 0)


def trigger_us():
    # systemctl formats some monotonic timestamps as a duration. Read
    # the exact uint64 in microseconds on the same host as the service.
    path = "/org/freedesktop/systemd1/unit/"+TIMER.replace("-", "_2d").replace(".", "_2e")
    item = execute(["/usr/bin/busctl", "--system", "--timeout=5s", "get-property",
                    "org.freedesktop.systemd1", path, "org.freedesktop.systemd1.Timer",
                    "LastTriggerUSecMonotonic"], seconds=8).stdout
    match = re.fullmatch(rb"t ([0-9]{1,20})\n", item)
    require(match is not None, "timer timestamp type")
    return int(match[1])


def issuer_observation():
    before = trigger_us()
    status = props(ISSUE, "ActiveState,Result,ExecMainCode,ExecMainStatus,TriggeredBy,"
                   "ExecMainStartTimestampMonotonic,ExecMainExitTimestampMonotonic")
    tm = props(TIMER, "ActiveState,Unit,Triggers,Result")
    after = trigger_us()
    require(tm == dict(ActiveState="active", Result="success", Unit=ISSUE, Triggers=ISSUE)
            and status.get("TriggeredBy") == TIMER, "issuer timer binding")
    require(status.get("ActiveState") in ("activating", "inactive", "deactivating")
            and status.get("Result") == "success", "issuer failed")
    if before != after or status["ActiveState"] != "inactive" or not after:
        return None
    # A trigger can already be visible while the service job is queued.
    start = int(status.get("ExecMainStartTimestampMonotonic") or 0)
    if start < after:
        return None
    end = int(status.get("ExecMainExitTimestampMonotonic") or 0)
    require(issuer_success(status) and start < end <= time.monotonic_ns()//1000, "timer issuer exit")
    return after, start, end


def timer_run(after, seconds=460):
    # Allow for OnUnitInactiveSec=120s, accuracy 10s and a 300s oneshot.
    deadline = time.monotonic()+seconds
    while time.monotonic() < deadline:
        observation = issuer_observation()
        if observation and observation[0] > after:
            return observation
        time.sleep(2)
    raise Stop("no distinct timer invocation")


def double_timer(spec, head):
    # An unreferenced successful oneshot can be garbage-collected before
    # the first readback. Keep the timer active, with no boot links and
    # no submission socket, and prove two real, separate timer firings.
    for name in (TIMER, SOCKET):
        require(props(name, "ActiveState,UnitFileState") ==
                dict(ActiveState="inactive", UnitFileState="disabled"), "premature activation")
    empty_state(spec)
    fence = time.monotonic_ns()//1000
    ctl("start", TIMER)
    one = timer_run(fence)
    empty_state(spec)
    require(props(SOCKET, "ActiveState")["ActiveState"] == "inactive", "premature socket")
    two = timer_run(one[2])
    require(fence < one[0] <= one[1] < one[2] < two[0] <= two[1] < two[2], "timer sequence")
    for user in (PUBLISHER, PROPOSER):
        source_check(user, head)
    canonical(head, PROPOSER)
    empty_state(spec)
    require(issuer_observation() == two, "issuer changed during verification")
    return one, two


def qualify(spec, files, head, roles, dest, baseline):
    # No release decisions exist. Test a zero-byte channel closure through the
    # actual proposer, after the socket has been verified. This is not a frame.
    empty_state(spec)
    wait_quiet()
    canonical(head, PROPOSER)
    require(baseline == inventory(), "inventory before channel proof")
    ctl("start", SOCKET)
    s = (RUN/"submit.sock").lstat()
    require(stat.S_ISSOCK(s.st_mode) and (s.st_uid, s.st_gid, stat.S_IMODE(s.st_mode)) ==
            (0, 1002, 0o660), "activated socket")
    require(ctl("is-active", SOCKET) == "active", "socket inactive")
    check = execute(["/usr/bin/python3", "-EsSB", CODE/"release_entrypoint.py", "relay"],
                    account=PROPOSER, codes=(2,), seconds=35)
    require(check.stdout == b"REJECTED\n" and not check.stderr, "proposer identity/empty close")
    p = props(CONSUMER, "ActiveState,MainPID")
    require(p["ActiveState"] == "active" and int(p["MainPID"]) > 1 and
            Path("/proc", p["MainPID"]).stat().st_uid == roles["publisher_uid"], "socket consumer")
    empty_state(spec)
    ctl("stop", SOCKET, CONSUMER)
    inactive()
    worker(PUBLISHER, "import release_entrypoint as e; e.recovery_quiescence()")
    paths = installed(spec, files, roles, True)
    conf = effective(True)
    fixed = {name: conf[name] for name in ("FragmentPath", "DropInPaths", "User", "Group", "DynamicUser",
             "NoNewPrivileges", "WorkingDirectory", "ProtectSystem", "ProtectHome", "ReadOnlyPaths",
             "InaccessiblePaths")}
    check_users(roles)
    check_legacy(spec)
    originals(spec)
    parity(spec)
    require(baseline == inventory(), "other service or listener changed")
    material = encode(dict(manifest=MANIFEST, files=paths, roles=roles, gateway=NGINX, effective=fixed,
                           unit=spec["legacy"]["unit_sha256"], inventory=INVENTORY))
    write_new(dest/"configuration.json", material)
    fingerprint = sha(material)
    write_new(CODE/"qualified-configuration.sha256", (fingerprint+"\n").encode(), 0o444)
    runs = double_timer(spec, head)
    write_new(dest/"timer-runs.json", encode({"head": head, "runs_us": runs}))
    require(baseline == inventory(), "inventory before enabling timer")
    ctl("--no-reload", "enable", SOCKET, TIMER)
    ctl("daemon-reload", seconds=90)
    require(issuer_observation() == runs[1], "issuer changed before socket")
    empty_state(spec)
    ctl("start", SOCKET)
    for name in (SOCKET, TIMER):
        require(ctl("is-active", name) == "active" and ctl("is-enabled", name) == "enabled", "activation")
    announce("GIS_TIMER_RUN_VERIFIED")
    require(installed(spec, files, roles, True) == paths, "installed files changed")
    effective(True)
    parity(spec)
    check_legacy(spec)
    originals(spec)
    canonical(head, PROPOSER)
    empty_state(spec)
    require(baseline == inventory(), "final service/listener comparison")
    require(issuer_observation() == runs[1], "issuer changed at final readback")
    checked(CODE/"qualified-configuration.sha256", sha((fingerprint+"\n").encode()), 0o444)
    return fingerprint


def stop_ingress(spec):
    # An unexpected live transaction must never be interrupted or cleared.
    empty_state(spec)
    for name in (TIMER, SOCKET):
        if props(name, "ActiveState")["ActiveState"] == "active":
            ctl("stop", name)
    for name in (ISSUE, CONSUMER):
        if props(name, "ActiveState")["ActiveState"] not in ("inactive", "failed"):
            empty_state(spec)
            ctl("stop", name)
    for name, parent in ((TIMER, "timers.target.wants"), (SOCKET, "sockets.target.wants")):
        path = UNITS/parent/name
        if os.path.lexists(path):
            require(path.is_symlink() and path.resolve(strict=True) == UNITS/name, "unexpected link")
            ctl("--no-reload", "disable", name)
    inactive()
    empty_state(spec)


def invalidate(dest, uid=0, gid=0):
    marker = CODE/"qualified-configuration.sha256"
    if not os.path.lexists(marker):
        return
    config = dest/"configuration.json"
    require(stat.S_ISREG(config.lstat().st_mode) and config.lstat().st_size in range(1, 200000),
            "unexpected configuration archive")
    digest = sha(config.read_bytes())
    checked(config, digest, 0o600, uid, gid)
    payload = (digest+"\n").encode()
    prior = marker.lstat()
    checked(marker, sha(payload), 0o444, uid, gid)
    write_new(dest/"invalidated.sha256", payload, 0o600, uid, gid)
    checked(marker, sha(payload), 0o444, uid, gid)
    require(os.path.samestat(prior, marker.lstat()), "qualification changed")
    marker.unlink()
    sync(CODE)
    require(not os.path.lexists(marker), "qualification still active")
    announce("GIS_QUALIFICATION_WITHDRAWN")


def transition(spec, files, head, roles, dest, baseline, returned=False):
    old = checked(dest/"original.conf", HISTORICAL[INITIAL.name], 0o600)
    new = files[PREFIX+GIS+".d/"+FINAL.name]
    if returned:
        wait_quiet()
    canonical(head, PROPOSER)
    inactive()
    require(inventory() == baseline, "baseline changed during provisioning")
    try:
        announce("GIS_SWITCH_337")
        switch(spec, old, new, True)
        require(inventory() == baseline, "first cutover comparison")
        installed(spec, files, roles, True)
        announce("GIS_REHEARSE_PHASE1")
        switch(spec, old, new, False)
        require(inventory() == baseline, "return comparison")
        originals(spec)
        announce("GIS_RETURN_VERIFIED")
        switch(spec, old, new, True)
        fingerprint = qualify(spec, files, head, roles, dest, baseline)
        write_new(dest/"result.json", encode(dict(config=fingerprint, head=head,
                  outcome="337_ONLY_OPERATOR_REVIEW_PENDING", restore_checked=True)))
        return fingerprint
    except BaseException as first_failure:
        label = str(first_failure)[:100] if isinstance(first_failure, Stop) else type(first_failure).__name__
        announce("GIS_INITIAL_STOP "+label)
        for sig in (signal.SIGINT, signal.SIGTERM, signal.SIGHUP):
            signal.signal(sig, signal.SIG_IGN)
        try:
            stop_ingress(spec)
            try:
                invalidate(dest)
            finally:
                prior = checked(dest/"original.conf", HISTORICAL[INITIAL.name], 0o600)
                switch(spec, prior, new, False)
            originals(spec)
            check_legacy(spec)
            inactive()
            empty_state(spec)
            require(not os.path.lexists(CODE/"qualified-configuration.sha256"), "qualification present")
            announce("GIS_PHASE1_RESTORED_337")
            require(baseline == inventory(), "restored with external drift")
            announce("GIS_ROLLBACK_VERIFIED")
        except BaseException:
            announce("GIS_ADMIN_REVIEW_REQUIRED")
            raise
        raise


VERIFIER = "verify_build338_evidence.py"
OLD_VERIFIER = "584f7c496a62fee06b59fb5faaba3a1f03521d11cae81d51cd3671e0360b71fb"
STAGED_HEAD = "eac466dc80a74c7e37e02d4812dd5c2ef02f8d83"
STAGED_SEED = "f5cba0c95a81bb94ae71620df14b0c332c002561"


def exact_entries(path, names):
    require({item.name for item in path.iterdir()} == set(names), "unexpected inventory "+path.name)


def staged_roles():
    roles = dict(schema="TMAR_GIS_SERVICE_ROLES_V1", issuer_uid=982, publisher_uid=983,
                 static_uid=984, proposer_uid=1002)
    for name in ROLES:
        u, g = pwd.getpwnam(name), grp.getgrnam(name)
        expected = roles[name.split("-")[-1]+"_uid"]
        require(u.pw_uid == u.pw_gid == g.gr_gid == expected and not g.gr_mem and
                u.pw_shell == "/usr/sbin/nologin" and u.pw_dir == "/nonexistent" and
                set(os.getgrouplist(name, expected)) == {expected} and
                [p.pw_name for p in pwd.getpwall() if p.pw_gid == expected] == [name], "staged account")
    checked(CODE/"config.json", sha(encode(roles)), 0o444)
    return roles


RETURNED_HEAD = "5353c1c774db827f55dd52e127f2b0c14595b44f"
ISSUER_HEAD = "e38b9b39396e754d975a15c77f404253e822a6fb"
ISSUER_RETURN_TIME = "Sun 2026-12-20 12:53:42 UTC"
RETURN_TIME = "Sun 2026-12-20 10:09:14 UTC"


def quiet_refresh(timer, job, daemon, now):
    """Check current activity, never infer history from the most recent tick."""
    require(timer.get("Triggers") == "fwupd-refresh.service" and
            timer.get("ActiveState") == "active" and timer.get("Result") == "success",
            "system timer status")
    for p in (job, daemon):
        require(p.get("ActiveState") in ("inactive", "activating", "active", "deactivating")
                and p.get("Result") == "success", "refresh status")
        if p["ActiveState"] != "inactive":
            return False
        require(p.get("MainPID") == "0", "refresh process")
    scheduled = timer.get("NextElapseUSecRealtime", "")
    if not scheduled or scheduled == "n/a":
        return False
    import calendar
    try:
        next_time = calendar.timegm(time.strptime(scheduled, "%a %Y-%m-%d %H:%M:%S UTC"))
    except ValueError:
        raise Stop("unexpected timer schedule") from None
    # Two timer runs, the optional initial wait and the two oneshot timeouts.
    return next_time - now > 970


def wait_quiet(seconds=1450):
    # Read-only observation before maintenance. Never restart, stop or
    # reschedule unrelated system units. No deploy request has been sent.
    deadline = time.monotonic() + seconds
    while time.monotonic() < deadline:
        timer = props("fwupd-refresh.timer", "NextElapseUSecRealtime,Triggers,ActiveState,Result")
        job = props("fwupd-refresh.service", "MainPID,ActiveState,Result")
        daemon = props("fwupd.service", "MainPID,ActiveState,Result")
        if quiet_refresh(timer, job, daemon, time.time()):
            return
        time.sleep(5)
    raise Stop("refresh still running or due soon")


def previous_inventory(saved, observed, prior_gis, latest=False):
    # The historic trigger is recorded in the incident evidence. No unit
    # is subtracted here. Require every archived service and endpoint back.
    stamp, pid = (ISSUER_RETURN_TIME, "3736132") if latest else (RETURN_TIME, "3461753")
    require(prior_gis.get("ActiveEnterTimestamp") == stamp and prior_gis.get("MainPID") == pid
            and prior_gis.get("ActiveState") == "active" and prior_gis.get("Result") == "success",
            "service changed since recovery")
    require(set(saved) == set(observed) == {"services", "listeners"}, "incomplete comparison")
    for snapshot in (saved, observed):
        rows = [dict(pair.split("=", 1) for pair in service) for service in snapshot["services"]]
        names = {row["Id"] for row in rows}
        require(len(names) == len(rows) and {"nginx.service", "goi-gis-https443-proxy.service"} <= names
                and names.isdisjoint({"fwupd.service", "fwupd-refresh.service"}), "service inventory")
    # JSON representation preserves ordering, repeated entries and all fields
    # while normalizing tuples from the live query to lists in the archive.
    require(encode(saved["listeners"]) == encode(observed["listeners"]), "unresolved listener change")
    require(encode(saved["services"]) == encode(observed["services"]), "unresolved service change")


def withdrawn_material(raw, spec, roles, paths):
    # Reconstruct the entire prior configuration, including the drop-in
    # now absent from the live phase 1 service. Treat path order as opaque.
    data = json.loads(raw)
    inaccessible = data["effective"]["InaccessiblePaths"]
    require(sorted(inaccessible.split()) == sorted(map(str, (PRIVATE, DATA/"authority",
            DATA/"decisions", SOURCE))), "archived isolation")
    fixed = dict(FragmentPath=str(UNITS/GIS), DropInPaths=str(FINAL), User=STATIC, Group=STATIC,
                 DynamicUser="no", NoNewPrivileges="yes", WorkingDirectory=str(CODE), ProtectSystem="strict",
                 ProtectHome="yes", ReadOnlyPaths=str(PUBLIC), InaccessiblePaths=inaccessible)
    expected = encode(dict(manifest=MANIFEST, files=paths, roles=roles, gateway=NGINX, effective=fixed,
                           unit=spec["legacy"]["unit_sha256"], inventory=INVENTORY))
    require(expected == raw, "archived configuration")
    return (sha(raw)+"\n").encode()


def reconcile_archives(spec, roles, unit, drop, assets, observed, paths):
    root_path(ARCHIVE)
    require(stat.S_IMODE(ARCHIVE.lstat().st_mode) == 0o700, "archive mode")
    items = list(ARCHIVE.iterdir())
    require(len(items) == 3 and all(re.fullmatch(r"cutover-[a-zA-Z0-9_-]+", x.name)
                                   for x in items), "three distinct backups required")
    records = {}
    for folder in items:
        repaired = os.path.lexists(folder/"before-verifier.py.bak")
        withdrawn = os.path.lexists(folder/"invalidated.sha256")
        require(not (repaired and withdrawn), "ambiguous backup")
        head = ISSUER_HEAD if withdrawn else RETURNED_HEAD if repaired else STAGED_HEAD
        require(head not in records, "duplicate backup")
        records[head] = verify_archive(folder, spec, roles, unit, drop, assets, head, repaired, paths)
    require(set(records) == {STAGED_HEAD, RETURNED_HEAD, ISSUER_HEAD}, "previous receipts")
    prior = records[RETURNED_HEAD]
    require(prior["effective"]["MainPID"] == "167821", "pre-switch PID")
    last = records[ISSUER_HEAD]
    require(last["effective"]["MainPID"] == "3461753" and last["effective"]["ActiveState"] == "active",
            "previous recovery PID")
    require(encode(prior["baseline"]) == encode(last["baseline"]), "archive inventory drift")
    previous_inventory(last["baseline"], observed,
                       props(GIS, "ActiveEnterTimestamp,MainPID,ActiveState,Result"), latest=True)
    announce("GIS_PRIOR_INVENTORY_RECONCILED")


def verified_lock(path, roles):
    s = path.lstat()
    require(stat.S_ISREG(s.st_mode) and s.st_size == 0 and s.st_nlink == 1 and
            s.st_uid == roles["issuer_uid"] and s.st_gid == roles["publisher_uid"] and
            stat.S_IMODE(s.st_mode) == 0o600, "issuer lock metadata")
    no_acl(path)
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    try:
        require(os.path.samestat(s, os.fstat(fd)), "issuer lock changed")
        fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
    finally:
        os.close(fd)


def staged_before(spec, roles, unit, drop, assets):
    root_path(ARCHIVE)
    require(stat.S_IMODE(ARCHIVE.lstat().st_mode) == 0o700, "archive mode")
    items = list(ARCHIVE.iterdir())
    require(len(items) == 1 and re.fullmatch(r"cutover-[a-zA-Z0-9_-]+", items[0].name),
            "expected one staged backup only")
    verify_archive(items[0], spec, roles, unit, drop, assets, STAGED_HEAD, False)


def verify_archive(old, spec, roles, unit, drop, assets, head, repaired, paths=None):
    root_path(old)
    require(stat.S_IMODE(old.lstat().st_mode) == 0o700, "prior backup permissions")
    snapshots = {"snapshot-"+str(i): assets[item["path"]] for i, item in enumerate(spec["public_files"])}
    entries = {"original.service": unit, "original.conf": drop, "resolved-roles.json": encode(roles),
               **snapshots}
    if repaired:
        entries["before-verifier.py.bak"] = checked(old/"before-verifier.py.bak", OLD_VERIFIER, 0o600)
    if head == ISSUER_HEAD:
        path = old/"configuration.json"
        s = path.lstat()
        require(paths and stat.S_ISREG(s.st_mode) and 0 < s.st_size < 200000, "withdrawn record")
        raw = checked(path, sha(path.read_bytes()), 0o600)
        entries["configuration.json"] = raw
        entries["invalidated.sha256"] = withdrawn_material(raw, spec, roles, paths)
    exact_entries(old, [*entries, "before.json"])
    for name, raw in entries.items():
        checked(old/name, sha(raw), 0o600)
    path = old/"before.json"
    s = path.lstat()
    require(stat.S_ISREG(s.st_mode) and 0 < s.st_size < 500000, "prior backup type")
    record = json.loads(checked(path, sha(path.read_bytes()), 0o600))
    require(record["head"] == head and record["manifest"] == spec and record["gateway"] == NGINX
            and record["retired_grant"] == "absent" and record["legacy_inventory"] == "verified"
            and record["effective"]["DropInPaths"] == str(INITIAL), "prior backup identity")
    return record


def staged_source(roles, seed):
    # No writes or sync here. The first run failed on import, before the
    # issuer lock, Git advancement, daemon reload, or any change to the app.
    exact_entries(SOURCE, [".git"])
    require((SOURCE/".git").is_dir() and not (SOURCE/".git").is_symlink(), "staged Git metadata")
    for path in SOURCE.rglob("*"):
        s = path.lstat()
        require(s.st_uid == roles["issuer_uid"] and not s.st_mode & 0o022 and
                (stat.S_ISDIR(s.st_mode) or stat.S_ISREG(s.st_mode) and s.st_nlink == 1), "staged cache")
        no_acl(path)
    def read(*args):
        return execute(["/usr/bin/git", "-C", SOURCE, "-c", "core.hooksPath=/dev/null", "-c",
                        "core.fsmonitor=false", *args], home=CODE/"git-home",
                       account=PROPOSER if os.geteuid() == 0 else None).stdout.decode().strip()
    require(read("remote", "get-url", "--all", "origin") == REPO and
            read("rev-parse", "--is-shallow-repository") == "false" and
            read("symbolic-ref", "HEAD") == "refs/heads/main", "staged Git identity")
    refs = read("for-each-ref", "--format=%(refname) %(objectname)").splitlines()
    require(sorted(refs) == [name+" "+seed for name in
            ("refs/heads/main", "refs/remotes/origin/main")], "staged refs")


def confirmed_baseline(reference):
    require(inventory() == reference, "drift during preflight")
    return reference


def staged(spec, files, head, returned=False):
    admin = os.geteuid() == 0
    require(sys.platform == "linux" and (admin or os.geteuid() == 1002), "inspection user")
    require((not admin or head != STAGED_HEAD) and pwd.getpwnam(PROPOSER).pw_uid == pwd.getpwnam(PROPOSER).pw_gid ==
            grp.getgrnam(PROPOSER).gr_gid == 1002 and not grp.getgrnam(PROPOSER).gr_mem and
            [p.pw_name for p in pwd.getpwall() if p.pw_gid == 1002] == [PROPOSER], "staged proposer")
    canonical(head, PROPOSER if admin else None)
    for path in (DROP, ARCHIVE, CODE, DATA, RUN, UNITS/"sockets.target.wants", UNITS/"timers.target.wants"):
        root_path(path)
    for item in spec["directories"]:
        path = Path(item["path"])
        mount = execute(["/usr/bin/findmnt", "-n", "-o", "TARGET,FSTYPE", "--target", path]).stdout.split()
        require(mount == ([b"/run", b"tmpfs"] if path == RUN else [b"/", b"ext4"]), "staged mount")
        s = path.lstat()
        require(stat.S_ISDIR(s.st_mode) and (s.st_uid, s.st_gid, stat.S_IMODE(s.st_mode)) ==
                (pwd.getpwnam(item["owner"]).pw_uid, grp.getgrnam(item["group"]).gr_gid,
                 int(item["mode"], 8)), "staged directory "+path.name)
        no_acl(path)
    require(shutil.disk_usage(DATA.parent).free > 2*1024**3, "resume free space")
    exact_entries(DROP, [INITIAL.name])
    exact_entries(CODE, [*spec["code_files"], "config.json", "release-allowed-signers", "git-home"])
    exact_entries(CODE/"git-home", [".gitconfig"])
    exact_entries(RUN, [])
    exact_entries(DATA, ["authority", "decisions", "source", "state"])
    exact_entries(DATA/"state", ["private", "public"])
    exact_entries(PUBLIC, ["coordinate_converter Claude.html", "assets"])
    exact_entries(PUBLIC/"assets", [Path(i.get("storage_path", i["path"])).name
                                    for i in spec["public_files"] if not i["path"].endswith(".html")])
    inactive()
    for name, parent in ((TIMER, "timers.target.wants"), (SOCKET, "sockets.target.wants")):
        require(not os.path.lexists(UNITS/parent/name) and
                props(name, "UnitFileState")["UnitFileState"] == "disabled", "staged activation")
    roles = staged_roles()
    if returned:
        require(not admin or head not in (RETURNED_HEAD, ISSUER_HEAD), "distinct reconciled source required")
    verifier_pin = sha(files[VERIFIER]) if returned else OLD_VERIFIER
    for name in spec["code_files"]:
        checked(CODE/name, verifier_pin if name == VERIFIER else sha(files[name]), 0o444)
    for name in AUX:
        checked(UNITS/name, sha(files[PREFIX+name]), 0o644)
    staged_source(roles, ISSUER_HEAD if returned else STAGED_SEED)
    unit, assets = originals(spec)
    drop = checked(INITIAL, HISTORICAL[INITIAL.name], 0o644)
    previous = checked(CODE/VERIFIER, verifier_pin, 0o444)
    reference = inventory()
    if admin:
        check_legacy(spec)
        exact_entries(PRIVATE, ["current.json"])
        exact_entries(DATA/"authority", ["issuer.lock"] if returned else [])
        if returned:
            verified_lock(DATA/"authority/issuer.lock", roles)
        exact_entries(DATA/"decisions", [])
        paths = installed(spec, {**files, VERIFIER: previous}, roles, False)
        if returned:
            paths[str(FINAL)] = [sha(files[PREFIX+GIS+".d/"+FINAL.name]), 0o644]
            reconcile_archives(spec, roles, unit, drop, assets, reference, paths)
        else:
            staged_before(spec, roles, unit, drop, assets)
    config = effective(False)
    parity(spec)
    return unit, drop, assets, config, confirmed_baseline(reference), roles, previous


def replace_verifier(directory, dest, old, new, uid=0, gid=0):
    path = directory/VERIFIER
    require(sha(old) == OLD_VERIFIER and old != new, "unexpected verifier delta")
    prior = path.lstat()
    checked(path, OLD_VERIFIER, 0o444, uid, gid)
    write_new(dest/"before-verifier.py.bak", old, 0o600, uid, gid)
    with tempfile.TemporaryDirectory(prefix=".gis-verifier-", dir=directory) as tmp:
        candidate = Path(tmp)/"candidate"
        write_new(candidate, new, 0o444, uid, gid)
        checked(path, OLD_VERIFIER, 0o444, uid, gid)
        require(os.path.samestat(prior, path.lstat()), "verifier changed")
        os.replace(candidate, path)
        sync(directory)
    checked(path, sha(new), 0o444, uid, gid)


def activate(head, spec, files, resume=False, returned=False):
    require(not returned or resume, "reconciliation mode")
    require(sys.platform == "linux" and os.geteuid() == os.getegid() == 0, "root only")
    os.umask(0o077)
    if returned:
        wait_quiet()
    root_path(DROP)
    with contextlib.ExitStack() as stack:
        lock = os.open(DROP, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
        stack.callback(os.close, lock)
        fcntl.flock(lock, fcntl.LOCK_NB | fcntl.LOCK_EX)
        if resume:
            unit, drop, assets, conf, baseline, roles, previous = staged(spec, files, head, returned)
            announce("GIS_STAGED_BACKUP_VERIFIED")
        else:
            unit, drop, assets, conf, baseline = eligible(spec, head)
        announce("GIS_ORIGINAL_VERIFIED")
        dest = backup(spec, head, unit, drop, assets, conf, baseline, resume)
        announce("GIS_BACKUP="+str(dest))
        if returned:
            installed(spec, files, roles, False)
            announce("GIS_EXISTING_MODULES_VERIFIED")
        elif resume:
            replace_verifier(CODE, dest, previous, files[VERIFIER])
            installed(spec, files, roles, False)
            announce("GIS_VERIFIER_REPAIRED")
        else:
            roles = provision(spec, files, assets)
        write_new(dest/"resolved-roles.json", encode(roles))
        announce("GIS_STAGED_NO_RELEASE")
        bootstrap(spec, files, head, roles, resume)
        announce("GIS_BOOTSTRAP_VERIFIED")
        digest = transition(spec, files, head, roles, dest, baseline, returned)
        announce("GIS_CONFIG_SHA256="+digest)
        announce("GIS_PHASE2_337_READY_FOR_INDEPENDENT_CHECK")


def main(argv):
    require(len(argv) == 3 and argv[1] in ("--bundle", "--inspect", "--activate-337",
            "--inspect-staged", "--resume-337", "--inspect-issuer", "--after-issuer-337")
            and re.fullmatch("[0-9a-f]{40}", argv[2]), "arguments")
    spec, files = unpack(sys.stdin.buffer.read(500001))
    if argv[1] == "--bundle":
        announce("GIS_BUNDLE_VALID")
    elif argv[1] == "--inspect":
        require(os.geteuid() != 0, "ordinary inspection")
        eligible(spec, argv[2])
        announce("GIS_PHASE1_INSPECTED")
    elif argv[1] in ("--inspect-staged", "--inspect-issuer"):
        require(os.geteuid() != 0, "ordinary inspection")
        staged(spec, files, argv[2], argv[1] == "--inspect-issuer")
        announce("GIS_STAGED_INSPECTED")
    else:
        def interrupted(*args):
            raise Stop("interrupted")
        for sig in (signal.SIGINT, signal.SIGTERM, signal.SIGHUP):
            signal.signal(sig, interrupted)
        activate(argv[2], spec, files, argv[1] in ("--resume-337", "--after-issuer-337"),
                 argv[1] == "--after-issuer-337")


if __name__ == "__main__":
    try:
        main(sys.argv)
    except Exception as exc:
        # Keep host details and subprocess output out of the public record.
        import traceback
        line = traceback.extract_tb(exc.__traceback__)[-1].lineno
        reason = str(exc)[:100] if isinstance(exc, Stop) else type(exc).__name__
        announce("GIS_STOP line="+str(line)+" "+reason)
        raise SystemExit(1)
