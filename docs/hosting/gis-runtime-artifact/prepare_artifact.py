#!/usr/bin/env python3
"""Prepare an unprivileged, offline, single-HTML candidate packet.

This program does not deploy, grant release approval, access SSH, run HTML,
change a checkout, fetch from GitHub, or install anything. The caller must
separately attest the actual origin/main and approval evidence.
"""
from __future__ import annotations
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import stat
import subprocess
import tempfile

RUNTIME = "coordinate_converter Claude.html"
MANIFEST = "candidate.json"
ORIGINS = {
    "https://github.com/mrhz1973/cursor-coordinate-converter",
    "https://github.com/mrhz1973/cursor-coordinate-converter.git",
    "git@github.com:mrhz1973/cursor-coordinate-converter.git",
    "ssh://git@github.com/mrhz1973/cursor-coordinate-converter.git",
}
SCHEMA = "TMAR_GIS_RUNTIME_CANDIDATE_V1"
MAX_BYTES = 100_000_000


class Stop(Exception):
    pass


def guard(condition, reason):
    if not condition:
        raise Stop(reason)


def hexid(value, length):
    return isinstance(value, str) and re.fullmatch(
        r"[0-9a-f]{" + str(length) + "}", value
    ) is not None


def digest(data):
    return hashlib.sha256(data).hexdigest()


def git(repo, *args):
    result = subprocess.run(
        ["git", "-C", str(repo), *args],
        stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
        stderr=subprocess.PIPE, check=False,
    )
    guard(result.returncode == 0, "git verification failed: " + args[0])
    return result.stdout


def line(repo, *args):
    return git(repo, *args).decode("utf-8").strip()


def regular(path):
    return stat.S_ISREG(path.lstat().st_mode)


def candidate(repo, source, main, blob, sha256, size, build, block):
    guard(all(hexid(x, 40) for x in (source, main, blob)),
          "FULL SHA/blob OID required")
    guard(hexid(sha256, 64), "SHA256 required")
    guard(type(size) is int and 0 < size <= MAX_BYTES, "invalid size")
    guard(type(build) is int and build > 0, "invalid build")
    guard(isinstance(block, str) and re.fullmatch(r"[A-Z0-9-]{1,100}", block),
          "invalid block")
    repo = Path(repo).resolve(strict=True)
    guard(Path(line(repo, "rev-parse", "--show-toplevel")).resolve() == repo,
          "wrong repository root")
    origins = line(repo, "remote", "get-url", "--all", "origin").splitlines()
    guard(len(origins) == 1 and origins[0] in ORIGINS, "wrong origin")
    guard(line(repo, "branch", "--show-current") == "main", "wrong branch")
    guard(line(repo, "rev-parse", "HEAD") == main and
          line(repo, "rev-parse", "refs/remotes/origin/main") == main,
          "local main/ref mismatch")
    for ref in (source, main):
        guard(line(repo, "cat-file", "-t", ref) == "commit", "not a commit")
    git(repo, "merge-base", "--is-ancestor", source, main)
    expected = ("100644 blob " + blob + "\t" + RUNTIME + "\0").encode("utf-8")
    for ref in (source, main):
        guard(git(repo, "ls-tree", "-z", ref, "--", RUNTIME) == expected,
              "runtime tree entry mismatch")
    guard(line(repo, "cat-file", "-t", blob) == "blob", "not a blob")
    guard(int(line(repo, "cat-file", "-s", blob)) == size,
          "Git blob size mismatch")
    data = git(repo, "cat-file", "blob", blob)
    guard(len(data) == size and digest(data) == sha256,
          "runtime SHA256/size mismatch")
    metadata = {
        "schema": SCHEMA, "filename": RUNTIME,
        "source_commit": source, "observed_local_main": main,
        "git_blob_oid": blob, "sha256": sha256, "size_bytes": size,
        "build": build, "block_id": block,
        "release_authorized": False,
        "scope": "CANDIDATE_PREPARATION_ONLY",
    }
    return data, metadata


def verify_packet(packet, expected):
    packet = Path(packet)
    guard(packet.is_dir() and not packet.is_symlink(), "invalid packet directory")
    guard({p.name for p in packet.iterdir()} == {RUNTIME, MANIFEST},
          "unexpected/missing packet entries")
    for name in (RUNTIME, MANIFEST):
        guard(regular(packet / name), "non-regular packet entry")
    manifest = packet / MANIFEST
    guard(manifest.stat().st_size <= 4096, "oversize manifest")
    observed = json.loads(manifest.read_text(encoding="utf-8"))
    # Compare exact serialized form, including types; bool is not int.
    guard(json.dumps(observed, sort_keys=True) ==
          json.dumps(expected, sort_keys=True), "candidate metadata mismatch")
    path = packet / RUNTIME
    guard(path.stat().st_size == expected["size_bytes"], "packet size mismatch")
    guard(digest(path.read_bytes()) == expected["sha256"], "packet SHA mismatch")
    return True


def prepare(repo, source, main, blob, sha256, size, build, block, output_parent):
    if hasattr(os, "geteuid"):
        guard(os.geteuid() != 0, "do not run as root")
    data, metadata = candidate(repo, source, main, blob, sha256, size, build, block)
    parent = Path(output_parent).resolve(strict=True)
    guard(parent.is_dir(), "output parent is not a directory")
    packet = Path(tempfile.mkdtemp(prefix="tmar-gis-candidate-", dir=parent))
    # Newly created private directory; never replace an existing file.
    with (packet / RUNTIME).open("xb") as f:
        f.write(data)
    with (packet / MANIFEST).open("x", encoding="utf-8") as f:
        f.write(json.dumps(metadata, indent=2, sort_keys=True) + "\n")
    verify_packet(packet, metadata)
    return packet, metadata


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo", required=True)
    parser.add_argument("--source", required=True)
    parser.add_argument("--main", required=True)
    parser.add_argument("--blob", required=True)
    parser.add_argument("--sha256", required=True)
    parser.add_argument("--size", required=True, type=int)
    parser.add_argument("--build", required=True, type=int)
    parser.add_argument("--block", required=True)
    parser.add_argument("--output-parent", required=True)
    a = parser.parse_args()
    try:
        packet, metadata = prepare(a.repo, a.source, a.main, a.blob, a.sha256,
                                   a.size, a.build, a.block, a.output_parent)
    except (Stop, OSError, ValueError) as exc:
        print("CANDIDATE_PREPARATION_STOP:", str(exc))
        return 1
    print(json.dumps({"result": "CANDIDATE_PREPARATION_PASS",
                      "packet": str(packet), "metadata": metadata}, sort_keys=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
