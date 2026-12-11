# LAST_EXECUTION_REPORT

> EVIDENCE/HANDOFF — FRONTIER unica LIVE STATE. [Rapporto precedente](https://github.com/mrhz1973/cursor-coordinate-converter/blob/9c71675568495aa08221de038e5ad340faabca2c/docs/runtime/LAST_EXECUTION_REPORT.md).

## A. Header sintetico

| Campo | Valore |
| --- | --- |
| BLOCK | GPS-REC-HUD-A; GIS-ARTIFACT-RELEASE-A |
| GATE | ARTIFACT_PRODUCTION_MANIFEST_PASS_SCOPED / LEGACY_CHANNEL_TRANSITION_REQUIRED / TRUSTED_SOURCE_LIFECYCLE_REQUIRED / PRODUCTION_CHANNEL_BLOCKED / INFRA_MIGRATION_NOT_QUALIFIED / DEPLOY HOLD |
| NEXT | Risolvere lifecycle della sorgente fidata e policy emittente oltre 338; definire transizione legacy GIS-only con decisione specifica, senza mutare shared sudo/helper; review intero bundle, inventario effettivo, qualifica canale e configurazione produzione. Nessuna installazione con gate aperto. |
| Runtime LIVE | Build337, ultima attestazione precedente; non rimisurata |
| Candidate FULL SHA | 233ac011228d39ec6dfe1bf68bc461d5920d8ce8 |
| Build / ID / blob | 338 / GPS-REC-HUD-A / a67f7f688f66fb585745c20ed01c4b02ac9acbe4 |
| Result | Manifest candidato, static service, relay/recovery; Linux 45/45 PASS scoped, syntax e FD3 fixture PASS |
| Working tree | Task GitHub commit/tree; diff 15 file GIS-only, nessun checkout locale attestato |
| RUNTIME_CANDIDATE_SHA | 233ac011228d39ec6dfe1bf68bc461d5920d8ce8 |
| REMOTE_HEAD_AT_EVIDENCE_TIME | eef90b0a52e0819fca46f0867555e0b255c0f60e via fallback API compare, non ls-remote |
| real_task_commit | eef90b0a52e0819fca46f0867555e0b255c0f60e |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

## B. Esito

- Ingresso 9c71675568495aa08221de038e5ad340faabca2c verificato tramite RDC Windows. Manifest e procedura candidati, 17 file di produzione con SHA256; UID/GID e configurazione reale non risolti.
- Linux 26/26 produzione + 19/19 ingress, run 48818876401 SUCCESS; cinque unit/config syntax su base sintetica; fixture FD3 e peer root/UID distinti, run 48818210386 PASS scoped, precedente al solo delta recovery. Nessuna attivazione systemd produzione.
- Scope invariato: nessuna operazione VPS, runtime, permit reale, installazione o deploy. Legacy grant e lifecycle fonte/emittente richiedono soluzione prima di cutover. Review integrale aperta.
- Risolvere lifecycle della sorgente fidata e policy emittente oltre 338; definire transizione legacy GIS-only con decisione specifica, senza mutare shared sudo/helper; review intero bundle, inventario effettivo, qualifica canale e configurazione produzione. Nessuna installazione con gate aperto. Prima migrazione 337 identica, parità e rollback, poi 338 solo dopo gate. Cartografie/cache separate; P0 non applicato, DTM HOLD.

[Rapporto](../orchestrator/evidence/2026-12-11-artifact-production-manifest/REPORT.md) · [Risultati](../orchestrator/evidence/2026-12-11-artifact-production-manifest/RESULTS.json) · [Inbox](../orchestrator/inbox/2026-12-11_1554_riepilogo_gis-artifact-production-manifest.md).

## C. Git pre-container

- Parent ingresso 9c71675568495aa08221de038e5ad340faabca2c
- Task commit eef90b0a52e0819fca46f0867555e0b255c0f60e
- Compare task/parent: 1 ahead, 0 behind, 15 file previsti; monolite invariato.
- Update ref main non-force riuscito; compare API task/main identical, 0 ahead/behind.
- Verifica nativa post-task NON disponibile: RDC Windows MCP server not initialized; container git ls-remote DNS github.com non risolto. Fallback API senza autorità definitiva ls-remote; nessuna verifica nativa inventata.
