# Build334 — REVIEW GPT-SOSTITUTIVA

06/12/2026. Source full SHA 599be4d31943f02b2bbf76e9a982c721fd96ba2c, remote source ref verified and exact content-addressed runtime verified. Blob 65a4c3b11ae375be3457b6de4502e33a5c003f2b; SHA256 bfd11117674d17164d839875ed670008c2e54a360d84c0ce991dc8448d2debdd.

DELICATO scoped fix-forward from operator feedback. Regola B checks:
- Lifecycle: REC opens/reopens and uses existing fresh fix only; no implicit sensor activation. Explicit Start retains one watcher; first-fix pending cleared on disarm; minimize remains foreground-only; pause, stop, hidden/pagehide and existing lock handling retained. Existing compass adapter unchanged; toggle explicitly requests permission and can stop adapter. No invented orientation reading or accuracy claim.
- Camera: reuse existing usable-map geometry and canonical render anchor, preserving converted point and zoom; manual neutral-map gesture suspends follow without stopping REC. First-fix and optional auto-center remain forced-offline only, not dependent on recorded sampling; current tool-busy guard reused. Existing direction-up restrictions retained; no new GPS or provider calls.
- Storage and network: exact comparisons confirm unchanged journal, spatial codec, sensor adapter, rotation, tile hydration and raster continuity; no changes to data schema, cache write policy, or OPSEC. Syntax PASS.
- QA on exact source: targeted 17/17; regressions panel 24/24, zoom 15/15, Gecko 11/11, WKWebView 11/11; 78/78 total. Isolated synthetic fixtures. No physical sensor/device certification; WebKit not physical iOS Safari; operator observation and independent reviewer post-hoc remain pending. Review GPT-sostitutiva scoped PASS; no operator PASS.
- Prior Build333 LIVE ABQA transport incomplete. Deploy followed by direct scoped ABQA remains required; no closure asserted.
