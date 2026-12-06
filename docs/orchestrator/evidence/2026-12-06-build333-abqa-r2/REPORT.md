# Build333 — ABQA LIVE R2: transfer diagnostic and HTTPS-origin replay
06/12/2026. Runtime unchanged: Build333 source 58ba1097f21b91f6a3e9996e8a1eef05decc6d77, deployed dcf590c6841dd948ab45be58ac426e267cab14e3, SHA256 e52aaa14c366621a5f37a3edd8bca9674e3e364e7bedb38f393b7a8a8abc3161, 11510679 bytes.

## Direct HTTPS checks
Dedicated deploy account, existing SSH authorization; server-side curl used canonical TLS hostname and existing Tailscale server address, no certificate bypass. Full decoded body SHA256 matched the release. Compressed HTTP 200 response: 2815655 bytes in 0.182415 seconds in the server-side timing sample. Helper status active, same deployed hash. No server or network configuration changed.

Mac actual browser navigation: HTTP 200 gzip; direct document transfer received 2910712 decoded bytes before readiness timeout (125 s budget). DOM still loading, gis-boot active, APP_BUILD_NUM undefined, runtime not initialized, no document-completion event. 0/17 functional cases. ABQA LIVE remains INCOMPLETE, not a runtime functional failure or PASS. Windows connector returned SSE 429. No installed browser located under the dedicated VPS account or checked system paths. Earlier incomplete R1 remains preserved. The observed bottleneck is before initialization on the Mac route; generalize neither to all clients nor to a particular network component.

## Complementary secure-origin response replay
CDP explicitly fulfilled the document from the locally held release HTML whose SHA256 matches the complete live HTTPS response verified on VPS. Same HTTPS origin and secureContext=true; restrictive CSP, isolated fresh profiles, synthetic GPS and raster inputs; no direct document transport in these replay tests. Panel 24/24, zoom 15/15, total 39/39 PASS, zero JS exceptions, console errors or intercepted secondary requests. Not direct LIVE ABQA and does not substitute the required gate. Prior local exact-file 61/61 remains separate evidence.

No production runtime changes, no physical sensors or operational archives used. NEXT: reliable direct HTTPS browser completion on an authorized client, scoped ABQA LIVE, then operator acceptance. No closure or new build.
