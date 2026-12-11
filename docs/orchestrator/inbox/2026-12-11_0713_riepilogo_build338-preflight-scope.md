# Build338 — gate di rilascio bloccato (scope)

Data UTC: 2026-12-11T07:13:47+00:00. [Evidenza completa](../evidence/2026-12-11-build338-preflight-scope/REPORT.md).

1. Session/repo guard: main pulito, HEAD origin/main a6fdad7351cfe6159692579021d71780ed238c64 prima del task; identità candidata Build338 verificata.
2. Accesso SSH Mac con credenziale dedicata già esistente e host key strict PASS; helper v2 hash conforme; status VPS Build337 attiva, HEAD 02b5a7b80305057300b66047eaa940a59127281e e hash 40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960.
3. Preflight effettivo sul target esatto: TMAR_GIS_STOP: tipo modifica fuori scope. Nessun PREFLIGHT_PASS, deploy non richiesto. Il successivo status conferma Build337 invariata. Nessuna ABQA LIVE 338 o QA operatore. L'helper consente solo A/M del monolite o path docs ammessi; la migrazione documentale precedente ha introdotto 14 path incompatibili (10 D, 4 modifiche/aggiunte root) su 156. Nessun aggiramento.
4. Task docs-only: aggiornati FRONTIER (gate/NEXT) ed evidenza; commit principale 8d28e6026ae4130579106fc989009ecad039d907 pubblicato, HEAD locale/origin/main/ls-remote identici, working tree pulito prima dell'autosync. Candidate e prove pregresse immutate; nessun nuovo runtime, modifica servizio/helper/privilegi, cartografie o cache.
5. NEXT: DEPLOY HOLD / PREFLIGHT_SCOPE_FAIL, autorizzazione separata per riconciliazione amministrativa del checkout/canale a seguito della migrazione, contratto e review sicurezza. Poi preflight su HEAD esatta, deploy GIS-only, ABQA LIVE e QA D2. Non riaprire QA candidata. Nessun PASS reviewer esterno o operatore attribuito. P0 non applicato, DTM HOLD; cartografie/cache HOLD separate; sensori fisici e review esterna post-hoc PENDING.
6. Autosync F3: inbox, latest, LAST_EXECUTION_REPORT; container PENDING_SELF_REFERENCE e verifica finale EXTERNAL_ONLY. Nessun terzo commit.
