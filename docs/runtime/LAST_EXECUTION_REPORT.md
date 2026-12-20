# LAST_EXECUTION_REPORT

## A · GIS V2 · 20 dicembre 2026, Amman

| Campo | Valore |
| --- | --- |
| BLOCK | GIS-ARTIFACT-RELEASE-A · Migrazione della 337 |
| GATE | 337 in fase 2 verificata. Quattro copie e prova di ritorno riuscita |
| NEXT | Firma personale e consegna della 345, quindi controllo della 345 prima della 346 |
| Runtime LIVE | 337 statica · 02b5a7b80305057300b66047eaa940a59127281e · byte e TLS verificati |
| RUNTIME_CANDIDATE_SHA | 1ed89672d82b1e6c1fa552da537775c89cc4349f |
| Build / ID / blob | 345 · GIS-GPS-RECOVERY-A · e46960b9cbf67061494da8f61af2447f26ad560d |
| Successiva | 346 CARTO sul ramo dedicato · runtime 1ff5465fcbea80647a17ccb2374a24a9e6f45ea9 |
| Riscontri | [Rapporto](../orchestrator/evidence/2026-12-20-gis-migrazione-337/QUALIFICA.md) · [Ripresa](../orchestrator/inbox/2026-12-20_1611_gis-firma-345-mac.md) |
| Working tree | Mac pulito prima del checkpoint |
| real_task_commit | 0e77d964ba9419dff218981618f00542adbcac45 |
| REMOTE_HEAD_AT_EVIDENCE_TIME | 166098964c65adb2910ce40d8d0f886107608190 |
| previous_report_container | 166098964c65adb2910ce40d8d0f886107608190 |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

## B · Riepilogo

1. Tre copie riconciliate e quarta copia eseguita. Ritorno e nuova attivazione della 337 verificati.
2. Doppia attivazione del timer, verifica separata della configurazione e del servizio dal Mac, WebKit con dati sintetici e revisione interna favorevoli.
3. Nessuna decisione firmata a questo controllo. Nessuna chiave applicativa acquisita o installata. Telefono invariato. Nessuna GitHub Action.

## C · Output Git prima del checkpoint

```text
1660989 GIS: record verified return and isolate the timer proof from release decisions [skip ci]
0e77d96 GIS: reconcile the withdrawn configuration and require two measured timer runs before activation [skip ci]
e38b9b3 GIS: sync full service inventory preflight and manual access state [skip ci]
b64d27b GIS: recheck the maintenance window and exact inventory immediately before switch [skip ci]
434bc73 GIS: compare the full idle inventory after subsequent system timer runs [skip ci]
166098964c65adb2910ce40d8d0f886107608190
166098964c65adb2910ce40d8d0f886107608190
main
166098964c65adb2910ce40d8d0f886107608190	refs/heads/main
```
