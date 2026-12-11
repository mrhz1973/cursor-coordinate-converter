#!/bin/bash
# TMAR GIS: phase 1 only, operator-admin static cutover.
# No publisher, sudoers changes, credentials, persistent users or gateway changes.
set -Eeuo pipefail
umask 077
SERVICE=goi-gis-app.service
APP=/opt/tmar-gis-static-phase1
LEGACY=/root/local-files/handoff-runtime/cursor-coordinate-converter
BASE_UNIT=/etc/systemd/system/goi-gis-app.service
DROP_DIR=/etc/systemd/system/goi-gis-app.service.d
DROP=$DROP_DIR/90-tmar-gis-static-phase1.conf
BASE_HEAD=02b5a7b80305057300b66047eaa940a59127281e
BASE_UNIT_SHA=f56734844270ee821360b52eb11526fe5652a1d9f5e6bd717c22e279fd2458d3
HELPER_SHA=0944d2e356a08862c22822d130f4679045fc199355a816812fcfb5f3180944cd
ROLE=tmar-gis-static-phase1
DROP_SHA=f53ebc94dc5b5cf5dfd8e2eab0fba3f4a506a63efd7df27fc0500bdd5b542ab0
die(){ printf 'STOP: %s\n' "$*" >&2; exit 1; }
[[ $# == 1 ]] || die "use install or rollback"
MODE="$1"
[[ "$MODE" == install || "$MODE" == rollback ]] || die "use install or rollback"
[[ $(uname -s) == Linux && $EUID == 0 && -d /run/systemd/system ]] || die "run only in the authorized Linux administrator session"
for cmd in systemctl systemd-analyze sha256sum stat install git ip ss ps awk sort cmp; do
  command -v "$cmd" >/dev/null || die "missing $cmd"
done
ip -o -4 addr show dev tailscale0 | awk '$4 ~ /^100[.]99[.]54[.]93\// {ok=1} END{exit !ok}' || die "expected GIS address absent"
file_ok(){
  local p="$1" expected="$2" got
  [[ -f "$p" && ! -L "$p" ]] || return 1
  got=$(sha256sum -- "$p" | awk '{print $1}') || return 1
  [[ "$got" == "$expected" ]]
}
verify_base(){
  file_ok "$BASE_UNIT" "$BASE_UNIT_SHA" &&
  file_ok /usr/local/sbin/tmar-gis-release "$HELPER_SHA" &&
  [[ $(git --no-optional-locks -C "$LEGACY" rev-parse HEAD) == "$BASE_HEAD" ]] &&
  [[ -z $(git --no-optional-locks -C "$LEGACY" status --porcelain) ]] &&
  file_ok "$LEGACY/coordinate_converter Claude.html" 40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960 &&
  file_ok "$LEGACY/assets/coverage-tiles.svg" 881f1a0a5b5190428b68dced4869af5af6c2933f300afa3481632a287c2e935e &&
  file_ok "$LEGACY/assets/measure-distance.svg" c16fe0ec3dfa190f276bb91e1b35743eda963d569f1ffd887e1cd17c471edd47 &&
  file_ok "$LEGACY/assets/measure-polygon.png" 0023737969b9bd853684f90ef0398ae60cd1cc42ef0af0cd2c25d4ec02cc8675 &&
  file_ok "$LEGACY/assets/waypoint-map.png" cb894d71d47392fdfde43177d45994e648fae4555ca3b7b09749bab074021b8d &&
  file_ok "$LEGACY/data/carto/igm/NOTICE.md" 5c9842ebd7d64fd88d19a7d54b2d780ffb3f86da53a474a224361b40ec9994f7
}
wait_service(){
  local wanted="$1" i pid uid wd dyn
  for i in {1..25}; do
    if systemctl is-active --quiet "$SERVICE"; then
      pid=$(systemctl show "$SERVICE" -p MainPID --value)
      wd=$(systemctl show "$SERVICE" -p WorkingDirectory --value)
      dyn=$(systemctl show "$SERVICE" -p DynamicUser --value)
      uid=$(ps -o euid= -p "$pid" 2>/dev/null | tr -d '[:space:]' || true)
      if [[ "$pid" =~ ^[1-9][0-9]*$ && "$uid" =~ ^[0-9]+$ ]] &&
         ss -H -ltnp 'sport = :8000' | awk -v pid="$pid" '$4=="100.99.54.93:8000" && index($0,"pid=" pid ","){ok=1} END{exit !ok}'; then
        if [[ "$wanted" == static && "$wd" == "$APP" && "$dyn" == yes && "$uid" != 0 ]]; then
          printf 'STATIC_READY PID=%s UID=%s\n' "$pid" "$uid"; return 0
        fi
        if [[ "$wanted" == legacy && "$wd" == "$LEGACY" && "$dyn" == no && "$uid" == 0 ]]; then
          printf 'LEGACY_READY PID=%s UID=%s\n' "$pid" "$uid"; return 0
        fi
      fi
    fi
    sleep 1
  done
  return 1
}
snapshot_services(){
  systemctl list-units --type=service --state=running --no-legend --plain --no-pager |
    awk '$1!="goi-gis-app.service"{print $1}' |
    while IFS= read -r unit; do
      systemctl show "$unit" -p Id -p ActiveState -p MainPID -p ActiveEnterTimestampMonotonic |
        paste -sd ';' -
    done | LC_ALL=C sort
}
snapshot_listeners(){
  ss -H -ltn | awk '{print $4}' | LC_ALL=C sort
}
drop_is_ours(){
  file_ok "$DROP" "$DROP_SHA" &&
  [[ -d "$DROP_DIR" && ! -L "$DROP_DIR" && $(stat -c '%u:%g:%a' "$DROP_DIR") == 0:0:755 ]] &&
  [[ $(ls -A -- "$DROP_DIR") == 90-tmar-gis-static-phase1.conf ]]
}
restore_legacy(){
  verify_base || return 1
  drop_is_ours || return 1
  rm -- "$DROP" && rmdir -- "$DROP_DIR" || return 1
  systemctl daemon-reload && systemctl restart "$SERVICE" && wait_service legacy
}
apply_static(){
  [[ ! -e "$DROP_DIR" && ! -L "$DROP_DIR" ]] || return 1
  mkdir -m 0755 -- "$DROP_DIR" || return 1
  install -m 0644 -- "$APP/90-tmar-gis-static-phase1.conf" "$DROP" || return 1
  file_ok "$DROP" "$DROP_SHA" || return 1
  systemd-analyze verify "$BASE_UNIT" || return 1
  systemctl daemon-reload && systemctl restart "$SERVICE" && wait_service static
}
verify_base || die "original unit/helper/checkout or baseline content differs"
if [[ "$MODE" == rollback ]]; then
  [[ -d "$APP/admin-backup" && ! -L "$APP/admin-backup" ]] || die "backup missing"
  file_ok "$APP/admin-backup/original.service" "$BASE_UNIT_SHA" || die "backup mismatch"
  restore_legacy || die "rollback not verified; administrator review required"
  printf 'PHASE1_ROLLBACK_SERVICE_READY; endpoint parity still required\n'
  exit 0
fi
[[ $(stat -c '%u:%g:%a' /opt) == 0:0:755 ]] || die "unexpected /opt metadata"
[[ ! -e "$APP" && ! -L "$APP" && ! -e "$DROP_DIR" && ! -L "$DROP_DIR" ]] || die "candidate path already exists"
[[ -z $(systemctl show "$SERVICE" -p DropInPaths --value) ]] || die "unexpected drop-in"
[[ $(systemctl show "$SERVICE" -p FragmentPath --value) == "$BASE_UNIT" ]] || die "unit identity differs"
if getent passwd "$ROLE" >/dev/null || getent group "$ROLE" >/dev/null; then die "dynamic identity collision"; fi
wait_service legacy || die "legacy service not ready"
# Operator must keep all GIS deploy operations frozen throughout phase 1.
mkdir -m 0755 -- "$APP"
mkdir -m 0700 -- "$APP/admin-backup"
install -m 0400 -- "$BASE_UNIT" "$APP/admin-backup/original.service"
snapshot_services > "$APP/admin-backup/services.before"
snapshot_listeners > "$APP/admin-backup/listeners.before"
mkdir -m 0755 -- "$APP/public" "$APP/public/assets" "$APP/public/data" "$APP/public/data/carto" "$APP/public/data/carto/igm"
install -m 0444 -- "$LEGACY/coordinate_converter Claude.html" "$APP/public/coordinate_converter Claude.html"
file_ok "$APP/public/coordinate_converter Claude.html" 40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960 || die "snapshot copy mismatch"
install -m 0444 -- "$LEGACY/assets/coverage-tiles.svg" "$APP/public/assets/coverage-tiles.svg"
file_ok "$APP/public/assets/coverage-tiles.svg" 881f1a0a5b5190428b68dced4869af5af6c2933f300afa3481632a287c2e935e || die "snapshot copy mismatch"
install -m 0444 -- "$LEGACY/assets/measure-distance.svg" "$APP/public/assets/measure-distance.svg"
file_ok "$APP/public/assets/measure-distance.svg" c16fe0ec3dfa190f276bb91e1b35743eda963d569f1ffd887e1cd17c471edd47 || die "snapshot copy mismatch"
install -m 0444 -- "$LEGACY/assets/measure-polygon.png" "$APP/public/assets/measure-polygon.png"
file_ok "$APP/public/assets/measure-polygon.png" 0023737969b9bd853684f90ef0398ae60cd1cc42ef0af0cd2c25d4ec02cc8675 || die "snapshot copy mismatch"
install -m 0444 -- "$LEGACY/assets/waypoint-map.png" "$APP/public/assets/waypoint-map.png"
file_ok "$APP/public/assets/waypoint-map.png" cb894d71d47392fdfde43177d45994e648fae4555ca3b7b09749bab074021b8d || die "snapshot copy mismatch"
install -m 0444 -- "$LEGACY/data/carto/igm/NOTICE.md" "$APP/public/data/carto/igm/NOTICE.md"
file_ok "$APP/public/data/carto/igm/NOTICE.md" 5c9842ebd7d64fd88d19a7d54b2d780ffb3f86da53a474a224361b40ec9994f7 || die "snapshot copy mismatch"
cat > "$APP/publication_model.py" <<'TMAR_PHASE1_PAYLOAD_0'
"""Executable reference model for the artifact-only release protocol.

Pure in-memory state transitions. No filesystem, Git, SSH, server, network,
service, privilege, or installation operations. Observations and approvals
are TRUSTED INPUTS from a future independently qualified authority; this
model does not authenticate or produce them. Not an administrative helper.
"""
from dataclasses import dataclass, fields
import hashlib
import re

RUNTIME = "coordinate_converter Claude.html"
REPO = "mrhz1973/cursor-coordinate-converter"
SCHEMA = "TMAR_GIS_RUNTIME_CANDIDATE_V1"
MAX_BYTES = 100_000_000
COMPAT_ASSETS = frozenset({
    "/assets/coverage-tiles.svg", "/assets/measure-distance.svg",
    "/assets/measure-polygon.png", "/assets/waypoint-map.png",
})


class Stop(ValueError):
    pass


def require(condition, reason):
    if not condition:
        raise Stop(reason)


def hexid(value, length):
    return isinstance(value, str) and re.fullmatch(
        "[0-9a-f]{" + str(length) + "}", value
    ) is not None


def sha(data):
    return hashlib.sha256(data).hexdigest()


@dataclass(frozen=True)
class Identity:
    source_commit: str
    git_blob_oid: str
    sha256: str
    size_bytes: int
    build: int
    block_id: str

    def validate(self):
        require(hexid(self.source_commit, 40) and hexid(self.git_blob_oid, 40),
                "commit/blob identity")
        require(hexid(self.sha256, 64), "SHA256 identity")
        require(type(self.size_bytes) is int and 0 < self.size_bytes <= MAX_BYTES,
                "size identity")
        require(type(self.build) is int and self.build > 0, "build identity")
        require(isinstance(self.block_id, str) and
                re.fullmatch("[A-Z0-9-]{1,100}", self.block_id) is not None,
                "block identity")


@dataclass(frozen=True)
class Snapshot:
    identity: Identity
    content: bytes

    def validate(self):
        self.identity.validate()
        require(type(self.content) is bytes, "payload must be immutable bytes")
        require(len(self.content) == self.identity.size_bytes and
                sha(self.content) == self.identity.sha256, "payload identity")


@dataclass(frozen=True)
class AuthorityObservation:
    # Obtained independently of the untrusted candidate; NOT a claim by it.
    repository: str
    main_sha: str
    identity: Identity
    source_is_ancestor: bool
    remote_verified: bool
    runtime_entry_regular: bool


@dataclass(frozen=True)
class Approval:
    # Must be supplied by a separate, authenticated, qualified authority.
    identity: Identity
    baseline: Identity
    candidate_qa: str
    review: str
    evidence_ref: str
    evidence_sha256: str
    allowed: bool


@dataclass(frozen=True)
class EndpointProof:
    # Evidence from the future verified HTTP/HTTPS adapter, not an HTTP client.
    http_status: int
    https_status: int
    http_sha256: str
    https_sha256: str
    http_bytes: int
    https_bytes: int
    canonical_origins_verified: bool
    service_ready: bool

    def matches(self, snap):
        i = snap.identity
        return (self.http_status == 200 and self.https_status == 200
                and self.http_sha256 == self.https_sha256 == i.sha256
                and self.http_bytes == self.https_bytes == i.size_bytes
                and self.canonical_origins_verified is True
                and self.service_ready is True)


def candidate_identity(manifest, content):
    identity_keys = {f.name for f in fields(Identity)}
    require(type(manifest) is dict and set(manifest) ==
            identity_keys | {"schema", "filename", "observed_local_main",
                             "release_authorized", "scope"}, "manifest fields")
    require(manifest["schema"] == SCHEMA and manifest["filename"] == RUNTIME and
            manifest["scope"] == "CANDIDATE_PREPARATION_ONLY" and
            manifest["release_authorized"] is False, "untrusted candidate scope")
    require(hexid(manifest["observed_local_main"], 40), "main identity")
    i = Identity(**{k: manifest[k] for k in identity_keys})
    result = Snapshot(i, content)
    result.validate()
    return result


def authorize(manifest, content, observation, approval, baseline):
    snap = candidate_identity(manifest, content)
    require(type(observation) is AuthorityObservation and type(approval) is Approval,
            "separate authority and approval required")
    require(observation.repository == REPO and
            observation.remote_verified is True and
            observation.source_is_ancestor is True and
            observation.runtime_entry_regular is True, "source verification")
    require(hexid(observation.main_sha, 40) and
            observation.main_sha == manifest["observed_local_main"], "HEAD drift")
    require(observation.identity == snap.identity == approval.identity,
            "authority/candidate/approval mismatch")
    require(type(baseline) is Identity and type(approval.baseline) is Identity,
            "approved baseline identity required")
    baseline.validate()
    approval.baseline.validate()
    require(approval.baseline == baseline, "approved baseline mismatch")
    require(approval.allowed is True and approval.candidate_qa == "PASS_SCOPED"
            and approval.review in ("EXTERNAL_PASS", "GPT_SUBSTITUTE_PASS_SCOPED")
            and isinstance(approval.evidence_ref, str) and approval.evidence_ref
            and hexid(approval.evidence_sha256, 64), "approval gate")
    return snap


def static_route(method, path):
    """Logical static surface only, NOT Nginx or shared-gateway routing."""
    if method not in ("GET", "HEAD") or type(path) is not str:
        return False
    return path in {"/coordinate_converter%20Claude.html", "/gis"} | COMPAT_ASSETS


class ReleaseModel:
    """Single-transaction state machine for synthetic and local test evidence.

    A future adapter must supply actual lock, durable journal, private backup,
    atomic publication, independent observations and fault recovery. Mutating
    these model attributes is only a fixture's way to simulate conflicts.
    """
    def __init__(self, baseline, proof):
        baseline.validate()
        require(proof.matches(baseline), "baseline readiness")
        self.active = baseline
        self.backup = None
        self.target = None
        self.main = None
        self.phase = "IDLE"
        self.events = ["BASELINE_VERIFIED"]
        self.completed_backups = []

    def begin(self, manifest, content, observation, approval):
        require(self.phase == "IDLE", "transaction already active")
        target = authorize(manifest, content, observation, approval, self.active.identity)
        self.active.validate()
        require(target.identity.build > self.active.identity.build, "build not increasing")
        require(target.identity.sha256 != self.active.identity.sha256, "unchanged runtime")
        self.target = target
        self.main = observation.main_sha
        self.backup = self.active
        self.backup.validate()
        self.phase = "BACKUP_VERIFIED"
        self.events.append(self.phase)

    def abort(self):
        require(self.phase == "BACKUP_VERIFIED", "cannot abort after switch")
        require(self.active == self.backup, "active baseline changed")
        self.events.append("ABORTED_BEFORE_SWITCH")
        self._clear()

    def switch(self, fresh_main):
        require(self.phase == "BACKUP_VERIFIED", "backup required")
        require(fresh_main == self.main, "HEAD changed before switch")
        require(self.active == self.backup, "active baseline changed")
        self.backup.validate()
        self.target.validate()
        self.active = self.target
        self.phase = "SWITCHED"
        self.events.append(self.phase)

    def verify(self, proof):
        require(self.phase == "SWITCHED", "switch required")
        require(self.active == self.target, "candidate changed unexpectedly")
        self.phase = "READY_VERIFIED" if proof.matches(self.target) else "READINESS_FAILED"
        self.events.append(self.phase)
        return self.phase == "READY_VERIFIED"

    def rollback(self):
        require(self.phase in ("SWITCHED", "READINESS_FAILED"), "rollback phase")
        require(self.active == self.target, "refuse overwrite of unexpected active content")
        require(self.backup is not None, "missing backup")
        self.backup.validate()
        self.active = self.backup
        self.phase = "ROLLBACK_SWITCHED"
        self.events.append(self.phase)

    def verify_rollback(self, proof):
        require(self.phase == "ROLLBACK_SWITCHED", "rollback not switched")
        require(self.active == self.backup and proof.matches(self.backup),
                "rollback readiness not verified")
        self.events.append("ROLLBACK_VERIFIED")
        self._clear()

    def finish(self):
        require(self.phase == "READY_VERIFIED", "readiness gate")
        require(self.active == self.target, "active candidate changed")
        self.backup.validate()
        self.completed_backups.append(self.backup)
        self.events.append("TECHNICAL_RELEASE_VERIFIED")
        self._clear()

    def _clear(self):
        self.backup = self.target = self.main = None
        self.phase = "IDLE"
TMAR_PHASE1_PAYLOAD_0
chmod 0444 -- "$APP/publication_model.py"
file_ok "$APP/publication_model.py" 8b39ca01cbc0a485f6dbfb82bb61d7f55694e2fc92ec9af1acaa82cc77a05d3d || die "code copy mismatch"
cat > "$APP/static_runtime.py" <<'TMAR_PHASE1_PAYLOAD_1'
"""Candidate read-only, allowlisted GIS static HTTP backend.

No CLI, production binding, service installation or TLS administration.
The future trusted service supplies a preopened trusted directory path and
publisher UID. Tests bind only an ephemeral loopback listener. HTTPS /gis
continues to be handled by the existing separate gateway.
"""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import os
import stat
import threading
from urllib.parse import urlsplit
from email.utils import formatdate

import publication_model as m

RUNTIME_PATH = "/coordinate_converter%20Claude.html"
ASSETS = {
    "/assets/coverage-tiles.svg": ("coverage-tiles.svg", "image/svg+xml"),
    "/assets/measure-distance.svg": ("measure-distance.svg", "image/svg+xml"),
    "/assets/measure-polygon.png": ("measure-polygon.png", "image/png"),
    "/assets/waypoint-map.png": ("waypoint-map.png", "image/png"),
}


class StaticFiles:
    def __init__(self, trusted_public, publisher_uid):
        m.require(os.geteuid() != 0, "static backend must be nonprivileged")
        m.require(type(publisher_uid) is int and publisher_uid > 0, "publisher UID")
        self.uid = publisher_uid
        flags = os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW
        self.public = os.open(trusted_public, flags)
        self.assets = None
        try:
            self._check_dir(self.public)
            self.assets = os.open("assets", flags, dir_fd=self.public)
            self._check_dir(self.assets)
        except BaseException:
            self.close()
            raise

    def close(self):
        if self.assets is not None:
            os.close(self.assets)
            self.assets = None
        if self.public is not None:
            os.close(self.public)
            self.public = None

    def _check_dir(self, fd):
        s = os.fstat(fd)
        m.require(stat.S_ISDIR(s.st_mode) and s.st_uid == self.uid and
                  not stat.S_IMODE(s.st_mode) & 0o022, "unsafe public directory")

    def _check_file(self, s):
        m.require(stat.S_ISREG(s.st_mode) and s.st_uid == self.uid and
                  stat.S_IMODE(s.st_mode) == 0o644 and s.st_nlink == 1 and
                  0 < s.st_size <= m.MAX_BYTES, "unsafe public entry")

    def read(self, path):
        if path == RUNTIME_PATH:
            directory, name, mime = self.public, m.RUNTIME, "text/html"
        elif path in ASSETS:
            name, mime = ASSETS[path]
            directory = self.assets
        else:
            raise FileNotFoundError("path not allowlisted")
        self._check_dir(directory)
        f = os.open(name, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=directory)
        try:
            a = os.fstat(f)
            self._check_file(a)
            content = bytearray()
            while len(content) < a.st_size:
                chunk = os.read(f, min(1024*1024, a.st_size-len(content)))
                m.require(chunk, "short static entry")
                content.extend(chunk)
            m.require(os.read(f, 1) == b"", "static entry grew")
            b = os.fstat(f)
            self._check_file(b)
            m.require((a.st_dev,a.st_ino,a.st_size,a.st_mtime_ns,a.st_ctime_ns) ==
                      (b.st_dev,b.st_ino,b.st_size,b.st_mtime_ns,b.st_ctime_ns),
                      "static entry changed while reading")
            return bytes(content), mime, formatdate(a.st_mtime, usegmt=True)
        finally:
            os.close(f)


def handler_for(files, max_inflight=4):
    m.require(type(max_inflight) is int and 1 <= max_inflight <= 8, "request bound")
    slots = threading.BoundedSemaphore(max_inflight)

    class Handler(BaseHTTPRequestHandler):
        server_version = "TMAR-GIS-static/1"
        sys_version = ""
        protocol_version = "HTTP/1.0"

        def setup(self):
            super().setup()
            self.connection.settimeout(15)

        def log_message(self, *args):
            # No query strings or request-derived content in the access log.
            pass

        def do_GET(self):
            self.respond(False)

        def do_HEAD(self):
            self.respond(True)

        def do_POST(self):
            self.send_error(405)

        def respond(self, head):
            # BaseHTTPRequestHandler may normalize a leading double slash.
            # Check the original request-target as well as its parsed path.
            parts = self.requestline.split()
            raw = parts[1] if len(parts) >= 2 else ""
            if (raw != self.path or not raw.startswith("/") or raw.startswith("//") or
                    any(ord(c) < 33 or ord(c) > 126 for c in raw)):
                self.send_error(404)
                return
            try:
                url = urlsplit(self.path)
            except ValueError:
                self.send_error(400)
                return
            if url.scheme or url.netloc or url.fragment or (
                    url.path != RUNTIME_PATH and url.path not in ASSETS):
                self.send_error(404)
                return
            if not slots.acquire(blocking=False):
                self.send_error(503)
                return
            try:
                try:
                    data, mime, modified = files.read(url.path)
                except FileNotFoundError:
                    self.send_error(404)
                    return
                except (OSError,m.Stop):
                    self.send_error(503)
                    return
                self.send_response(200)
                self.send_header("Content-Type",mime)
                self.send_header("Content-Length",str(len(data)))
                self.send_header("Last-Modified",modified)
                self.send_header("X-Content-Type-Options","nosniff")
                self.end_headers()
                if not head:
                    self.wfile.write(data)
            finally:
                slots.release()

    return Handler


class FixtureServer(ThreadingHTTPServer):
    """Only used for local testing; production bind/service is unqualified."""
    daemon_threads = True
    def __init__(self, files):
        super().__init__(("127.0.0.1",0),handler_for(files))
TMAR_PHASE1_PAYLOAD_1
chmod 0444 -- "$APP/static_runtime.py"
file_ok "$APP/static_runtime.py" 8d4e7168a066884904eb46ce75eead4781454229f3ee80c57a6cc777c4dc42e5 || die "code copy mismatch"
cat > "$APP/phase1_static.py" <<'TMAR_PHASE1_PAYLOAD_2'
"""Phase 1 only: immutable Build337, no publishing or privilege management."""
from contextlib import contextmanager
from email.utils import formatdate
from http.server import ThreadingHTTPServer
import hashlib
import math
import os
import socket
import stat
import sys
import threading
from types import MappingProxyType

import publication_model as m
import static_runtime as static

ROOT = "/opt/tmar-gis-static-phase1"
BIND = ("100.99.54.93",8000)
CONNECTIONS=4
BACKLOG=8
NETWORK_SECONDS=45
NOTICE="/data/carto/igm/NOTICE.md"
# Explicit preservation of the existing referenced legal notice, not a docs tree.
static.ASSETS = dict(static.ASSETS, **{NOTICE:("NOTICE.md","text/plain; charset=utf-8")})
FILES = MappingProxyType({
    static.RUNTIME_PATH:("coordinate_converter Claude.html",11557899,"40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960","text/html"),
    "/assets/coverage-tiles.svg":("assets/coverage-tiles.svg",1276,"881f1a0a5b5190428b68dced4869af5af6c2933f300afa3481632a287c2e935e","image/svg+xml"),
    "/assets/measure-distance.svg":("assets/measure-distance.svg",827,"c16fe0ec3dfa190f276bb91e1b35743eda963d569f1ffd887e1cd17c471edd47","image/svg+xml"),
    "/assets/measure-polygon.png":("assets/measure-polygon.png",57884,"0023737969b9bd853684f90ef0398ae60cd1cc42ef0af0cd2c25d4ec02cc8675","image/png"),
    "/assets/waypoint-map.png":("assets/waypoint-map.png",57892,"cb894d71d47392fdfde43177d45994e648fae4555ca3b7b09749bab074021b8d","image/png"),
    NOTICE:("data/carto/igm/NOTICE.md",1246,"5c9842ebd7d64fd88d19a7d54b2d780ffb3f86da53a474a224361b40ec9994f7","text/plain; charset=utf-8"),
})

@contextmanager
def directory(path,owner,parent=None):
    fd=os.open(path,os.O_RDONLY|os.O_DIRECTORY|os.O_NOFOLLOW,dir_fd=parent)
    try:
        s=os.fstat(fd)
        m.require(stat.S_ISDIR(s.st_mode) and s.st_uid==owner and
                  not stat.S_IMODE(s.st_mode)&0o022,"unsafe snapshot directory")
        yield fd
    finally:
        os.close(fd)

def load_entry(parent,parts,owner,expected_size,expected_hash):
    if len(parts)>1:
        with directory(parts[0],owner,parent) as fd:
            return load_entry(fd,parts[1:],owner,expected_size,expected_hash)
    fd=os.open(parts[0],os.O_RDONLY|os.O_NOFOLLOW|os.O_NONBLOCK,dir_fd=parent)
    try:
        a=os.fstat(fd)
        m.require(stat.S_ISREG(a.st_mode) and a.st_uid==owner and a.st_nlink==1
                  and stat.S_IMODE(a.st_mode) in (0o444,0o644)
                  and a.st_size==expected_size,"unsafe snapshot file")
        chunks=[]
        remaining=expected_size
        while remaining:
            chunk=os.read(fd,min(remaining,1024*1024))
            m.require(bool(chunk),"short snapshot")
            chunks.append(chunk)
            remaining-=len(chunk)
        m.require(os.read(fd,1)==b"","snapshot grew")
        b=os.fstat(fd)
        m.require((a.st_dev,a.st_ino,a.st_size,a.st_ctime_ns,a.st_mtime_ns)==
                  (b.st_dev,b.st_ino,b.st_size,b.st_ctime_ns,b.st_mtime_ns),"snapshot changed")
        data=b"".join(chunks)
        m.require(hashlib.sha256(data).hexdigest()==expected_hash,"snapshot SHA256")
        return data,formatdate(a.st_mtime,usegmt=True)
    finally:
        os.close(fd)

class SnapshotFiles:
    def __init__(self,public,owner,parent=None):
        result={}
        with directory(public,owner,parent) as fd:
            for route,(path,size,digest,mime) in FILES.items():
                data,modified=load_entry(fd,path.split("/"),owner,size,digest)
                result[route]=(data,mime,modified)
        self.files=MappingProxyType(result)
    def read(self,route):
        try:
            return self.files[route]
        except KeyError:
            raise FileNotFoundError("path not allowlisted") from None

class BoundedStaticServer(ThreadingHTTPServer):
    daemon_threads=True
    block_on_close=False

    def __init__(self,bind,files,connections=CONNECTIONS,
                 network_seconds=NETWORK_SECONDS):
        m.require(type(connections) is int and 1<=connections<=8,
                  "connection bound")
        m.require(type(network_seconds) in (int,float) and
                  math.isfinite(network_seconds) and 0<network_seconds<=120,
                  "connection deadline")
        self.request_queue_size=BACKLOG
        self.slots=threading.BoundedSemaphore(connections)
        self.network_seconds=network_seconds
        super().__init__(bind,static.handler_for(files,connections))

    def process_request(self,request,address):
        # Admission BEFORE creating a thread, including incomplete headers.
        if not self.slots.acquire(blocking=False):
            self.shutdown_request(request)
            return
        try:
            super().process_request(request,address)
        except BaseException:
            self.slots.release()
            raise

    def process_request_thread(self,request,address):
        def expire():
            try:
                request.shutdown(socket.SHUT_RDWR)
            except OSError:
                pass
        timer=threading.Timer(self.network_seconds,expire)
        timer.daemon=True
        try:
            timer.start()
            super().process_request_thread(request,address)
        finally:
            timer.cancel()
            if timer.ident is not None:
                timer.join()
            self.slots.release()

    def handle_error(self,request,address):
        # No request contents or query strings in errors/logging.
        pass

def main():
    m.require(len(sys.argv)==1 and os.geteuid()!=0,"nonroot fixed static entrypoint")
    # Walk only the dedicated, root-owned, non-writable production path.
    with directory("/",0) as root:
        with directory("opt",0,root) as opt:
            with directory("tmar-gis-static-phase1",0,opt) as app:
                files=SnapshotFiles("public",0,app)
    with BoundedStaticServer(BIND,files) as server:
        server.serve_forever(poll_interval=.25)

if __name__=="__main__":
    main()
TMAR_PHASE1_PAYLOAD_2
chmod 0444 -- "$APP/phase1_static.py"
file_ok "$APP/phase1_static.py" c948053ea78ecb752b1b2177dec3e39ecf60d6ca6cdd240c80f59560809f1ea5 || die "code copy mismatch"
cat > "$APP/90-tmar-gis-static-phase1.conf" <<'TMAR_PHASE1_PAYLOAD_3'
# Phase 1 only: no new release authority or persistent service account.
[Service]
User=tmar-gis-static-phase1
Group=tmar-gis-static-phase1
DynamicUser=yes
WorkingDirectory=/opt/tmar-gis-static-phase1
ExecStartPre=
ExecStart=
ExecStart=/usr/bin/python3 -E -s -S -B /opt/tmar-gis-static-phase1/phase1_static.py
NoNewPrivileges=yes
CapabilityBoundingSet=
AmbientCapabilities=
PrivateTmp=yes
PrivateDevices=yes
ProtectSystem=strict
ProtectHome=yes
ProtectKernelTunables=yes
ProtectKernelModules=yes
ProtectControlGroups=yes
RestrictSUIDSGID=yes
RestrictNamespaces=yes
LockPersonality=yes
RestrictAddressFamilies=AF_UNIX AF_INET AF_INET6
UMask=0077
LimitNOFILE=256
TasksMax=32
MemoryMax=1G
KillMode=control-group
Environment=LANG=C.UTF-8
UnsetEnvironment=HTTP_PROXY HTTPS_PROXY ALL_PROXY http_proxy https_proxy all_proxy PYTHONPATH PYTHONHOME
Restart=on-failure
TimeoutStopSec=20s
TMAR_PHASE1_PAYLOAD_3
chmod 0444 -- "$APP/90-tmar-gis-static-phase1.conf"
file_ok "$APP/90-tmar-gis-static-phase1.conf" f53ebc94dc5b5cf5dfd8e2eab0fba3f4a506a63efd7df27fc0500bdd5b542ab0 || die "code copy mismatch"
# Only the new GIS drop-in is changed. The original grant and checkout remain.
failed(){
  local rc=$?
  trap - ERR
  printf 'PHASE1_FAILED rc=%s\n' "$rc" >&2
  if [[ -e "$DROP" || -L "$DROP" ]]; then
    if restore_legacy; then
      printf 'LEGACY_RESTORED_SERVICE_READY; endpoint parity still required\n'
    else
      printf 'ROLLBACK_NOT_VERIFIED; stop and inspect only GIS\n' >&2
    fi
  else
    printf 'No phase1 drop-in present; inspect service state before any retry\n'
  fi
  exit 1
}
trap failed ERR
apply_static
printf '=== PHASE1 ROLLBACK REHEARSAL ===\n'
restore_legacy
printf '=== PHASE1 FINAL ACTIVATION ===\n'
apply_static
verify_base
snapshot_services > "$APP/admin-backup/services.after"
snapshot_listeners > "$APP/admin-backup/listeners.after"
cmp -s "$APP/admin-backup/services.before" "$APP/admin-backup/services.after"
cmp -s "$APP/admin-backup/listeners.before" "$APP/admin-backup/listeners.after"
trap - ERR
printf '=== PHASE1 SERVICE RECEIPT ===\n'
systemctl show "$SERVICE" -p Id -p ActiveState -p MainPID -p User -p DynamicUser -p WorkingDirectory -p FragmentPath -p DropInPaths
printf 'OTHER_RUNNING_SERVICE_METADATA_UNCHANGED=YES\nLISTENERS_UNCHANGED=YES\nLEGACY_HELPER_AND_CHECKOUT_UNCHANGED=YES\nROLLBACK_REHEARSAL_SERVICE_READY=YES\n'
printf 'PHASE1_CUTOVER_APPLIED_PENDING_HTTP_HTTPS_PARITY\n'
printf 'NO_PUBLISHER_NO_NEW_RELEASE_AUTHORITY_NO_DEPLOY_339\n'
