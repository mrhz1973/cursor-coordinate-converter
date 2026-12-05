# Build331 — deploy tecnico PASS, ABQA LIVE R3 PASS, QA operatore PENDING

Data 2026-12-05 UTC. Blocco STORAGE-SESSION-GUARDS-A, DELICATO. Evidence di rilascio e collaudo, non attestazione operatore. La review sostitutiva del candidato resta documentata nel rapporto 2026-12-04; review esterna post-hoc PENDING.

## Identità e accesso
- Base VPS Build330: 7495c79ccec83cc5f63f20a253d902a393494562, SHA256 9f9c81581367f7e0f62fa607175f9f69e59decded80216b97e5686cf8d2c2ef0.
- Build331 integrata e distribuita: 0ca945090eb3d8b546584473910e3ae44c6c91ac, source 74bd8919e16787163fbcf609404dfe45bce2a801, blob 3cfa1ff1fe82ee12c415b9c8aed03b7688c760e1; 11375447 byte; SHA256 f9e7d3c150769f91cbaf98ad78de8d101d85e63bcb2a32a3fda0a3f404a0e84d.
- Accesso SSH con chiavi Mac/Windows per account dedicato tmar-gis-deploy; operatore ha installato il comando di rilascio e la successiva correzione readiness. Verifica non interattiva e deploy effettivo da Windows via account dedicato, senza password. Nessun nuovo privilegio durante la correzione.
- Helper iniziale SHA256 8f4c54abb5a85b49b2638ef7cc74074651807716ea18913bf158d14b9fc85134. Helper readiness v2 SHA256 0944d2e356a08862c22822d130f4679045fc199355a816812fcfb5f3180944cd. Fixture sintetiche 8/8 PASS e sintassi Bash PASS; installazione attestata dall'operatore e hash verificato da Windows. Backup helper /var/backups/goi-gis-runtime/helper-readiness-PJXsW6w0. Nessuna modifica a sudoers o SSH in questa correzione.

## Tentativi di deploy
1. Preflight PASS; backup /var/backups/goi-gis-runtime/prebuild-7495c79ccec8-xAx9gQvX PASS; fast-forward; curl exit 7 subito dopo restart. Deploy exit 1; rollback tentato, controllo immediato rollback non verificato (curl exit 7). Successiva verifica indipendente: HEAD base Build330, service active/running, HTTP/HTTPS 200, 11374100 byte e SHA256 Build330 esatta. Rollback verificato.
2. Dopo installazione helper v2: preflight PASS; backup /var/backups/goi-gis-runtime/prebuild-7495c79ccec8-v1pnyw35 PASS; fast-forward; curl exit 7 al primo tentativo, readiness retry 1; readiness PASS al tentativo 2; TMAR_GIS_DEPLOY_PASS; SSH exit 0. Verificati HTTP e HTTPS con hash esatto; successivo status da Windows conferma HEAD e SHA256 Build331 e servizio active. Solo goi-gis-app riavviato.

## ABQA LIVE
URL https://ionos-n8n-new.tailc01234.ts.net/gis?v=f9e7d3c1
Edge 158.0.4370.61 Windows, profili isolati temporanei, CDP, Node 22.23.5. Nessun archivio operativo, nessuna posizione reale o richiesta intenzionale ai provider. R1: trasferimento documento HTTPS incompleto, 0 casi, 2 richieste secondarie bloccate. R2: filtro Fetch con tipo TextTrack non accettato, 0 casi, nessuna navigazione qualificata. R3: documento principale non intercettato, filtri tipi supportati per richieste secondarie, risoluzione host limitata nel profilo temporaneo, 26 richieste secondarie bloccate. HTTP 200, TLS secure, documento 11375447 byte e SHA256 esatta anche al reload; build 331, ready complete.
- 14/14 strutture di sessione invalide rifiutate senza variazione di stato esportabile, storage e preferenze locali.
- Import valido e legacy 2/2; preservazione e persistenza sei preferenze locali 2/2; simulazione errore quota e rollback 1/1.
- IndexedDB Blob put/get e replace 2/2; abort 2/2 (Promise rifiutata senza timeout e nessun record committato).
- Persistenza preferenze e impostazioni al reload 1/1.
- Totale R3: 24/24 PASS, zero eccezioni Runtime.exceptionThrown intercettate. [Risultati](RESULTS.json). R1/R2 non sono PASS. Test eseguiti via API runtime interne, non attestano tutti i percorsi UI, mobile reale, ogni archivio storico o disponibilità cartografica esterna. Il roundtrip tracce/poligoni resta evidenza candidata separata. Nessun screenshot del collaudo attestato.
- Gate: AUTOMATED BROWSER QA STORAGE-SESSION-GUARDS-A PASS (scoped); QA FINALE CHATGPT — PENDING. Build330 ultimo CLOSED. P0 non applicato e DTM HOLD. HTTPS cartografie e GPS separati; nessuna implementazione aggiuntiva.
