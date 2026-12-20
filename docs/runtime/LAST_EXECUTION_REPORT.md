# LAST_EXECUTION_REPORT

## A · GIS V2 · 20 dicembre 2026, Amman

| Campo | Valore |
| --- | --- |
| BLOCK | GIS-ARTIFACT-RELEASE-A · Migrazione della 337 |
| GATE | 337 ripristinata e verificata, canale disabilitato. Tre copie da verificare |
| NEXT | Controllare la ricevuta Timer 337 e i due giri, poi verifica indipendente e decisioni firmate distinte |
| Runtime LIVE | 337 statica · 02b5a7b80305057300b66047eaa940a59127281e · byte e TLS verificati |
| RUNTIME_CANDIDATE_SHA | 1ed89672d82b1e6c1fa552da537775c89cc4349f |
| Build / ID / blob | 345 · GIS-GPS-RECOVERY-A · e46960b9cbf67061494da8f61af2447f26ad560d |
| Successiva | 346 CARTO sul ramo dedicato · runtime 1ff5465fcbea80647a17ccb2374a24a9e6f45ea9 |
| Riscontri | [Rapporto](../orchestrator/evidence/2026-12-20-gis-migrazione-337/RIPRESA.md) · [Ripresa](../orchestrator/inbox/2026-12-20_1603_gis-timer-337-mac.md) |
| Working tree | Mac pulito prima del checkpoint |
| real_task_commit | 0e77d964ba9419dff218981618f00542adbcac45 |
| REMOTE_HEAD_AT_EVIDENCE_TIME | 0e77d964ba9419dff218981618f00542adbcac45 |
| previous_report_container | e38b9b39396e754d975a15c77f404253e822a6fb |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

## B · Riepilogo

1. Confronto e terzo backup superati, esito del servizio non dimostrato. Qualifica ritirata. Rientro verificato e file corretti su entrambi gli ingressi.
2. Prova doppia del timer introdotta e riesaminata. 21 test e ispezione ordinaria superati. Verifica reale ancora necessaria.
3. Nessuna chiave applicativa acquisita o installata. Telefono invariato. Nessuna GitHub Action.

## C · Output Git prima del checkpoint

```text
0e77d96 GIS: reconcile the withdrawn configuration and require two measured timer runs before activation [skip ci]
e38b9b3 GIS: sync full service inventory preflight and manual access state [skip ci]
b64d27b GIS: recheck the maintenance window and exact inventory immediately before switch [skip ci]
434bc73 GIS: compare the full idle inventory after subsequent system timer runs [skip ci]
c8efb77 GIS: sync post-rollback reconciliation and protected scope [skip ci]
0e77d964ba9419dff218981618f00542adbcac45
0e77d964ba9419dff218981618f00542adbcac45
main
0e77d964ba9419dff218981618f00542adbcac45	refs/heads/main
```
