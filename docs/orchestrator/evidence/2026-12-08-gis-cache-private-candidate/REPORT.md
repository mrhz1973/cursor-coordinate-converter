# GIS — cache privata del documento statico: candidato, non distribuito

08/12/2026. Richiesta operatore: ottimizzare il caricamento della versione attuale. HEAD pre-pass verificata con git ls-remote 6b04cd3977342c9532608d6b7b0721d88541cb53. Build337 LIVE invariata, GPS-REC-HUD-A ABQA LIVE INCOMPLETE. Nessuna modifica VPS, ACL, TLS, firewall, servizi, dati operativi o monolite.

## Evidenze prestazioni

GET HTTPS Mac con curl compresso e TLS ordinario: HTTP 200, Cache-Control no-store, gzip, chunked; DNS 0,006249 s, connect 6,440338 s, TLS 6,975085 s, TTFB 7,398969 s, timeout 45,005287 s, 64.735 byte ricevuti, exit 28. Precedente Windows: 11.557.899 byte decodificati, 2.830.609 byte trasferiti, 1,852514 s, SHA Build337 esatto. Non browser QA. Causa intermittente non accertata.
Esperimento Edge locale isolato, HTML esatto Build337, 4/4 readiness 344–545 ms, zero GPS/compass. Gzip locale 2.119.131 byte. No-store 200+200, cache privata 200+304 e zero byte body. Non e una misura temporale sul VPS. [Ricevuta](BENCHMARK-RESULTS.json).

## Modifica candidata

Proxy e Nginx active. SHA dei file LIVE letti tramite accesso SSH ordinario dedicato, identici al pacchetto storico HTTPS: proxy ae32a22ac5b66fc4771e3d19d5fe7f89b34ce6ccfec0e1c02dc792a4165dc06d, locations f01bba43f03d3b90aa35da4f70cd60d9ef7b1e75b8b4084796197abf938e9ab6, common 35702da28f71a7ab59574784af6ed1dc430e60d80c26e4bd8f31f31284f0f5c5. [Manifest](MANIFEST.json).
Solo documento HTML canonico GET/HEAD 200/304: validazione content type/length/identity/body non vuoto, weak ETag SHA256, Vary Accept-Encoding, Cache-Control private/no-cache/max-age=0/must-revalidate. Nuovo header If-None-Match limitato alla location esatta /gis; non inoltrato al backend. Tag uguale: 304 senza body; tag diverso: documento corrente. API, errori e altri percorsi restano no-store. Nessuna modifica al common Nginx o alle guardie. Nessuna cache server-side. Cache privata implica persistenza locale del documento, da verificare rispetto a OPSEC e contenuto statico. [Proxy delta](proxy.patch) / [Nginx delta](nginx.patch).

## QA

8/8 test specifici PASS con proxy candidato, upstream sintetico loopback e runtime Build337 esatto: cold/warm, aggiornamento e rollback sintetici, HEAD, cachebuster, validator, errori e API no-store, Host/credenziali, validazione media/length/encoding. [Log](cache-tests.txt).
Regressione storica: 22 test totali, 19 PASS, 1 skip, 1 errore fixture storico 277 assente al path hardcoded, 1 FAIL slow headers. Il FAIL slow headers si riproduce sul proxy originale byte-identico (baseline 1 != 0, candidato 14 != 13). Non attribuire il finding al solo nuovo delta; regressione complessiva NON PASS. [Regressione](regression.txt) / [Baseline](baseline-slow.txt). Nginx integrato non testato, binario non disponibile sul Mac. Nessuna ABQA LIVE o review indipendente PASS.

## Gate

CANDIDATE_SCOPED_PASS / DEPLOY HOLD. Helper tmar-gis-release e standing authorization runtime non coprono sostituzione proxy/snippet/reload Nginx. Prima dell'applicazione: verificare OPSEC e assenza di dati operativi incorporati nel documento, collaudo Nginx isolato con gzip/200/304 e guardie, qualificare regressione residua, hash live, approvazione circoscritta e canale infrastrutturale autorizzato, backup/rollback, nginx -t, restart solo proxy e reload solo Nginx. Vietato aggirare restrizioni o allargare privilegi. Dopo applicazione autorizzata: cold/warm HTTPS GET/HEAD, SHA, ETag e cache-control, no-store fuori /gis, misure reali, rollback conservativo. Il primo download e TTFB non sono risolti dalla cache.
Gate GPS invariato: ABQA LIVE HUD 18 + finalizzazione 8 e QA operatore D2; P0 non applicato, DTM HOLD, sensori fisici PENDING.
