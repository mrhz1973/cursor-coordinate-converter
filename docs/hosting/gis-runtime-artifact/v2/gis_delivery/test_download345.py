"""Check 345 against the deployed delivery code in a disposable Mac lab."""
import json
import os
from pathlib import Path
import sys
import tempfile

import prepare as p
import rehearse as lab

MERGE = "866c128345cae5becf736db41571ce7156ef1491"
DIGEST = "96170c2bb917d9d2eec1028618760a971fe2fcbeb6a6193c3c5272b71783d6ee"


def main():
    if not __debug__ or sys.platform != "darwin" or os.geteuid() == 0 or sys.argv[1:]:
        raise ValueError("ordinary local Mac fixture only")
    _, code, _ = p.materials()
    docs = lab.Documents()
    data = p.pinned(MERGE, "coordinate_converter Claude.html", DIGEST)
    docs.docs[345] = data
    docs.build = 345
    with tempfile.TemporaryDirectory(prefix="gis-slow345-") as temp:
        root = Path(temp)
        pair = lab.tls(root)
        path = root / p.NAME
        path.write_bytes(code)
        with lab.running(lab.static_backend(docs)) as backend:
            with lab.gateway(path, p.CANDIDATE, backend) as (port, _):
                result = lab.download(pair, port, data, slow=True)
    assert result["exact"] and not result["appended_504"] and not root.exists()
    print(json.dumps(dict(scope="LOOPBACK_ONLY", candidate=345, merge=MERGE,
                          proxy_sha256=p.CANDIDATE, release_authorized=False,
                          fixture_removed=True, response=result), indent=2))


if __name__ == "__main__":
    main()
