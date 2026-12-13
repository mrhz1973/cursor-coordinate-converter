"""Check 344 against the deployed delivery code in a disposable Mac lab."""
import json
import os
from pathlib import Path
import sys
import tempfile

import prepare as p
import rehearse as lab

MERGE = "ced45ee71b58bb18e53f60d1453e392821214bab"
DIGEST = "83322445e21d1862f2363458da85683c080705cc7bd5890d8026fa1b8144ab5a"


def main():
    if not __debug__ or sys.platform != "darwin" or os.geteuid() == 0 or sys.argv[1:]:
        raise ValueError("ordinary local Mac fixture only")
    _, code, _ = p.materials()
    docs = lab.Documents()
    data = p.pinned(MERGE, "coordinate_converter Claude.html", DIGEST)
    docs.docs[344] = data
    docs.build = 344
    with tempfile.TemporaryDirectory(prefix="gis-slow344-") as temp:
        root = Path(temp)
        pair = lab.tls(root)
        path = root / p.NAME
        path.write_bytes(code)
        with lab.running(lab.static_backend(docs)) as backend:
            with lab.gateway(path, p.CANDIDATE, backend) as (port, _):
                result = lab.download(pair, port, data, slow=True)
    assert result["exact"] and not result["appended_504"] and not root.exists()
    print(json.dumps(dict(scope="LOOPBACK_ONLY", candidate=344, merge=MERGE,
                          proxy_sha256=p.CANDIDATE, release_authorized=False,
                          fixture_removed=True, response=result), indent=2))


if __name__ == "__main__":
    main()
