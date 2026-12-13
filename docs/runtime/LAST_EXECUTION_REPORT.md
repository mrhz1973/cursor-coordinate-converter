# LAST_EXECUTION_REPORT

## A · Stato al 13 dicembre 2026, ora di Amman

| Campo | Valore |
| --- | --- |
| BLOCK | GIS-HTTPS-DELIVERY-A · GPS-REC-HUD-A · DELICATO |
| GATE | RELEASE_AUTHORITY_REPIN_342_PASS_SCOPED · GIS_DELIVERY_LIVE_PASS_SCOPED · LEGACY_TAB_OVERWRITE_REMAINS · FINDING_RECOVERY_337_NETWORK_INDICATOR · PHASE2_HOLD · LEGACY_RETIREMENT_EXECUTION_POLICY_BLOCKED |
| NEXT | Riscontro su iPhone distinto dalla verifica tecnica. Conservare il backup. Fase 2 sospesa e R2 ferma. |
| LIVE | 337 fase 1 · 02b5a7b80305057300b66047eaa940a59127281e · GET HTTPS verificato dal Mac e da Windows, SHA-256 40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960 |
| RUNTIME_CANDIDATE_SHA | fdf93c76bbeaf5985129b2d7b700e3cc34a910e4 |
| Build / ID / blob | 342 · GIS-V2-PROFILE-WRITER-A · 93ab862450a13121e45a95a78fe1b1e0a8985092 · candidate/gis-v2-writer-342 · in main |
| Runtime main | 342 · merge fda5c765e6bd262914053a903eb5afb276404697 · SHA-256 1b32bba39dad5ab5a1b25bda4076c0a14c845d417edaca6dbc71128f065f2be9 · 11570852 byte |
| Esito | PASS scoped · correzione attiva sul solo proxy, 337 LIVE integra, obiettivo V2 ancora aperto |
| Working tree | Windows e Mac su main puliti al commit tecnico prima di F3 |
| real_task_commit | 64d61739f54cdd53fc895886380a2979f3e6fa13 |
| REMOTE_HEAD_AT_EVIDENCE_TIME | 64d61739f54cdd53fc895886380a2979f3e6fa13 |
| previous_report_container | cf5cba21548bbb6d0c597838a82eb54b576b21e7 |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

## B · Riepilogo completo

1. [Ingresso](https://github.com/mrhz1973/cursor-coordinate-converter/blob/cf5cba21548bbb6d0c597838a82eb54b576b21e7/docs/runtime/LAST_EXECUTION_REPORT.md) · [TASK DELTA](../orchestrator/evidence/2026-12-13-gis-delivery-live/REPORT.md) · [Handoff](../orchestrator/inbox/2026-12-13_1643_gis-delivery-live.md). Autorizzazione separata per la consegna del solo GIS. Nessuna WU. Richiesto link iPhone e scelto PC Windows per l’autenticazione amministrativa locale con OpenSSH.
2. [Commit tecnico](https://github.com/mrhz1973/cursor-coordinate-converter/commit/64d61739f54cdd53fc895886380a2979f3e6fa13) · [Review GPT sostitutiva](../orchestrator/evidence/2026-12-13-gis-delivery-live/REVIEW.md) scoped, esterna post-hoc pendente. Preflight in sola lettura, impronte del componente, delle configurazioni e dell’app verificate. Sette esiti attesi nella prova locale con operazioni di servizio simulate. Un controllo PowerShell esterno non disponibile non ha fermato il lancio. Impronte verificate alla creazione, con controlli interni prima della connessione e ricontrollo dei tre file. Nessuna password in chat. File di avvio temporanei rimossi.
3. [Intervento](../hosting/gis-runtime-artifact/v2/gis_delivery/service_delivery.py) · [Ricevuta e percorso del backup](../orchestrator/evidence/2026-12-13-gis-delivery-live/LIVE.json). Sostituzione atomica, riavvio del solo proxy alle 13:39:41 UTC, PID degli altri due servizi invariati. Lettura interna rallentata completa in 11,02 s, verifica della pagina e del servizio informativo degli itinerari tramite HTTPS. Nessun rollback indotto in produzione.
4. Windows, prova a 192 KiB/s e buffer da 32 KiB completata in 15,422 s. [Edge Mac](../orchestrator/evidence/2026-12-13-gis-delivery-live/EDGE-MAC.json) riceve il file completo in 12,685 s, interfaccia GIS visibile, script conformi. Nessun GPS. Link privato consegnato. Nessuna verifica indipendente dell’iPhone fisico. Nessuna modifica a traduzioni, runtime, cartografia, dati browser, Nginx, privilegi, firme o regole di pubblicazione.
5. Obiettivo complessivo aperto. 336 ultima CLOSED, 337 LIVE, 338 e 339 storiche, 340 sviluppo separato, 341 precedente e 342 candidata integrata. Nessuna pubblicazione della 342. Restano qualifica di migrazione, backup e ripristino V2, QA dispositivi e operatore. [Blocco amministrativo](../orchestrator/evidence/2026-12-12-legacy-retirement-admin-block/REPORT.md) distinto e invariato. R2 in STOP senza nuovo tentativo, aggiramento o delega. Nessuna Actions.

### STATO FRESCO DA ORIGIN prima di F3

origin/main 64d61739f54cdd53fc895886380a2979f3e6fa13 coincide con HEAD e tracking locali su entrambi i computer, alberi di lavoro puliti. Sette file tecnici e impronta dello script eseguito confrontati anche sul Mac. [FRONTIER](../FRONTIER.md) prevale. Autosync limitato a latest, inbox e rapporto. Verifica successiva esterna.

## C · Output Git prima dell’autosync

```text
64d6173 GIS: record authorized proxy-only delivery update and verified slow transfer [skip ci]
cf5cba2 GIS: sync scoped delivery and rollback results without a service change [skip ci]
b5f3dc0 GIS: isolate progressive page delivery and verify rollback on the pinned proxy [skip ci]
c2fa665 GIS V2: sync partial response diagnosis and isolated delivery evidence [skip ci]
bd6dec0 GIS V2: trace incomplete 337 transfers and reproduce blue startup in Edge [skip ci]
64d61739f54cdd53fc895886380a2979f3e6fa13
64d61739f54cdd53fc895886380a2979f3e6fa13
main
64d61739f54cdd53fc895886380a2979f3e6fa13 GIS: record authorized proxy-only delivery update and verified slow transfer [skip ci]

 docs/FRONTIER.md                                   |   6 +-
 .../v2/gis_delivery/service_delivery.py            | 276 +++++++++++++++++++++
 .../v2/gis_delivery/verify_service.py              |  74 ++++++
 .../2026-12-13-gis-delivery-live/EDGE-MAC.json     | 112 +++++++++
 .../2026-12-13-gis-delivery-live/LIVE.json         |  69 ++++++
 .../2026-12-13-gis-delivery-live/REPORT.md         |  32 +++
 .../2026-12-13-gis-delivery-live/REVIEW.md         |   9 +
 7 files changed, 575 insertions(+), 3 deletions(-)
64d61739f54cdd53fc895886380a2979f3e6fa13	refs/heads/main
```
