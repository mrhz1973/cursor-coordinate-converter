# LAST_EXECUTION_REPORT

## A · Stato al 14 dicembre 2026, ora di Amman

| Campo | Valore |
| --- | --- |
| BLOCK | GIS-IOS-MAP-A · DELICATO · app iPhone con la mappa locale 345 |
| GATE | IOS_MAP_LIVE_SIM_PASS_SCOPED · IOS_TRACK_BACKGROUND_SIM_PASS_SCOPED · BUILD345_MAIN_INTEGRATION_PASS_SCOPED · RELEASE_AUTHORITY_REPIN_345_PASS_SCOPED · RECOVERY_337E_LOCAL_PASS_SCOPED · REVIEW_GPT_SOSTITUTIVA_PASS_SCOPED · EXTERNAL_REVIEW_POST_HOC_PENDING · IOS_345_BUNDLED_SIM_PASS_SCOPED · PHYSICAL_DEVICE_QA_PENDING · ROLLBACK_337_NETWORK_AND_DEVICE_HOLD · PHASE2_HOLD · LEGACY_RETIREMENT_EXECUTION_POLICY_BLOCKED |
| NEXT | Attendere consenso specifico per firma e installazione della sola app di sviluppo sul telefono. [Verifica fisica](../orchestrator/evidence/2026-12-14-gis-ios-mappa-live/IPHONE.md). Separata dal collaudo web 345. Nessuna operazione VPS. R2 STOP. |
| LIVE | 337 fase 1 · 02b5a7b80305057300b66047eaa940a59127281e · SHA-256 40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960 · segnalata interruzione della traccia web al cambio app e in standby, nessun nuovo intervento sul VPS |
| RUNTIME_CANDIDATE_SHA | 1ed89672d82b1e6c1fa552da537775c89cc4349f |
| Build / ID / blob | 345 · GIS-GPS-RECOVERY-A · e46960b9cbf67061494da8f61af2447f26ad560d · candidate/gis-compact-recovery-345 · in main |
| Runtime main | 345 · merge 866c128345cae5becf736db41571ce7156ef1491 · SHA-256 96170c2bb917d9d2eec1028618760a971fe2fcbeb6a6193c3c5272b71783d6ee · 11576980 byte |
| Sola emergenza | 337E · GIS-EMERGENCY-337E · 3a2e866072057d498ca21e8138790c40ab681f44 · SHA-256 67a7f733c83b4641afba0f6d7b39e321df82b52e4c249ce209474f52d8ae9a6b · 11558891 byte · ramo recovery/gis-337e-offline separato, escluso come pubblicazione ordinaria |
| Commit prove vincolate | 749b14d3c4578e4ace9ef9c5da1c204ffbfad4c7 · 86 prove esatte |
| Esito | [Mappa e posizione](../orchestrator/evidence/2026-12-14-gis-ios-mappa-live/REPORT.md) · punti nativi sulla mappa GIS, rilettura, cache di prova e archivio in due cicli di simulazione. Nessuna prova fisica. [Revisione](../orchestrator/evidence/2026-12-14-gis-ios-mappa-live/REVIEW.md). |
| Inbox | [Passaggio operativo](../orchestrator/inbox/2026-12-14_1809_gis-ios-mappa-live.md) |
| Working tree | Windows e Mac puliti su main al commit tecnico prima di F3 |
| real_task_commit | 4f13274c1a93c3084de4ee665612d90b4bdeb0cc |
| REMOTE_HEAD_AT_EVIDENCE_TIME | 4f13274c1a93c3084de4ee665612d90b4bdeb0cc |
| previous_report_container | 322e2672fe6c38ea2cbb137cdbf6dff5f74551c5 |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

## B · Riepilogo completo

**Nell’app per iPhone che ho preparato vedi direttamente la posizione e la traccia sulla mappa di GIS Tool.** Se stai registrando e passi a un’altra app, al rientro compaiono anche i punti salvati nel frattempo. Non serve importare il GPX.

