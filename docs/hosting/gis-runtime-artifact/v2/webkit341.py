"""Optional macOS WKWebView check on the exact local Build341 package."""
import os
from pathlib import Path
import subprocess
import sys

from test341_lab import TestOnlyServer, read341, running

if __name__ == "__main__":
    site = read341(Path(os.environ["GIS_V2_TEST341_PACK"]) / "test-341")
    with running(TestOnlyServer(site, None)) as srv:
        url = "http://" + srv.authority + "/gis?v=341"
        result = subprocess.run(["swift", str(Path(__file__).with_name("webkit341.swift")), url],
                                stdin=subprocess.DEVNULL, timeout=90)
        sys.exit(result.returncode)
