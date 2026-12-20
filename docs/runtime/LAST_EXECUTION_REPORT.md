# LAST_EXECUTION_REPORT

## A · GIS V2 · 20 dicembre 2026, Amman

| Campo | Valore |
| --- | --- |
| BLOCK | GIS-ARTIFACT-RELEASE-A · Migrazione della 337 |
| GATE | 337 in fase 1. Servizio ripristinato. Controllare il confronto con le due copie |
| NEXT | Controllare Verifica 337 e la sua ricevuta, poi verifica indipendente e decisioni firmate distinte |
| Runtime LIVE | 337 statica · 02b5a7b80305057300b66047eaa940a59127281e · byte e TLS verificati |
| RUNTIME_CANDIDATE_SHA | 1ed89672d82b1e6c1fa552da537775c89cc4349f |
| Build / ID / blob | 345 · GIS-GPS-RECOVERY-A · e46960b9cbf67061494da8f61af2447f26ad560d |
| Successiva | 346 CARTO sul ramo dedicato · runtime 1ff5465fcbea80647a17ccb2374a24a9e6f45ea9 |
| Riscontri | [Rapporto](../orchestrator/evidence/2026-12-20-gis-migrazione-337/RIPRESA.md) · [Ripresa](../orchestrator/inbox/2026-12-20_1316_gis-verifica-337-mac.md) |
| Working tree | Mac pulito prima del checkpoint |
| real_task_commit | 948a545e228cbd0a5fc841173ce7c49b618cde3f |
| REMOTE_HEAD_AT_EVIDENCE_TIME | 948a545e228cbd0a5fc841173ce7c49b618cde3f |
| previous_report_container | 5353c1c774db827f55dd52e127f2b0c14595b44f |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

## B · Riepilogo

1. Verificatore corretto, bootstrap concluso e servizio tornato alla 337 in fase 1. File e routing attivi. Nessun digest attivo, nessuna pubblicazione.
2. Avvio autonomo di fwupd durante il passaggio, poi terminato. Verifica amministrativa richiesta. Quattordici prove locali e ispezione ordinaria del nuovo stato superate. Nessuna modifica ad altri servizi.
3. Nessuna chiave applicativa acquisita o installata. Telefono invariato. Nessuna GitHub Action.

## C · Output Git prima del checkpoint

```text
948a545 GIS: preserve reconciled service snapshot through the whole preflight [skip ci]
93bac6d GIS: require backup and timer reconciliation before a separate 337 cutover [skip ci]
5353c1c GIS: sync staged repair and verified resumption boundary [skip ci]
953a244 GIS: record phase 1 continuity and scope of the staged repair [skip ci]
e4aed10 GIS: require explicit deployed source and resume only the verified pre-cutover stage [skip ci]
948a545e228cbd0a5fc841173ce7c49b618cde3f
948a545e228cbd0a5fc841173ce7c49b618cde3f
main
948a545e228cbd0a5fc841173ce7c49b618cde3f	refs/heads/main
```
