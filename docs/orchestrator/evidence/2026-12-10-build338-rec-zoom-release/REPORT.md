# Build338 — REC mobile e continuita zoom-out, candidato

10/12/2026. HEAD pre-pass c0b2ac0c8fe23575fdec28ed6a0a9eb020d0092e verificata da Windows. GitHub includeva il nuovo candidato UX mobile R2, riallineato prima della composizione. Build337 resta LIVE fino a deploy attestato.

## Identita
Runtime candidato Build338 / GPS-REC-HUD-A, ed5878f9d37eecc4aa4309bc7fed51609904e5636558a3da838ba0c9f39cb9d0, 11.562.774 byte. Due delte sperimentali verificati sugli SHA precedenti e applicati in entrambi gli ordini con identita esatta; poi bump build e dettaglio, adeguamento X al metodo. [Manifest](MANIFEST.json), [delta](FINAL-DELTA.json), [review](REVIEW.md). Nessun runtime duplicato nelle evidenze.

## QA candidata finale
Edge Windows headless in profili isolati, GPS/compass e tile sintetiche, no provider reali. Sintassi inline 2/2 PASS. HUD 26/26 PASS (4 viewport, X standard CSS e layout, Autocentro, orientamento unico, impostazioni e sampling), finalizzazione 8/8 PASS, quattro suite zoom scoped PASS (100% nei campioni coperti da cache, pan, pinch, resize, cancellazione e gesti ravvicinati, fallback onesto per cache miss). [HUD](HUD-RESULTS.json) [Finish](HUD-FINISH-RESULTS.json) [Zoom](ZOOM-R2-RESULTS.json) [Supplemento](ZOOM-R2-SUPPLEMENT-RESULTS.json) [Regressione](ZOOM-R2-REGRESSION-QUALIFIED-RESULTS.json) [Gesti](ZOOM-R2-GESTURE-QUALIFIED-RESULTS.json). Tutti allo SHA finale, zero eccezioni/intercept errors e GPS implicito nei controlli pertinenti. Non sommare campioni sovrapposti.

Pre-review: due runner INCOMPLETE (transizioni touch/resize prima della convergenza scena/viewport); conservati, aggiunta precondizione osservabile e attesa settle senza ridurre assert. Review X: primo runner si fermava sulla vecchia asserzione SVG, incompatibile col requisito nuovo; conservato, sostituita solo tale asserzione con test di classe, pseudo-elemento visibile, assenza SVG, geometria e comportamento invariati. Tutte sei suite rieseguite sullo SHA definitivo.

## Gate
CANDIDATE_QA_PASS_SCOPED; review sostitutiva locale completata, verifica blob pubblicato necessaria prima di preflight/deploy. Non installata. Cartografie e cache escluse; precedente esito admin ignoto e ultime verifiche Google/Bing HTTPS 404. Nessun cambio privilegi, Nginx, OPSEC o dati operativi. QA finale operatore soltanto dopo deploy e ABQA LIVE. P0 non applicato, DTM HOLD.
