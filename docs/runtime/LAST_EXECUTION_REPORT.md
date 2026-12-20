# LAST_EXECUTION_REPORT

## A · GIS V2 · 20 dicembre 2026, Amman

| Campo | Valore |
| --- | --- |
| BLOCK | GIS-ARTIFACT-RELEASE-A · Migrazione della 337 |
| GATE | 337 in fase 2 verificata. Quattro copie e prova di ritorno riuscita |
| NEXT | 345 sospesa prima della firma. Nessun invio al servizio, 346 in attesa |
| Runtime LIVE | 337 statica · 02b5a7b80305057300b66047eaa940a59127281e · byte e TLS verificati |
| RUNTIME_CANDIDATE_SHA | 1ed89672d82b1e6c1fa552da537775c89cc4349f |
| Build / ID / blob | 345 · GIS-GPS-RECOVERY-A · e46960b9cbf67061494da8f61af2447f26ad560d |
| Successiva | 346 CARTO sul ramo dedicato · runtime 1ff5465fcbea80647a17ccb2374a24a9e6f45ea9 |
| Riscontri | [Rapporto](../orchestrator/evidence/2026-12-20-gis-migrazione-337/QUALIFICA.md) · [Ripresa](../orchestrator/inbox/2026-12-20_1611_gis-firma-345-mac.md) |
| Working tree | Mac pulito prima del checkpoint |
| real_task_commit | d35e285e6317d625e21cb7d5167d95ab61e7ff1c |
| REMOTE_HEAD_AT_EVIDENCE_TIME | db59d566bdd52d6cbba4d28c3ce1fce3fe244f36 |
| previous_report_container | db59d566bdd52d6cbba4d28c3ce1fce3fe244f36 |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

## B · Riepilogo

1. Tre copie riconciliate e quarta copia eseguita. Ritorno e nuova attivazione della 337 verificati.
2. Doppia attivazione del timer, verifica separata della configurazione e del servizio dal Mac, WebKit con dati sintetici e revisione interna favorevoli.
3. Nessuna decisione firmata. Finestra sul Mac non più attiva. Accesso diretto alla 337 confermato sul Mac, collegamento dal PC non confermato. Nessuna chiave applicativa acquisita o installata. Telefono invariato. Nessuna GitHub Action.
4. Flusso richiesto per le modifiche web ordinarie registrato. Prove operatore sul VPS. Nessun cambiamento ai controlli del servizio.

## C · Output Git prima del checkpoint

```text
db59d56 GIS: record paused delivery, desktop checks and operator workflow preference [skip ci]
d35e285 GIS: qualify the 337 cutover and bind the independently checked configuration [skip ci]
1660989 GIS: record verified return and isolate the timer proof from release decisions [skip ci]
0e77d96 GIS: reconcile the withdrawn configuration and require two measured timer runs before activation [skip ci]
e38b9b3 GIS: sync full service inventory preflight and manual access state [skip ci]
db59d566bdd52d6cbba4d28c3ce1fce3fe244f36
db59d566bdd52d6cbba4d28c3ce1fce3fe244f36
main
db59d566bdd52d6cbba4d28c3ce1fce3fe244f36	refs/heads/main
```
