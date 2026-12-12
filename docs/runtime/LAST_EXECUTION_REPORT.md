# LAST_EXECUTION_REPORT

## A · Stato al 12 dicembre 2026

| Campo | Valore |
| --- | --- |
| BLOCK | GIS-ARTIFACT-RELEASE-A · GIS-V2-NET-CONSENT-A · DELICATO |
| GATE | FINDING_RECOVERY_337_NETWORK_INDICATOR · WEBKIT_VISIBLE_PASS_SCOPED · MAIN_341_LOCAL_PACKET_PASS_SCOPED · RELEASE_AUTHORITY_REPIN_341_PASS_SCOPED · FINDING_STALE_TAB_OVERWRITE · SINGLE_WRITER_EXPERIMENT_EDGE_PASS_SCOPED · WEBKIT_WRITER_EXPERIMENT_PENDING · PHASE2_HOLD · LEGACY_RETIREMENT_EXECUTION_POLICY_BLOCKED |
| NEXT | Attendere decisione sulla candidata corretta, recuperare esito WebKit alla riconnessione del Mac. R2 resta ferma. |
| LIVE | 337 fase 1 · 02b5a7b80305057300b66047eaa940a59127281e · invariata |
| RUNTIME_CANDIDATE_SHA | 834dd3f4a20f3c63f3a6ba1434c7b9b30854f640 |
| Build / ID / blob | 341 · GIS-V2-NET-CONSENT-A · af89071bb5dcd35b7c2016a49b9f118c73432c16 · candidate/gis-v2-offline-341 · non installata |
| Runtime main | 341 · merge 1944cb28520ed9621d4c1b1fba468d2259cdd626 · af89071bb5dcd35b7c2016a49b9f118c73432c16 |
| Esito | WAIT · difetto di perdita dati confermato. Prototipo limitato al laboratorio, nessun rilascio. |
| Working tree | Windows main pulito al commit tecnico prima di F3. Mac pulito all’ingresso, sincronizzazione successiva da verificare. |
| real_task_commit | f418ba1560b28e27c2369ef5768c9f767719c0f5 |
| REMOTE_HEAD_AT_EVIDENCE_TIME | f418ba1560b28e27c2369ef5768c9f767719c0f5 |
| previous_report_container | f6890dd3c3f51b6b150bcd3e9fb3c0a25211ae3d |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

## B · Riepilogo completo

