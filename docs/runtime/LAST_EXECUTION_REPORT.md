# LAST_EXECUTION_REPORT

## A · Stato al 14 dicembre 2026, ora di Amman

| Campo | Valore |
| --- | --- |
| BLOCK | GIS-LAST-GPS-A · DELICATO |
| GATE | BUILD343_GPS_START_QA_PASS_SCOPED · REVIEW_GPT_SOSTITUTIVA_PASS_SCOPED · EXTERNAL_REVIEW_POST_HOC_PENDING · PHASE2_HOLD · LEGACY_RETIREMENT_EXECUTION_POLICY_BLOCKED |
| NEXT | Attesa scelta tra includere la 343 nel prossimo aggiornamento con nuova qualifica dei controlli o conservare la 342 come prima pubblicazione. |
| LIVE | 337 fase 1 · 02b5a7b80305057300b66047eaa940a59127281e · SHA-256 40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960 · operatore conferma funzionamento su mobile |
| RUNTIME_CANDIDATE_SHA | fdf93c76bbeaf5985129b2d7b700e3cc34a910e4 |
| Build / ID / blob | 342 · GIS-V2-PROFILE-WRITER-A · 93ab862450a13121e45a95a78fe1b1e0a8985092 · candidate/gis-v2-writer-342 · in main |
| Runtime main | 342 · merge fda5c765e6bd262914053a903eb5afb276404697 · SHA-256 1b32bba39dad5ab5a1b25bda4076c0a14c845d417edaca6dbc71128f065f2be9 · 11570852 byte |
| Sviluppo isolato | 343 · GIS-LAST-GPS-A · 42002ad5b2779d4d4b58e612a2033bd4336141d8 · blob f607854efd37748f09f7d8ff4c3150ae08d6342b · candidate/gis-last-gps-343 · non distribuita |
| Esito | PASS scoped delle prove locali, WAIT sulla scelta di prodotto. Nessun accesso al VPS durante questo intervento. |
| Working tree | Windows e Mac su main puliti al commit tecnico prima di F3 |
| real_task_commit | 15c726b7baef61357d6526ab7e7f5f4d197bf381 |
| REMOTE_HEAD_AT_EVIDENCE_TIME | 15c726b7baef61357d6526ab7e7f5f4d197bf381 |
| previous_report_container | a9e0319e664c1283b2a6cf94ef46d75d070f19ce |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

## B · Riepilogo completo

