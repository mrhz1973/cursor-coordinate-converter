# LAST_EXECUTION_REPORT

## A · Stato al 14 dicembre 2026, ora di Amman

| Campo | Valore |
| --- | --- |
| BLOCK | GIS-LAST-GPS-A · DELICATO |
| GATE | BUILD343_MAIN_INTEGRATION_PASS_SCOPED · BUILD343_LOCAL_ROLLBACK_PASS_SCOPED · RELEASE_AUTHORITY_REPIN_343_PASS_SCOPED · REVIEW_GPT_SOSTITUTIVA_PASS_SCOPED · EXTERNAL_REVIEW_POST_HOC_PENDING · PHASE2_HOLD · LEGACY_RETIREMENT_EXECUTION_POLICY_BLOCKED |
| NEXT | Scelta attuata. Conservare la 337 attiva. Migrazione qualificata e firma indipendente necessarie per il rilascio. R2 ferma. |
| LIVE | 337 fase 1 · 02b5a7b80305057300b66047eaa940a59127281e · SHA-256 40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960 · ultimo riscontro mobile positivo |
| RUNTIME_CANDIDATE_SHA | 42002ad5b2779d4d4b58e612a2033bd4336141d8 |
| Build / ID / blob | 343 · GIS-LAST-GPS-A · f607854efd37748f09f7d8ff4c3150ae08d6342b · candidate/gis-last-gps-343 · in main |
| Runtime main | 343 · merge 6a441bb860cbe7ab13ea4360b4eaeaca444eb3c7 · SHA-256 320215580a64b9d91b768331a9243ee83b2e7785c9bbcce5b403e8c36f2867a2 · 11575068 byte |
| Commit prove vincolate | d797fa2370ae21ecb2af98b53bac7dcbc77b86b8 · 43 prove esatte |
| Esito | Integrazione e regola completate. PASS scoped su Mac e verifiche Git su entrambi i computer. Nessun accesso al VPS. |
| Working tree | Windows e Mac puliti su main al commit tecnico prima di F3 |
| real_task_commit | 61b06c43600ef54d7fc6b65b71ee3f6cf1becc32 |
| REMOTE_HEAD_AT_EVIDENCE_TIME | 61b06c43600ef54d7fc6b65b71ee3f6cf1becc32 |
| previous_report_container | 90f724849965930e24c9991606904358c568dce7 |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

## B · Riepilogo completo

**Ho integrato la 343 come unico prossimo aggiornamento di GIS.** Include la riapertura della mappa sull’ultimo punto GPS. Ho aggiornato i controlli di pubblicazione su GitHub e verificato che rifiutino la 342 e le versioni intermedie.

