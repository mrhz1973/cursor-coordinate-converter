# LAST_EXECUTION_REPORT

## A · Stato al 12 dicembre 2026

| Campo | Valore |
| --- | --- |
| BLOCK | GIS-ARTIFACT-RELEASE-A · GIS-V2-NET-CONSENT-A · DELICATO |
| GATE | SINGLE_ORIGIN_LOCAL_ROLLBACK_PASS_SCOPED · WEBKIT_VISIBLE_PENDING · PHASE2_HOLD · LEGACY_RETIREMENT_EXECUTION_POLICY_BLOCKED |
| NEXT | Riprendere il solo controllo visivo WebKit quando il Mac sarà accessibile e in sessione visibile. Un solo indirizzo. |
| LIVE | 337 fase 1 · 02b5a7b80305057300b66047eaa940a59127281e · invariata |
| RUNTIME_CANDIDATE_SHA | 834dd3f4a20f3c63f3a6ba1434c7b9b30854f640 |
| Build / ID / blob | 341 · GIS-V2-NET-CONSENT-A · af89071bb5dcd35b7c2016a49b9f118c73432c16 · candidate/gis-v2-offline-341 · non installata |
| Runtime main | 339 · c6294bad03619dbd0a669bbea17b5aae48a583ab · 1fb4fb96af8e3dc706c98a273129e1773e2a22b5 |
| Esito | WAIT · controllo visivo WebKit incompleto e rilascio amministrativo sospeso |
| Working tree | Windows main pulito prima di F3. Mac allineato all’ingresso, collegamento perso successivamente. |
| real_task_commit | 0e6a2772d6e4cc9e1c3db69ac379ef3858710b81 |
| REMOTE_HEAD_AT_EVIDENCE_TIME | 0e6a2772d6e4cc9e1c3db69ac379ef3858710b81 |
| previous_report_container | be62d8ff157845ad3e2ea2324695a6895405691e |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

## B · Riepilogo completo