1. [Ingresso](https://github.com/mrhz1973/cursor-coordinate-converter/blob/f6890dd3c3f51b6b150bcd3e9fb3c0a25211ae3d/docs/runtime/LAST_EXECUTION_REPORT.md) · [TASK DELTA](../orchestrator/evidence/2026-12-12-gis-v2-handover/REPORT.md) · [Handoff](../orchestrator/inbox/2026-12-12_1643_gis-v2-handover.md). GitHub, Mac e Windows allineati su f6890dd3c3f51b6b150bcd3e9fb3c0a25211ae3d. Nessuna WU attiva. L’operatore chiede di proseguire. Trattato il comportamento delle schede già aperte durante il passaggio fra versioni previsto dalla [procedura unica](../hosting/gis-runtime-artifact/v2/SINGLE.md).
2. [Commit tecnico](https://github.com/mrhz1973/cursor-coordinate-converter/commit/f418ba1560b28e27c2369ef5768c9f767719c0f5). Difetto riprodotto sui byte originali della [337](../orchestrator/evidence/2026-12-12-gis-v2-handover/same-337-win.json), della [341](../orchestrator/evidence/2026-12-12-gis-v2-handover/same-341-win.json) e nella [transizione](../orchestrator/evidence/2026-12-12-gis-v2-handover/switch-win.json). Un cambio tema nella prima scheda sovrascrive il nuovo punto con la copia obsoleta. Due punti ancora visibili nella seconda scheda, uno solo salvato. Tre esiti FINDING, nessun dato o sensore reale. Il profilo temporaneo è stato rimosso in ciascuna prova.
3. Recupero circoscritto tramite il GeoJSON realmente scaricato dalla 341 con entrambi i punti in memoria. Dopo il riavvio completo di Edge rimaneva un solo punto. Importato solo il punto mancante, ID nuovo, primo punto invariato. Al secondo riavvio la 337 leggeva due punti, tema, linea, poligono, area e due PNG identici. Prova in laboratorio con risposte simulate, nessun recupero di profili personali. L’export sessione omette i dati principali della mappa.
4. [Prototipo esclusivamente in memoria](../hosting/gis-runtime-artifact/v2/writers341.cjs). La prima prova si è arrestata su un’asserzione. La diagnosi successiva ha ricondotto il problema a Esc che chiudeva l’avviso. Con la schermata dedicata e gli elementi esclusi dall’interazione, [Edge Windows](../orchestrator/evidence/2026-12-12-gis-v2-handover/lock-win.json) e [Mac](../orchestrator/evidence/2026-12-12-gis-v2-handover/lock-mac.json) hanno superato i controlli sullo stesso digest. Una scheda attiva, nessuna scrittura osservata nei metodi strumentati della scheda esclusa, riapertura manuale con entrambi i punti e ID originali. Senza supporto o in caso di rifiuto della richiesta, avvio bloccato nel prototipo. Le pagine non partecipanti rimangono fuori dalla protezione.
5. [Review interna](../orchestrator/evidence/2026-12-12-gis-v2-handover/REVIEW.md). Driver WebKit inizialmente fermo in compilazione Swift per il riferimento URL, corretto il costruttore. Timeout del connettore alla chiamata successiva e connessione non recuperata alle verifiche. Non attribuire esito positivo. All’accesso successivo verificare la ricevuta, allineare il checkout Mac in avanzamento lineare e verificare la HEAD di eventuali pacchetti. Verificati sul lato Windows i sei hash del codice di prova, sintassi JavaScript e Python, corrispondenza del digest dell’input WebKit, 78 collegamenti, JSON e git diff --check.
6. Il controllo di prima pubblicazione continua a individuare solo la 341. Decisione separata richiesta per preparare la sostituzione con una singola candidata 342. Nessuna modifica runtime, cambio di regola, firma, Actions, accesso VPS o riapertura della fase 2. Permangono il [limite del ripristino](../orchestrator/evidence/2026-12-12-gis-v2-single/FALLBACK.md), la [pausa GPS](../orchestrator/evidence/2026-12-12-gis-v2-single/FIELD.md) e il [blocco amministrativo](../orchestrator/evidence/2026-12-12-legacy-retirement-admin-block/REPORT.md). R2 in STOP senza retry, aggiramento o delega. Nessun finito.

### STATO FRESCO DA ORIGIN prima di F3

origin/main f418ba1560b28e27c2369ef5768c9f767719c0f5 coincide con HEAD e tracking Windows puliti dopo il commit tecnico. Mac all’ultima osservazione su f6890dd3c3f51b6b150bcd3e9fb3c0a25211ae3d. 336 ultima CLOSED, 337 LIVE, 338 e 339 storiche, 340 sviluppo separato, 341 unica candidata in main. [FRONTIER](../FRONTIER.md) prevale. Autosync limitato a latest, inbox e rapporto. Verifica del contenitore esterna.

## C · Output Git prima dell’autosync

```text
f418ba1 GIS V2: reproduce stale-tab waypoint loss and qualify local recovery and a single-writer trial [skip ci]
f6890dd GIS V2: sync the local 341 first-release evidence and phase 2 hold [skip ci]
2cf6d2c GIS V2: require the exact 341 after migrated 337 and verify the release rule on Mac [skip ci]
9df962e GIS V2: sync merged 341 candidate and local publisher evidence [skip ci]
bcd4df0 GIS V2: qualify the merged 341 packet, publisher and TLS rollback on Mac [skip ci]
f418ba1560b28e27c2369ef5768c9f767719c0f5
f418ba1560b28e27c2369ef5768c9f767719c0f5
main
f418ba1560b28e27c2369ef5768c9f767719c0f5 GIS V2: reproduce stale-tab waypoint loss and qualify local recovery and a single-writer trial [skip ci]

 docs/FRONTIER.md                                   |   6 +-
 docs/hosting/gis-runtime-artifact/v2/SINGLE.md     |  10 +
 .../gis-runtime-artifact/v2/browser_qa341.cjs      |  64 ++++-
 .../gis-runtime-artifact/v2/handover341.cjs        | 182 ++++++++++++++
 .../gis-runtime-artifact/v2/rehearse341.cjs        |  33 ++-
 .../gis-runtime-artifact/v2/webkit_writers341.py   |  60 +++++
 .../v2/webkit_writers341.swift                     | 117 +++++++++
 .../hosting/gis-runtime-artifact/v2/writers341.cjs | 279 +++++++++++++++++++++
 .../evidence/2026-12-12-gis-v2-handover/REPORT.md  |  53 ++++
 .../evidence/2026-12-12-gis-v2-handover/REVIEW.md  |  16 ++
 .../2026-12-12-gis-v2-handover/lock-mac.json       |  41 +++
 .../2026-12-12-gis-v2-handover/lock-win.json       |  41 +++
 .../2026-12-12-gis-v2-handover/same-337-win.json   |  34 +++
 .../2026-12-12-gis-v2-handover/same-341-win.json   |  34 +++
 .../2026-12-12-gis-v2-handover/switch-win.json     |  50 ++++
 15 files changed, 1004 insertions(+), 16 deletions(-)
f418ba1560b28e27c2369ef5768c9f767719c0f5	refs/heads/main
```
