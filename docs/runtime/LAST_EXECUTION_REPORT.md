# LAST_EXECUTION_REPORT

> EVIDENCE/HANDOFF — FRONTIER unica LIVE STATE. [Rapporto precedente](https://github.com/mrhz1973/cursor-coordinate-converter/blob/0c61f8e5853e2622d049a9106c415db9b7df240c/docs/runtime/LAST_EXECUTION_REPORT.md).

## A. Header sintetico

| Campo | Valore |
| --- | --- |
| BLOCK | GPS-REC-HUD-A; infrastruttura separata GIS-ARTIFACT-RELEASE-A |
| GATE | ARTIFACT_PIPELINE_LOCAL_PASS_SCOPED / ARTIFACT_LINUX_SANDBOX_PASS_SCOPED / PRODUCTION_CHANNEL_BLOCKED / INFRA_MIGRATION_NOT_QUALIFIED / DEPLOY HOLD |
| NEXT | Qualifica autorità reale, trasporto autenticato/entrypoint, inventario/review, canale amministrativo e parità/isolamento produzione |
| Runtime LIVE | Build337 attiva all'ultimo status; ultimo probe remoto bloccato senza ricevuta |
| Candidate FULL SHA | 233ac011228d39ec6dfe1bf68bc461d5920d8ce8 |
| Build / ID / blob | 338 / GPS-REC-HUD-A / a67f7f688f66fb585745c20ed01c4b02ac9acbe4 |
| Deployed state | Build338 non LIVE |
| Result esecuzione | Candidato integrato PASS locale, Linux sandbox 64/64; nessuna installazione o deploy |
| Working tree | Pulito prima del container |

| Identità SHA | Valore |
| --- | --- |
| RUNTIME_CANDIDATE_SHA | 233ac011228d39ec6dfe1bf68bc461d5920d8ce8 |
| REMOTE_HEAD_AT_EVIDENCE_TIME | 985a97baef519f2c94af23ed4ec970e71709638c |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| real_task_commit | 985a97baef519f2c94af23ed4ec970e71709638c |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

Evidence: [Contratto](../hosting/gis-runtime-artifact/CONTRACT.md) · [Candidato integrato](../hosting/gis-runtime-artifact/INTEGRATION-CANDIDATE.md) · [Rapporto](../orchestrator/evidence/2026-12-11-artifact-pipeline-integration/REPORT.md) · [Inbox](../orchestrator/inbox/2026-12-11_1301_riepilogo_gis-artifact-pipeline-integration.md).

## B. RIEPILOGO COMPLETO

# GIS-ARTIFACT-RELEASE-A — candidato integrato e portabilità Linux

Data UTC: 2026-12-11T13:01:33+00:00. [Rapporto](../orchestrator/evidence/2026-12-11-artifact-pipeline-integration/REPORT.md) · [Contratto](../hosting/gis-runtime-artifact/CONTRACT.md) · [Candidato integrato](../hosting/gis-runtime-artifact/INTEGRATION-CANDIDATE.md).

1. Baseline main 0c61f8e5853e2622d049a9106c415db9b7df240c verificata. VPS read-only: Build337 attiva con hash esatto, servizio statico corrente root/checkout, proxy HTTPS attivo. Nessuna modifica. Successiva richiesta di probe canonici dal VPS bloccata dalla piattaforma senza ricevuta, nessun nuovo risultato HTTP/HTTPS. Precedente GET Mac HTTP esatta e HTTPS non verificata restano storici.
2. Intake frame candidato, static backend non privilegiato allowlisted e verificatore evidenze Build338 implementati. Suite Mac finali 17/17 intake, 14/14 static, 4/4 evidenze PASS scoped; review GPT in-pass con correzioni parser, non indipendente. Dieci documenti storici verificati su GitHub reale, SHA candidato ed5878f9d37eecc4aa4309bc7fed51609904e5636558a3da838ba0c9f39cb9d0, QA 26+8, quattro suite zoom e review preesistenti confermate, nessun nuovo PASS QA o autorizzazione. Output release_authorized=false.
3. Linux sandbox locale separato, sette file esatti verificati SHA256, esecuzione come utente non privilegiato oai, 33/33 publisher, 17/17 intake, 14/14 static, 64/64 PASS scoped. Clone GitHub sandbox DNS non disponibile; trasferiti soltanto i sorgenti esatti dei test e dipendenze, nessuna credenziale o dato operativo. Nessun accesso VPS o esecuzione installer. Non è qualifica Linux della produzione, mount/UID/ACL/TOCTOU/power loss/trasporto/autorità reale; adapter Git/readiness Linux non collaudati nel pass.
4. Integrazione locale GitHub reale e HTTP loopback: frame, publisher, static backend; publish 338 11562774 byte SHA ed5878f9d37eecc4aa4309bc7fed51609904e5636558a3da838ba0c9f39cb9d0; rollback 337 11557899 byte SHA 40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960. Quattro asset esatti e sei path privati/estranei rifiutati per scenario. Approvazione e seconda readiness HTTPS sintetiche, nessun test TLS/browser o deploy.
5. Gate ARTIFACT_PIPELINE_LOCAL_PASS_SCOPED / ARTIFACT_LINUX_SANDBOX_PASS_SCOPED / PRODUCTION_CHANNEL_BLOCKED / INFRA_MIGRATION_NOT_QUALIFIED / DEPLOY HOLD. NEXT: qualifica autorità emittente effettiva e trasporto/entrypoint autenticato, inventario residuo e review sicurezza, canale amministrativo consentito e parità origin/isolamento produzione. Solo dopo PASS migrare con Build337 esatta, rollback/parità, poi release 338, ABQA LIVE/D2. I blocchi amministrativo, staging VPS e probe rifiutato non sono superati e non vanno aggirati. Non ripetere implementazioni o test locali senza delta. P0 non applicato, DTM HOLD, cartografie/cache HOLD separate, review esterna post-hoc e sensori fisici PENDING. Nessuna modifica VPS/runtime.
6. Task commit 985a97baef519f2c94af23ed4ec970e71709638c pubblicato e verificato; HEAD/origin/main/ls-remote identici, working tree pulito prima del container. Hash codice/test e runtime verificati. Autosync F3: container PENDING_SELF_REFERENCE, push e HEAD finale EXTERNAL_ONLY.

## C. OUTPUT GIT PRE-CONTAINER

```text
git log -5 --oneline
985a97b feat(gis): integrate artifact intake, static backend and pinned evidence verification
0c61f8e docs: autosync artifact publisher candidate qualification and Linux gate
3fe72c7 feat(gis): qualify nonprivileged artifact publisher candidate on macOS
427706b docs: autosync artifact publication model and HTTP fixture
8462316 docs(gis): qualify artifact publication reference model and loopback fixture
git rev-parse HEAD
985a97baef519f2c94af23ed4ec970e71709638c
git rev-parse origin/main
985a97baef519f2c94af23ed4ec970e71709638c
git ls-remote origin refs/heads/main
985a97baef519f2c94af23ed4ec970e71709638c	refs/heads/main
git branch --show-current
main
git status --short
(empty)
```
