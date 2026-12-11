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
