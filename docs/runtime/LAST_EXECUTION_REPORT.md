# LAST_EXECUTION_REPORT

## A · Stato al 15 dicembre 2026, ora di Amman

| Campo | Valore |
| --- | --- |
| BLOCK | GIS-IOS-INTERVALS · TMAR GIS Tool 0.11 build 11 installata |
| GATE | IOS_011_ANNUAL_PROFILE_INSTALLED_ARCHIVE_VERIFIED · PHYSICAL_DEVICE_QA_PENDING |
| NEXT | Prova GPS in movimento a schermo bloccato e durante il cambio app sul 12 Pro Max. R2 STOP. |
| LIVE | 337 fase 1 · 02b5a7b80305057300b66047eaa940a59127281e · SHA-256 40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960 · segnalata interruzione della traccia web al cambio app e in standby, nessun nuovo intervento sul VPS |
| RUNTIME_CANDIDATE_SHA | 1ed89672d82b1e6c1fa552da537775c89cc4349f |
| Build / ID / blob | 345 · GIS-GPS-RECOVERY-A · e46960b9cbf67061494da8f61af2447f26ad560d · candidate/gis-compact-recovery-345 · in main |
| Runtime main | 345 · merge 866c128345cae5becf736db41571ce7156ef1491 · SHA-256 96170c2bb917d9d2eec1028618760a971fe2fcbeb6a6193c3c5272b71783d6ee · 11576980 byte |
| Sola emergenza | 337E · GIS-EMERGENCY-337E · 3a2e866072057d498ca21e8138790c40ab681f44 · SHA-256 67a7f733c83b4641afba0f6d7b39e321df82b52e4c249ce209474f52d8ae9a6b · 11558891 byte · ramo recovery/gis-337e-offline separato, escluso come pubblicazione ordinaria |
| Commit prove vincolate | 749b14d3c4578e4ace9ef9c5da1c204ffbfad4c7 · 86 prove esatte |
| Esito | [Firma annuale e archivio verificato](../orchestrator/evidence/2026-12-15-gis-ios-intervals/IPHONE_PAID_SIGNING.md) |
| Inbox | [Passaggio operativo](../orchestrator/inbox/2026-12-15_2355_gis-ios-011-install.md) |
| Working tree | Windows e Mac puliti sulla revisione installata prima del checkpoint |
| real_task_commit | 7891c9f7e29d3abc201ba26ebf1736abbaa60e4a |
| REMOTE_HEAD_AT_EVIDENCE_TIME | 7891c9f7e29d3abc201ba26ebf1736abbaa60e4a |
| previous_report_container | 7891c9f7e29d3abc201ba26ebf1736abbaa60e4a |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

## B · Riepilogo completo

**GIS Tool 0.11, build 11, è installata su iPhone 12 Pro Max.** Compilazione Release con Xcode e firma di sviluppo esistente. Due copie locali di sicurezza prima dell’aggiornamento in posto. Il database delle tracce è identico byte per byte dopo l’installazione. Verificata l’integrità SQLite. La firma scade il 21 dicembre 2026 alle 20:52 UTC. La prova in movimento a schermo bloccato e al cambio app resta aperta. Nessuna GitHub Action, operazione sul VPS o modifica al documento web.
La 0.11 (11) è stata reinstallata in posto su iPhone 12 Pro Max con il profilo annuale Apple. La scadenza è il 16 dicembre 2027 alle 00:43, ora di Amman. L’archivio verificato prima e dopo è identico byte per byte. La prova GPS sul campo resta aperta. [Evidenza](../orchestrator/evidence/2026-12-15-gis-ios-intervals/IPHONE_PAID_SIGNING.md).

## C · Output Git prima del checkpoint

```text
7891c9f GIS: record verified in-place iPhone 0.11 upgrade [skip ci]
10aa112 GIS: synchronize Codex delegation and iPhone track interval QA [skip ci]
3a569f3 GIS: adopt coordinated Codex subagents and show intervals for saved iPhone tracks [skip ci]
7891c9f7e29d3abc201ba26ebf1736abbaa60e4a
7891c9f7e29d3abc201ba26ebf1736abbaa60e4a
main
7891c9f7e29d3abc201ba26ebf1736abbaa60e4a	refs/heads/main
```
