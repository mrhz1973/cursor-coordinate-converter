"""Recreate and verify the isolated GIS delivery packet. No server access."""
from __future__ import annotations

import hashlib
import json
import os
from pathlib import Path
import subprocess
import tempfile

HERE = Path(__file__).resolve().parent
BASE = "c2fa665f71a8b91f60046e8e09a345e011d625e1"
INFRA = "docs/orchestrator/evidence/2026-11-09-gpt-routing-280/infra"
NAME = "gis_same_origin_proxy.py"
LIVE = "ae32a22ac5b66fc4771e3d19d5fe7f89b34ce6ccfec0e1c02dc792a4165dc06d"
CANDIDATE = "e1fe1de07af53890322d7326f639d9920b16a0da01979e9dd635d484ea8358ed"
PATCH = "1f764167854381198d6a6c1fb186a71b86473b8667b5cd5f670a3208e9cd1061"
CONFIG = {
    "common": "35702da28f71a7ab59574784af6ed1dc430e60d80c26e4bd8f31f31284f0f5c5",
    "locations": "f01bba43f03d3b90aa35da4f70cd60d9ef7b1e75b8b4084796197abf938e9ab6",
}
RUNTIME = {
    337: ("02b5a7b80305057300b66047eaa940a59127281e",
          "40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960"),
    342: ("fdf93c76bbeaf5985129b2d7b700e3cc34a910e4",
          "1b32bba39dad5ab5a1b25bda4076c0a14c845d417edaca6dbc71128f065f2be9"),
}


def sha(data):
    return hashlib.sha256(data).hexdigest()


def verified(data, expected):
    if sha(data) != expected:
        raise ValueError("unexpected artifact hash")
    return data


def pinned(ref, name, expected):
    data = subprocess.check_output(["git", "--no-lazy-fetch", "show", ref + ":" + name])
    return verified(data, expected)


def transform(data, delta, *, reverse=False):
    old, new = (CANDIDATE, LIVE) if reverse else (LIVE, CANDIDATE)
    verified(data, old)
    verified(delta, PATCH)
    if any(os.environ.get(k) for k in ("GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE")):
        raise ValueError("remove Git worktree overrides")
    with tempfile.TemporaryDirectory(prefix="gis-patch-") as directory:
        file = Path(directory) / NAME
        file.write_bytes(data)
        cmd = ["git", "-c", "core.autocrlf=false", "apply", "--no-index", "--whitespace=error"]
        if reverse:
            cmd.append("--reverse")
        subprocess.run(cmd + ["-"], input=delta, cwd=directory, check=True)
        updated = verified(file.read_bytes(), new)
    compile(updated, NAME, "exec")
    return updated


def materials():
    for label, digest in CONFIG.items():
        config = pinned(BASE, INFRA + "/nginx/goi-gis-https443." + label + ".conf", digest)
        if label == "locations":
            location = config.split(b"location = /gis {", 1)[1].split(b"\n}", 1)[0]
            if b"proxy_pass http://127.0.0.1:18080/coordinate_converter%20Claude.html;" not in location:
                raise ValueError("GIS mapping changed")
    before = pinned(BASE, INFRA + "/proxy/" + NAME, LIVE)
    delta = verified((HERE / "delivery.patch").read_bytes(), PATCH)
    after = transform(before, delta)
    if transform(after, delta, reverse=True) != before:
        raise ValueError("reverse mismatch")
    return before, after, delta


def manifest():
    return {"scope": "isolated-preparation-only", "release_authorized": False,
            "source": BASE, "baseline_sha256": LIVE, "candidate_sha256": CANDIDATE,
            "patch_sha256": PATCH, "unchanged_config_sha256": CONFIG,
            "route": "GET /gis", "static_path": "/coordinate_converter%20Claude.html"}


def prepare():
    before, after, delta = materials()
    directory = Path(tempfile.mkdtemp(prefix="gis-delivery-review-"))
    for label, data in [("original.py", before), ("candidate.py", after),
                        ("delivery.patch", delta),
                        ("manifest.json", (json.dumps(manifest(), indent=2) + "\n").encode())]:
        target = directory / label
        with target.open("xb") as output:
            output.write(data)
        target.chmod(0o600)
        if target.read_bytes() != data:
            raise ValueError("packet verification failed")
    return directory


if __name__ == "__main__":
    print(prepare())
