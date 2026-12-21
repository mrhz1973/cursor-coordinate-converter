"""One GIS review per local socket connection. No Git, network or release key."""
import base64
import hashlib
import json
import os
from pathlib import Path
import re
import stat
import subprocess
import sys
import tempfile
import time


NS = "tmar-gis-review-v1"
REPOSITORY = "mrhz1973/cursor-coordinate-converter"
RECEIPT = "642e72eab0f35e7b89014817e27d71f07362066e"
SCOPE = "GPT_SUBSTITUTE_PASS_SCOPED"
LIMIT = 32768


def require(ok):
    if not ok:
        raise ValueError("refused")


def canonical(value):
    return (json.dumps(value, sort_keys=True, separators=(",", ":"), allow_nan=False) + "\n").encode("ascii")


def digest(data):
    return hashlib.sha256(data).hexdigest()


def parse(data):
    require(type(data) is bytes and 0 < len(data) <= LIMIT)
    try:
        value = json.loads(data)
        require(type(value) is dict and canonical(value) == data)
        return value
    except (RecursionError, UnicodeError, TypeError) as error:
        raise ValueError("invalid") from error


def oid(value, length=64):
    require(type(value) is str and len(value) == length and re.fullmatch("[a-f0-9]+", value)
            and value != "0" * length)


def directory(path, uid):
    s = path.lstat()
    require(stat.S_ISDIR(s.st_mode) and path.resolve(strict=True) == path
            and s.st_uid == uid and (uid != 0 or s.st_gid == 0) and not s.st_mode & 0o022)


def read(path, uid, limit=8192):
    directory(path.parent, uid)
    with os.fdopen(os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK), "rb") as f:
        st = os.fstat(f.fileno())
        require(stat.S_ISREG(st.st_mode) and st.st_uid == uid and (uid != 0 or st.st_gid == 0)
                and st.st_nlink == 1 and not st.st_mode & 0o022 and 0 < st.st_size <= limit)
        data = f.read(limit + 1)
        require(len(data) == st.st_size and os.fstat(f.fileno()).st_ctime_ns == st.st_ctime_ns)
        return data


def authenticate(proof, signature, allowed):
    station = proof.get("station")
    require(station in ("mac", "windows"))
    require(type(signature) is str and 0 < len(signature) < 2048)
    sig = base64.b64decode(signature, validate=True)
    require(base64.b64encode(sig).decode("ascii") == signature)
    require(sig.startswith(b"-----BEGIN SSH SIGNATURE-----\n") and
            sig.endswith(b"-----END SSH SIGNATURE-----\n") and sig.count(b"BEGIN") == 1)
    # Verify the exact bytes against a protected, station-specific allowlist snapshot.
    with tempfile.TemporaryDirectory(prefix="gis-proof-") as tmp:
        signers = Path(tmp) / "allowed"
        detached = Path(tmp) / "review.sig"
        signers.write_bytes(allowed)
        detached.write_bytes(sig)
        result = subprocess.run(
            ["/usr/bin/ssh-keygen", "-Y", "verify", "-f", str(signers),
             "-I", "gis-review-" + station, "-n", NS, "-s", str(detached)],
            input=canonical(proof), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
            timeout=5, env={"PATH": "/usr/bin:/bin", "LC_ALL": "C"})
        require(result.returncode == 0)


def identity(value):
    require(type(value) is dict and set(value) ==
            {"build", "sha256", "git_blob_oid", "size_bytes", "block_id", "source_commit"})
    oid(value["sha256"])
    oid(value["git_blob_oid"], 40)
    oid(value["source_commit"], 40)
    require(type(value["size_bytes"]) is int and 0 < value["size_bytes"] <= 32 * 1024 * 1024
            and type(value["build"]) is int and 349 <= value["build"] < 1000000
            and type(value["block_id"]) is str and re.fullmatch(r"GIS-[A-Z0-9-]{1,88}", value["block_id"]))


