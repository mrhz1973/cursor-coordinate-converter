"""Nonprivileged artifact publication candidate, not installed or authorized LIVE.

A trusted service configures the private root and adapters; an untrusted
request supplies ONLY manifest and immutable HTML bytes. No CLI, SSH,
systemd, arbitrary destination, credential handling or privilege changes.
Production identity separation, intake and endpoint adapters require
independent qualification before use.
"""
from contextlib import contextmanager
from dataclasses import asdict
import fcntl
import json
import os
import stat
import uuid

import emergency_337 as emergency
import publication_model as m

RUNTIME = m.RUNTIME
STATE = "current.json"
JOURNAL = "transaction.json"
APPROVAL = "approved.json"
EVIDENCE = "evidence.json"
LOCK = "publisher.lock"
MAX_JSON = 16384


def check(ok, why):
    m.require(ok, why)


def encoded(value):
    return (json.dumps(value, sort_keys=True, separators=(",", ":")) + "\n").encode()


def decoded(data):
    def unique(items):
        result = {}
        for k, v in items:
            check(k not in result, "duplicate JSON field")
            result[k] = v
        return result
    return json.loads(data.decode("utf-8"), object_pairs_hook=unique)


def identity(data):
    check(type(data) is dict and set(data) == set(m.Identity.__dataclass_fields__),
          "identity record fields")
    i = m.Identity(**data)
    i.validate()
    return i


def read_approval_records(record_bytes, evidence):
    check(type(record_bytes) is bytes and 0 < len(record_bytes) <= MAX_JSON,
          "approval record size")
    check(type(evidence) is bytes and 0 < len(evidence) <= m.MAX_BYTES,
          "approval evidence size")
    record = decoded(record_bytes)
    check(type(record) is dict and set(record) ==
          set(m.Approval.__dataclass_fields__), "approval fields")
    approval = m.Approval(**dict(record, identity=identity(record["identity"]),
                                baseline=identity(record["baseline"])))
    check(m.sha(evidence) == approval.evidence_sha256, "evidence bytes mismatch")
    return approval


def read_owned_record(fd, name, owner, modes, limit):
    # Read fixed authority records through a dirfd, never a request path.
    check(name in (APPROVAL, EVIDENCE), "unexpected authority record")
    f = os.open(name, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=fd)
    try:
        def verify(s):
            check(stat.S_ISREG(s.st_mode) and s.st_uid == owner and
                  s.st_nlink == 1 and stat.S_IMODE(s.st_mode) in modes,
                  "unsafe authority record metadata")
            check(0 < s.st_size <= limit, "authority record size")
        a = os.fstat(f)
        verify(a)
        chunks = []
        remaining = a.st_size
        while remaining:
            part = os.read(f, min(remaining, 1024*1024))
            check(bool(part), "short authority record")
            chunks.append(part)
            remaining -= len(part)
        check(os.read(f, 1) == b"", "authority record grew")
        b = os.fstat(f)
        verify(b)
        check((a.st_dev,a.st_ino,a.st_size,a.st_mtime_ns,a.st_ctime_ns) ==
              (b.st_dev,b.st_ino,b.st_size,b.st_mtime_ns,b.st_ctime_ns),
              "authority record changed while reading")
        return b"".join(chunks)
    finally:
        os.close(f)


