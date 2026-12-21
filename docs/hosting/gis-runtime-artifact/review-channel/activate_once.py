"""One-time additive activation for the approved GIS review channel.

Send this verified installer through the operator's existing admin session.
The operator fixes the document SHA-256 in the command, independently of stdin.
No existing file can be replaced. There are no release credentials here.
"""
import hashlib
import json
import os
from pathlib import Path
import pwd
import signal
import socket
import stat
import subprocess
import sys
import time


def check(ok, tag):
    if not ok:
        raise ValueError(tag)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def text(obj):
    return (json.dumps(obj, sort_keys=True, separators=(",", ":")) + "\n").encode("ascii")


def regular(path, owner, pin):
    check(path.resolve(strict=True) == path, "path")
    with os.fdopen(os.open(path, os.O_NOFOLLOW | os.O_RDONLY | os.O_NONBLOCK), "rb") as f:
        st = os.fstat(f.fileno())
        check(stat.S_ISREG(st.st_mode) and st.st_uid == owner and st.st_nlink == 1 and
              not st.st_mode & 0o022 and 0 < st.st_size <= 150000, "file")
        data = f.read(150001)
        check(digest(data) == pin and os.fstat(f.fileno()).st_ctime_ns == st.st_ctime_ns, "digest")
    return data


def directory(path):
    st = path.lstat()
    check(path.resolve(strict=True) == path and stat.S_ISDIR(st.st_mode) and
          st.st_uid == st.st_gid == 0 and not st.st_mode & 0o022, "directory")


def system(*command, required=True):
    result = subprocess.run(["/usr/bin/systemctl", *command], stdin=subprocess.DEVNULL,
                            stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=35,
                            env={"PATH": "/usr/bin:/bin", "LC_ALL": "C"})
    check(not required or not result.returncode, "systemd")
    return result.stdout.strip()


def probe(sock, message):
    with socket.socket(socket.AF_UNIX) as s:
        s.settimeout(22)
        s.connect(str(sock))
        s.sendall(message)
        s.shutdown(socket.SHUT_WR)
        return s.makefile("rb").read(160)


def inventory(folder):
    entries = {}
    for path in folder.iterdir():
        s = path.lstat()
        check(stat.S_ISREG(s.st_mode) and s.st_uid == 0 and s.st_nlink == 1 and
              not s.st_mode & 0o022 and s.st_size <= 32768, "old review")
        entries[path.name] = digest(path.read_bytes())
    return entries


def wait_idle():
    for _ in range(50):
        running = system("list-units", "--no-legend", "--no-pager", "--plain",
                         "--state=active,activating,deactivating,reloading", "tmar-gis-review@*.service")
        if not running:
            return
        time.sleep(0.5)
    raise ValueError("active reviews")


