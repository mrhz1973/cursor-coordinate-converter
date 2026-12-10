# GIS - correzione cartografie HTTPS, candidato isolato

10/12/2026. Richiesta esplicita operatore: ripristinare subito Google/Bing dopo screenshot Build337 con tile mancanti. HEAD pre-pass ec3e50dd20e1f63f54601196146fbd4e8bd59424 verificata tramite git ls-remote da Windows. Il blocco GPS-REC-HUD-A conserva ABQA LIVE 26/26 PASS scoped e QA operatore PENDING. Nessuna chiusura, nessun nuovo numero di release.

## Diagnosi

Runtime Build337 SHA256 40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960. Le quattro URL di layer gsat, bsat, nav e sonarchart usano HTTP :5000 anche quando il documento e aperto in HTTPS :443. Il fetch CORS delle tile costituisce mixed content; il sorgente mostra il difetto, senza attribuire allo screenshot una causa esclusiva o sostenere di avere ispezionato la console del browser utente. I consensi OPSEC e forceOffline restano possibili ulteriori condizioni.

Prove dirette Windows attraverso il proxy tailnet esistente, tile pubbliche sintetiche non associate a posizioni operative:
- gsat z0 HTTP 200 image/jpeg 10.341 byte; bsat z0 HTTP 502, errore bsat tile unavailable.
- bsat z3 HTTP 200 image/jpeg 23.224 byte; bsat z10 HTTP 200 image/jpeg 29.655 byte; gsat z10 HTTP 200 image/jpeg 18.751 byte.
La successiva verifica a zoom validi esclude un outage generale di Bing nel campione; il 502 a z0 non costituisce prova di guasto generale del backend. Nessuna modifica Planet-Clone o credenziali.

## Delta concreto

Il candidato frontend usa esclusivamente, sull esatto Origin HTTPS canonico, /_gis_tiles/{gsat,bsat,tiles,sonar}/{z}/{x}/{y}.{jpg,png}, senza HTTP fallback su tale Origin. Mantiene byte-identico il comportamento legacy HTTP/file e delle origini HTTPS estranee (nessuna nuova route su di esse); preserva le guardie OPSEC/consensi e le funzioni di fetch/cache esistenti, come verificato con ricostruzione inversa integrale del delta. Overlay personali non modificati. Runtime candidato SHA256 effc607f3bcd5bfb44c1cca76f9dbee51a6d8f27c0404749a79e4e99093e0a65; riproduzione da Build337 byte-esatta (estrarre il blob Git come gps-integration-local.html nella copia QA) con prepare-carto.cjs. Il file HTML candidato non e distribuito e il marker build non e incrementato.

Proxy candidato basato sulla baseline di produzione ae32a22ac5b66fc4771e3d19d5fe7f89b34ce6ccfec0e1c02dc792a4165dc06d. Riutilizza soltanto la correzione watchdog header gia verificata in cache R2, non la cache privata. Nuove route GET fisse, verifica Host/Origin, raw path canonico e limiti z/x/y per layer, no body/query, upstream fisso tailnet 5000, no credenziali o header arbitrari, no redirect, risposta <=2 MiB, Content-Type/encoding/signatura/lunghezza controllati, no-store e nosniff; errori backend sanitizzati. Il controllo firma non equivale a decodifica completa di immagine. Nginx aggiunge solo il namespace /_gis_tiles, stesso common e listener preesistenti; nessun listener pubblico, ACL/TLS o proxy generico aggiunto.

## QA scoped

- Frontend: 16/16 test URL PASS su esatto Origin, HTTP legacy, file e foreign HTTPS. Identita del resto del runtime verificata; non e ABQA funzionale completa.
- VPS: 25/25 test PASS con binario Nginx reale e proxy candidato, istanza non privilegiata confinata a loopback, TLS fixture verificato e upstream sintetico. Quattro route positive, coordinate e metodi/Host/Origin negativi, no forwarding credenziali/validator, redirect/HTML/firma/oversize/502/encoding respinti, regressione GIS e GH scoped PASS. Nginx -t PASS. Hash dei tre file di produzione e stato active dei quattro servizi identici prima/dopo; fixture rimossa.
Ricevute: [manifest](MANIFEST.json), [Nginx](QA-NGINX.json), [runner](qa-cartography.py).

## Gate e conflitti

CANDIDATE_CARTOGRAPHY_HTTPS_SCOPED_PASS / DEPLOY HOLD. La cache privata R2 resta candidata separata; entrambi i delta toccano proxy e snippet, non applicarli in sequenza sovrascrivendo l altro. La standing authorization del helper runtime non copre il cambio dei due file infrastrutturali e restart proxy/reload Nginx; la precedente verifica ha mostrato che l account dedicato non ha write sui target. Nessuna escalation o bypass. Prima di installare: review DELICATO/OPSEC sul delta esatto; verifica baseline live e canale infrastrutturale autorizzato; risolvere composizione o sequenza con cache R2; backup e rollback per-file, nginx -t, restart esclusivo proxy/reload Nginx e prove HTTPS live di tile pubbliche. Preparare il vero bundle runtime con versione canonica, review e gate; non distribuire il diagnostic candidate mantenendo marker337. Dopo installazione verificare Google/Bing effettivi in browser, Nav/Sonar se autorizzati, OPSEC e compatibilita legacy. Nessuna modifica produzione in questo passaggio.