class ProtectedApprovalReader:
    """Read-only authority adapter candidate, not an approval issuer.

    The service's trusted configuration fixes an absolute path and a
    different authority UID. All path components must be root/issuer-owned
    real directories and not group/other writable. Actual ACL/mount/UID
    separation still requires production qualification. No write operations.
    """
    def __init__(self, directory, issuer_uid):
        check(os.geteuid() != 0, "publisher must not run as root")
        check(type(issuer_uid) is int and issuer_uid >= 0 and
              issuer_uid != os.geteuid(), "authority must have a distinct UID")
        path = os.fspath(directory)
        check(isinstance(path,str) and path.startswith("/") and
              all(part not in ("", ".", "..") for part in path[1:].split("/")),
              "authority directory must be an exact absolute path")
        self.parts = tuple(path[1:].split("/"))
        self.issuer_uid = issuer_uid

    def _directory_check(self, fd, leaf=False):
        s = os.fstat(fd)
        check(stat.S_ISDIR(s.st_mode) and
              s.st_uid in (0,self.issuer_uid) and
              not stat.S_IMODE(s.st_mode) & 0o022,
              "authority directory is not protected")
        if leaf:
            check(s.st_uid == self.issuer_uid, "authority directory owner mismatch")

    def __call__(self):
        flags = os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW
        fd = os.open("/",flags)
        try:
            self._directory_check(fd)
            for part in self.parts:
                nxt = os.open(part,flags,dir_fd=fd)
                os.close(fd)
                fd = nxt
                self._directory_check(fd)
            self._directory_check(fd,leaf=True)
            modes = (0o440,0o444,0o640,0o644)
            record = read_owned_record(fd,APPROVAL,self.issuer_uid,modes,MAX_JSON)
            evidence = read_owned_record(fd,EVIDENCE,self.issuer_uid,modes,m.MAX_BYTES)
            return read_approval_records(record,evidence)
        finally:
            os.close(fd)