**Ho aggiunto il ritorno all’ultimo punto GPS nella versione 343.** Il [link che usi sull’iPhone](https://ionos-n8n-new.tailc01234.ts.net/gis) apre ancora la 337, quindi la novità non è ancora disponibile lì.

1. Dopo l’aggiornamento, tocca **La mia posizione** una volta. A ogni nuova apertura GIS tornerà all’ultimo punto GPS valido salvato in quel browser, anche senza segnale. Anche una registrazione avviata da te aggiornerà il punto.
2. Se sposti la mappa a mano o passi a un’altra app, manterrai la vista in corso. Alla riapertura GIS non accenderà il GPS da solo. Per dimenticare il punto, disattiva **Impostazioni → Riapri sull’ultimo punto GPS**.
3. Ho verificato la modifica con posizioni simulate su Windows e Mac. Sono passate tutte le [prove in Edge e WebKit](https://github.com/mrhz1973/cursor-coordinate-converter/blob/15c726b7baef61357d6526ab7e7f5f4d197bf381/docs/orchestrator/evidence/2026-12-14-gis-last-gps-343/REPORT.md). Resta da provarla su un iPhone fisico.

**Ti consiglio di includere la 343 come unico prossimo aggiornamento**, così mantieni lo stesso link. Serve la tua scelta perché il piano attuale prevede la 342. La pubblicazione sul VPS resta un passaggio separato.

### Esecuzione e autosync

1. [Ingresso](https://github.com/mrhz1973/cursor-coordinate-converter/blob/a9e0319e664c1283b2a6cf94ef46d75d070f19ce/docs/runtime/LAST_EXECUTION_REPORT.md) · [Sorgente 343](https://github.com/mrhz1973/cursor-coordinate-converter/commit/42002ad5b2779d4d4b58e612a2033bd4336141d8) · [Commit tecnico](https://github.com/mrhz1973/cursor-coordinate-converter/commit/15c726b7baef61357d6526ab7e7f5f4d197bf381). Verifica di main, ref candidate, parent, assenza di workflow e diff mirati. Entrambi i push confermati da GitHub. Nessuna GitHub Actions. Monolite nel solo ramo dedicato, un file con 114 righe aggiunte e 23 tolte. Main con 15 file di test, evidenze e FRONTIER, 738 righe aggiunte e 18 tolte. `git diff --check` pulito.
2. [Contenuto, funzioni e limiti](../orchestrator/evidence/2026-12-14-gis-last-gps-343/REPORT.md) · [Review delle persistenze](../orchestrator/evidence/2026-12-14-gis-last-gps-343/REVIEW.md). `gisGpsStart` e `initMiniMapOnStartup`, GPS di mappa, convertitore, itinerario e REC. Chiave locale separata, protezione scrittore, validazione condivisa, preferenza cancellabile e controlli di reset. Quattro voci IT. Lingue EN e FR, provider, campionamento, privilegi, dati installati, DNS e certificati invariati.
3. Due script inline e due blocchi JSON validi, inversione dei 19 interventi esatta. Prove mirate sui byte Git, comprese riapertura, export e reimport tracciati e poligoni, mantenimento dei dati sintetici nel profilo e verifica di due PNG offline. [Tentativi](../orchestrator/evidence/2026-12-14-gis-last-gps-343/attempts.json). Nessun test fisico o ABQA LIVE della 343. Nessuna attestazione di collaudo generale e nessuna chiusura. QA operatore e review esterna successive ancora aperte.
4. Autosync limitato a questo file, [inbox](../orchestrator/inbox/2026-12-14_0043_gis-last-gps-343.md) e [latest](../orchestrator/latest.md). Rapporto precedente preservato in Git. Il contenitore F3 riceve il proprio SHA solo dopo la registrazione. LIVE 337 preservata. Regola di prima pubblicazione della 342 immutata. Fase 2 HOLD, R2 STOP senza nuovo tentativo, aggiramento o delega.

### Stato fresco da origin prima del contenitore F3

- origin/main HEAD `15c726b7baef61357d6526ab7e7f5f4d197bf381`
- Working tree puliti, branch main, controllati su Windows e Mac. `git status --short` e `git diff --stat` vuoti dopo il commit.
- Ultimo esito circoscritto alla preparazione della 343. Ultima chiusa 336.
- Prossima candidata di pubblicazione 342 salvo decisione esplicita. Il VPS e la firma restano separati.

## C · Output Git al commit tecnico

Ordine di esecuzione `git log --oneline -5`, `git status --short`, `git rev-parse HEAD`, `git rev-parse origin/main`, `git branch --show-current`, `git show --stat --format='%H %s' HEAD`, `git ls-remote origin refs/heads/main`.

```text
15c726b GIS: qualify local last GPS map restore on isolated 343 and record mobile 337 feedback [skip ci]
a9e0319 GIS: sync live proxy receipt and post-release checks [skip ci]
64d6173 GIS: record authorized proxy-only delivery update and verified slow transfer [skip ci]
cf5cba2 GIS: sync scoped delivery and rollback results without a service change [skip ci]
b5f3dc0 GIS: isolate progressive page delivery and verify rollback on the pinned proxy [skip ci]
15c726b7baef61357d6526ab7e7f5f4d197bf381
15c726b7baef61357d6526ab7e7f5f4d197bf381
main
15c726b7baef61357d6526ab7e7f5f4d197bf381 GIS: qualify local last GPS map restore on isolated 343 and record mobile 337 feedback [skip ci]

 docs/FRONTIER.md                                   |  10 +-
 .../gis-runtime-artifact/v2/browser_qa341.cjs      |  15 +-
 .../gis-runtime-artifact/v2/gps_start343.cjs       | 240 +++++++++++++++++++++
 .../gis-runtime-artifact/v2/rehearse341.cjs        |   2 +-
 .../gis-runtime-artifact/v2/test_gps_start343.py   |  52 +++++
 .../gis-runtime-artifact/v2/webkit_writers341.py   |  18 +-
 .../v2/webkit_writers341.swift                     |  44 +++-
 .../evidence/2026-12-14-gis-last-gps-343/REPORT.md |  48 +++++
 .../evidence/2026-12-14-gis-last-gps-343/REVIEW.md |  21 ++
 .../2026-12-14-gis-last-gps-343/attempts.json      |  29 +++
 .../2026-12-14-gis-last-gps-343/edge-mac.json      |  42 ++++
 .../2026-12-14-gis-last-gps-343/edge-win.json      |  42 ++++
 .../2026-12-14-gis-last-gps-343/provenance.json    | 140 ++++++++++++
 .../2026-12-14-gis-last-gps-343/tls-mac.json       |  36 ++++
 .../2026-12-14-gis-last-gps-343/webkit-mac.json    |  17 ++
 15 files changed, 738 insertions(+), 18 deletions(-)
15c726b7baef61357d6526ab7e7f5f4d197bf381	refs/heads/main
```