1. [Passaggio precedente](https://github.com/mrhz1973/cursor-coordinate-converter/blob/be62d8ff157845ad3e2ea2324695a6895405691e/docs/runtime/LAST_EXECUTION_REPORT.md) · [Mandato aggiornato](../orchestrator/inbox/2026-12-12_1420_gis-v2-single.md) · [TASK DELTA](../orchestrator/evidence/2026-12-12-gis-v2-single/REPORT.md). GitHub verificato all’ingresso su be62d8ff157845ad3e2ea2324695a6895405691e. Nessuna WU attiva. L’operatore ha prima autorizzato lo studio del nome dedicato e poi scelto una sola versione accessibile, con correzione o ripristino. Il nuovo [flusso di rilascio](../hosting/gis-runtime-artifact/v2/SINGLE.md) sostituisce il TEST permanente con laboratorio locale temporaneo sul medesimo pacchetto. Nessun ulteriore indirizzo o certificato richiesto.
2. [Ipotesi archiviate](../orchestrator/evidence/2026-12-12-gis-v2-private-name/REPORT.md). Letture mirate su GitHub, osservazione VPS ordinaria e sola lettura. Mac HTTPS 23/23, Windows DNS e catena TLS 10/10, due controlli Edge 6/6 ciascuno, costruttori routing 12/12 per nome. Cookie del dominio comune applicabili fra nomi nello stesso profilo. Nessuna configurazione prodotta per l’esercizio e nessuna modifica DNS, certificati, Tailscale o fiducia di sistema.
3. [Ricevuta del passaggio](../orchestrator/evidence/2026-12-12-gis-v2-single/single-win.json) · [Driver](../hosting/gis-runtime-artifact/v2/browser_qa341.cjs) · [Sequenza](../hosting/gis-runtime-artifact/v2/rehearse341.cjs). 9/9 Windows Edge. Tre aperture intercettate sul medesimo URL virtuale. Backup dei sei file, pacchetto alterato respinto, avvio offline della 341, errore indotto e ripristino 337 byte per byte. Waypoint creati prima e dopo, traccia, poligono, preferenze controllate, due immagini e bozza REC in pausa leggibili dopo il ritorno. La 337 ripresenta richieste implicite, con risposte sintetiche nella prova. Nessun test di pubblicazione Linux o recupero effettivo sul VPS.
4. [Continuità GPS e cartografia](../orchestrator/evidence/2026-12-12-gis-v2-single/FIELD.md) · [Ricevuta](../orchestrator/evidence/2026-12-12-gis-v2-single/field-win.json). 9/9 sintetici su Edge. Pagina nascosta, osservazione fermata, campioni tardivi ignorati e riapertura con bozza in pausa. Verificati area salvata, copertura parziale e completa e decodifica al reload. Nessuna attestazione di GPS a schermo bloccato, download in background o prove su dispositivo fisico. La richiesta di valutare app con motore comune resta separata dal goal operativo.
5. [341](../orchestrator/evidence/2026-12-12-gis-v2-consent/REPORT.md) con [review GPT sostitutiva scoped](../orchestrator/evidence/2026-12-12-gis-v2-consent/REVIEW.md). Edge Windows e Mac 12/12 sul consenso nel pass precedente. WebKit prima in sessione nascosta. Contatto Mac perso dopo il nuovo HTTPS locale. Ricontrollare origine, pulizia e allineamento prima di riprendere sulla sessione visibile. Restano revisione esterna, QA apparati e operatore, gate di integrazione e autorità e qualifica effettiva. Nessun nuovo PASS LIVE.
6. FRONTIER, guida, strumenti QA, prove e ricevute. Controlli di sintassi Node e Python, JSON, 72 collegamenti locali e git diff --check superati. Nessun cambio del monolite, i18n, pin, firme, publisher, archivi utente o servizi. Nessuna Actions o runner. [R2](../orchestrator/evidence/2026-12-12-legacy-retirement-admin-block/REPORT.md) resta in STOP senza ripetizione o aggiramento. [Fase 2](../hosting/gis-runtime-artifact/production-candidate/PHASE2-TRANSITION.md) sospesa. Nessuna disponibilità della 341 sul VPS. Autosync limitato a latest, inbox e questo report. Riscontro del contenitore fuori dal commit.

### STATO FRESCO DA ORIGIN prima di F3

origin/main 0e6a2772d6e4cc9e1c3db69ac379ef3858710b81 coincide con HEAD Windows e tracking. Branch main, git status --short e git diff --stat vuoti. 336 ultima CLOSED, 337 LIVE, 338 superata, main 339 e sviluppo 340 invariati, sola 341 in collaudo. [FRONTIER](../FRONTIER.md) prevale.

## C · Output Git prima dell’autosync

```text
0e6a277 GIS V2: rehearse one URL and 337 rollback with 341 map and GPS data [skip ci]
be62d8f GIS V2: sync 341 routing evidence and isolation gate [skip ci]
b9b3de5 GIS V2: verify 341 routing gates for the proposed TEST port without network [skip ci]
9d9459e GIS V2: sync 341 candidate evidence and TEST origin decision gate [skip ci]
ab55d1f GIS V2: qualify isolated 341 offline consent and TLS lab, hold shared-cookie TEST origin [skip ci]
0e6a2772d6e4cc9e1c3db69ac379ef3858710b81
0e6a2772d6e4cc9e1c3db69ac379ef3858710b81
main
0e6a2772d6e4cc9e1c3db69ac379ef3858710b81 GIS V2: rehearse one URL and 337 rollback with 341 map and GPS data [skip ci]

 docs/FRONTIER.md                                   |   8 +-
 docs/hosting/gis-runtime-artifact/v2/SINGLE.md     |  30 +++
 .../gis-runtime-artifact/v2/browser_qa341.cjs      | 268 +++++++++++++++++++++
 .../gis-runtime-artifact/v2/check_routes341.cjs    |  17 +-
 docs/hosting/gis-runtime-artifact/v2/field341.cjs  | 165 +++++++++++++
 .../gis-runtime-artifact/v2/rehearse341.cjs        | 219 +++++++++++++++++
 .../2026-12-12-gis-v2-private-name/REPORT.md       |  15 ++
 .../dns-tls-win.json                               |  21 ++
 .../2026-12-12-gis-v2-private-name/edge-win.json   |  22 ++
 .../private_dns_tls_lab.cjs                        | 169 +++++++++++++
 .../routing-tailnet.json                           | 113 +++++++++
 .../routing-win.json                               | 113 +++++++++
 .../tailnet-win.json                               |  23 ++
 .../2026-12-12-gis-v2-private-name/test_name341.py | 156 ++++++++++++
 .../2026-12-12-gis-v2-private-name/tls-local.json  |  38 +++
 .../evidence/2026-12-12-gis-v2-single/FIELD.md     |  25 ++
 .../evidence/2026-12-12-gis-v2-single/REPORT.md    |  36 +++
 .../2026-12-12-gis-v2-single/field-win.json        |  28 +++
 .../2026-12-12-gis-v2-single/single-win.json       |  34 +++
 19 files changed, 1492 insertions(+), 8 deletions(-)
0e6a2772d6e4cc9e1c3db69ac379ef3858710b81	refs/heads/main
```
