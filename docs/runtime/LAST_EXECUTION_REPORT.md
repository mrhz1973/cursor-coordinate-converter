# LAST_EXECUTION_REPORT

> EVIDENCE/HANDOFF — FRONTIER unica LIVE STATE. [Rapporto precedente](https://github.com/mrhz1973/cursor-coordinate-converter/blob/427706bfbba0457c84ab323382899723edd59315/docs/runtime/LAST_EXECUTION_REPORT.md).

## A. Header sintetico

| Campo | Valore |
| --- | --- |
| BLOCK | GPS-REC-HUD-A; infrastruttura separata GIS-ARTIFACT-RELEASE-A |
| GATE | ARTIFACT_PUBLISHER_MAC_PASS_SCOPED / LINUX_QUALIFICATION_BLOCKED / BASELINE_ENDPOINT_READINESS_NOT_PASS_MAC / INFRA_MIGRATION_NOT_QUALIFIED / DEPLOY HOLD |
| NEXT | Trust emittente/intake/entrypoint, inventario effettivo, review sicurezza, qualifica Linux consentita, readiness/parità origin e gate amministrativo |
| Runtime LIVE | Build337, HTTP GET esatta; HTTPS non verificata nel pass Mac |
| Candidate FULL SHA | 233ac011228d39ec6dfe1bf68bc461d5920d8ce8 |
| Build / ID / blob | 338 / GPS-REC-HUD-A / a67f7f688f66fb585745c20ed01c4b02ac9acbe4 |
| Deployed state | Build338 non LIVE |
| Result esecuzione | 33/12/14 PASS scoped Mac e integrazione locale publish/rollback blob reali; Linux non eseguito; nessuna installazione o deploy |
| Working tree | Pulito prima del container |

| Identità SHA | Valore |
| --- | --- |
| RUNTIME_CANDIDATE_SHA | 233ac011228d39ec6dfe1bf68bc461d5920d8ce8 |
| REMOTE_HEAD_AT_EVIDENCE_TIME | 3fe72c7f586d5a75ad27bd087caecedbc12df6e6 |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| real_task_commit | 3fe72c7f586d5a75ad27bd087caecedbc12df6e6 |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

Evidence: [Contratto](../hosting/gis-runtime-artifact/CONTRACT.md) · [Publisher](../hosting/gis-runtime-artifact/PUBLISHER-CANDIDATE.md) · [Rapporto](../orchestrator/evidence/2026-12-11-artifact-publisher-candidate/REPORT.md) · [Inbox](../orchestrator/inbox/2026-12-11_1233_riepilogo_gis-artifact-publisher-candidate.md).

## B. RIEPILOGO COMPLETO

# GIS-ARTIFACT-RELEASE-A — publisher candidato e verifiche

Data UTC: 2026-12-11T12:33:35+00:00. [Rapporto](../orchestrator/evidence/2026-12-11-artifact-publisher-candidate/REPORT.md) · [Contratto](../hosting/gis-runtime-artifact/CONTRACT.md) · [Publisher](../hosting/gis-runtime-artifact/PUBLISHER-CANDIDATE.md).

1. Baseline main 427706bfbba0457c84ab323382899723edd59315 verificata. Implementati publisher filesystem non privilegiato, adattatore di provenienza Git e readiness HTTP/HTTPS; suite e integrazione riproducibile. Nessun installer, entrypoint/intake remoto o autorità emittente operativa.
2. Prove finali macOS: 33/33 publisher, 12/12 Git, 14/14 readiness PASS scoped; processi reali distinti per lock ed exit/recovery, verifiche backup e metadata, origine/ref/byte, stream incompleto. Prime suite sostituite, non sommate. Review GPT in-pass, non indipendente. Nessuna qualifica power loss, filesystem Linux ostile o integrazione produzione.
3. GitHub reale e blob esatti, integrazione filesystem temporaneo: pubblicazione 338 SHA256 ed5878f9d37eecc4aa4309bc7fed51609904e5636558a3da838ba0c9f39cb9d0 (11562774 byte) e rollback 337 SHA256 40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960 (11557899 byte). Approvazione/readiness sintetiche; nessuna promozione LIVE.
4. Sonda read-only Mac baseline: HTTP 200 e byte/hash 337 esatti, HTTPS status 0 senza risposta utilizzabile; readiness congiunta NON PASS. Causa non attestata, nessuna ABQA LIVE nuova. Verifica read-only Linux account ordinario/Python/Git riuscita; creazione directory temporanea test bloccata dalla piattaforma prima di ricevuta, suite Linux NON eseguite, nessun retry su canale alternativo. ADMIN_INSTALLER_TEST_BLOCKED precedente distinto e irrisolto.
5. Gate ARTIFACT_PUBLISHER_MAC_PASS_SCOPED / ARTIFACT_REAL_BLOB_FIXTURE_PASS_SCOPED / LINUX_QUALIFICATION_BLOCKED / BASELINE_ENDPOINT_READINESS_NOT_PASS_MAC / INFRA_MIGRATION_NOT_QUALIFIED / DEPLOY HOLD. NEXT completare inventario effettivo e trust emittente/intake/entrypoint, review sicurezza, qualifica Linux consentita, readiness/parità origin e gate amministrativo; poi migrazione iniziale 337 e rollback, release 338, ABQA LIVE e D2. Nessuna installazione, restart, deploy, cambio runtime, credenziali, ACL o servizi. Cartografie/cache HOLD separate, P0 non applicato, DTM HOLD.
6. Task commit 3fe72c7f586d5a75ad27bd087caecedbc12df6e6 pubblicato e verificato; HEAD/origin/main/ls-remote identici, working tree pulito prima del container. Hash codice/test e runtime candidato verificati. F3: container PENDING_SELF_REFERENCE, push e HEAD finale EXTERNAL_ONLY.

## C. OUTPUT GIT PRE-CONTAINER

```text
git log -5 --oneline
3fe72c7 feat(gis): qualify nonprivileged artifact publisher candidate on macOS
427706b docs: autosync artifact publication model and HTTP fixture
8462316 docs(gis): qualify artifact publication reference model and loopback fixture
28a9ee2 docs: autosync artifact-only release architecture and local qualification
7bf1e8a docs(gis): adopt runtime artifact release contract and verify local candidate
git rev-parse HEAD
3fe72c7f586d5a75ad27bd087caecedbc12df6e6
git rev-parse origin/main
3fe72c7f586d5a75ad27bd087caecedbc12df6e6
git ls-remote origin refs/heads/main
3fe72c7f586d5a75ad27bd087caecedbc12df6e6	refs/heads/main
git branch --show-current
main
git status --short
(empty)
```
