"""Assemble local, unapproved GIS snapshots from exact Git objects.

No service, installation, promotion, production credentials or approval records.
Output is a fresh private sibling of the synchronized local checkout.
"""
from dataclasses import asdict
import json
import os
from pathlib import Path
import shutil
import tempfile

from git_authority import GitAuthority
import prepare_artifact as prep
import publication_model as model
import static_runtime as static

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[2]
DEV = model.Identity("e3d9d0ff97edd1f163ba61712880ead7d09acc67",
                     "9b44aeadaef63967559613ef72900b91fbdb4bfd",
                     "18fd5da01b97cba0366c5a7c6697b9004c64563e3e3f55ea79a1430da36240c5",
                     11564297, 340, "GPS-REC-A11Y-A")


def snapshot(identity):
    ref = identity.source_commit
    entry = prep.git(REPO, "ls-tree", "-z", ref, "--", model.RUNTIME)
    model.require(entry == ("100644 blob " + identity.git_blob_oid + "\t" +
                            model.RUNTIME + "\0").encode(), "unexpected source tree entry")
    value = model.Snapshot(identity, prep.git(REPO, "cat-file", "blob", identity.git_blob_oid))
    value.validate()
    return value


def write_new(dest, body, mode):
    with dest.open("xb") as f:
        f.write(body)
    dest.chmod(mode)


def dev_head():
    ref = "refs/heads/candidate/gis-rec-a11y-340"
    model.require(prep.line(REPO, "ls-remote", "--exit-code", "origin", ref) ==
                  DEV.source_commit + "\t" + ref, "development branch drift")


def sources():
    model.require(os.geteuid() != 0, "unprivileged rehearsal only")
    spec = json.loads((HERE / "production-candidate/MANIFEST.json").read_bytes())
    model.require(spec["production_authorized"] is False and
                  spec["first_release"]["authorization"] is False, "wrong fixture")
    old = snapshot(model.Identity(**spec["baseline"]))
    dev = snapshot(DEV)
    authority = GitAuthority(REPO)
    main = authority.fresh_main()
    first = spec["first_release"]
    data, packet = prep.candidate(
        REPO, first["source_commit"], main, first["git_blob_oid"], first["sha256"],
        first["size_bytes"], first["build"], old.identity.block_id)
    new = model.candidate_identity(packet, data)
    model.require([v.identity.build for v in (old, new, dev)] ==
                  [337, 339, 340], "wrong build sequence")
    prep.git(REPO, "merge-base", "--is-ancestor", first["source_commit"], DEV.source_commit)
    dev_head()
    assets = {}
    for row in spec["public_files"]:
        path = row["path"]
        if path == model.RUNTIME:
            continue
        route = "/" + path
        model.require(route in static.ASSETS, "asset not allowed")
        body = prep.git(REPO, "show", old.identity.source_commit + ":" + path)
        model.require(len(body) == row["bytes"] and model.sha(body) == row["sha256"],
                      "asset pin mismatch")
        for ref in (main, DEV.source_commit, first["source_commit"]):
            model.require(prep.git(REPO, "show", ref + ":" + path) == body, "asset drift")
        assets[route] = body
    model.require(set(assets) == set(static.ASSETS) and len(assets) == 5,
                  "incomplete asset set")
    return old, new, dev, assets, authority, main, packet


def populate(public, runtime, assets):
    runtime.validate()
    public.mkdir(mode=0o700)
    (public / "assets").mkdir(mode=0o700)
    write_new(public / model.RUNTIME, runtime.content, 0o644)
    for route, content in assets.items():
        leaf = static.ASSETS[route][0]
        model.require(Path(leaf).name == leaf and leaf not in ("", ".", ".."), "bad leaf")
        write_new(public / "assets" / leaf, content, 0o644)


def verify(public, runtime, assets):
    expected = {model.RUNTIME, *("assets/" + static.ASSETS[r][0] for r in assets)}
    actual = {p.relative_to(public).as_posix() for p in public.rglob("*")}
    model.require(actual == expected | {"assets"}, "unexpected public inventory")
    files = static.StaticFiles(public, os.geteuid())
    try:
        for route, body in {static.RUNTIME_PATH: runtime.content, **assets}.items():
            model.require(files.read(route)[0] == body, "readback mismatch")
    finally:
        files.close()


def prepare():
    old, new, dev, assets, authority, main, _ = sources()
    root = Path(tempfile.mkdtemp(prefix="TMAR-GIS-V2-local-", dir=REPO.parent))
    try:
        manifest = {"local_only": True, "release_authorized": False, "main": main,
                    "asset_sha256": {k: model.sha(v) for k, v in assets.items()},
                    "sites": {}}
        for name, runtime in (("reference-337", old), ("candidate-339", new), ("test-340", dev)):
            populate(root / name, runtime, assets)
            verify(root / name, runtime, assets)
            manifest["sites"][name] = asdict(runtime.identity)
        dev_head()
        model.require(authority.fresh_main() == main, "main changed while assembling")
        write_new(root / "LOCAL-ONLY.json",
                  (json.dumps(manifest, sort_keys=True, indent=2) + "\n").encode(), 0o600)
        return root
    except BaseException:
        shutil.rmtree(root)
        raise


if __name__ == "__main__":
    print(prepare())
