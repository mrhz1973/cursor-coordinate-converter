# LAST_EXECUTION_REPORT

## A · Stato al 15 dicembre 2026, ora di Amman

| Campo | Valore |
| --- | --- |
| BLOCK | GIS-IOS-INTERVALS · DELICATO · TMAR GIS Tool 0.11 build 11 |
| GATE | IOS_011_INTERVALS_LOCAL_PASS_SCOPED · IOS_010_INSTALLED · PHYSICAL_DEVICE_QA_PENDING · EXTERNAL_REVIEW_POST_HOC_PENDING |
| NEXT | [Prova su iPhone 12 Pro Max](../orchestrator/evidence/2026-12-15-gis-ios-intervals/REPORT.md#prova-su-iphone) dopo l’installazione autorizzata. Continuità fisica GPS da verificare. R2 STOP. |
| LIVE | 337 fase 1 · 02b5a7b80305057300b66047eaa940a59127281e · SHA-256 40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960 · segnalata interruzione della traccia web al cambio app e in standby, nessun nuovo intervento sul VPS |
| RUNTIME_CANDIDATE_SHA | 1ed89672d82b1e6c1fa552da537775c89cc4349f |
| Build / ID / blob | 345 · GIS-GPS-RECOVERY-A · e46960b9cbf67061494da8f61af2447f26ad560d · candidate/gis-compact-recovery-345 · in main |
| Runtime main | 345 · merge 866c128345cae5becf736db41571ce7156ef1491 · SHA-256 96170c2bb917d9d2eec1028618760a971fe2fcbeb6a6193c3c5272b71783d6ee · 11576980 byte |
| Sola emergenza | 337E · GIS-EMERGENCY-337E · 3a2e866072057d498ca21e8138790c40ab681f44 · SHA-256 67a7f733c83b4641afba0f6d7b39e321df82b52e4c249ce209474f52d8ae9a6b · 11558891 byte · ramo recovery/gis-337e-offline separato, escluso come pubblicazione ordinaria |
| Commit prove vincolate | 749b14d3c4578e4ace9ef9c5da1c204ffbfad4c7 · 86 prove esatte |
| Esito | [Compilazione e test](../orchestrator/evidence/2026-12-15-gis-ios-intervals/REPORT.md) e [revisione interna](../orchestrator/evidence/2026-12-15-gis-ios-intervals/REVIEW.md). QA operatore aperta. |
| Inbox | [Passaggio operativo](../orchestrator/inbox/2026-12-15_2018_gis-ios-intervals.md) |
| Working tree | Windows e Mac puliti su main al commit tecnico prima di F3 |
| real_task_commit | 3a569f38e53a3e439f95075340d223725f85424f |
| REMOTE_HEAD_AT_EVIDENCE_TIME | 3a569f38e53a3e439f95075340d223725f85424f |
| previous_report_container | 45fb96687a2b89c59067c78be4935ea4e1b96048 |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

## B · Riepilogo completo

1. **Coordinamento.** Per la chat principale si consiglia GPT-6.2 Sol con ragionamento Medio. Il modello selezionato dall’utente resta invariato. La [regola permanente](../../AGENTS.md) è collegata dal README e si applica alle sessioni successive di GIS. Il coordinatore assegna modello e ragionamento ai subagenti interni secondo il lavoro. Mantiene integrazione, Xcode, iPhone, VPS e pubblicazione nei limiti già autorizzati. Su questa modifica GPT-6.2 Sol a livello medio ha scritto le prove di regressione e GPT-6.3 Astra a livello alto ha eseguito la revisione indipendente in sola lettura.
2. **Sviluppo iOS.** Il [commit tecnico](https://github.com/mrhz1973/cursor-coordinate-converter/commit/3a569f38e53a3e439f95075340d223725f85424f) prepara la 0.11 build 11 dello stesso progetto. In Tracce, il nuovo dettaglio Intervalli GPS calcola su richiesta primo e ultimo punto, segmenti con campioni e intervalli massimi nello stesso segmento e fra segmenti. Il coordinatore ha integrato la lettura paginata di Journal, l’accesso tramite Recorder e la sezione SwiftUI in App. Gli orari mostrano i millisecondi. Il calcolo è annullabile e rifiuta conteggi incoerenti. Restano invariati scrittura dei punti, segnale GPS, schema SQLite, formato GPX, Live.js e documento web. Testi nativi in italiano, nessuna nuova chiave web.
3. **Verifiche e limiti.** Compilazione Release iOS senza firma e prove sintetiche superate con Xcode 27.2. Provati pause, estremi di 60 secondi, cancellazione, controllo del conteggio a 2.048 punti, 50.001 punti e lettura dei GPX con 337 e 345. Il test che distingue due istanti a mezzo secondo di distanza è riuscito. Dopo aver separato la prova di eliminazione da quella con archivio incoerente, il test del registro è stato ricompilato ed eseguito con esito positivo. Nessuna modifica ai sorgenti dell’app dopo la compilazione finale. AUTOMATED BROWSER QA GIS-IOS-INTERVALS NOT APPLICABLE. La 0.10 è l’ultima installazione verificata. La vista 0.11 e la continuità GPS a schermo bloccato e al cambio app restano da verificare su dispositivo. Nessun accesso alle tracce personali. I massimi non identificano la causa di un intervallo.
4. **Sincronizzazione.** Il commit tecnico è su origin/main, con Windows e Mac allineati e puliti. L’autosync F3 comprende latest.md, inbox e questo rapporto. Nessun workflow automatico nel commit di partenza o in quello tecnico. Nessuna GitHub Action. La 337 resta sul sito, la 345 è l’unica candidata web e la 337E è riservata al ripristino. Nessuna operazione sul VPS. Fase 2 sospesa e R2 in STOP.

## C · Output Git al commit tecnico

Ordine di esecuzione `git log --oneline -5`, `git status --short`, `git rev-parse HEAD`, `git rev-parse origin/main`, `git branch --show-current`, `git show --stat --format='%H %s' HEAD`, `git ls-remote origin refs/heads/main`.

```text
3a569f3 GIS: adopt coordinated Codex subagents and show intervals for saved iPhone tracks [skip ci]
45fb966 GIS: synchronize iPhone 0.10 checks and field test status [skip ci]
b789a32 GIS: checkpoint iOS 0.10 and limit simulator QA to iPhone 12 Pro Max [skip ci]
68a1f64 GIS: synchronize iPhone live map checks and phone test status [skip ci]
4f13274 GIS: show native GPS and live tracks on the bundled iPhone map [skip ci]
3a569f38e53a3e439f95075340d223725f85424f
3a569f38e53a3e439f95075340d223725f85424f
main
3a569f38e53a3e439f95075340d223725f85424f GIS: adopt coordinated Codex subagents and show intervals for saved iPhone tracks [skip ci]

 AGENTS.md                                          | 61 +++++++++++++++
 README.md                                          |  2 +-
 apps/ios/TMARTracce/Info.plist                     |  4 +-
 apps/ios/TMARTracce/README.md                      |  9 +++
 apps/ios/TMARTracce/Sources/App.swift              | 67 ++++++++++++++++
 apps/ios/TMARTracce/Sources/Journal.swift          | 58 ++++++++++++++
 apps/ios/TMARTracce/Sources/Recorder.swift         |  8 ++
 apps/ios/TMARTracce/Tests/JournalTest.swift        | 88 +++++++++++++++++++++-
 docs/FRONTIER.md                                   |  8 +-
 .../2026-12-15-gis-ios-intervals/REPORT.md         | 34 +++++++++
 .../2026-12-15-gis-ios-intervals/REVIEW.md         | 11 +++
 .../2026-12-15-gis-ios-intervals/checks.json       | 38 ++++++++++
 12 files changed, 380 insertions(+), 8 deletions(-)
3a569f38e53a3e439f95075340d223725f85424f	refs/heads/main
```
