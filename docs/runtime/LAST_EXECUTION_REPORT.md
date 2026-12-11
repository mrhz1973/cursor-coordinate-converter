# LAST_EXECUTION_REPORT

> EVIDENCE/HANDOFF — FRONTIER unica LIVE STATE. [Rapporto precedente](https://github.com/mrhz1973/cursor-coordinate-converter/blob/ff6b4c852fe9a6b2cd8a1c854718f55a06ec5a3e/docs/runtime/LAST_EXECUTION_REPORT.md).

## A. Header sintetico

| Campo | Valore |
| --- | --- |
| BLOCK | GPS-REC-HUD-A; infrastruttura separata GIS-ARTIFACT-RELEASE-A |
| GATE | ARTIFACT_LOCAL_PREPARATION_PASS_SCOPED / INFRA_MIGRATION_NOT_QUALIFIED / DEPLOY HOLD |
| NEXT | Inventario completo e qualifica/review publisher e canale amministrativo consentito, poi migrazione Build337 e rilascio 338 |
| Runtime LIVE | Build337, status VPS attestato |
| Candidate FULL SHA | 233ac011228d39ec6dfe1bf68bc461d5920d8ce8 |
| Build / ID / blob | 338 / GPS-REC-HUD-A / a67f7f688f66fb585745c20ed01c4b02ac9acbe4 |
| Deployed state | Build338 non LIVE |
| Result esecuzione | Contratto e preparatore locale qualificato scoped; nessun deploy, installazione o preflight nuovo |
| Working tree | Pulito prima del container |

| Identità SHA | Valore |
| --- | --- |
| RUNTIME_CANDIDATE_SHA | 233ac011228d39ec6dfe1bf68bc461d5920d8ce8 |
| REMOTE_HEAD_AT_EVIDENCE_TIME | 7bf1e8ac899a9542852cac6fb3d03f0f64df8ca8 |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| real_task_commit | 7bf1e8ac899a9542852cac6fb3d03f0f64df8ca8 |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

Evidence: [Contratto](../hosting/gis-runtime-artifact/CONTRACT.md) · [Rapporto](../orchestrator/evidence/2026-12-11-artifact-release-contract/REPORT.md) · [Inbox](../orchestrator/inbox/2026-12-11_1201_riepilogo_gis-artifact-release-contract.md).

## B. RIEPILOGO COMPLETO

# GIS-ARTIFACT-RELEASE-A — architettura approvata, preparazione locale qualificata

Data UTC: 2026-12-11T12:01:03+00:00. [Rapporto](../orchestrator/evidence/2026-12-11-artifact-release-contract/REPORT.md) · [Contratto](../hosting/gis-runtime-artifact/CONTRACT.md).

1. Decisione operatore 11/12: adottare distribuzione del solo artefatto runtime, indipendente da documentazione e struttura repo. Ripresa della proposta least privilege 04/12; nessuna modifica al Dev Method. GitHub unica fonte canonica.
2. Repository main verificato, source Build338 acquisito, ancestry e blob identico a main verificati. VPS read-only: servizio statico attuale sotto checkout root, Build337 attiva; proxy HTTPS attivo. Finding asset PNG Misura: stessa entry Git tra 337 e 338, HTTP HEAD 200, HTTPS HEAD 404 preesistente; asset di compatibilità fisso da preservare, non aggiunto al payload ordinario HTML. Inventario dinamico completo ancora necessario.
3. Preparatore locale non privilegiato e test pubblicati nel contratto. 18/18 PASS su fixture sintetiche, pacchetto reale 338 con soli HTML e candidate.json, SHA256 ed5878f9d37eecc4aa4309bc7fed51609904e5636558a3da838ba0c9f39cb9d0, 11562774 byte, release_authorized=false. Nessuna nuova QA candidata o deploy, nessuna prova publisher amministrativo. Nessun HTML duplicato in GitHub.
4. Scelte circoscritte: cutover futuro prima con Build337 identica; runtime HTML ordinario separato da asset di compatibilità; autorità rilascio separata dal chiamante, servizio statico non privilegiato/read-only, nessun accesso generale; limite difensivo locale 100 MB. Le scelte richiedono i gate tecnici del contratto prima di diventare configurazione produzione.
5. Stato ARTIFACT_LOCAL_PREPARATION_PASS_SCOPED / INFRA_MIGRATION_NOT_QUALIFIED / DEPLOY HOLD. Helper v3 precedente non installato/non prioritario; blocco amministrativo non superato né aggirato. NEXT inventario completo e contratto/review/qualificazione publisher/canale amministrativo consentito. Poi migrazione Build337, verifica parità/rollback, deploy 338, ABQA LIVE e D2. Cartografie/cache HOLD separate, P0 non applicato, DTM HOLD. Review indipendente non attestata.
6. Task commit 7bf1e8ac899a9542852cac6fb3d03f0f64df8ca8 pubblicato e HEAD verificata; working tree pulito prima dell'autosync, link relativi dei nuovi documenti verificati. Autosync F3 container PENDING_SELF_REFERENCE, esito push e HEAD finale EXTERNAL_ONLY.

## C. OUTPUT GIT PRE-CONTAINER

```text
git log -5 --oneline
7bf1e8a docs(gis): adopt runtime artifact release contract and verify local candidate
ff6b4c8 docs: autosync helper migration candidate and blocked gate
ae7a239 docs: record scoped helper candidate and installer test blocker
b0eb324 docs: autosync Build338 preflight blocker
8d28e60 docs: record Build338 preflight scope stop
git rev-parse HEAD
7bf1e8ac899a9542852cac6fb3d03f0f64df8ca8
git rev-parse origin/main
7bf1e8ac899a9542852cac6fb3d03f0f64df8ca8
git ls-remote origin refs/heads/main
7bf1e8ac899a9542852cac6fb3d03f0f64df8ca8	refs/heads/main
git branch --show-current
main
git status --short
(empty)
```
