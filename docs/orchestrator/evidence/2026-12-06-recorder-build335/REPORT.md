# Build335 — GPS recorder operator rework, local candidate qualification

06/12/2026. Base main 397a78d7c4eacec3c298a1d75aecfe0034c6fb1d; live Build334 / source 599be4d31943f02b2bbf76e9a982c721fd96ba2c / deployed 35f9e5b5877224bc9e3793c105eae5cd0f9bd5e5 / SHA256 bfd11117674d17164d839875ed670008c2e54a360d84c0ce991dc8448d2debdd. Same DELICATO block; operator QA rework requested. No new WU. This commit is a candidate; not a deployed version.

## Runtime candidate
Build335 GPS-TRACK-RECORDING-A-FIX4, 11539021 bytes, SHA256 8a674292336cf6ea581ec0fa689d3a63a54058c9fb3acb897ccf030ce5d9f5fa. R2 reconstructed on Mac byte-identical from canonical base and the four sources in ../2026-12-06-recorder-rework-r2/REPORT.md, SHA256 62ce93c101ea128ca53cff03dc3c5e5e4a1cad2812f0642f6818a45109b9bc10. R3 builder changes only style dialog lifecycle, scoped close/stacking and release metadata. Main script syntax PASS. Style dialog nonmodal in GIS and modal with backdrop outside GIS, canonical close button and per-dialog cancel. Existing runtime single HTML.

Online is ordinary; no automatic forceOffline changes. Autocenter and orientation independent of network, existing tile/network/consent policy maintained. REC toggle/minimize, magnetic dock, mobile build marker, fields, style preview and canvas, editable live settings with autosave/history five levels, sampling steppers, direction projection, compass permission/availability indication, final naming/actions after Stop. See operator contract ../2026-12-06-recorder-operator-rework/REPORT.md and R2 report for detail.

## QA evidence
R2 Windows: 29 prior cases plus 28 new on exact R2 (ownership 10, recovery 9, KMZ 9), all PASS. Initial recovery run used obsolete REC-open oracle; corrected test to only open when closed. Windows session then disconnected; Mac fallback authorized, exact R2 reconstructed.

R3 Edge macOS 158, isolated profiles and loopback, synthetic GPS/compass, no operational data, secondary requests blocked; all six final runs on exact candidate SHA:
- REWORK-MAC-RESULTS.json: 19/19, includes context-aware modal and scoped cancel with simulated non-GIS context, online follow and orientation, actual canvas style, history, finalization, drag/dock, mobile dimensions.
- EXTRA-MAC-RESULTS.json: 7/7, preferences/append overlap/abort rollback and reload.
- LEGACY-MAC-RESULTS.json: 4/4, waypoint/track/polygon roundtrip, 50k import.
- OWNERSHIP-MAC-RESULTS.json: 10/10, two real tabs, Web Locks and IDB, pause/retry/recovery and reset exclusion.
- RECOVERY-MAC-R2-RESULTS.json: 9/9, real pointer drag/resize, touch emulation, rollback to exact Build334 and return, no-lock fallback, reset.
- KMZ-MAC-RESULTS.json: 9/9, compressed KMZ and CRC, GPS denial, pending commit retry, backup/restore/reset and viewport; scope string inherited Windows from old runner but browser UA confirms actual Mac.

Total 58/58, zero exceptions/console errors. First recovery run incomplete 6/9 (both reset requests rejected); guard rejects while peer refresh is active. Oracle now waits for idle after peer closure; same runtime, final full pass. Prior incomplete receipt retained with local stack path omitted. Adapter syntax error fixed before first residual execution. No physical GPS/compass, Safari/iPhone hardware or transport stability certified. No-lock browsers read/backup only. Barometer unavailable/unqualified. Panel dimensions persisted separately from settings history; rotated view consultation only. Existing transport intermittent finding remains open. P0 not applied, DTM HOLD.

## Reproduction
Obtain exact Build334 HTML as identity.html and the four pinned R2 files from prior report; run R1/R2 builders, then prepare-rec-release-r3.cjs in same parent. Verify receipts and candidate SHA. Mac adapters and actual executed runners/tests are included. Rollback runner uses exact identity.html in parent directory. Original sources referenced by adapters are the pinned R2, navigation and ownership evidence folders. All QA isolated from operational profiles. No credentials, routes or personal data included.

## Gate
Candidate QA PASS scoped. REVIEW GPT-SOSTITUTIVA (or external reviewer) from raw@FULL_SHA still required before promotion to main/deploy. No review PASS or release claimed here.
