# LAST_EXECUTION_REPORT

## A · GIS V2 · 20 dicembre 2026, Amman

| Campo | Valore |
| --- | --- |
| BLOCK | GIS-ARTIFACT-RELEASE-A · Migrazione della 337 |
| GATE | 337 in fase 1. Primo backup completato. Controllare la ripresa dedicata sul Mac |
| NEXT | Controllare Ripresa 337 e la sua ricevuta, poi verifica indipendente e decisioni firmate distinte |
| Runtime LIVE | 337 statica · 02b5a7b80305057300b66047eaa940a59127281e · byte e TLS verificati |
| RUNTIME_CANDIDATE_SHA | 1ed89672d82b1e6c1fa552da537775c89cc4349f |
| Build / ID / blob | 345 · GIS-GPS-RECOVERY-A · e46960b9cbf67061494da8f61af2447f26ad560d |
| Successiva | 346 CARTO sul ramo dedicato · runtime 1ff5465fcbea80647a17ccb2374a24a9e6f45ea9 |
| Riscontri | [Rapporto](../orchestrator/evidence/2026-12-20-gis-migrazione-337/RIPRESA.md) · [Ripresa](../orchestrator/inbox/2026-12-20_1307_gis-ripresa-337-mac.md) |
| Working tree | Mac pulito prima del checkpoint |
| real_task_commit | 953a24410f080aca0c4f80adf539933ac5abac60 |
| REMOTE_HEAD_AT_EVIDENCE_TIME | 953a24410f080aca0c4f80adf539933ac5abac60 |
| previous_report_container | eac466dc80a74c7e37e02d4812dd5c2ef02f8d83 |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

## B · Riepilogo

1. Risorse HTTPS confermate dopo l'arresto durante l'importazione Python della prima migrazione. Ruoli presenti, emittente, timer e socket spenti. Nessun cambio al servizio.
2. Correzione del percorso sul VPS provata in memoria. Dodici casi locali, controllo della fonte e ispezione ordinaria del nuovo stato superati. Riesame interno dei rilievi sul codice. Ripresa subordinata al controllo delle unità effettive.
3. Prova WebKit isolata tra le versioni 345 e 346 riuscita. Nessun rilascio o intervento sul telefono, nessuna chiave applicativa acquisita o installata. Nessuna GitHub Action.

## C · Output Git prima del checkpoint

```text
953a244 GIS: record phase 1 continuity and scope of the staged repair [skip ci]
e4aed10 GIS: require explicit deployed source and resume only the verified pre-cutover stage [skip ci]
eac466d GIS: sync HTTPS result and phase 2 manual checkpoint [skip ci]
b9b073d GIS: record preflight, review and manual migration boundary for 337 [skip ci]
6d936cd GIS: verify retired backups, timer, Git advancement and invalidation on rollback [skip ci]
953a24410f080aca0c4f80adf539933ac5abac60
953a24410f080aca0c4f80adf539933ac5abac60
main
953a24410f080aca0c4f80adf539933ac5abac60	refs/heads/main
```
