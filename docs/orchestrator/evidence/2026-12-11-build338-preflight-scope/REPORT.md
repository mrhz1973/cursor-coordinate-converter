> Archivio · Nomi e percorsi normalizzati. Per citazioni e dati originali consultare la revisione `da4ce7741774581cc49607d3eb913a6bc10d9112`.

# Build338 — preflight rifiutato dal gate scope helper

Data UTC registrazione: 2026-12-11T07:12:52+00:00. GPS-REC-HUD-A. Pass di rilascio autorizzato, arrestato prima del deploy. Nessuna modifica del runtime o dei privilegi.

## Identità e accesso
- HEAD main verificata con ls-remote: a6fdad7351cfe6159692579021d71780ed238c64. Clone isolato Mac, branch main, working tree iniziale pulito.
- Build338 candidata: sorgente 233ac011228d39ec6dfe1bf68bc461d5920d8ce8; blob a67f7f688f66fb585745c20ed01c4b02ac9acbe4; 11562774 byte; SHA256 ed5878f9d37eecc4aa4309bc7fed51609904e5636558a3da838ba0c9f39cb9d0. Identità corrente verificata contro REMOTE-REVIEW-RECEIPT.json già qualificato (il clone shallow non aveva direttamente l'oggetto storico sorgente).
- SSH Mac pubblico con identità dedicata esistente, BatchMode, host key strict: status riuscito. Helper v2 SHA256 0944d2e356a08862c22822d130f4679045fc199355a816812fcfb5f3180944cd, conforme al runbook. Status iniziale e successivo allo STOP:

```text
TMAR_GIS_RELEASE_HELPER_READY
HEAD=02b5a7b80305057300b66047eaa940a59127281e
SHA256=40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960
active
```

## Esito preflight effettivo
Target esatto di origin/main, base VPS e hash sopra. Output osservato:

```text
From https://github.com/mrhz1973/cursor-coordinate-converter
 * branch            main       -> FETCH_HEAD
   02b5a7b..a6fdad7  main       -> origin/main
TMAR_GIS_STOP: tipo modifica fuori scope
```

Nessuna ricevuta TMAR_GIS_PREFLIGHT_PASS; deploy NON richiesto. Exit code numerico non esposto dal trasporto. Il gate scope è effettivamente intervenuto; non è un errore di autenticazione o prova di difetto runtime. Lettura mirata della condizione del helper (righe 44–55): diff --name-status --no-renames; solo A/M, solo monolite o docs/ con path ammessi, blob regolare non eseguibile. Nessuna modifica helper.

Confronto locale fra i due tree esatti (fetch shallow della base): 156 path complessivi; 14 incompatibili con predicati tipo/path, 142 conformi a questi due predicati (non significa preflight PASS). La migrazione documentale precedente ha introdotto questi path. L'helper non accetta le cancellazioni né le modifiche root. Elenco:

```text
D	docs/method-rules/00-project-core.md
D	docs/method-rules/10-html-architecture.md
D	docs/method-rules/20-domain-knowledge.md
D	docs/method-rules/30-output-workflow.md
D	docs/method-rules/31-qa-single-message.md
D	docs/method-rules/32-l10n-en-fr-freeze.md
D	docs/method-rules/32-qa-human-no-opsec.md
D	docs/method-rules/99-known-state.md
D	TMAR-GIS.code-workspace
M	LLMS.md
M	README.md
A	TMAR-GIS.code-workspace
D	docs/runtime/LAST_EXECUTION_REPORT.template.md
M	repomix.config.json
```

## Gate e NEXT
PREFLIGHT_SCOPE_FAIL / DEPLOY HOLD. Build337 resta installata (status post-fail sopra), Build338 candidata qualificata non LIVE; nessun ABQA LIVE 338, nessun PASS operatore, nessun finito. Non ripetere la QA candidata. Nessun tentativo di aggirare l'allowlist, usare un target alternativo o alterare la storia. La bonifica metodologica non viene annullata. Occorre una decisione/amministrazione separata autorizzata per riconciliare il checkout di rilascio con la transizione documentale, con contratto e review di sicurezza; mantenere limitazione al solo servizio GIS e verifica base/hash/backup/readiness/rollback. Non estendere sudo, non modificare helper o infrastruttura senza autorizzazione. Dopo risoluzione e qualifica del canale, preflight sul nuovo HEAD esatto, deploy, ABQA LIVE, QA operatore D2. Cartografie/cache HOLD separate, P0 non applicato, DTM HOLD. Review esterna post-hoc e sensori fisici restano PENDING.

Fonti: [runbook](../../../hosting/gis-deploy-access.md), [candidato](../2026-12-10-build338-rec-zoom-release/REPORT.md), [ricevuta identità](../2026-12-10-build338-rec-zoom-release/REMOTE-REVIEW-RECEIPT.json), [migrazione](../../inbox/2026-12-11_0705_riepilogo_executor-retirement.md).
