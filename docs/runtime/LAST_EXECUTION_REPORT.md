# LAST_EXECUTION_REPORT

## A · Stato al 15 dicembre 2026, ora di Amman

| Campo | Valore |
| --- | --- |
| BLOCK | GIS-IOS-IPHONE-010 · DELICATO · TMAR GIS Tool 0.10 build 10 |
| GATE | IOS_010_INSTALLED · IOS_010_LOCAL_QA_PASS_SCOPED · PHYSICAL_DEVICE_QA_PENDING · EXTERNAL_REVIEW_POST_HOC_PENDING |
| NEXT | [Verificare la continuità in movimento su iPhone 12 Pro Max](../orchestrator/evidence/2026-12-15-gis-ios-iphone-010/IPHONE.md). Nessun GPS automatico. R2 STOP. |
| LIVE | 337 fase 1 · 02b5a7b80305057300b66047eaa940a59127281e · SHA-256 40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960 · segnalata interruzione della traccia web al cambio app e in standby, nessun nuovo intervento sul VPS |
| RUNTIME_CANDIDATE_SHA | 1ed89672d82b1e6c1fa552da537775c89cc4349f |
| Build / ID / blob | 345 · GIS-GPS-RECOVERY-A · e46960b9cbf67061494da8f61af2447f26ad560d · candidate/gis-compact-recovery-345 · in main |
| Runtime main | 345 · merge 866c128345cae5becf736db41571ce7156ef1491 · SHA-256 96170c2bb917d9d2eec1028618760a971fe2fcbeb6a6193c3c5272b71783d6ee · 11576980 byte |
| Sola emergenza | 337E · GIS-EMERGENCY-337E · 3a2e866072057d498ca21e8138790c40ab681f44 · SHA-256 67a7f733c83b4641afba0f6d7b39e321df82b52e4c249ce209474f52d8ae9a6b · 11558891 byte · ramo recovery/gis-337e-offline separato, escluso come pubblicazione ordinaria |
| Commit prove vincolate | 749b14d3c4578e4ace9ef9c5da1c204ffbfad4c7 · 86 prove esatte |
| Esito | [Prove locali](../orchestrator/evidence/2026-12-15-gis-ios-iphone-010/REPORT.md) e [revisione](../orchestrator/evidence/2026-12-15-gis-ios-iphone-010/REVIEW.md). QA operatore complessiva aperta. |
| Inbox | [Passaggio operativo](../orchestrator/inbox/2026-12-15_1036_gis-ios-iphone-010.md) |
| Working tree | Windows e Mac puliti su main al commit tecnico prima di F3 |
| real_task_commit | b789a328df23149509902c8134dc8bf88e951a18 |
| REMOTE_HEAD_AT_EVIDENCE_TIME | b789a328df23149509902c8134dc8bf88e951a18 |
| previous_report_container | 68a1f6477be8d055d808387bdaf4ea152d062c72 |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

## B · Riepilogo completo

**TMAR GIS Tool 0.10, build 10, è già installata sull’iPhone 12 Pro Max.** Il [checkpoint tecnico](https://github.com/mrhz1973/cursor-coordinate-converter/commit/b789a328df23149509902c8134dc8bf88e951a18) conserva la versione presente nei due checkout di sviluppo. Mappa locale 345, pannello traccia ridotto all’avvio, espansione durante la registrazione, comandi laterali richiudibili, zoom singolo e modalità Tutto schermo. L’operatore ha confermato il funzionamento delle immagini satellitari con Tailscale attivo.

Lo script di collaudo ora seleziona esclusivamente iPhone 12 Pro Max. Sul Mac manca un runtime compatibile. Verificati otto casi di selezione e il blocco delle modalità che richiedono un simulatore. Nessun nuovo simulatore, download, intervento di firma o aggiornamento sul telefono. La modalità locale con Xcode 27.2 ha compilato la Release iOS senza firma e verificato il registro, il recupero e l’esportazione. I lettori GPX 337 e 345 su WebKit macOS hanno importato tre file ciascuno, inclusa la suddivisione di 50.001 punti in due parti. Su Edge la vista web con dati sintetici ha superato le prove di zoom, barra e tutto schermo a 428 × 926 e 926 × 428.

**Resta da verificare la registrazione in movimento sul telefono.** Servono campioni interni alle finestre di schermo bloccato e cambio app, oltre alla verifica dell’autonomia. Nessuna lettura di tracce personali. Le prove grafiche su Edge non coprono la barra di stato nativa o l’esecuzione di Core Location in background. Non è stato attribuito un PASS operatore. Non sono state usate GitHub Actions. La 337 resta in esercizio sul web, la 345 è l’unica candidata e la 337E resta riservata al recupero. Nessun intervento sul VPS. Fase 2 sospesa e R2 in STOP.

## C · Output Git al commit tecnico

Ordine di esecuzione `git log --oneline -5`, `git status --short`, `git rev-parse HEAD`, `git rev-parse origin/main`, `git branch --show-current`, `git show --stat --format='%H %s' HEAD`, `git ls-remote origin refs/heads/main`.

```text
b789a32 GIS: checkpoint iOS 0.10 and limit simulator QA to iPhone 12 Pro Max [skip ci]
68a1f64 GIS: synchronize iPhone live map checks and phone test status [skip ci]
4f13274 GIS: show native GPS and live tracks on the bundled iPhone map [skip ci]
322e267 GIS: synchronize iPhone recording evidence and physical test status [skip ci]
8a67772 GIS: add iPhone background track recorder with local recovery and GPX checks [skip ci]
b789a328df23149509902c8134dc8bf88e951a18
b789a328df23149509902c8134dc8bf88e951a18
main
b789a328df23149509902c8134dc8bf88e951a18 GIS: checkpoint iOS 0.10 and limit simulator QA to iPhone 12 Pro Max [skip ci]

 apps/ios/TMARTracce/Info.plist                     |  12 +-
 apps/ios/TMARTracce/Live.js                        | 376 +++++++++++++++++++-
 apps/ios/TMARTracce/README.md                      |  24 +-
 apps/ios/TMARTracce/Sources/App.swift              | 392 +++++++++++++++++----
 apps/ios/TMARTracce/Sources/GISMap.swift           | 193 +++++++++-
 apps/ios/TMARTracce/Sources/Journal.swift          |  13 +-
 apps/ios/TMARTracce/Sources/Recorder.swift         |  41 +++
 apps/ios/TMARTracce/Tests/Driver.swift             |  89 ++++-
 apps/ios/TMARTracce/Tests/JournalTest.swift        |   3 +
 apps/ios/TMARTracce/Tests/check.py                 | 237 ++++++++++++-
 docs/FRONTIER.md                                   |   8 +-
 .../2026-12-15-gis-ios-iphone-010/IPHONE.md        |  11 +
 .../2026-12-15-gis-ios-iphone-010/REPORT.md        |  37 ++
 .../2026-12-15-gis-ios-iphone-010/REVIEW.md        |   9 +
 .../2026-12-15-gis-ios-iphone-010/checks.json      |  67 ++++
 15 files changed, 1406 insertions(+), 106 deletions(-)
b789a328df23149509902c8134dc8bf88e951a18	refs/heads/main
```
