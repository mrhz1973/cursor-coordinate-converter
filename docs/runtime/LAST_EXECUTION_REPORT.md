# LAST_EXECUTION_REPORT

## A · Esito amministrativo del 20 dicembre 2026, Amman

| Campo | Valore |
| --- | --- |
| BLOCK | GIS-ARTIFACT-RELEASE-A · R2 |
| GATE | STOP dopo ripristino verificato, tentativo esaurito |
| NEXT | Decisione su una nuova revisione e qualifica separata. Registrazione R2 chiusa e consultabile in lettura. |
| Runtime LIVE | 337 statica · 02b5a7b80305057300b66047eaa940a59127281e · digest e HTTPS verificati |
| RUNTIME_CANDIDATE_SHA | 1ed89672d82b1e6c1fa552da537775c89cc4349f |
| Build / ID / blob | 345 · GIS-GPS-RECOVERY-A · e46960b9cbf67061494da8f61af2447f26ad560d |
| Successiva | 346 CARTO sul ramo dedicato · runtime 1ff5465fcbea80647a17ccb2374a24a9e6f45ea9 |
| Riscontri | [Rapporto](../orchestrator/evidence/2026-12-20-gis-r2-rollback/REPORT.md) · [Registro](../orchestrator/inbox/2026-12-20_0406_gis-r2-rollback.md) |
| Working tree | Mac pulito prima del checkpoint |
| real_task_commit | 16a9ce1a6a099d160a5d9200028a704f17fc49b7 |
| REMOTE_HEAD_AT_EVIDENCE_TIME | 16a9ce1a6a099d160a5d9200028a704f17fc49b7 |
| previous_report_container | c1aa8a6081d98621a3c90c16dc3bca72cf1cdc3b |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

## B · Riepilogo

1. Prenotazione esclusiva ccc6770, una richiesta amministrativa e un ripristino verificato. R2 ha rifiutato il risultato del controllo successivo al ritiro della delega GIS. Il tentativo è consumato.
2. La verifica con l’account ordinario conferma la delega e il permesso ripristinati. Directory del backup presente e privata. I servizi sono attivi, il gateway restituisce la 337 esatta su HTTPS. Cinque risorse, migrazione, release 345 e 346 e verifica CARTO ancora aperte. iPhone 0.19 fino alla prova.
3. Sul Mac il test della risposta di diniego con stato 0 riproduce lo STOP. Il modello locale ha superato tre casi attesi, rifiutato 17 risposte anomale e verificato tre transazioni simulate. La risposta interna originaria del VPS resta ignota. Una nuova revisione richiede backup distinto e autorizzazione propria.
4. Aggiornati FRONTIER e rapporto. Memoria sincronizzata con latest, inbox e questo documento. Controlli del diff e di integrità eseguiti localmente. Nessuna modifica applicativa, pubblicazione o GitHub Action.

## C · Output Git prima del checkpoint

```text
16a9ce1 GIS: close the single R2 request after verified rollback and record the 337 check [skip ci]
ccc6770 GIS: reserve the owner-confirmed R2 attempt before administrative submission [skip ci]
c1aa8a6 GIS: record R2 preflight, one-use reservation and desktop CARTO sequence [skip ci]
469268b GIS: revise mandate section 9 for one controlled R2 request and pin the verified procedure [skip ci]
dd0fad3 Record CARTO 346 rollback rehearsal and live release permissions [skip ci]
16a9ce1a6a099d160a5d9200028a704f17fc49b7
16a9ce1a6a099d160a5d9200028a704f17fc49b7
main
16a9ce1a6a099d160a5d9200028a704f17fc49b7	refs/heads/main
```
