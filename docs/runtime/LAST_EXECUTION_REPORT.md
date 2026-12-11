# LAST_EXECUTION_REPORT

> EVIDENCE/HANDOFF — FRONTIER unica LIVE STATE. [Rapporto precedente](https://github.com/mrhz1973/cursor-coordinate-converter/blob/28a9ee2413b4329c4e8d4a9ca3dba5e0829b91f2/docs/runtime/LAST_EXECUTION_REPORT.md).

## A. Header sintetico

| Campo | Valore |
| --- | --- |
| BLOCK | GPS-REC-HUD-A; infrastruttura separata GIS-ARTIFACT-RELEASE-A |
| GATE | ARTIFACT_REFERENCE_MODEL_PASS_SCOPED / LOCAL_HTTP_FIXTURE_PASS_SCOPED / INFRA_MIGRATION_NOT_QUALIFIED / DEPLOY HOLD |
| NEXT | Inventario effettivo completo, contratto concreto autorità/publisher, implementazione/review sicurezza e qualifica Linux/canale amministrativo consentito |
| Runtime LIVE | Build337, status VPS attestato |
| Candidate FULL SHA | 233ac011228d39ec6dfe1bf68bc461d5920d8ce8 |
| Build / ID / blob | 338 / GPS-REC-HUD-A / a67f7f688f66fb585745c20ed01c4b02ac9acbe4 |
| Deployed state | Build338 non LIVE |
| Result esecuzione | Modello 37/37 + fixture HTTP locale 11/11 PASS scoped; nessuna installazione, preflight o deploy |
| Working tree | Pulito prima del container |

| Identità SHA | Valore |
| --- | --- |
| RUNTIME_CANDIDATE_SHA | 233ac011228d39ec6dfe1bf68bc461d5920d8ce8 |
| REMOTE_HEAD_AT_EVIDENCE_TIME | 846231685fe9bb068f945f79240345e1adff1f61 |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| real_task_commit | 846231685fe9bb068f945f79240345e1adff1f61 |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

Evidence: [Contratto](../hosting/gis-runtime-artifact/CONTRACT.md) · [Protocollo](../hosting/gis-runtime-artifact/PUBLICATION-PROTOCOL.md) · [Rapporto](../orchestrator/evidence/2026-12-11-artifact-publication-model/REPORT.md) · [Inbox](../orchestrator/inbox/2026-12-11_1212_riepilogo_gis-artifact-publication-model.md).

## B. RIEPILOGO COMPLETO

# GIS-ARTIFACT-RELEASE-A — modello di pubblicazione e fixture HTTP locale

Data UTC: 2026-12-11T12:12:36+00:00. [Rapporto](../orchestrator/evidence/2026-12-11-artifact-publication-model/REPORT.md) · [Contratto](../hosting/gis-runtime-artifact/CONTRACT.md) · [Protocollo](../hosting/gis-runtime-artifact/PUBLICATION-PROTOCOL.md).

1. Session/repo guard PASS, main origin canonico; baseline 28a9ee2413b4329c4e8d4a9ca3dba5e0829b91f2 verificata. VPS read-only Build337 attiva; servizio statico ancora serve il checkout root, proxy HTTPS attivo. Nessun intervento amministrativo.
2. Inventario mirato: quattro asset grafici, stessi blob su base/source/main, GET HTTP 200 con corpo/hash esatti, HTTPS 404 preesistenti. Correzione del precedente inventario limitato a un asset; compatibilità fissa estesa ai quattro asset già referenziati. NOTICE IGM nel testo di attribuzione, non fetch attestato; verifica licenze e dipendenze effettive/dinamiche ancora aperta. Nessuna modifica gateway o runtime.
3. Modello di riferimento in memoria 37/37 PASS; manifest non fidato separato da osservazione e approvazione sintetiche. Identità, gate, backup, readiness, rollback e rifiuto conflitti testati logicamente; autorità concreta e publisher reale non implementati. Fixture Mac non privilegiata, HTTP loopback, 11/11 PASS su veri blob 337/338 e quattro asset: GET/HEAD, rifiuto path estranei, sostituzione locale e ripristino esatto. Alias /gis locale non è HTTPS reale. Nessuna esecuzione HTML/JS o amministrazione. Non prova crash durability, lock interprocesso, permessi Linux, TOCTOU ostile o sicurezza dell'autorità.
4. Precedenti 18/18 preparatore preservati. Build338 SHA256 ed5878f9d37eecc4aa4309bc7fed51609904e5636558a3da838ba0c9f39cb9d0 invariato; nessuna ripetizione QA candidata, nessuna installazione, restart o deploy. Review indipendente non attestata. ADMIN_INSTALLER_TEST_BLOCKED precedente non superato né aggirato.
5. Gate ARTIFACT_REFERENCE_MODEL_PASS_SCOPED / LOCAL_HTTP_FIXTURE_PASS_SCOPED / INFRA_MIGRATION_NOT_QUALIFIED / DEPLOY HOLD. NEXT inventario effettivo completo, contratto concreto autorità e publisher, implementazione/review sicurezza e qualifica Linux isolata/canale amministrativo consentito; poi migrazione Build337 identica con parità/rollback, release 338, ABQA LIVE e D2. Cartografie/cache HOLD separate, P0 non applicato, DTM HOLD.
6. Task commit 846231685fe9bb068f945f79240345e1adff1f61 pubblicato, HEAD/origin/main/ls-remote identici, working tree pulito prima del container. Verifica hash tool/test e runtime PASS; autosync F3: container PENDING_SELF_REFERENCE, esito push e HEAD finale EXTERNAL_ONLY.

## C. OUTPUT GIT PRE-CONTAINER

```text
git log -5 --oneline
8462316 docs(gis): qualify artifact publication reference model and loopback fixture
28a9ee2 docs: autosync artifact-only release architecture and local qualification
7bf1e8a docs(gis): adopt runtime artifact release contract and verify local candidate
ff6b4c8 docs: autosync helper migration candidate and blocked gate
ae7a239 docs: record scoped helper candidate and installer test blocker
git rev-parse HEAD
846231685fe9bb068f945f79240345e1adff1f61
git rev-parse origin/main
846231685fe9bb068f945f79240345e1adff1f61
git ls-remote origin refs/heads/main
846231685fe9bb068f945f79240345e1adff1f61	refs/heads/main
git branch --show-current
main
git status --short
(empty)
```