«Solo GPS» ti permette di orientarti senza registrare. «Avvia traccia» registra anche in background. La freccia indica la direzione del movimento quando disponibile. In grigio vedi l’ultima posizione conosciuta. Trascina per esplorare, poi premi «Segui» per tornare al GPS. Puoi anche richiamare una traccia salvata e vedere dove ti trovi rispetto al percorso.

[Il progetto iPhone](https://github.com/mrhz1973/cursor-coordinate-converter/tree/4f13274c1a93c3084de4ee665612d90b4bdeb0cc/apps/ios/TMARTracce) è pronto sul Mac. Sul simulatore il rientro dopo cambio app e display spento ha riportato i punti sulla mappa. La prova finale ha verificato anche le coordinate, l’avviso di cartografia mancante e nove immagini locali di prova. La cartografia reale e il blocco protetto vanno verificati sul telefono. La chiusura forzata interrompe la registrazione.

**L’app non è installata.** Il link web in Safari resta invariato. La cartografia di Safari non viene trasferita automaticamente. Serve il consenso alla firma di sviluppo e all’installazione sul proprio iPhone dal Mac. Nessuna azione sul VPS e nessuna GitHub Action.

## C · Output Git al commit tecnico

Ordine di esecuzione `git log --oneline -5`, `git status --short`, `git rev-parse HEAD`, `git rev-parse origin/main`, `git branch --show-current`, `git show --stat --format='%H %s' HEAD`, `git ls-remote origin refs/heads/main`.

```text
4f13274 GIS: show native GPS and live tracks on the bundled iPhone map [skip ci]
322e267 GIS: synchronize iPhone recording evidence and physical test status [skip ci]
8a67772 GIS: add iPhone background track recorder with local recovery and GPX checks [skip ci]
a33d418 GIS: synchronize the iOS offline evidence and physical device hold [skip ci]
a4258dd GIS: exercise exact 345 on iOS Simulator without a server or an external address [skip ci]
4f13274c1a93c3084de4ee665612d90b4bdeb0cc
4f13274c1a93c3084de4ee665612d90b4bdeb0cc
main
4f13274c1a93c3084de4ee665612d90b4bdeb0cc GIS: show native GPS and live tracks on the bundled iPhone map [skip ci]

 apps/ios/TMARTracce/Info.plist                     |   8 +-
 apps/ios/TMARTracce/Live.js                        | 201 +++++++++++++++++++++
 apps/ios/TMARTracce/README.md                      |  31 ++--
 apps/ios/TMARTracce/Sources/App.swift              | 164 ++++++++++++++++-
 apps/ios/TMARTracce/Sources/GISMap.swift           | 168 +++++++++++++++++
 apps/ios/TMARTracce/Sources/Journal.swift          |   7 +-
 apps/ios/TMARTracce/Sources/Recorder.swift         |  57 +++++-
 .../TMARTracce.xcodeproj/project.pbxproj           |  14 +-
 apps/ios/TMARTracce/Tests/Driver.swift             |  75 +++++++-
 apps/ios/TMARTracce/Tests/check.py                 | 138 ++++++++++++--
 docs/FRONTIER.md                                   |   8 +-
 .../2026-12-14-gis-ios-mappa-live/DECISION.md      |  17 ++
 .../2026-12-14-gis-ios-mappa-live/IPHONE.md        |   9 +
 .../2026-12-14-gis-ios-mappa-live/REPORT.md        |  32 ++++
 .../2026-12-14-gis-ios-mappa-live/REVIEW.md        |  10 +
 .../2026-12-14-gis-ios-mappa-live/inputs.json      |  46 +++++
 .../2026-12-14-gis-ios-mappa-live/integration.json |  69 +++++++
 .../2026-12-14-gis-ios-mappa-live/map.json         |  28 +++
 18 files changed, 1028 insertions(+), 54 deletions(-)
4f13274c1a93c3084de4ee665612d90b4bdeb0cc	refs/heads/main
```
