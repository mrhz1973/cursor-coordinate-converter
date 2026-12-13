"""One GIS delivery service only. The caller supplies verified candidate bytes.
Use preflight as the ordinary deployment account. No shell or privilege changes.
"""
import contextlib
import hashlib
import http.client
import json
import os
from pathlib import Path
import shutil
import signal
import socket
import ssl
import stat
import subprocess
import sys
import tempfile
import time
import zlib

SERVICE = "goi-gis-https443-proxy.service"
OTHERS = ("goi-gis-app.service", "nginx.service")
TARGET = Path("/opt/goi-gis-https443/gis_same_origin_proxy.py")
ARCHIVE = Path("/var/backups")
OLD = "ae32a22ac5b66fc4771e3d19d5fe7f89b34ce6ccfec0e1c02dc792a4165dc06d"
NEW = "e1fe1de07af53890322d7326f639d9920b16a0da01979e9dd635d484ea8358ed"
HTML = "40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960"
HOST = "ionos-n8n-new.tailc01234.ts.net"
UNIT = "/etc/systemd/system/" + SERVICE
PIN = {
    UNIT: "dcd667915070e02b61a8a0d88b90af4daf88b81c715f562aed6e0d068574b012",
    "/etc/nginx/snippets/goi-gis-https443.common.conf":
        "35702da28f71a7ab59574784af6ed1dc430e60d80c26e4bd8f31f31284f0f5c5",
    "/etc/nginx/snippets/goi-gis-https443.locations.conf":
        "f01bba43f03d3b90aa35da4f70cd60d9ef7b1e75b8b4084796197abf938e9ab6",
}
SYS = "/usr/bin/systemctl"


def require(ok, label):
    if not ok:
        raise RuntimeError(label)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def read_file(path, expected, mode=0o644, uid=0):
    meta = path.lstat()
    require(stat.S_ISREG(meta.st_mode) and meta.st_nlink == 1 and
            (meta.st_uid, meta.st_gid) == (uid, 0 if uid == 0 else os.getegid()) and
            stat.S_IMODE(meta.st_mode) == mode and meta.st_size < 131072, "file identity")
    data = path.read_bytes()
    require(digest(data) == expected, "file digest")
    return data


def safe_dir(path):
    for entry in (path, *path.parents):
        meta = entry.lstat()
        require(stat.S_ISDIR(meta.st_mode) and meta.st_uid == 0
                and not (meta.st_mode & 0o022), "unsafe directory")


def sync_dir(path):
    fd = os.open(path, os.O_RDONLY | os.O_DIRECTORY)
    try:
        os.fsync(fd)
    finally:
        os.close(fd)


def create(path, data, mode):
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
    with os.fdopen(fd, "wb") as out:
        out.write(data)
        out.flush()
        os.fchmod(fd, mode)
        os.fsync(fd)
    sync_dir(path.parent)


def swap(path, old, new, data, uid=0):
    require((old, new) in ((OLD, NEW), (NEW, OLD)) and digest(data) == new, "bad change")
    with tempfile.TemporaryDirectory(dir=path.parent, prefix=".gis-page-") as scratch:
        stage = Path(scratch) / path.name
        create(stage, data, 0o644)
        read_file(stage, new, uid=uid)
        read_file(path, old, uid=uid)
        os.replace(stage, path)
        sync_dir(path.parent)
        read_file(path, new, uid=uid)


def run(args, timeout=12):
    return subprocess.check_output(args, timeout=timeout, stderr=subprocess.DEVNULL,
                                   text=True, env={"PATH": "/usr/bin:/bin", "LC_ALL": "C"})


def state(name):
    keys = ["ActiveState", "SubState", "MainPID", "NRestarts"]
    if name == SERVICE:
        keys.extend(["FragmentPath", "DropInPaths", "NeedDaemonReload", "PartOf",
                     "BoundBy", "ConsistsOf", "PropagatesStopTo", "RequiredBy",
                     "RequisiteOf", "TriggeredBy", "User"])
    values = dict(line.split("=", 1) for line in run([SYS, "show", name, "-p", ",".join(keys)]).splitlines())
    require(values["ActiveState"] == "active" and values["SubState"] == "running"
            and int(values["MainPID"]) > 1, "service not running")
    if name == SERVICE:
        require(values["FragmentPath"] == UNIT and values["NeedDaemonReload"] == "no"
                and values["User"] == "goi-gis-https443-proxy", "unexpected service")
        for k in keys[4:]:
            if k not in ("FragmentPath", "NeedDaemonReload", "User"):
                require(values[k] == "", "dependent unit or override")
    return int(values["MainPID"]), int(values["NRestarts"])


def capacity():
    available = int(Path("/proc/meminfo").read_text().split("MemAvailable:", 1)[1].split()[0])
    require(available > 512 * 1024, "memory")
    for path in (TARGET.parent, ARCHIVE):
        require(shutil.disk_usage(path).free > 16 * 1024 * 1024, "space")


def stable(pinned):
    for name, expected in PIN.items():
        read_file(Path(name), expected)
    require([state(name) for name in OTHERS] == pinned, "unrelated service changed")


