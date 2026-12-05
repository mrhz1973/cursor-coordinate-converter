# Build333 — fix-forward GPS recorder panel and zoom continuity

Base runtime Build332: deploy b9681327f60843bd79afdfd99eaca32287b6cbc9, SHA256 150753ccfa2f4cf19268a5ffc5208feedca52825b713e0c9f568b2f046b64938. Base main 76400c0cb1fb4ea410776244b7f295b8f0db1077.

Operator feedback: REC controls, mobile layout, explicit export and orientation, blinking active REC and real accuracy indicator; persistent dark discontinuity during zoom in/out. Both deltas packaged in one standalone HTML update to avoid multiple live versions.

Build333 GPS-TRACK-RECORDING-A-FIX1 SHA256 e52aaa14c366621a5f37a3edd8bca9674e3e364e7bedb38f393b7a8a8abc3161, 11510679 bytes.

Panel: visible gear switches between settings and main; primary controls remain; one minimize button, explicit Pause/Stop; proportional +/- with viewport clamp; touch targets; export chooser opens only by request; direct north/direction selection uses already qualified compass or valid GPS course. Accuracy bands are UX thresholds, no fabricated satellite count/fix. Blinking red REC only during active watcher; reduced motion respected.

Zoom: capture already decoded basemap before URL/DOM teardown; project retained tiles at target zoom with antimeridian handling; bounded transient 80-tile raster atlas, 4 MP underlay, integer backing-pixel edges; 180 ms fade only over completely covered tiles, remove when exact tiles ready. Cache-only parent preparation max 40 adjacent tiles, two jobs across generations, no new endpoint/network or cache writes. Retained pixels invalidated by layer/policy changes; missing exact tiles remain marked missing. No false coverage promise beyond available decoded/cached material. Scope north-up GIS; existing rotated-view restrictions unchanged.

QA on exact SHA: Chromium panel 24/24 and zoom 15/15; Firefox 11/11; WKWebView 11/11; total 61/61. Isolated profiles/loopback, synthetic GPS and raster, CSP. Zoom tests include 1.2 s delay, first wider view, in/out, rapid changes, wheel, cache miss, layer and OPSEC invalidation, fractional/wrap math, mobile pinch; sampled underlay pixels, not universal physical display certification. Firefox seam alpha 191 on prior experimental SHA corrected by shared integer backing-pixel boundaries; exact final SHA passes. WKWebView is not physical iOS/Safari certification. Physical sensor and human visual verification remain pending.

Static checks: journal, spatial codec, sensor adapter, tile hydration, cache read, recording lifecycle unchanged except immediate unavailable-status UI refresh. Syntax PASS. New zoom module has no fetch, new endpoint, persistent storage write or sensor acquisition. Existing permissions, hidden/pagehide and explicit acquisition unchanged.

Reproduction: prepare.py from exact Build332 base in ../qa/build332.html with panel.css and controller.py; prepare-release.py from resulting build333.html using zoom-continuity.js/css. Final QA driver sources and receipts retained here. Review/deploy/LIVE QA recorded separately. Build332 previous ABQA LIVE was INCOMPLETE (transport/readiness); operator feedback is not a PASS.
