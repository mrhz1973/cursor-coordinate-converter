"""One-shot, GIS-only Nginx change. No publisher, DNS or account changes."""
import contextlib
import fcntl
import json
import os
from pathlib import Path
import stat
import signal
import subprocess
import sys
import tempfile
import time

from preflight_assets import (
    ADDITION, AFTER, ASSETS, ASSETS_SHA256, BEFORE, MARKER, TARGET,
    digest, inspect, read_pinned, require,
)

SYSTEMCTL = "/usr/bin/systemctl"
NGINX = "/usr/sbin/nginx"
HOST = "ionos-n8n-new.tailc01234.ts.net"
ADDRESS = "100.99.54.93"
SERVICES = ("nginx.service", "goi-gis-app.service", "goi-gis-https443-proxy.service")
CONTENT = {
    "/gis": ("text/html", 11557899, "40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960"),
    "/assets/coverage-tiles.svg": ("image/svg+xml", 1276, "881f1a0a5b5190428b68dced4869af5af6c2933f300afa3481632a287c2e935e"),
    "/assets/measure-distance.svg": ("image/svg+xml", 827, "c16fe0ec3dfa190f276bb91e1b35743eda963d569f1ffd887e1cd17c471edd47"),
    "/assets/measure-polygon.png": ("image/png", 57884, "0023737969b9bd853684f90ef0398ae60cd1cc42ef0af0cd2c25d4ec02cc8675"),
    "/assets/waypoint-map.png": ("image/png", 57892, "cb894d71d47392fdfde43177d45994e648fae4555ca3b7b09749bab074021b8d"),
    "/data/carto/igm/NOTICE.md": ("text/plain", 1246, "5c9842ebd7d64fd88d19a7d54b2d780ffb3f86da53a474a224361b40ec9994f7"),
}
INFO = "/_routing/gh/info"
INTERRUPTS = (signal.SIGINT, signal.SIGTERM, signal.SIGHUP)


def run(args, timeout=30):
    result = subprocess.run(args, timeout=timeout, check=True, stdin=subprocess.DEVNULL,
                            stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                            env={"PATH": "/usr/sbin:/usr/bin", "LC_ALL": "C"})
    return result.stdout


def services():
    states = []
    for name in SERVICES:
        args = [SYSTEMCTL, "show", name, "-p", "ActiveState,SubState,MainPID"]
        values = dict(line.split("=", 1) for line in run(args, 8).decode().splitlines())
        require(values["ActiveState"] == "active" and values["SubState"] == "running"
                and int(values["MainPID"]) > 1, "service not running: " + name)
        states.append(values["MainPID"])
    return states


def smoke(corrected):
    for route in (*CONTENT, INFO):
        command = ["/usr/bin/curl", "--disable", "--noproxy", "*", "--silent", "--show-error",
                   "--compressed", "--connect-timeout", "5", "--max-time", "30",
                   "--max-filesize", "13000000", "--resolve", f"{HOST}:443:{ADDRESS}",
                   "--write-out", "\n%{response_code}|%{ssl_verify_result}|%{content_type}",
                   f"https://{HOST}{route}"]
        content, _, meta = run(command, 32).rpartition(b"\n")
        status, verified, mime = meta.decode("ascii").split("|", 2)
        expected = "200" if corrected or route in ("/gis", INFO) else "404"
        require(verified == "0" and status == expected, "HTTPS status: " + route)
        if expected != "200":
            continue
        mime = mime.split(";", 1)[0]
        if route == INFO:
            require(mime == "application/json" and isinstance(json.loads(content), dict), "routing check")
        else:
            require((mime, len(content), digest(content)) == CONTENT[route], "response mismatch: " + route)


def wait_smoke(corrected):
    for attempt in range(3):
        try:
            smoke(corrected)
            return
        except (OSError, subprocess.SubprocessError, ValueError):
            if attempt == 2:
                raise
            time.sleep(1)


def report(*parts):
    try:
        print(*parts, flush=True)
    except BrokenPipeError:
        pass


def sync(directory):
    fd = os.open(directory, os.O_RDONLY | os.O_DIRECTORY)
    try:
        os.fsync(fd)
    finally:
        os.close(fd)


def file_new(path, data, mode):
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
    with os.fdopen(fd, "wb") as handle:
        os.fchmod(handle.fileno(), mode)
        handle.write(data)
        handle.flush()
        os.fsync(handle.fileno())
    sync(path.parent)


def replace(path, data, expected, mode):
    with tempfile.TemporaryDirectory(prefix=".gis-assets-", dir=path.parent) as directory:
        staged = Path(directory) / path.name
        file_new(staged, data, mode)
        read_pinned(path, expected)
        os.replace(staged, path)
        sync(path.parent)