def https(route):
    require(socket.gethostbyname(HOST) == "100.99.54.93", "host mismatch")
    conn = http.client.HTTPSConnection(HOST, timeout=10, context=ssl.create_default_context())
    try:
        conn.request("GET", route, headers={"Accept-Encoding": "gzip", "Connection": "close"})
        with conn.getresponse() as response:
            require(response.status == 200, "HTTPS status")
            data = response.read(13000001)
            require(len(data) <= 13000000, "oversize")
            if response.getheader("Content-Encoding") == "gzip":
                dec = zlib.decompressobj(31)
                data = dec.decompress(data, 13000001)
                require(dec.eof and not dec.unused_data and len(data) <= 13000000, "incomplete gzip")
            if route == "/gis":
                require(response.getheader("Cache-Control") == "no-store"
                        and response.getheader("Content-Type").split(";")[0] == "text/html"
                        and digest(data) == HTML, "page changed")
            else:
                require(response.getheader("Content-Type").startswith("application/json")
                        and isinstance(json.loads(data), dict), "routing status")
    finally:
        conn.close()


def smoke():
    https("/gis")
    https("/_routing/gh/info")


def proof_slow():
    # Read the one local static document through the exact service. No route data.
    begin = time.monotonic()
    with socket.socket() as reader:
        reader.setsockopt(socket.SOL_SOCKET, socket.SO_RCVBUF, 32768)
        reader.settimeout(7)
        reader.connect(("127.0.0.1", 18080))
        reader.sendall(("GET /coordinate_converter%20Claude.html HTTP/1.1\r\nHost: "
                        + HOST + "\r\nConnection: close\r\n\r\n").encode("ascii"))
        with http.client.HTTPResponse(reader) as page:
            page.begin()
            require(page.status == 200 and page.length == 11557899, "local status")
            count, stream = 0, hashlib.sha256()
            while count < 11557899:
                block = page.read1(32768)
                require(block and time.monotonic() - begin < 25, "local stream interrupted")
                stream.update(block)
                count += len(block)
                time.sleep(max(0, begin + count / (1024 * 1024) - time.monotonic()))
            require(stream.hexdigest() == HTML, "local digest")
    return round(time.monotonic() - begin, 2)


def restart():
    run([SYS, "restart", SERVICE], timeout=45)
    for attempt in range(15):
        try:
            process = state(SERVICE)
            https("/gis")
            return process
        except (OSError, http.client.HTTPException, RuntimeError, subprocess.SubprocessError):
            if attempt == 14:
                raise
            time.sleep(.4)


def check(candidate):
    require(sys.platform == "linux" and digest(candidate) == NEW, "candidate")
    compile(candidate, TARGET.name, "exec")
    safe_dir(TARGET.parent)
    safe_dir(ARCHIVE)
    require(not os.listxattr(TARGET), "unexpected metadata")
    capacity()
    original = read_file(TARGET, OLD)
    others = [state(name) for name in OTHERS]
    stable(others)
    old_process = state(SERVICE)
    smoke()
    return original, old_process, others


def change(candidate, original, old_process, others, backup):
    try:
        swap(TARGET, OLD, NEW, candidate)
        current = restart()
        require(current[0] != old_process[0], "unchanged process")
        duration = proof_slow()
        smoke()
        stable(others)
        require(state(SERVICE) == current, "unexpected restart")
        read_file(TARGET, NEW)
        return {"status": "APPLIED", "proxy": NEW, "unchanged_services": True,
                "page": HTML, "slow_seconds": duration, "backup": str(backup)}
    except BaseException as error:
        # No overwrite on drift. Restore from the checked independent backup.
        try:
            if digest(TARGET.read_bytes()) == OLD:
                read_file(TARGET, OLD)
                return {"status": "NOT_CHANGED", "reason": type(error).__name__}
            restored = read_file(backup, OLD, 0o600)
            require(restored == original, "backup changed")
            swap(TARGET, NEW, OLD, restored)
            restart()
            smoke()
            stable(others)
            read_file(TARGET, OLD)
            return {"status": "ROLLED_BACK", "proxy": OLD, "reason": type(error).__name__}
        except BaseException as failure:
            return {"status": "CHECK_REQUIRED", "reason": type(failure).__name__, "backup": str(backup)}


def main(mode, candidate):
    require(mode in ("preflight", "activate"), "mode")
    os.umask(0o077)
    original, process, others = check(candidate)
    if mode == "preflight":
        return {"status": "PREFLIGHT_OK", "baseline": OLD, "candidate": NEW, "page": HTML}
    require(os.geteuid() == 0, "administrative session required")
    import fcntl
    with contextlib.ExitStack() as stack:
        lock = os.open(TARGET.parent, os.O_DIRECTORY | os.O_RDONLY)
        stack.callback(os.close, lock)
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        stable(others)
        require(state(SERVICE) == process, "proxy drift")
        require(not run(["/usr/bin/ss", "-Hnt", "state", "established",
                         "( sport = :18080 )"]).strip(), "busy")
        # Defer terminal signals until the transaction has a confirmed outcome.
        signal.pthread_sigmask(signal.SIG_BLOCK, {signal.SIGHUP, signal.SIGINT, signal.SIGTERM})
        dest = Path(tempfile.mkdtemp(dir=ARCHIVE, prefix="tmar-gis-page-"))
        backup = dest / TARGET.name
        create(backup, read_file(TARGET, OLD), 0o600)
        sync_dir(ARCHIVE)
        require(read_file(backup, OLD, 0o600) == original, "backup readback")
        return change(candidate, original, process, others, backup)


if __name__ == "__main__":
    # Standard input contains exactly the reviewed 45,595-byte file.
    try:
        outcome = main(sys.argv[1], sys.stdin.buffer.read(45596))
    except Exception as error:
        label = str(error) if isinstance(error, RuntimeError) else type(error).__name__
        outcome = {"status": "STOP", "reason": label}
    print(json.dumps(outcome), flush=True)
    sys.exit(0 if outcome["status"] in ("APPLIED", "PREFLIGHT_OK") else 1)
