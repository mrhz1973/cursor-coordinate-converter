# LAST_EXECUTION_REPORT

> EVIDENCE/HANDOFF — FRONTIER unica LIVE STATE. [Rapporto precedente](https://github.com/mrhz1973/cursor-coordinate-converter/blob/e2ed1e122bdc33bfdb313431d2b9c40e01b4f0b5/docs/runtime/LAST_EXECUTION_REPORT.md).

## A. Header sintetico

| Campo | Valore |
| --- | --- |
| BLOCK | GPS-REC-HUD-A; GIS-ARTIFACT-RELEASE-A |
| GATE | MANUAL_READONLY_PREFLIGHT_PREPARED / OPERATOR_RECEIPT_PENDING / PRODUCTION_CHANNEL_BLOCKED / DEPLOY HOLD |
| NEXT | Ricevuta inventario manuale §5; analisi e qualifica GIS-only |
| Runtime LIVE | Build337, ultima attestazione precedente |
| Candidate FULL SHA | 233ac011228d39ec6dfe1bf68bc461d5920d8ce8 |
| Build / ID / blob | 338 / GPS-REC-HUD-A / a67f7f688f66fb585745c20ed01c4b02ac9acbe4 |
| Deployed state | Build338 non LIVE |
| Result esecuzione | Solo documentazione e sintassi preflight locale |
| Working tree | Pulito prima del container |

| Identità SHA | Valore |
| --- | --- |
| RUNTIME_CANDIDATE_SHA | 233ac011228d39ec6dfe1bf68bc461d5920d8ce8 |
| REMOTE_HEAD_AT_EVIDENCE_TIME | 5d73d911be4d6733dc233fd047ac4d8b3a0be854 |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| real_task_commit | 5d73d911be4d6733dc233fd047ac4d8b3a0be854 |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

Evidence: [Piano](../hosting/gis-runtime-artifact/MIGRATION-PLAN.md) · [Inbox](../orchestrator/inbox/2026-12-11_1358_riepilogo_gis-artifact-manual-preflight.md).

## B. RIEPILOGO COMPLETO

# GIS-ARTIFACT-RELEASE-A — preflight manuale read-only

Data UTC: 2026-12-11T13:58:24+00:00. [Piano, §5](../hosting/gis-runtime-artifact/MIGRATION-PLAN.md).

1. Repo main e origin/main verificati; Build338 hash ed5878f9d37eecc4aa4309bc7fed51609904e5636558a3da838ba0c9f39cb9d0 invariato. Nessuna nuova QA o ripetizione operazioni remote bloccate.
2. Preparato il blocco manuale di sola lettura per l'operatore: identità checkout e hash runtime/asset/unit/helper; metadati e collisioni del layout proposto; stato/PID/tempo di attivazione servizi e listener TCP. Sintassi Bash PASS locale; NON eseguito sul VPS. Non è installatore, probe HTTP/HTTPS remoto rifiutato o modifica privilegi. Proposta layout /opt/tmar-gis-artifact, /var/lib/tmar-gis-artifact, /var/backups/tmar-gis-artifact e identità tmar-gis-publisher/tmar-gis-static non ancora create o qualificate.
3. FRONTIER NEXT aggiornato: attendere ricevuta operatore del §5 e analizzarla. Restano qualifica autorità/trasporto, review, manifest esatto GIS-only e rollback. PRODUCTION_CHANNEL_BLOCKED precedente preservato, INFRA_MIGRATION_NOT_QUALIFIED / DEPLOY HOLD. Nessuna modifica VPS o runtime, nessun intervento sugli altri servizi. Build337 ultima LIVE attestata; 338 non distribuita. P0 non applicato, DTM HOLD.
4. Task commit 5d73d911be4d6733dc233fd047ac4d8b3a0be854 pubblicato e verificato, working tree pulito pre-container. F3: container PENDING_SELF_REFERENCE; esito push/HEAD finale EXTERNAL_ONLY.

## C. OUTPUT GIT PRE-CONTAINER

```text
git log -5 --oneline
5d73d91 docs(gis): define read-only operator migration preflight
e2ed1e1 docs: autosync GIS-only migration scope and operator inventory
b2d85ff docs(gis): record operator inventory and strict VPS isolation scope
50e8054 docs: autosync integrated artifact candidate and production gate
985a97b feat(gis): integrate artifact intake, static backend and pinned evidence verification
git rev-parse HEAD
5d73d911be4d6733dc233fd047ac4d8b3a0be854
git rev-parse origin/main
5d73d911be4d6733dc233fd047ac4d8b3a0be854
git ls-remote origin refs/heads/main
5d73d911be4d6733dc233fd047ac4d8b3a0be854	refs/heads/main
git branch --show-current
main
git status --short
(empty)
```