class Publisher:
    """Filesystem transaction engine for publisher-owned directories.

    root, source observer, and readiness adapter are trusted constructor
    configuration, never request parameters. The root and its ancestor
    directories must be provisioned outside the submitter's write access.
    The module uses dirfds; it does not grant permissions or create a service.
    """
    def __init__(self, root, authority, readiness, approval_reader):
        check(os.geteuid() != 0, "publisher must not run as root")
        self.uid = os.geteuid()
        self.authority = authority
        self.readiness = readiness
        check(callable(approval_reader), "separate approval reader required")
        self.approval_reader = approval_reader
        self.root = os.fspath(root)

    @contextmanager
    def locked(self):
        flags = os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW
        root = os.open(self.root, flags)
        private = public = lock = None
        try:
            self._directory(root, private=False)
            private = os.open("private", flags, dir_fd=root)
            public = os.open("public", flags, dir_fd=root)
            self._directory(private, private=True)
            self._directory(public, private=False)
            check(os.fstat(private).st_dev == os.fstat(public).st_dev,
                  "publication requires same filesystem")
            check(os.fstat(private).st_ino != os.fstat(public).st_ino,
                  "private/public directory alias")
            lock = os.open(LOCK, os.O_RDWR | os.O_CREAT | os.O_NOFOLLOW |
                           os.O_NONBLOCK, 0o600, dir_fd=private)
            self._regular(os.fstat(lock), 0o600)
            try:
                fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except BlockingIOError as exc:
                raise m.Stop("publication already active") from exc
            yield private, public
        finally:
            for fd in (lock, public, private, root):
                if fd is not None:
                    os.close(fd)

    def _directory(self, fd, private):
        s = os.fstat(fd)
        check(stat.S_ISDIR(s.st_mode) and s.st_uid == self.uid,
              "directory ownership")
        mode = stat.S_IMODE(s.st_mode)
        check(mode == 0o700 if private else mode in (0o700, 0o750, 0o755),
              "directory permissions")

    def _regular(self, s, mode):
        check(stat.S_ISREG(s.st_mode) and s.st_uid == self.uid and
              s.st_nlink == 1 and stat.S_IMODE(s.st_mode) == mode,
              "unsafe file metadata")

    def _read(self, fd, name, limit, mode=0o600):
        f = os.open(name, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=fd)
        try:
            a = os.fstat(f)
            self._regular(a, mode)
            check(0 <= a.st_size <= limit, "file size limit")
            chunks = []
            remaining = a.st_size
            while remaining:
                chunk = os.read(f, min(remaining, 1024*1024))
                check(bool(chunk), "short read")
                chunks.append(chunk)
                remaining -= len(chunk)
            check(os.read(f, 1) == b"", "file grew during read")
            b = os.fstat(f)
            self._regular(b, mode)
            check((a.st_dev, a.st_ino, a.st_size, a.st_mtime_ns, a.st_ctime_ns) ==
                  (b.st_dev, b.st_ino, b.st_size, b.st_mtime_ns, b.st_ctime_ns),
                  "file changed during read")
            return b"".join(chunks)
        finally:
            os.close(f)

    def _exists(self, fd, name):
        try:
            os.stat(name, dir_fd=fd, follow_symlinks=False)
            return True
        except FileNotFoundError:
            return False

    def _json(self, fd, name):
        return decoded(self._read(fd, name, MAX_JSON))

    def _atomic(self, src_dir, dst_dir, name, data, mode, expected_old=None):
        """Write/fsync a fresh private inode, then replace a fixed name.

        All destination directories must be publisher-owned and protected.
        expected_old=None requires absence; otherwise old bytes must match.
        This is not a compare-and-swap against arbitrary same-UID writers.
        """
        temp = ".artifact-" + uuid.uuid4().hex
        f = os.open(temp, os.O_WRONLY | os.O_CREAT | os.O_EXCL |
                    os.O_NOFOLLOW, 0o600, dir_fd=src_dir)
        try:
            with os.fdopen(f, "wb") as stream:
                os.fchmod(stream.fileno(), mode)
                stream.write(data)
                stream.flush()
                os.fsync(stream.fileno())
            check(self._read(src_dir, temp, m.MAX_BYTES, mode) == data,
                  "staged bytes mismatch")
            if expected_old is None:
                check(not self._exists(dst_dir, name), "destination exists")
            else:
                check(self._read(dst_dir, name, m.MAX_BYTES, mode) == expected_old,
                      "destination changed")
            os.replace(temp, name, src_dir_fd=src_dir, dst_dir_fd=dst_dir)
            os.fsync(dst_dir)
            if dst_dir != src_dir:
                os.fsync(src_dir)
            check(self._read(dst_dir, name, m.MAX_BYTES, mode) == data,
                  "published bytes mismatch")
        finally:
            if self._exists(src_dir, temp):
                os.unlink(temp, dir_fd=src_dir)
                os.fsync(src_dir)

    def _current(self, private):
        return identity(self._json(private, STATE))

    def _active(self, public):
        return self._read(public, RUNTIME, m.MAX_BYTES, 0o644)

    def _approval(self):
        approval = self.approval_reader()
        check(type(approval) is m.Approval, "qualified approval reader result")
        return approval

    def _backup(self, private, snapshot):
        name = "backup-" + snapshot.identity.sha256 + ".html"
        if self._exists(private, name):
            check(self._read(private, name, m.MAX_BYTES) == snapshot.content,
                  "existing backup mismatch")
        else:
            self._atomic(private, private, name, snapshot.content, 0o600)
        check(self._read(private, name, m.MAX_BYTES) == snapshot.content,
              "backup verification")
        return name

    def _ready(self, snapshot):
        proof = self.readiness(snapshot)
        return type(proof) is m.EndpointProof and proof.matches(snapshot)

    def _set_current(self, private, prior, target):
        old = self._read(private, STATE, MAX_JSON)
        check(identity(decoded(old)) == prior, "current record changed")
        self._atomic(private, private, STATE, encoded(asdict(target)), 0o600, old)

    def _clear_journal(self, private):
        # Only called after validated journal/recovery or verified commit.
        os.unlink(JOURNAL, dir_fd=private)
        os.fsync(private)

    def _offline_copy(self, private, baseline, prepare=False):
        # The original is a separate, permanent backup, even after a rescue.
        original = baseline
        if baseline.identity == emergency.RESCUE:
            name = "backup-" + emergency.ORIGINAL.sha256 + ".html"
            original = m.Snapshot(emergency.ORIGINAL, self._read(private, name, m.MAX_BYTES))
        rescue = emergency.reconstruct(original)
        if prepare:
            self._backup(private, rescue)
        name = "backup-" + rescue.identity.sha256 + ".html"
        check(self._read(private, name, m.MAX_BYTES) == rescue.content,
              "offline recovery copy changed")
        return rescue

    def _journal_record(self, private):
        value = self._json(private, JOURNAL)
        fields = {"schema","baseline","target","main","backup"}
        check(type(value) is dict and fields <= set(value), "journal fields")
        old, new = identity(value["baseline"]), identity(value["target"])
        offline = emergency.emergency_needed(old, new)
        if offline:
            check(set(value) == fields | {"recovery"} and
                  value["schema"] == "TMAR_GIS_TRANSACTION_V2" and
                  identity(value["recovery"]) == emergency.RESCUE, "offline journal binding")
        else:
            check(set(value) == fields and value["schema"] == "TMAR_GIS_TRANSACTION_V1",
                  "journal schema")
        check(m.hexid(value["main"],40) and new.build > old.build and
              old.sha256 != new.sha256 and
              value["backup"] == "backup-"+old.sha256+".html", "journal identity")
        backup = m.Snapshot(old, self._read(private, value["backup"], m.MAX_BYTES))
        backup.validate()
        recovery = self._offline_copy(private, backup) if offline else backup
        return backup, new, recovery

    def publish(self, manifest, content):
        """Publish one approved candidate to the fixed HTML destination.

        A failure after journaling leaves a recoverable transaction; explicit
        recover() reconciles only known old/new bytes. No automatic retries.
        """
        with self.locked() as (private, public):
            check(not self._exists(private,JOURNAL), "recovery required")
            old = m.Snapshot(self._current(private), self._active(public))
            old.validate()
            check(self._ready(old), "baseline readiness")
            approval = self._approval()
            # Observe independent canonical Git source via trusted adapter.
            observation = self.authority.observe(manifest, content)
            target = m.authorize(manifest, content, observation, approval, old.identity)
            check(target.identity.build > old.identity.build and
                  target.identity.sha256 != old.identity.sha256, "build progression")
            offline = emergency.emergency_needed(old.identity, target.identity)
            backup = self._backup(private, old)
            record = {"schema":"TMAR_GIS_TRANSACTION_V1",
                      "baseline":asdict(old.identity),"target":asdict(target.identity),
                      "main":observation.main_sha,"backup":backup}
            if offline:
                rescue = self._offline_copy(private, old, prepare=True)
                record.update(schema="TMAR_GIS_TRANSACTION_V2", recovery=asdict(rescue.identity))
            self._atomic(private, private, JOURNAL, encoded(record), 0o600)
            # Recheck trusted authority and approval immediately before switch.
            check(self.authority.fresh_main() == observation.main_sha, "HEAD drift")
            check(self._approval() == approval, "approval changed")
            if offline:
                check(self._journal_record(private) == (old, target.identity, rescue),
                      "recovery binding changed before switch")
            self._atomic(private, public, RUNTIME, target.content, 0o644, old.content)
            if not self._ready(target):
                return self._recover_locked(private, public)
            check(self._active(public) == target.content, "active candidate changed")
            check(self._read(private, backup, m.MAX_BYTES) == old.content,
                  "backup changed before commit")
            if offline:
                check(self._journal_record(private) == (old, target.identity, rescue),
                      "recovery binding changed before commit")
            self._set_current(private, old.identity, target.identity)
            self._clear_journal(private)
            return "TECHNICAL_RELEASE_VERIFIED"

    def recover(self):
        with self.locked() as (private, public):
            if not self._exists(private, JOURNAL):
                return "NO_PENDING_TRANSACTION"
            return self._recover_locked(private, public)

    def _recover_locked(self, private, public):
        baseline, target, fallback = self._journal_record(private)
        current = self._current(private)
        check(current in (baseline.identity,target,fallback.identity), "unexpected current record")
        active = self._active(public)
        old_match = active == baseline.content
        new_match = len(active) == target.size_bytes and m.sha(active) == target.sha256
        check(old_match or new_match or active == fallback.content,
              "unexpected active bytes; manual review")
        if fallback != baseline and old_match:
            check(current == baseline.identity, "unexpected original after switch")
            # Nothing was switched. Never write the online-capable original.
            fallback = baseline
        # A committed candidate can finish cleanup only with fresh readiness.
        if new_match and current == target:
            snap = m.Snapshot(target,active)
            if self._ready(snap):
                self._clear_journal(private)
                return "RECOVERED_COMMIT_VERIFIED"
        if new_match:
            self._atomic(private,public,RUNTIME,fallback.content,0o644,active)
        check(self._active(public) == fallback.content and self._ready(fallback)
              and self._active(public) == fallback.content, "rollback readiness not verified")
        if current != fallback.identity:
            self._set_current(private,current,fallback.identity)
        self._clear_journal(private)
        restored = new_match or fallback != baseline
        return "ROLLED_BACK_VERIFIED" if restored else "BASELINE_RETAINED_VERIFIED"
