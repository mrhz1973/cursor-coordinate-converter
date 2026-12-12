# LAST_EXECUTION_REPORT

## A · Stato al 12 dicembre 2026

| Campo | Valore |
| --- | --- |
| BLOCK | GIS-ARTIFACT-RELEASE-A · origine TEST V2 |
| GATE | GIS_V2_ORIGIN_NETWORK_FINDING · LEGACY_RETIREMENT_EXECUTION_POLICY_BLOCKED |
| NEXT | Qualificare delta isolato avvio offline e consenso, nessun cambio dei pin senza decisione. Origine TEST e installazione da autorizzare e qualificare. |
| LIVE | Build337, fase 1 attiva all’ultimo controllo. Nessun deploy. |
| RUNTIME_CANDIDATE_SHA | c6294bad03619dbd0a669bbea17b5aae48a583ab |
| Build / ID / blob | 339 · GPS-REC-HUD-A · 1fb4fb96af8e3dc706c98a273129e1773e2a22b5 |
| Esito | WAIT · rete originale FAIL, riscontri locali circoscritti, nessuna QA LIVE |
| Working tree | main pulito prima di autosync |
| real_task_commit | dbcf5036704487a21ba2b9f7564a71eedf6ebccb |
| REMOTE_HEAD_AT_EVIDENCE_TIME | dbcf5036704487a21ba2b9f7564a71eedf6ebccb |
| previous_report_container | 4960d691546597ae56d60b088d2f704872d7d143 |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

## B · Riepilogo completo

1. [Mandato e ripresa](../orchestrator/inbox/2026-12-12_1037_gis-v2-origin.md) · [Rapporto e ricevute](../orchestrator/evidence/2026-12-12-gis-v2-origin/REPORT.md). HEAD ingresso 4960d691546597ae56d60b088d2f704872d7d143. Build340 isolata e3d9d0ff97edd1f163ba61712880ead7d09acc67. Nessun cambio di pin o build.
2. Aggiunti proposta, lettore e test in docs/hosting/gis-runtime-artifact/v2. FRONTIER aggiornato solo nelle righe GATE e NEXT. HTML, i18n, ruoli, servizi e dati utente invariati. Nessuna Actions o installazione. SSH solo lettura.
3. Verifiche sintattiche, link, inventario e git diff --check superati. Layout strutturale e otto rifiuti. TEST HTTPS locale 6/6, transazioni 2/2 con TLS reale locale, autorizzazione di prova e rollback confermato. Nessuna prova di sistema Linux privilegiato.
4. AUTOMATED BROWSER QA GIS-V2-ORIGIN-LOCAL FAIL sul controllo rete degli originali. Persistenza e sensori in Edge 5/5. Import font esterno, tentativi quote e mappe osservati sotto CSP. Risposte esterne osservate zero. Quattro prove positive del solo esperimento offline in memoria. Nessuna promozione, review di produzione e verifica umana non eseguite. Nessuna QA di rilascio richiesta all’operatore.
5. Resta lo STOP R2. Nessun canale alternativo. Prima di proseguire con l'installazione occorrono origine TEST e configurazione autorizzate, review e gates del progetto. Non riutilizzare 8000 per un avvio parallelo. Prima di aggiornare i pin serve decisione sulle varianti corrette. Autosync selettivo di inbox, latest e rapporto. Stato operativo in [FRONTIER](../FRONTIER.md).

## C · Output Git prima dell’autosync

```text
dbcf503 GIS V2: qualify local HTTPS, origin isolation and rollback; record boot network finding [skip ci]
4960d69 GIS: sync same-host rehearsal evidence and production hold [skip ci]
dbf9321 GIS: rehearse independent sites and verified local rollback on pinned builds [skip ci]
21e31ea GIS docs: record project settings and direct execution checks [skip ci]
dcd9938 GIS docs: align project instructions and archives with direct execution [skip ci]
dbcf5036704487a21ba2b9f7564a71eedf6ebccb
dbcf5036704487a21ba2b9f7564a71eedf6ebccb
main
dbcf5036704487a21ba2b9f7564a71eedf6ebccb GIS V2: qualify local HTTPS, origin isolation and rollback; record boot network finding [skip ci]

 docs/FRONTIER.md                                   |   4 +-
 docs/hosting/gis-runtime-artifact/v2/LAYOUT.json   |  99 ++++++++
 docs/hosting/gis-runtime-artifact/v2/README.md     |  36 +++
 .../hosting/gis-runtime-artifact/v2/browser_lab.py |  45 ++++
 .../gis-runtime-artifact/v2/browser_origin.cjs     | 259 +++++++++++++++++++++
 .../gis-runtime-artifact/v2/check_layout.py        |  84 +++++++
 docs/hosting/gis-runtime-artifact/v2/origin.py     | 126 ++++++++++
 .../gis-runtime-artifact/v2/probe_offline.py       |  54 +++++
 .../hosting/gis-runtime-artifact/v2/test_origin.py | 128 ++++++++++
 .../gis-runtime-artifact/v2/test_transaction.py    | 111 +++++++++
 .../evidence/2026-12-12-gis-v2-origin/REPORT.md    |  43 ++++
 .../2026-12-12-gis-v2-origin/browser-original.json | 193 +++++++++++++++
 .../2026-12-12-gis-v2-origin/browser-probe.json    | 143 ++++++++++++
 .../2026-12-12-gis-v2-origin/tls-transaction.txt   |  10 +
 14 files changed, 1333 insertions(+), 2 deletions(-)
dbcf5036704487a21ba2b9f7564a71eedf6ebccb	refs/heads/main
```
