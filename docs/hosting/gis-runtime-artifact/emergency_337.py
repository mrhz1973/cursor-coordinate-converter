"""Pinned offline-only recovery of the first 337 -> 345 transaction.

The original backup is immutable. Recreate the separate rescue image from
its reviewed delta with no Git, path, network or caller-supplied recipe.
"""
import hashlib

import publication_model as m

ORIGINAL = m.Identity(
    source_commit="02b5a7b80305057300b66047eaa940a59127281e",
    git_blob_oid="073ec70d00d6131ba80739715e296c3b1057c2eb",
    sha256="40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960",
    size_bytes=11557899,
    build=337,
    block_id="GPS-REC-HUD-A")
TARGET = m.Identity(
    source_commit="1ed89672d82b1e6c1fa552da537775c89cc4349f",
    git_blob_oid="e46960b9cbf67061494da8f61af2447f26ad560d",
    sha256="96170c2bb917d9d2eec1028618760a971fe2fcbeb6a6193c3c5272b71783d6ee",
    size_bytes=11576980,
    build=345,
    block_id="GIS-GPS-RECOVERY-A")
RESCUE = m.Identity(
    source_commit="3a2e866072057d498ca21e8138790c40ab681f44",
    git_blob_oid="9ba1ebdebe7acbee0062547c72b2ad00ee711e2b",
    sha256="67a7f733c83b4641afba0f6d7b39e321df82b52e4c249ce209474f52d8ae9a6b",
    size_bytes=11558891,
    build=337,
    block_id="GIS-EMERGENCY-337E")

# Zero-based lines in the original, lines removed, UTF-8 lines inserted.
DELTA = (
    (7, 0, (
        "<link rel=\"icon\" href=\"data:,\">",
    )),
    (13, 1, ()),
    (13890, 1, (
        "        <span class=\"net-label\">Offline</span>",
    )),
    (19937, 1, (
        "    \"tip.netStatus\":\"Cambia modalità di rete. L’avvio è sempre offline.\",",
        "    \"net.allowTitle\":\"Attivare la rete fino alla chiusura o alla ricarica?\",",
        "    \"net.allowBody\":\"I servizi online possono ricevere coordinate e area visualizzata, anche durante il caricamento automatico di mappe e quote. OPSEC e i consensi dei singoli servizi restano validi. Puoi tornare offline da Impostazioni.\",",
    )),
    (25632, 1, (
        "  // A stored false may be a legacy default. It is a preference, never consent.",
        "  forceOffline: true,",
        "  _savedForceOffline: true,",
    )),
    (27159, 2, (
        "const APP_BUILD_ID = \"GIS-EMERGENCY-337E\";",
        "const APP_BUILD_DETAIL = \"Copia di emergenza 337E. Avvio offline e accesso alla rete solo su richiesta.\";",
    )),
    (27170, 1, (
        "    const compact=document.getElementById(\"appBuildMobile\");if(compact){compact.textContent=\"B\"+APP_BUILD_NUM+\"E\";compact.setAttribute(\"aria-label\",buildDisp);compact.title=buildDisp}",
    )),
    (29600, 1, (
        "        forceOffline: state._savedForceOffline,",
    )),
    (79934, 1, (
        "      batchClosed: !!state.batchClosed, forceOffline: state._savedForceOffline, mapZoom: state.mapZoom || 11,",
    )),
    (83344, 0, (
        "// One path for both controls. Do not persist a grant or change OPSEC.",
        "async function setSessionOffline(offline, event){",
        "  syncForceOfflineCheckbox();",
        "  if (!event.isTrusted || offline === state.forceOffline) return;",
        "  if (!offline){",
        "    const ok = await showOpsecStrictConfirmDialog(",
        "      tIt(\"net.allowTitle\"), tIt(\"net.allowBody\"), true);",
        "    if (!ok) return;",
        "  }",
        "  state.forceOffline = offline;",
        "  state._savedForceOffline = offline;",
        "  saveStore();",
        "  updateNetStatus();",
        "  if (!state.lastPoint && state.viewCenter){",
        "    renderTileMap(state.viewCenter.lat, state.viewCenter.lon, state.mapZoom || 11);",
        "  }",
        "}",
        "",
    )),
    (83797, 5, (
        "    netBtn.addEventListener(\"click\", ev => setSessionOffline(!state.forceOffline, ev));",
    )),
    (83826, 7, (
        "    chkOff.addEventListener(\"change\", ev => setSessionOffline(!!ev.target.checked, ev));",
    )),
    (106076, 0, (
        "    if (d._networkOptIn && !ev.isTrusted) return;",
    )),
    (106085, 1, (
        "function showOpsecStrictConfirmDialog(title, body, networkOptIn = false){",
    )),
    (106088, 0, (
        "  // A second request must never replace the question or its resolver.",
        "  if (_opsecStrictConfirmResolve || d?.open) return Promise.resolve(false);",
    )),
    (106097, 0, (
        "    d._networkOptIn = networkOptIn;",
    )),
    (106101, 1, (
        "      const focusId = networkOptIn ? \"opsecStrictConfirmCancel\" : \"opsecStrictConfirmOk\";",
        "      try { document.getElementById(focusId)?.focus(); } catch(_){}",
    )),
    (108912, 1, (
        "      if (typeof stored.settings.forceOffline === \"boolean\") state._savedForceOffline = stored.settings.forceOffline;",
    )),
)


def reconstruct(original):
    original.validate()
    m.require(original.identity == ORIGINAL, "wrong emergency source")
    lines = original.content.split(b"\n")
    for start, removed, added in reversed(DELTA):
        lines[start:start+removed] = [line.encode("utf-8") for line in added]
    result = m.Snapshot(RESCUE, b"\n".join(lines))
    result.validate()
    header = f"blob {len(result.content)}\0".encode("ascii")
    m.require(hashlib.sha1(header + result.content).hexdigest() == RESCUE.git_blob_oid,
              "emergency blob mismatch")
    return result


def emergency_needed(baseline, target):
    """No ordinary release to 337E or use of a lookalike in this transition."""
    m.require(target.sha256 != RESCUE.sha256 and target.block_id != RESCUE.block_id,
              "emergency image is not a release")
    if (baseline.sha256 in (ORIGINAL.sha256, RESCUE.sha256) or
            baseline.block_id == RESCUE.block_id or target.sha256 == TARGET.sha256 or
            target.block_id == TARGET.block_id):
        m.require(baseline in (ORIGINAL, RESCUE) and target == TARGET,
                  "unrecognized first release or recovery identity")
        return True
    return False
