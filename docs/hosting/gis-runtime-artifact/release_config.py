"""Candidate fixed configuration boundary for the GIS-only services.

No provisioner, privileged command, network call, or production configuration
is created here. The caller must qualify the actual ownership, ACLs, mounts,
groups and service environment independently.
"""
from contextlib import contextmanager
from dataclasses import dataclass
import os
import stat

import artifact_publisher as p
import publication_model as m

CODE = "/opt/tmar-gis-artifact"
DATA = "/var/lib/tmar-gis-artifact"
STATE = DATA + "/state"
SOURCE = DATA + "/source"
APPROVALS = DATA + "/authority"
DECISIONS = DATA + "/decisions"
RUN = "/run/tmar-gis-artifact"
SOCKET = RUN + "/submit.sock"
CONFIG = "config.json"
PERMIT = "build338-permit.json"


@dataclass(frozen=True)
class Roles:
    issuer_uid: int
    publisher_uid: int
    static_uid: int
    proposer_uid: int

    def validate(self):
        values = tuple(vars(self).values())
        m.require(all(type(x) is int and x > 0 for x in values)
                  and len(set(values)) == 4, "four separate non-root UIDs")


@contextmanager
def protected_directory(path, owner, leaf_modes=None):
    m.require(type(owner) is int and owner >= 0, "directory owner")
    m.require(type(path) is str and path.startswith("/") and
              all(x not in ("", ".", "..") for x in path[1:].split("/")),
              "fixed absolute directory required")
    flags = os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW
    fd = os.open("/", flags)
    try:
        def guard(leaf=False):
            s = os.fstat(fd)
            m.require(stat.S_ISDIR(s.st_mode) and s.st_uid in (0, owner)
                      and not stat.S_IMODE(s.st_mode) & 0o022,
                      "unprotected directory ancestor")
            if leaf:
                m.require(s.st_uid == owner and (leaf_modes is None or
                          stat.S_IMODE(s.st_mode) in leaf_modes),
                          "directory owner or mode")
        guard()
        for component in path[1:].split("/"):
            nxt = os.open(component, flags, dir_fd=fd)
            os.close(fd)
            fd = nxt
            guard()
        guard(leaf=True)
        yield fd
    finally:
        os.close(fd)


def read_record(fd, name, owner, modes, limit=p.MAX_JSON):
    m.require(name in (CONFIG, PERMIT), "fixed config record only")
    f = os.open(name, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=fd)
    try:
        def guard(s):
            m.require(stat.S_ISREG(s.st_mode) and s.st_uid == owner and
                      s.st_nlink == 1 and stat.S_IMODE(s.st_mode) in modes and
                      0 < s.st_size <= limit, "unsafe config record")
        a = os.fstat(f)
        guard(a)
        data = bytearray()
        while len(data) < a.st_size:
            block = os.read(f, a.st_size-len(data))
            m.require(bool(block), "short config record")
            data.extend(block)
        m.require(os.read(f, 1) == b"", "config record grew")
        b = os.fstat(f)
        guard(b)
        m.require((a.st_dev,a.st_ino,a.st_size,a.st_ctime_ns,a.st_mtime_ns) ==
                  (b.st_dev,b.st_ino,b.st_size,b.st_ctime_ns,b.st_mtime_ns),
                  "config record changed")
        return bytes(data)
    finally:
        os.close(f)


def parse_config(raw):
    r = p.decoded(raw)
    m.require(type(r) is dict and set(r) ==
              {"schema", *Roles.__dataclass_fields__}, "config fields")
    m.require(r.pop("schema") == "TMAR_GIS_SERVICE_ROLES_V1", "config schema")
    roles = Roles(**r)
    roles.validate()
    return roles


def load_config():
    with protected_directory(CODE, 0, (0o755, 0o750)) as fd:
        return parse_config(read_record(fd, CONFIG, 0, (0o444, 0o644)))