def validate(proof, root, signer_uid, now):
    require(set(proof) == {"schema", "station", "repository", "ref", "operation",
                           "issued_at", "intent", "review", "desktop"})
    require(proof["schema"] == "TMAR_GIS_REVIEW_PROOF_V1" and proof["repository"] == REPOSITORY
            and proof["ref"] == "refs/heads/main" and proof["operation"] in ("check", "register"))
    req, rec = proof["intent"], proof["review"]
    require(type(req) is dict and set(req) == {"schema", "target", "baseline", "nonce", "source",
                                             "review", "evidence", "receipt", "requested_at", "valid_until"})
    a, b = req["baseline"], req["target"]
    identity(a)
    identity(b)
    require(req["schema"] == "TMAR_GIS_WEB_INTENT_V1" and req["review"] == SCOPE
            and req["source"] == b["source_commit"] and req["receipt"] == RECEIPT
            and b["build"] == a["build"] + 1 and a["sha256"] != b["sha256"]
            and a["git_blob_oid"] != b["git_blob_oid"] and a["source_commit"] != b["source_commit"])
    oid(req["nonce"], 32)
    oid(req["evidence"], 40)
    require(type(rec) is dict and type(rec.get("files")) is dict and len(rec["files"]) == 2)
    oid(rec.get("head"), 40)
    require(len({rec["head"], req["source"], req["evidence"]}) == 3)
    expected = dict(schema="TMAR_GIS_INDEPENDENT_REVIEW_V1", head=rec["head"], baseline=a, target=b,
                    qa="PASS_SCOPED", review=SCOPE, rollback="PASS", evidence=req["evidence"],
                    files=rec["files"], nonce=req["nonce"], expires=req["valid_until"])
    require(canonical(rec) == canonical(expected))
    state = root / "var/lib/tmar-gis-web-signer"
    observation = read(state / ("observed-" + a["sha256"] + ".json"), signer_uid, 4096)
    seen = parse(observation)
    oid(seen.get("main"), 40)
    oid(seen.get("decision"))
    require(canonical(dict(version=1, secure=True, main=seen["main"], observed=seen.get("observed"),
                           decision=seen["decision"], baseline=a)) == observation)
    times = (seen.get("observed"), req["requested_at"], proof["issued_at"], req["valid_until"])
    require(all(type(t) is int for t in times))
    start, end = req["requested_at"], req["valid_until"]
    require(0 < times[0] <= start <= times[2] <= now and now - times[2] <= 300
            and now + 1800 < end <= start + 86400)
    auto = dict(schema="TMAR_GIS_DESKTOP_CHECK_V1", live_sha256=digest(observation),
                observed_main=seen["main"], base=a["sha256"], target=b["sha256"],
                source=req["source"], desktop="PASS", review=SCOPE, live_assets=5, routing="PASS",
                transfer="PASS", rollback="PASS", synthetic_only=True)
    require(canonical(auto) == canonical(proof["desktop"]))
    prefix = "docs/orchestrator/evidence/"
    automatic = prefix + "gis-web-automatic/" + str(b["build"]) + ".json"
    require(rec["files"].get(automatic) == digest(canonical(auto)))
    report, = [path for path in rec["files"] if path != automatic]
    require(re.fullmatch(prefix + r"[0-9]{4}-[0-9]{2}-[0-9]{2}-gis-[a-z0-9-]{1,95}-"
                         + str(b["build"]) + r"/REPORT\.md", report))
    oid(rec["files"][report])
    for kind in ("decision", "observed"):
        require(not os.path.lexists(state / (kind + "-" + b["sha256"] + ".json")))
    return b["sha256"], canonical(rec)


def handle(packet_bytes, *, root, uid, signer_uid, now=None):
    packet = parse(packet_bytes)
    require(set(packet) == {"proof", "signature"} and type(packet["proof"]) is dict)
    proof = packet["proof"]
    trust = root / "opt/tmar-gis-review/allowed"
    allowed = read(trust, uid, 1024)
    authenticate(proof, packet["signature"], allowed)
    target, data = validate(proof, root, signer_uid, int(time.time()) if now is None else now)
    folder = root / "var/lib/tmar-gis-web-reviews"
    directory(folder, uid)
    path = folder / (target + ".json")
    require(not os.path.lexists(path))
    pin = digest(data)
    if proof["operation"] == "check":
        return ("GIS_REVIEW_CHECKED " + pin + "\n").encode("ascii")
    def active():
        if root == Path("/"):
            require(read(trust.parent / "active", uid, 64) == b"TMAR_GIS_REVIEW_V1\n")
    active()
    # Same directory and exclusive link. No caller-supplied output path or overwrite.
    temp = None
    try:
        with tempfile.NamedTemporaryFile(dir=folder, prefix=".review-", delete=False) as out:
            temp = Path(out.name)
            out.write(data)
            out.flush()
            os.fchmod(out.fileno(), 0o444)
            os.fsync(out.fileno())
        require(read(temp, uid) == data and read(trust, uid, 1024) == allowed)
        require(validate(proof, root, signer_uid, int(time.time()) if now is None else now) == (target, data))
        active()
        os.link(temp, path, follow_symlinks=False)
    finally:
        if temp is not None:
            temp.unlink()
    fd = os.open(folder, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    try:
        os.fsync(fd)
    finally:
        os.close(fd)
    require(read(path, uid) == data)
    return ("GIS_REVIEW_REGISTERED " + pin + "\n").encode("ascii")


if __name__ == "__main__":
    try:
        require(sys.flags.isolated and sys.flags.no_site and len(sys.argv) == 1 and os.geteuid() == 0)
        os.umask(0o077)
        for name in ("/opt", "/var", "/var/lib"):
            directory(Path(name), 0)
        reply = handle(sys.stdin.buffer.read(LIMIT + 1), root=Path("/"), uid=0, signer_uid=994)
    except Exception:
        reply = b"GIS_REVIEW_REFUSED\n"
    sys.stdout.buffer.write(reply)
