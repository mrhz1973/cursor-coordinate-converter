# LAST_EXECUTION_REPORT

## A · GIS V2 · 20 dicembre 2026, Amman

| Campo | Valore |
| --- | --- |
| BLOCK | GIS-ARTIFACT-RELEASE-A · Migrazione della 337 |
| GATE | 337 in fase 1. Controllo integrale con due copie e verifica dell'inattività del servizio periodico |
| NEXT | Controllare Confronto 337 e la sua ricevuta, poi verifica indipendente e decisioni firmate distinte |
| Runtime LIVE | 337 statica · 02b5a7b80305057300b66047eaa940a59127281e · byte e TLS verificati |
| RUNTIME_CANDIDATE_SHA | 1ed89672d82b1e6c1fa552da537775c89cc4349f |
| Build / ID / blob | 345 · GIS-GPS-RECOVERY-A · e46960b9cbf67061494da8f61af2447f26ad560d |
| Successiva | 346 CARTO sul ramo dedicato · runtime 1ff5465fcbea80647a17ccb2374a24a9e6f45ea9 |
| Riscontri | [Rapporto](../orchestrator/evidence/2026-12-20-gis-migrazione-337/RIPRESA.md) · [Ripresa](../orchestrator/inbox/2026-12-20_1550_gis-confronto-337-mac.md) |
| Working tree | Mac pulito prima del checkpoint |
| real_task_commit | b64d27b6aea78638837347acd92a2df29341be74 |
| REMOTE_HEAD_AT_EVIDENCE_TIME | b64d27b6aea78638837347acd92a2df29341be74 |
| previous_report_container | c8efb771dbcfbc56d270a3814f97e08f060fe158 |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

## B · Riepilogo

1. Verifica 337 chiusa prima di interventi, ultimo evento del timer cambiato. Servizio GIS, file e routing attivi, nessun digest attivo.
2. Verifica rigorosa dell'inventario, senza eccezioni. Diciassette prove locali e ispezione ordinaria del nuovo stato superate. Nessuna modifica ad altri servizi.
3. Nessuna chiave applicativa acquisita o installata. Telefono invariato. Nessuna GitHub Action.

## C · Output Git prima del checkpoint

```text
b64d27b GIS: recheck the maintenance window and exact inventory immediately before switch [skip ci]
434bc73 GIS: compare the full idle inventory after subsequent system timer runs [skip ci]
c8efb77 GIS: sync post-rollback reconciliation and protected scope [skip ci]
948a545 GIS: preserve reconciled service snapshot through the whole preflight [skip ci]
93bac6d GIS: require backup and timer reconciliation before a separate 337 cutover [skip ci]
b64d27b6aea78638837347acd92a2df29341be74
b64d27b6aea78638837347acd92a2df29341be74
main
b64d27b6aea78638837347acd92a2df29341be74	refs/heads/main
```
