# LAST_EXECUTION_REPORT

## A · Stato al 14 dicembre 2026, ora di Amman

| Campo | Valore |
| --- | --- |
| BLOCK | GIS-IOS-TRACK-A · DELICATO · separato dalla candidata web 345 |
| GATE | IOS_TRACK_BACKGROUND_SIM_PASS_SCOPED · BUILD345_MAIN_INTEGRATION_PASS_SCOPED · RELEASE_AUTHORITY_REPIN_345_PASS_SCOPED · RECOVERY_337E_LOCAL_PASS_SCOPED · REVIEW_GPT_SOSTITUTIVA_PASS_SCOPED · EXTERNAL_REVIEW_POST_HOC_PENDING · IOS_345_BUNDLED_SIM_PASS_SCOPED · PHYSICAL_DEVICE_QA_PENDING · ROLLBACK_337_NETWORK_AND_DEVICE_HOLD · PHASE2_HOLD · LEGACY_RETIREMENT_EXECUTION_POLICY_BLOCKED |
| NEXT | Attendere consenso specifico per firma e installazione della sola app di sviluppo sul telefono. [Verifica fisica](../orchestrator/evidence/2026-12-14-gis-ios-tracce-background/IPHONE.md). Separata dal collaudo web 345. Nessuna operazione VPS. R2 STOP. |
| LIVE | 337 fase 1 · 02b5a7b80305057300b66047eaa940a59127281e · SHA-256 40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960 · segnalata interruzione della traccia web al cambio app e in standby, nessun nuovo intervento sul VPS |
| RUNTIME_CANDIDATE_SHA | 1ed89672d82b1e6c1fa552da537775c89cc4349f |
| Build / ID / blob | 345 · GIS-GPS-RECOVERY-A · e46960b9cbf67061494da8f61af2447f26ad560d · candidate/gis-compact-recovery-345 · in main |
| Runtime main | 345 · merge 866c128345cae5becf736db41571ce7156ef1491 · SHA-256 96170c2bb917d9d2eec1028618760a971fe2fcbeb6a6193c3c5272b71783d6ee · 11576980 byte |
| Sola emergenza | 337E · GIS-EMERGENCY-337E · 3a2e866072057d498ca21e8138790c40ab681f44 · SHA-256 67a7f733c83b4641afba0f6d7b39e321df82b52e4c249ce209474f52d8ae9a6b · 11558891 byte · ramo recovery/gis-337e-offline separato, escluso come pubblicazione ordinaria |
| Commit prove vincolate | 749b14d3c4578e4ace9ef9c5da1c204ffbfad4c7 · 86 prove esatte |
| Esito | [TMAR Tracce](../orchestrator/evidence/2026-12-14-gis-ios-tracce-background/REPORT.md) · due build unsigned, 90 punti in 90 s con cambio app e display virtuale spento, recupero, GPX 337 e 345. Solo dati simulati. [Review](../orchestrator/evidence/2026-12-14-gis-ios-tracce-background/REVIEW.md). |
| Inbox | [Passaggio operativo](../orchestrator/inbox/2026-12-14_1650_gis-ios-tracce-background.md) |
| Working tree | Windows e Mac puliti su main al commit tecnico prima di F3 |
| real_task_commit | 8a67772a0a56305ac1cc2252f61e31e9302aa660 |
| REMOTE_HEAD_AT_EVIDENCE_TIME | 8a67772a0a56305ac1cc2252f61e31e9302aa660 |
| previous_report_container | a33d4184095b38dfa6487f35cee6d3489a962345 |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

## B · Riepilogo completo

**Ho preparato TMAR Tracce per iPhone.** La registrazione parte dall’app installata, con il comando «Avvia traccia». Il sito GIS resta invariato e continua a mettere in pausa il GPS quando la pagina viene nascosta.

Con un’altra app aperta e il display virtuale spento, il simulatore ha salvato **90 posizioni diverse in 90 secondi**. L’intervallo massimo è stato di 1,013 secondi. Dopo la chiusura e riapertura sono rimasti i 161 punti già salvati. Alla fine, i lettori GPX della 337 e della 345 hanno riconosciuto tutti i 164 punti in tre segmenti.

[Il progetto](https://github.com/mrhz1973/cursor-coordinate-converter/tree/8a67772a0a56305ac1cc2252f61e31e9302aa660/apps/ios/TMARTracce) è pronto sul Mac. La registrazione usa il [servizio di posizione di iOS](https://developer.apple.com/documentation/corelocation/cllocationmanager/allowsbackgroundlocationupdates). I dati restano locali. Per aprirli in GIS si esporta un GPX. La chiusura forzata interrompe la raccolta.

**L’app non è installata sul tuo iPhone.** La prova reale con il blocco schermo e la verifica della batteria restano aperte. Serve il tuo consenso per la firma di sviluppo e l’installazione dal Mac. Nessun cambiamento al VPS o avvio di GitHub Actions.

## C · Output Git al commit tecnico

Ordine di esecuzione `git log --oneline -5`, `git status --short`, `git rev-parse HEAD`, `git rev-parse origin/main`, `git branch --show-current`, `git show --stat --format='%H %s' HEAD`, `git ls-remote origin refs/heads/main`.

```text
8a67772 GIS: add iPhone background track recorder with local recovery and GPX checks [skip ci]
a33d418 GIS: synchronize the iOS offline evidence and physical device hold [skip ci]
a4258dd GIS: exercise exact 345 on iOS Simulator without a server or an external address [skip ci]
74d3445 GIS: synchronize 345 release checks, recovery and physical device verification status [skip ci]
d055206 GIS: require exact 345 after migration and bind offline 337E to recovery only [skip ci]
8a67772a0a56305ac1cc2252f61e31e9302aa660
8a67772a0a56305ac1cc2252f61e31e9302aa660
main
8a67772a0a56305ac1cc2252f61e31e9302aa660 GIS: add iPhone background track recorder with local recovery and GPX checks [skip ci]

 apps/ios/TMARTracce/.gitignore                     |  13 +
 apps/ios/TMARTracce/Info.plist                     |  37 +++
 apps/ios/TMARTracce/README.md                      |  28 ++
 apps/ios/TMARTracce/Sources/App.swift              | 263 ++++++++++++++++++
 apps/ios/TMARTracce/Sources/Journal.swift          | 237 ++++++++++++++++
 apps/ios/TMARTracce/Sources/Recorder.swift         | 155 +++++++++++
 .../TMARTracce.xcodeproj/project.pbxproj           |  71 +++++
 apps/ios/TMARTracce/Tests/Driver.swift             |  44 +++
 apps/ios/TMARTracce/Tests/JournalTest.swift        |  85 ++++++
 apps/ios/TMARTracce/Tests/WebCodec.swift           |  58 ++++
 apps/ios/TMARTracce/Tests/check.py                 | 299 +++++++++++++++++++++
 docs/FRONTIER.md                                   |   8 +-
 .../DECISION.md                                    |  21 ++
 .../2026-12-14-gis-ios-tracce-background/IPHONE.md |  11 +
 .../2026-12-14-gis-ios-tracce-background/REPORT.md |  31 +++
 .../2026-12-14-gis-ios-tracce-background/REVIEW.md |  18 ++
 .../inputs.json                                    |  40 +++
 .../simulation.json                                |  57 ++++
 18 files changed, 1472 insertions(+), 4 deletions(-)
8a67772a0a56305ac1cc2252f61e31e9302aa660	refs/heads/main
```
