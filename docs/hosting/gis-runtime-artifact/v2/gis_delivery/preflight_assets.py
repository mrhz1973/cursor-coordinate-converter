"""Read-only comparison of the live private GIS gateway with the verified review base."""
import hashlib
import json
import os
from pathlib import Path
import re
import stat

SITE = Path("/etc/nginx/sites-enabled/goi-ors-gateway")
TARGET = Path("/etc/nginx/sites-available/goi-ors-gateway")
ASSETS = Path("/etc/nginx/snippets/goi-gis-https443.assets.conf")
BEFORE = "b57501bb9306127c6aef551a4afd8ecc720922ccb4979d8ab5461303478f5fd5"
AFTER = "21230c6d00dc1ad9b256e1acf826b46531d283c29bc1c8a8f87a49d0fe7bb163"
ASSETS_SHA256 = "20d2ea215763d5fd8fc55b50d9ed30b8a4cfb6a4d8c0a6a2f5ce676672db04e9"
PINS = {
    Path("/etc/nginx/snippets/goi-gis-https443.common.conf"):
        "35702da28f71a7ab59574784af6ed1dc430e60d80c26e4bd8f31f31284f0f5c5",
    Path("/etc/nginx/snippets/goi-gis-https443.locations.conf"):
        "f01bba43f03d3b90aa35da4f70cd60d9ef7b1e75b8b4084796197abf938e9ab6",
    Path("/opt/goi-gis-https443/gis_same_origin_proxy.py"):
        "e1fe1de07af53890322d7326f639d9920b16a0da01979e9dd635d484ea8358ed",
}
MARKER = b"    include /etc/nginx/snippets/goi-gis-https443.locations.conf;\n"
ADDITION = b"    include /etc/nginx/snippets/goi-gis-https443.assets.conf;\n"
MAX_BYTES = 128 * 1024


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def read_pinned(path, expected):
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    with os.fdopen(fd, "rb") as handle:
        meta = os.fstat(handle.fileno())
        require(stat.S_ISREG(meta.st_mode) and 0 < meta.st_size <= MAX_BYTES,
                "unexpected file type or size: " + path.name)
        data = handle.read(MAX_BYTES + 1)
    require(len(data) == meta.st_size and digest(data) == expected,
            "baseline digest mismatch: " + path.name)
    return data


def inspect():
    require(SITE.resolve(strict=True) == TARGET, "unexpected enabled gateway target")
    base = read_pinned(TARGET, BEFORE)
    for path, expected in PINS.items():
        read_pinned(path, expected)
    require(not os.path.lexists(ASSETS), "GIS asset fragment already exists")
    require(len(re.findall(rb"(?m)^\s*server\s*\{", base)) == 1
            and b"listen 100.99.54.93:443 ssl;" in base
            and b"server_name ionos-n8n-new.tailc01234.ts.net;" in base
            and base.count(MARKER) == 1 and ADDITION not in base,
            "unexpected private HTTPS server block")
    proposed = base.replace(MARKER, MARKER + ADDITION, 1)
    require(digest(proposed) == AFTER and proposed.replace(MARKER + ADDITION, MARKER, 1) == base,
            "proposed file is not the reviewed reversible change")
    return {"status": "GIS_GATEWAY_BASELINE_MATCH", "before_sha256": BEFORE,
            "proposed_sha256": AFTER, "expected_assets_sha256": ASSETS_SHA256,
            "auxiliary_pins_matched": len(PINS), "asset_fragment_absent": True,
            "write_operations": 0, "release_authorized": False}


if __name__ == "__main__":
    try:
        print(json.dumps(inspect(), sort_keys=True))
    except (OSError, RuntimeError, ValueError) as error:
        print(json.dumps({"status": "GIS_GATEWAY_BASELINE_STOP", "reason": str(error),
                          "write_operations": 0, "release_authorized": False}, sort_keys=True))
        raise SystemExit(1)
