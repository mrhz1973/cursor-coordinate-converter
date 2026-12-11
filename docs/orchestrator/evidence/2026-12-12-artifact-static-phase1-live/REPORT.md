# GIS — cutover statico fase 1, verifica LIVE scoped

12/12/2026, attivazione finale attestata dal servizio il 11/12/2026 21:52:23 UTC (00:52:23 Amman). HEAD ingresso d200481877e63e24118b47e5b9b548e81981b306 verificata via Mac git ls-remote. Script amministrativo SHA256 b0f44499820745d759dc72bcdbf49eb02bd038f14fcea5162b8182056299ba97 trasferito ed eseguito dall'operatore; controllo SHA OK. Nessuna nuova Actions.

## Ricevuta operatore
```text
LEGACY_READY PID=2192953 UID=0
STATIC_READY PID=86736 UID=64110
=== PHASE1 ROLLBACK REHEARSAL ===
LEGACY_READY PID=86963 UID=0
=== PHASE1 FINAL ACTIVATION ===
STATIC_READY PID=87178 UID=64110
=== PHASE1 SERVICE RECEIPT ===
MainPID=87178
WorkingDirectory=/opt/tmar-gis-static-phase1
User=tmar-gis-static-phase1
DynamicUser=yes
Id=goi-gis-app.service
ActiveState=active
FragmentPath=/etc/systemd/system/goi-gis-app.service
```
Output interrotto dal pager di systemctl show. La ricevuta compare nel codice esatto solo dopo verify_base e cmp dei metadati degli altri servizi running e dei listener; raggiungimento di questa sezione supporta esito dei confronti, non costituisce audit funzionale di tutti i servizi. I sei marker finali e l'exit dello script non sono stati direttamente osservati. Lettura delimitata della scheda Terminale non li ha acquisiti (primo tentativo errore AppleScript, secondo nessun marker visibile). Non ripetere il cutover. Rollback rehearsal attesta stato servizio/bind/UID legacy, non GET durante la finestra di rollback.

## Verifica SSH indipendente, sola lettura
Via RDC Mac con account dedicato, host verification strict, exit 0: goi-gis-app active/running, PID 87178, ExecStart Python phase1_static.py, WorkingDirectory /opt/tmar-gis-static-phase1, User tmar-gis-static-phase1, DynamicUser yes, drop-in dedicato. Runtime su disco SHA256 40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960, drop-in SHA256 f53ebc94dc5b5cf5dfd8e2eab0fba3f4a506a63efd7df27fc0500bdd5b542ab0, entrambi esatti. Proxy HTTPS active PID 971044, uguale al precedente inventario.

## Parità client
Un pass integrato Python dal Mac: 8/14 PASS, HTTP runtime incompleto (2.376.180 byte, HTTP 200, 16,727 s); HTTPS 5 richieste non completate per CERTIFICATE_VERIFY_FAILED (issuer non riconosciuto dal trust store Python). HTTP quattro asset e NOTICE byte/hash esatti; root, /.git/config e /docs/FRONTIER.md 404. Non si è disabilitata la verifica TLS.
Un unico pass residuo /usr/bin/curl nativo (trust store nativo, HTTP/1.1, compressed, no proxy, no redirect): 6/6 PASS. HTTP runtime 200, exit 0, 11.557.899 byte in 10,712050 s; HTTPS runtime 200, exit 0, 2.830.670 byte trasferiti compressi, 11.557.899 decodificati in 3,462613 s, TLS verify result 0. Entrambi SHA256 40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960. Quattro HEAD asset HTTPS 404, esattamente la baseline storica. Nessun provider estraneo, nessun cambiamento TLS/gateway. Nessuna nuova ABQA browser o QA operatore prodotto.

## Stato
PHASE1_STATIC_LIVE_PASS_SCOPED / PHASE1_CLIENT_PARITY_PASS_SCOPED. Separazione fisica runtime/repo effettiva e verificata, senza cambio dei byte di Build337. Nessun nuovo publisher/autorità, nessun cambio grant legacy, nessun deploy di 339 o 340. Fase 2 PRODUCTION_CHANNEL_BLOCKED / LEGACY_CHANNEL_TRANSITION_REQUIRED / TRUSTED_SOURCE_LIFECYCLE_REQUIRED / INFRA_MIGRATION_NOT_QUALIFIED / DEPLOY HOLD. Rimangono qualifica amministrativa, trust firmatario e transizione del rilascio. Le precedenti evidenze di test non equivalgono a qualifica produzione. Nessuna operazione mutante eseguita dall'assistente sul VPS. Nessun GitHub Actions.