1. **Prove superate.** Sul Mac ho simulato un aggiornamento fallito e verificato il ritorno automatico alla 337. Al secondo tentativo la 343 si è attivata correttamente in locale. Anche il download lento è arrivato completo.
2. **Sul tuo iPhone resta attiva la 337.** Il [link di GIS](https://ionos-n8n-new.tailc01234.ts.net/gis) rimane lo stesso. Non devi reinstallare nulla. La memoria GPS sarà disponibile dopo la pubblicazione sul VPS.

Ho sincronizzato [codice e risultati delle prove](https://github.com/mrhz1973/cursor-coordinate-converter/blob/61b06c43600ef54d7fc6b65b71ee3f6cf1becc32/docs/orchestrator/evidence/2026-12-14-gis-v2-pin-343/REPORT.md) su GitHub, Windows e Mac senza usare GitHub Actions. Il rilascio resta separato e richiede ancora la migrazione verificata della 337 e la firma indipendente. Il passaggio amministrativo sul VPS è tuttora sospeso.

### Esecuzione e autosync

1. [Ingresso](https://github.com/mrhz1973/cursor-coordinate-converter/blob/90f724849965930e24c9991606904358c568dce7/docs/runtime/LAST_EXECUTION_REPORT.md). L’operatore autorizza integrazione e aggiornamento della regola. [Integrazione del solo HTML](https://github.com/mrhz1973/cursor-coordinate-converter/commit/6a441bb860cbe7ab13ea4360b4eaeaca444eb3c7) con 114 righe aggiunte e 23 rimosse. [Prova del pacchetto e ripristino](https://github.com/mrhz1973/cursor-coordinate-converter/commit/d797fa2370ae21ecb2af98b53bac7dcbc77b86b8) con 4 file, 182 aggiunte e 23 rimozioni. [Controlli e ricevute](https://github.com/mrhz1973/cursor-coordinate-converter/commit/61b06c43600ef54d7fc6b65b71ee3f6cf1becc32) con 20 file, 616 aggiunte e 49 rimozioni. Alberi privi di workflow, diff mirato e `git diff --check` pulito. Byte verificati su GitHub raw, Windows e Mac.
2. [Funzione e casi GPS](../orchestrator/evidence/2026-12-14-gis-last-gps-343/REPORT.md). La 343 conserva un solo riferimento geografico per l’avvio nel profilo locale. Nessun cambiamento ai byte già verificati, ai sensori, ai criteri dei tracciati, alle stringhe o alla gestione della rete in questo passaggio. Verificati i riferimenti alle prove Edge Windows e Mac e WebKit fuori schermo. Nessuna nuova prova fisica o ABQA LIVE attestate.
3. [Ricevute anteriori al cambio](../orchestrator/evidence/2026-12-14-gis-v2-main-343/REPORT.md) · [Prove della regola](../orchestrator/evidence/2026-12-14-gis-v2-pin-343/REPORT.md) · [Review interna](../orchestrator/evidence/2026-12-14-gis-v2-pin-343/REVIEW.md). Nuovo verificatore 343, validazione storica 342, regola di prima pubblicazione, inventario e manifesto, tre procedure e guida del sito unico. Otto controlli mirati su Mac, 43 digest vincolati, 86 rifiuti per prove cambiate o assenti. Verifica ripetuta della transizione dopo correzione del conteggio stampato da 23 a 24. Download locale lento completo con TLS e gzip. Nessuna azione sugli altri servizi.
4. [Inbox con ricevuta successiva al cambio](../orchestrator/inbox/2026-12-14_0130_gis-v2-pin-343.md). Riesecuzione sul riferimento tecnico in sync. `production_first_release_pin` pari a 343, `prior_342_excluded` vero. Pacchetto ricreato, ritorno locale automatico alla 337, poi 343 verificata, copia esatta e nessun giornale pendente. Prove in directory temporanee. Firma, migrazione e permesso di esercizio reali assenti.
5. Autosync selettivo di questo file, inbox e [latest](../orchestrator/latest.md). Monolite escluso dall’autosync. Stato sul VPS invariato. Il commit del rapporto viene identificato esternamente dopo il push. Nessuna GitHub Actions. Nessun rilascio o chiusura. R2 ferma senza ripetizione, aggiramento o delega.

### Stato fresco da origin prima di F3

- origin/main HEAD `61b06c43600ef54d7fc6b65b71ee3f6cf1becc32`
- Working tree puliti su Windows e Mac, branch main. `git status --short` e `git diff --stat` vuoti dopo la sincronizzazione.
- Ultimo passaggio verificato localmente sulla 343. Ultima chiusa 336. LIVE 337.
- Prossimo aggiornamento 343 soltanto. Restano review successiva, precauzioni per schede precedenti, qualifica della migrazione e del ripristino reali, firma, rilascio e QA fisica.

## C · Output Git al commit tecnico

Ordine di esecuzione `git log --oneline -5`, `git status --short`, `git rev-parse HEAD`, `git rev-parse origin/main`, `git branch --show-current`, `git show --stat --format='%H %s' HEAD`, `git ls-remote origin refs/heads/main`.

```text
61b06c4 GIS: require exact 343 over migrated 337 and verify 43 evidence digests, rollback and delivery [skip ci]
d797fa2 GIS: confirm integrated 343 package, backup and automatic recovery over 337 on Mac [skip ci]
6a441bb GIS: integrate the exact tested Build343 last GPS map view [skip ci]
90f7248 GIS: sync 343 GPS restore checks and keep live and release gates unchanged [skip ci]
15c726b GIS: qualify local last GPS map restore on isolated 343 and record mobile 337 feedback [skip ci]
61b06c43600ef54d7fc6b65b71ee3f6cf1becc32
61b06c43600ef54d7fc6b65b71ee3f6cf1becc32
main
61b06c43600ef54d7fc6b65b71ee3f6cf1becc32 GIS: require exact 343 over migrated 337 and verify 43 evidence digests, rollback and delivery [skip ci]

 docs/FRONTIER.md                                   |  10 +-
 .../gis-runtime-artifact/INTEGRATION-CANDIDATE.md  |   2 +-
 .../production-candidate/CUTOVER-DECISIONS.md      |   2 +-
 .../production-candidate/MANIFEST.json             |  21 +--
 .../production-candidate/PHASE2-TRANSITION.md      |   2 +-
 .../production-candidate/PROCEDURE.md              |  10 +-
 .../production-candidate/SHA256.json               |  18 +-
 .../gis-runtime-artifact/release_authority.py      |  11 +-
 .../test_build343_first_release.py                 | 161 +++++++++++++++++
 .../gis-runtime-artifact/test_phase2_transition.py |  12 +-
 .../test_production_candidate.py                   |   3 +-
 .../gis-runtime-artifact/test_release_authority.py |   6 +-
 docs/hosting/gis-runtime-artifact/v2/SINGLE.md     |  18 +-
 .../v2/gis_delivery/test_download343.py            |  38 ++++
 .../verify_build342_evidence.py                    |  10 +-
 .../verify_build343_evidence.py                    | 191 +++++++++++++++++++++
 .../evidence/2026-12-14-gis-v2-pin-343/QA-MAC.json |  85 +++++++++
 .../evidence/2026-12-14-gis-v2-pin-343/REPORT.md   |  32 ++++
 .../evidence/2026-12-14-gis-v2-pin-343/REVIEW.md   |  13 ++
 .../2026-12-14-gis-v2-pin-343/slow-343-mac.json    |  20 +++
 20 files changed, 616 insertions(+), 49 deletions(-)
61b06c43600ef54d7fc6b65b71ee3f6cf1becc32	refs/heads/main
```