def sync_dirs(*folders):
    for parent in folders:
        fd = os.open(parent, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
        try:
            os.fsync(fd)
        finally:
            os.close(fd)


def activate():
    check(sys.flags.isolated and sys.flags.no_site and os.geteuid() == os.getegid() == 0 and
          len(sys.argv) == 2, "context")
    os.umask(0o077)
    envelope = json.loads(sys.stdin.buffer.read(64001))
    package, test = envelope["package"], envelope["test"]
    check(digest(text(package)) == sys.argv[1], "package")
    files = package["files"]
    expect = package["review"]
    check(test["proof"]["operation"] == "check" and test["proof"]["station"] == "windows"
          and digest(text(test["proof"]["review"])) == expect and len(text(test)) < 32768, "probe")
    check(time.time() - 200 < test["proof"]["issued_at"] <= time.time(), "clock")
    app = Path("/opt/tmar-gis-review")
    units = Path("/etc/systemd/system")
    unit = "tmar-gis-review.socket"
    service = "tmar-gis-review@.service"
    wants = units / "sockets.target.wants"
    link = wants / unit
    sock = Path("/run/tmar-gis-review.sock")
    backup = Path("/var/backups/tmar-gis-review-v1")
    folder = Path("/var/lib/tmar-gis-web-reviews")
    protected = Path("/opt/tmar-gis-web-signer")
    state = Path("/var/lib/tmar-gis-web-signer")
    for parent in (Path("/opt"), protected, Path("/etc"), units.parent, units, wants,
                   sock.parent, Path("/var"), folder.parent, folder, backup.parent):
        directory(parent)
    check(stat.S_IMODE(folder.stat().st_mode) == 0o755 and state.stat().st_uid == 994
          and pwd.getpwnam("tmar-gis-deploy").pw_uid == 1002, "roles")
    pins = {"service_policy.py": "7e9b0f88234c7866978fc95ec047f2b5868cbd32ba3f86e73112f460611cfcf4",
            "qualified.json": "618bc2e9351e3d1c732ea75208a8166e2f90c03053a3a9b4a12905bb1a41f94e"}
    targets = {"allowed": app / "allowed", "register.py": app / "register.py",
               unit: units / unit, service: units / service}
    check(set(files) == set(targets), "manifest")
    destinations = (app, *targets.values(), sock, link, backup)
    check(not any(os.path.lexists(p) for p in destinations), "exists")
    for name in (unit, service.replace("@.", "@probe.")):
        check(system("show", "--property=LoadState", "--value", name, required=False) == "not-found",
              "unit exists")

    def unchanged():
        for name, pin in pins.items():
            regular(protected / name, 0, pin)
        main = Path("/var/lib/tmar-gis-artifact/source/.git/refs/heads/main")
        regular(main, 982, digest((package["main"] + "\n").encode("ascii")))
        raw = regular(state / ("observed-" + package["previous"] + ".json"), 994, package["observed"])
        check(json.loads(raw)["secure"] is True and
              json.loads(raw)["baseline"] == test["proof"]["review"]["baseline"], "349")
        tid = package["target"] + ".json"
        check(not any(os.path.lexists(p) for p in
                      (folder / tid, state / ("observed-" + tid), state / ("decision-" + tid))), "duplicate")
        for name in ("tmar-gis-web-signer.timer", "tmar-gis-artifact-issuer.timer",
                     "tmar-gis-artifact-publisher.socket"):
            check(system("is-active", name) == "active", "existing units")

    unchanged()
    prior = inventory(folder)
    manifest = dict(reviews=prior, installed={k: digest(v.encode()) for k, v in files.items()}, before="absent",
                    protected=pins, observed=package["observed"], package=sys.argv[1], main=package["main"])
    backup.mkdir(mode=0o700)
    record = backup / "before.json"
    with record.open("xb") as out:
        out.write(text(manifest))
        out.flush()
        os.fsync(out.fileno())
    regular(record, 0, digest(text(manifest)))
    sync_dirs(backup, backup.parent)
    created = []
    made_dir = linked = reloaded = started = False

    def create(path, expected, mode):
        with path.open("xb") as f:
            created.append((path, os.fstat(f.fileno()).st_ino, digest(expected)))
            f.write(expected)
            f.flush()
            os.fchmod(f.fileno(), mode)
            os.fsync(f.fileno())
        regular(path, 0, digest(expected))

    # Finish or reconcile the bounded transaction even after a disconnect.
    for sig in (signal.SIGHUP, signal.SIGINT, signal.SIGTERM):
        signal.signal(sig, signal.SIG_IGN)
    try:
        app.mkdir(mode=0o755)
        made_dir = True
        app.chmod(0o755)
        for name, path in targets.items():
            create(path, files[name].encode(), 0o444 if path.parent == app else 0o644)
        sync_dirs(app, units, app.parent)
        reloaded = True
        system("daemon-reload")
        started = True
        system("start", unit)
        check(system("is-active", unit) == "active", "status")
        s = sock.lstat()
        check(stat.S_ISSOCK(s.st_mode) and s.st_uid == 1002 and stat.S_IMODE(s.st_mode) == 0o600, "socket")
        check(probe(sock, b"{}\n") == b"GIS_REVIEW_REFUSED\n", "negative probe")
        check(probe(sock, text(test)) == ("GIS_REVIEW_CHECKED " + expect + "\n").encode(), "positive probe")
        wait_idle()
        unchanged()
        check(inventory(folder) == prior, "previous reviews")
        for name, path in targets.items():
            regular(path, 0, manifest["installed"][name])
        os.symlink(str(units / unit), link)
        linked = True
        sync_dirs(wants)
        system("daemon-reload")
        check(os.readlink(link) == str(units / unit) and system("is-active", unit) == "active"
              and system("is-enabled", unit) == "enabled", "enable")
        create(app / "active", b"TMAR_GIS_REVIEW_V1\n", 0o444)
        sync_dirs(app)
    except BaseException:
        if started:
            system("stop", unit, required=False)
            check(system("is-active", unit, required=False) in ("inactive", "failed"), "stop")
        if linked:
            check(os.readlink(link) == str(units / unit), "link")
            link.unlink()
        if started:
            wait_idle()
        check(inventory(folder) == prior, "review changes")
        for path, inode, pin in reversed(created):
            st = path.lstat()
            check(stat.S_ISREG(st.st_mode) and st.st_ino == inode and st.st_uid == 0 and st.st_nlink == 1,
                  "rollback")
            regular(path, 0, pin)
            path.unlink()
        if made_dir:
            app.rmdir()
        if reloaded:
            system("daemon-reload")
        sync_dirs(wants, units, app.parent)
        unchanged()
        check(not any(os.path.lexists(p) for p in destinations[:-1]), "rollback check")
        print("GIS_REVIEW_ROLLED_BACK", flush=True)
        raise
    print("GIS_REVIEW_ENABLED", sys.argv[1], flush=True)


if __name__ == "__main__":
    try:
        activate()
    except Exception as exc:
        print("GIS_REVIEW_STOP", type(exc).__name__,
              str(exc) if type(exc) == ValueError and len(str(exc)) < 32 else "", flush=True)
        sys.exit(1)
