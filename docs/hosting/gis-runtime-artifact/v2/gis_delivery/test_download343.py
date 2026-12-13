"""Check 343 against the deployed delivery code in a disposable Mac lab."""
import json
import os
from pathlib import Path
import sys
import tempfile

import prepare as p
import rehearse as lab

MERGE = "6a441bb860cbe7ab13ea4360b4eaeaca444eb3c7"
DIGEST = "320215580a64b9d91b768331a9243ee83b2e7785c9bbcce5b403e8c36f2867a2"


def main():
    if not __debug__ or sys.platform != "darwin" or os.geteuid() == 0 or sys.argv[1:]:
        raise ValueError("ordinary local Mac fixture only")
    _, code, _ = p.materials()
    docs = lab.Documents()
    data = p.pinned(MERGE, "coordinate_converter Claude.html", DIGEST)
    docs.docs[343] = data
    docs.build = 343
    with tempfile.TemporaryDirectory(prefix="gis-slow343-") as temp:
        root = Path(temp)
        pair = lab.tls(root)
        path = root / p.NAME
        path.write_bytes(code)
        with lab.running(lab.static_backend(docs)) as backend:
            with lab.gateway(path, p.CANDIDATE, backend) as (port, _):
                result = lab.download(pair, port, data, slow=True)
    assert result["exact"] and not result["appended_504"] and not root.exists()
    print(json.dumps(dict(scope="LOOPBACK_ONLY", candidate=343, merge=MERGE,
                          proxy_sha256=p.CANDIDATE, release_authorized=False,
                          fixture_removed=True, response=result), indent=2))


if __name__ == "__main__":
    main()
