"""Check the V2 proposal against the frozen sources. Never authorizes a release."""
import ast
import hashlib
import json
from pathlib import Path

from origin import PINS, TEST_BYTES, TEST_SHA, model
import prepare_v2_local as prep
import emergency_337 as emergency

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
REQUIRE = model.require


def binding(file):
    tree = ast.parse(file.read_text())
    values = [ast.literal_eval(n.value) for n in tree.body if isinstance(n, ast.Assign)
              and any(isinstance(k, ast.Name) and k.id == "BIND" for k in n.targets)]
    REQUIRE(len(values) == 1, "ambiguous LIVE bind")
    return values[0]


def check(layout):
    REQUIRE(layout["scope"] == "GIS_ONLY_V2_DESIGN_LOCAL_EVIDENCE", "scope")
    REQUIRE(layout.get("test_disposition") == "HISTORICAL_PROPOSAL_RETIRED_LOCAL_QA_ONLY"
            and "ROLLBACK_337_NETWORK_AND_DEVICE_HOLD" in layout["blocked"],
            "single-address or rollback hold lost")
    REQUIRE(all(layout[k] is False for k in ("install_authorized", "release_authorized",
                                             "production_ready")), "proposal cannot authorize")
    old = json.loads((ROOT / "production-candidate/MANIFEST.json").read_bytes())
    live, test = layout["preserve_live"], layout["isolated_test_proposal"]
    REQUIRE(live["baseline"] == old["baseline"] and live["future_candidate"] == old["first_release"]
            and live["baseline"]["build"] == 337 and live["future_candidate"]["build"] == 345
            and live["future_candidate"]["supersedes_build"] == 344
            and live["future_candidate"]["authorization"] is False
            and old["production_authorized"] is False and old["phase2_transition"]["release_hold"] is True,
            "LIVE identity or release hold")
    recovery = live["emergency_recovery"]
    REQUIRE(recovery == old["emergency_recovery"] and recovery["original"] == live["baseline"]
            and recovery["identity"] == vars(emergency.RESCUE)
            and recovery["applies_to"] == vars(emergency.TARGET)
            and all(live["future_candidate"][key] == val for key, val in recovery["applies_to"].items())
            and recovery["ordinary_target"] is recovery["automatic_retry"] is recovery["authorization"] is False
            and recovery["independent_new_approval_required"] is True
            and recovery["private_mode"] == "0600" and recovery["recipe"] == "emergency_337.py",
            "private recovery only")
    REQUIRE(live["backend"] == old["runtime_bind"] and live["service"] == old["legacy"]["service"]
            and live["dropin"] == old["phase2_transition"]["phase1_dropin"]
            and live["phase1"] == old["phase2_transition"]["phase1_root"]
            and live["unchanged_public_origins"] is True, "LIVE invariant")
    REQUIRE(live["http_path"] == "/coordinate_converter%20Claude.html"
            and live["https_path"] == test["runtime_route"] == "/gis", "route drift")
    REQUIRE(binding(ROOT / "static_service.py") == (live["backend"]["host"], live["backend"]["port"]),
            "existing service bind mismatch")
    REQUIRE(test["reserved_existing_ports"] == [443,8000,8443]
            and test["port_candidate"] == 9443 and test["port_candidate"] not in
            test["reserved_existing_ports"] and test["port_candidate"] != live["backend"]["port"],
            "candidate conflicts with existing origin")
    REQUIRE(test["service"] == "tmar-gis-v2-test.service" and test["service"] != live["service"]
            and test["code"] == "/opt/tmar-gis-v2" and test["public"] == "/var/lib/tmar-gis-v2/test/public",
            "separate GIS-only layout")
    REQUIRE(test["approved_origin"] is None and test["activation"] == "HOLD"
            and test["qualified_TLS"] is False and test["additional_network_access"] is False
            and test["credential_store"] == "unassigned", "TEST not qualified")
    REQUIRE(model.Identity(**test["candidate"]) == prep.DEV
            and test["candidate"]["sha256"] == TEST_SHA
            and test["candidate"]["size_bytes"] == TEST_BYTES
            and test["asset_sha256"] == PINS, "TEST identity")
    REQUIRE(layout["boundaries"] == old["excluded"] and
            "LEGACY_RETIREMENT_EXECUTION_POLICY_BLOCKED" in layout["blocked"]
            and "BOOT_NETWORK_FINDING" in layout["blocked"], "hold lost")
    pins = layout["depends_on_files"]
    REQUIRE(set(pins) == {"production-candidate/MANIFEST.json", "production-candidate/SHA256.json",
                           "static_runtime.py", "static_service.py", "publication_model.py",
                           "release_config.py", "artifact_publisher.py", "endpoint_readiness.py",
                           "emergency_337.py", "release_authority.py", "verify_build345_evidence.py",
                           "v2/origin.py"}, "source inventory")
    for name, pin in pins.items():
        REQUIRE(hashlib.sha256((ROOT / name).read_bytes()).hexdigest() == pin, name)


if __name__ == "__main__":
    layout = json.loads((HERE / "LAYOUT.json").read_bytes())
    check(layout)
    negative = [
        ("isolated_test_proposal", "port_candidate", 8000),
        ("isolated_test_proposal", "approved_origin", "https://localhost"),
        ("isolated_test_proposal", "public", layout["preserve_live"]["phase1"]),
        ("isolated_test_proposal", "service", layout["preserve_live"]["service"]),
        ("isolated_test_proposal", "candidate", layout["preserve_live"]["baseline"]),
        ("preserve_live", "https_path", "/test"),
        ("preserve_live", "future_candidate", {**layout["preserve_live"]["future_candidate"], "build": 342}),
        ("preserve_live", "future_candidate", {**layout["preserve_live"]["future_candidate"], "build": 343}),
        ("preserve_live", "future_candidate", {**layout["preserve_live"]["future_candidate"], "build": 344}),
        ("preserve_live", "emergency_recovery", {**layout["preserve_live"]["emergency_recovery"], "ordinary_target": True}),
        ("preserve_live", "emergency_recovery", {**layout["preserve_live"]["emergency_recovery"], "automatic_retry": True}),
        ("preserve_live", "future_candidate", {**layout["preserve_live"]["future_candidate"], "supersedes_build": 342}),
        ("preserve_live", "future_candidate", {**layout["preserve_live"]["future_candidate"], "authorization": True}),
        ("preserve_live", "unchanged_public_origins", False),
        ("depends_on_files", "v2/origin.py", "0" * 64),
    ]
    for section, key, value in negative:
        try:
            check({**layout, section: {**layout[section], key: value}})
        except model.Stop:
            continue
        raise SystemExit("unexpected acceptance: " + key)
    holds = [("blocked", [v for v in layout["blocked"] if not v.startswith("ROLLBACK_337_")]),
             ("test_disposition", "ACTIVE"), ("release_authorized", True)]
    for key, value in holds:
        try:
            check({**layout, key: value})
        except model.Stop:
            continue
        raise SystemExit("unexpected acceptance: " + key)
    print("structural checks PASS, rejected", len(negative) + len(holds), "variants, installation HOLD")