def root_dir(path):
    for parent in (path, *path.parents):
        meta = parent.lstat()
        require(stat.S_ISDIR(meta.st_mode) and meta.st_uid == 0 and not meta.st_mode & 0o022,
                "unexpected directory ownership: " + str(parent))


def activate(fragment):
    require(sys.platform == "linux" and os.geteuid() == os.getegid() == 0, "administrator required")
    require(digest(fragment) == ASSETS_SHA256, "unexpected assets fragment")
    backup_parent = Path("/var/backups")
    for directory in (TARGET.parent, ASSETS.parent, backup_parent):
        root_dir(directory)
    lock = os.open(TARGET.parent, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    with contextlib.ExitStack() as stack:
        stack.callback(os.close, lock)
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        inspect()
        base = read_pinned(TARGET, BEFORE)
        meta = TARGET.lstat()
        mode = stat.S_IMODE(meta.st_mode)
        require((meta.st_uid, meta.st_gid, meta.st_nlink, mode) == (0, 0, 1, 0o644)
                and not os.listxattr(TARGET), "unreviewed gateway metadata")
        new = base.replace(MARKER, MARKER + ADDITION, 1)
        before_services = services()
        run([NGINX, "-t"])
        smoke(False)
        backup = Path(tempfile.mkdtemp(prefix="tmar-gis-assets-", dir=backup_parent)) / TARGET.name
        sync(backup_parent)
        file_new(backup, base, 0o600)
        read_pinned(backup, BEFORE)
        print("GIS_GATEWAY_BACKUP", backup, flush=True)
        inspect()
        installed_asset = None
        reload_attempted = False
        try:
            with tempfile.TemporaryDirectory(prefix=".gis-assets-", dir=ASSETS.parent) as directory:
                stage = Path(directory) / ASSETS.name
                file_new(stage, fragment, 0o644)
                read_pinned(stage, ASSETS_SHA256)
                identity = stage.lstat()
                old_mask = signal.pthread_sigmask(signal.SIG_BLOCK, INTERRUPTS)
                try:
                    os.link(stage, ASSETS, follow_symlinks=False)
                    installed_asset = (identity.st_dev, identity.st_ino)
                    sync(ASSETS.parent)
                finally:
                    signal.pthread_sigmask(signal.SIG_SETMASK, old_mask)
            read_pinned(ASSETS, ASSETS_SHA256)
            replace(TARGET, new, BEFORE, mode)
            read_pinned(TARGET, AFTER)
            run([NGINX, "-t"])
            reload_attempted = True
            run([SYSTEMCTL, "reload", "nginx.service"])
            wait_smoke(True)
            require(services() == before_services, "unexpected service process change")
        except BaseException as error:
            for sig in INTERRUPTS:
                signal.signal(sig, signal.SIG_IGN)
            report("GIS_GATEWAY_APPLY_FAILED", str(error))
            try:
                saved = read_pinned(backup, BEFORE)
                current = digest(TARGET.read_bytes())
                require(current in (BEFORE, AFTER), "gateway drift during rollback")
                if current == AFTER:
                    replace(TARGET, saved, AFTER, mode)
                if installed_asset is not None:
                    asset = ASSETS.lstat()
                    require((asset.st_dev, asset.st_ino) == installed_asset, "asset drift during rollback")
                    read_pinned(ASSETS, ASSETS_SHA256)
                    ASSETS.unlink()
                    sync(ASSETS.parent)
                run([NGINX, "-t"])
                if reload_attempted:
                    run([SYSTEMCTL, "reload", "nginx.service"])
                wait_smoke(False)
                inspect()
                require(services() == before_services, "unexpected process change after recovery")
            except BaseException as recovery_error:
                report("GIS_GATEWAY_ROLLBACK_CHECK_REQUIRED", str(recovery_error))
                return 2
            report("GIS_GATEWAY_ROLLED_BACK")
            return 1
        report("GIS_GATEWAY_APPLIED_337")
        return 0


class SignalStop(RuntimeError):
    pass


def stop_signal(signum, _frame):
    raise SignalStop("signal " + str(signum))


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("requires the reviewed assets.conf file")
    for sig in INTERRUPTS:
        signal.signal(sig, stop_signal)
    try:
        raise SystemExit(activate(read_pinned(Path(sys.argv[1]), ASSETS_SHA256)))
    except (OSError, RuntimeError, ValueError, subprocess.SubprocessError) as error:
        raise SystemExit("GIS_GATEWAY_STOP " + str(error)) from None
