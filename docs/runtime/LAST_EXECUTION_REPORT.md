# LAST_EXECUTION_REPORT

> EVIDENCE/HANDOFF — FRONTIER unica LIVE STATE.

## A. Header sintetico

| Campo | Valore |
| --- | --- |
| BLOCK | GPS-REC-HUD-A; GIS-ARTIFACT-RELEASE-A |
| GATE | RDC-FIRST_DOCUMENTED / PRODUCTION_CHANNEL_BLOCKED / DEPLOY HOLD |
| NEXT | Come FRONTIER; qualifica autorità/trasporto di rilascio, review e manifest GIS-only |
| Runtime LIVE | Build337, ultimo preflight operatore attestato |
| Candidate FULL SHA | 233ac011228d39ec6dfe1bf68bc461d5920d8ce8 |
| Build / ID / blob | 338 / GPS-REC-HUD-A / a67f7f688f66fb585745c20ed01c4b02ac9acbe4 |
| Result | Regola RDC-first registrata; nessuna mutazione VPS |
| Working tree | Pulito prima del container |
| RUNTIME_CANDIDATE_SHA | 233ac011228d39ec6dfe1bf68bc461d5920d8ce8 |
| REMOTE_HEAD_AT_EVIDENCE_TIME | 230128be1a6f264a7c0624971e40339b1f3d8f7d |
| real_task_commit | 230128be1a6f264a7c0624971e40339b1f3d8f7d |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

## B. RIEPILOGO

# GIS — RDC-first

Data UTC: 2026-12-11T14:31:17+00:00. Decisione operatore: evitare richieste manuali e verifiche ripetitive quando RDC può eseguire l'attività. [Regola canonica](../hosting/gis-deploy-access.md#rdc-first--regola-operativa-11122026), richiamata da FRONTIER.

- Sessione SSH ordinaria gestita da RDC verificata nel pass precedente; preferire tale canale per le operazioni consentite. Distinguere trasporto, privilegi e ammissibilità. Riutilizzare evidenze valide; intervento operatore solo se indispensabile.
- Nessuna nuova esecuzione VPS, nessuna modifica a runtime, accessi o servizi. Il canale amministrativo e i precedenti rifiuti non sono superati. GIS-only assoluto, DEPLOY HOLD invariato; NEXT come FRONTIER.
- Task commit 230128be1a6f264a7c0624971e40339b1f3d8f7d verificato; working tree pulito. F3 container PENDING_SELF_REFERENCE, push/HEAD finale EXTERNAL_ONLY.

## C. Rapporto precedente — storico

# LAST_EXECUTION_REPORT

> EVIDENCE/HANDOFF — FRONTIER unica LIVE STATE. [Rapporto precedente](https://github.com/mrhz1973/cursor-coordinate-converter/blob/a61afac9eec2c340e7b2625d6af275d911695d41/docs/runtime/LAST_EXECUTION_REPORT.md).

## A. Header sintetico

| Campo | Valore |
| --- | --- |
| BLOCK | GPS-REC-HUD-A; GIS-ARTIFACT-RELEASE-A |
| GATE | MANUAL_PREFLIGHT_ATTESTED / SESSION_TRANSPORT_PASS_SCOPED / PRODUCTION_CHANNEL_BLOCKED / DEPLOY HOLD |
| NEXT | Qualifica autorità/trasporto di rilascio/entrypoint, review, manifest GIS-only e rollback |
| Runtime LIVE | Build337, checkout/hash attestati da operatore; nessuna nuova readiness |
| Candidate FULL SHA | 233ac011228d39ec6dfe1bf68bc461d5920d8ce8 |
| Build / ID / blob | 338 / GPS-REC-HUD-A / a67f7f688f66fb585745c20ed01c4b02ac9acbe4 |
| Deployed state | Build338 non LIVE |
| Result esecuzione | Preflight verificato e SSH ordinario interattivo PASS scoped; nessuna mutazione VPS |
| Working tree | Pulito prima del container |

| Identità SHA | Valore |
| --- | --- |
| RUNTIME_CANDIDATE_SHA | 233ac011228d39ec6dfe1bf68bc461d5920d8ce8 |
| REMOTE_HEAD_AT_EVIDENCE_TIME | e7da10454e5339270d2bc15fe9a3429b71c67a4a |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| real_task_commit | e7da10454e5339270d2bc15fe9a3429b71c67a4a |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

Evidence: [Rapporto](../orchestrator/evidence/2026-12-11-artifact-preflight-ssh/REPORT.md) · [Inbox](../orchestrator/inbox/2026-12-11_1426_riepilogo_gis-artifact-preflight-ssh.md).

## B. RIEPILOGO COMPLETO

# GIS-ARTIFACT-RELEASE-A — preflight operatore e trasporto SSH

Data UTC: 2026-12-11T14:26:47+00:00. [Evidenza](../orchestrator/evidence/2026-12-11-artifact-preflight-ssh/REPORT.md).

1. Ricevuta manuale 14:20:03 UTC: HEAD VPS 02b5a7b80305057300b66047eaa940a59127281e, nessuna riga status riportata, Build337 e quattro asset hash Git 5/5 concordi, helper v2 hash esatto. Hash unità acquisito come baseline, layout proposto libero (quattro path/due utenti assenti). Baseline preliminare 39 servizi e 37 listener; necessaria nuova baseline pre-cutover.
2. Test separato RDC Windows ordinario su richiesta operatore: OpenSSH, chiave esistente, strict host checking, BatchMode, sessione senza PTY con stdin/stdout interattivo. Identità tmar-gis-deploy, Linux, marker iniziale/finale ricevuti, exit0. SESSION_TRANSPORT_PASS_SCOPED. Nessun sudo, comando mutante, accesso root o nuova chiave. Sessione test chiusa. Non controllo della sessione amministrativa manuale.
3. PRODUCTION_CHANNEL_BLOCKED precedente preservato: successo trasporto ordinario non qualifica operazioni amministrative/produzione. Nessuna nuova readiness HTTP/HTTPS, suite Linux VPS o installazione. NEXT autorità/trasporto autenticato di rilascio/entrypoint, review e manifest GIS-only, backup/rollback e parità produzione tramite percorso consentito. Nessuna ripetizione di prove locali senza delta, nessun bypass, nessun intervento sugli altri servizi. Build338 SHA256 ed5878f9d37eecc4aa4309bc7fed51609904e5636558a3da838ba0c9f39cb9d0 invariato, DEPLOY HOLD.
4. Task commit e7da10454e5339270d2bc15fe9a3429b71c67a4a pubblicato e verificato; working tree pulito prima del container. F3 container PENDING_SELF_REFERENCE; verifica finale EXTERNAL_ONLY.

## C. OUTPUT GIT PRE-CONTAINER

```text
git log -5 --oneline
e7da104 docs(gis): attest operator preflight and ordinary interactive RDC SSH test
a61afac docs: autosync manual GIS preflight next gate
5d73d91 docs(gis): define read-only operator migration preflight
e2ed1e1 docs: autosync GIS-only migration scope and operator inventory
b2d85ff docs(gis): record operator inventory and strict VPS isolation scope
git rev-parse HEAD
e7da10454e5339270d2bc15fe9a3429b71c67a4a
git rev-parse origin/main
e7da10454e5339270d2bc15fe9a3429b71c67a4a
git ls-remote origin refs/heads/main
e7da10454e5339270d2bc15fe9a3429b71c67a4a	refs/heads/main
git branch --show-current
main
git status --short
(empty)
```
