# LAST_EXECUTION_REPORT

> EVIDENCE/HANDOFF — FRONTIER unica LIVE STATE. [Rapporto precedente](https://github.com/mrhz1973/cursor-coordinate-converter/blob/6e1e620b7eef22552ddb07945ac8375e3f71c2f1/docs/runtime/LAST_EXECUTION_REPORT.md).

## A. Header sintetico

| Campo | Valore |
| --- | --- |
| BLOCK | GPS-REC-HUD-A; GIS-ARTIFACT-RELEASE-A |
| GATE | ARTIFACT_LINUX_DELTA_PASS_SCOPED / ARTIFACT_UID_FIXTURE_PASS_SCOPED / PRODUCTION_CHANNEL_BLOCKED / INFRA_MIGRATION_NOT_QUALIFIED / DEPLOY HOLD |
| NEXT | Completare candidato autorità emittente, trasporto autenticato/entrypoint; qualificare identità/ACL/mount effettivi, review intero candidato e manifest GIS-only/backup/rollback/parità. Nessuna installazione con gate aperto. |
| Runtime LIVE | Build337, ultima attestazione precedente; non rimisurata in questo pass |
| Candidate FULL SHA | 233ac011228d39ec6dfe1bf68bc461d5920d8ce8 |
| Build / ID / blob | 338 / GPS-REC-HUD-A / a67f7f688f66fb585745c20ed01c4b02ac9acbe4 |
| Result | Linux delta 104/104 PASS scoped; UID fixture PASS scoped; nessuna operazione VPS |
| Working tree | Task pubblicato tramite GitHub tree/commit atomico; diff esclusivamente documentale (FRONTIER + 2 evidenze); clone temporaneo no-checkout, non attestato clean |
| RUNTIME_CANDIDATE_SHA | 233ac011228d39ec6dfe1bf68bc461d5920d8ce8 |
| REMOTE_HEAD_AT_EVIDENCE_TIME | d8c35abd87635e4c4952a4ddd7d43dfa70685974 |
| real_task_commit | d8c35abd87635e4c4952a4ddd7d43dfa70685974 |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

## B. Esito e perimetro

- Ingresso 6e1e620b7eef22552ddb07945ac8375e3f71c2f1 verificato con RDC Windows ls-remote. Test isolati GitHub-hosted sul sorgente pinned, branch qualification/gis-artifact-linux-20261211; nessuna qualifica workflow in main.
- Linux 38 modello / 35 publisher / 14 boundary / 17 intake: 104/104, run 48810091866; UID distinti kernel e separazione ruoli, record sintetici invariati: run 48810874772. Primo harness spawn e prima fixture /opt 0777 falliti; correzioni solo harness/percorso fixture.
- Nessun accesso nuovo al VPS, nessun cambiamento a runtime, altri servizi o helper installato. PRODUCTION_CHANNEL_BLOCKED e precedente ADMIN_INSTALLER_TEST_BLOCKED invariati. Nessun nuovo PASS produzione o review integrale.
- Completare candidato autorità emittente, trasporto autenticato/entrypoint; qualificare identità/ACL/mount effettivi, review intero candidato e manifest GIS-only/backup/rollback/parità. Nessuna installazione con gate aperto. Cartografie/cache separate, P0 non applicato, DTM HOLD.

[Rapporto completo](../orchestrator/evidence/2026-12-11-artifact-linux-qualification/REPORT.md) · [Risultati JSON](../orchestrator/evidence/2026-12-11-artifact-linux-qualification/RESULTS.json) · [Inbox](../orchestrator/inbox/2026-12-11_1512_riepilogo_gis-artifact-linux-qualification.md).

## C. Git pre-container

- Parent di ingresso: 6e1e620b7eef22552ddb07945ac8375e3f71c2f1
- Commit task: d8c35abd87635e4c4952a4ddd7d43dfa70685974
- git ls-remote origin refs/heads/main tramite RDC Windows: d8c35abd87635e4c4952a4ddd7d43dfa70685974
- Compare task/parent: 1 commit ahead, 0 behind; soli 3 file documentali previsti.
- Nessun merge del branch di qualifica in main. Nessuna modifica al monolite.
