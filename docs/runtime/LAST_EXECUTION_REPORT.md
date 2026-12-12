# LAST_EXECUTION_REPORT

## A · Stato al 13 dicembre 2026, ora di Amman

| Campo | Valore |
| --- | --- |
| BLOCK | GIS-ARTIFACT-RELEASE-A · GIS-V2-PROFILE-WRITER-A · DELICATO |
| GATE | RELEASE_AUTHORITY_REPIN_342_PASS_SCOPED · LIVE_337_SLOW_OR_INCOMPLETE_DOWNLOAD · LEGACY_TAB_OVERWRITE_REMAINS · FINDING_RECOVERY_337_NETWORK_INDICATOR · PHASE2_HOLD · LEGACY_RETIREMENT_EXECUTION_POLICY_BLOCKED |
| NEXT | Verificare separatamente la consegna compressa di GIS prima di qualunque modifica di servizio. Fase 2 sospesa e R2 ferma. |
| LIVE | 337 fase 1 · 02b5a7b80305057300b66047eaa940a59127281e · GET HTTPS verificato dal Mac e da Windows, SHA-256 40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960 |
| RUNTIME_CANDIDATE_SHA | fdf93c76bbeaf5985129b2d7b700e3cc34a910e4 |
| Build / ID / blob | 342 · GIS-V2-PROFILE-WRITER-A · 93ab862450a13121e45a95a78fe1b1e0a8985092 · candidate/gis-v2-writer-342 · in main |
| Runtime main | 342 · merge fda5c765e6bd262914053a903eb5afb276404697 · SHA-256 1b32bba39dad5ab5a1b25bda4076c0a14c845d417edaca6dbc71128f065f2be9 · 11570852 byte |
| Esito | WAIT · regola 342 verificata in locale, nessuna pubblicazione sul VPS |
| Working tree | Windows e Mac su main puliti al commit tecnico prima di F3 |
| real_task_commit | d7849f4cea7bbed0394e1707a1e4e183d8a276f7 |
| REMOTE_HEAD_AT_EVIDENCE_TIME | d7849f4cea7bbed0394e1707a1e4e183d8a276f7 |
| previous_report_container | 6c9c9f1d7e8d3f788d4d0e95ab18936e119cd3ad |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

## B · Riepilogo completo

1. [Ingresso](https://github.com/mrhz1973/cursor-coordinate-converter/blob/6c9c9f1d7e8d3f788d4d0e95ab18936e119cd3ad/docs/runtime/LAST_EXECUTION_REPORT.md) · [TASK DELTA](../orchestrator/evidence/2026-12-13-gis-v2-pin-342/REPORT.md) · [Handoff](../orchestrator/inbox/2026-12-13_0153_gis-v2-pin-342.md). Utente favorevole all’adeguamento della regola, chiede disponibilità web e riferisce lentezza. Ingresso su main verificato su GitHub, Windows e Mac, nessuna WU attiva.
2. [Commit tecnico](https://github.com/mrhz1973/cursor-coordinate-converter/commit/d7849f4cea7bbed0394e1707a1e4e183d8a276f7) · [Review GPT sostitutiva](../orchestrator/evidence/2026-12-13-gis-v2-pin-342/REVIEW.md) scoped, esterna post-hoc pending. [Verificatore](../hosting/gis-runtime-artifact/verify_build342_evidence.py), autorità, manifest e inventario aggiornati. La prima pubblicazione richiede la 342 esatta sulla 337 migrata e tutti i 32 file al commit 32be66e55a1412718081e9b5a6b1f991491e5351. Mantenute le 21 prove precedenti. Verifica di sorgente, merge e 39 porzioni del diff, ricostruzione inversa fino alla 337. Controlli di firma, migrazione, isolamento e disponibilità conservati. Nessun intervento su runtime o traduzioni.
3. [QA locale Mac](../orchestrator/evidence/2026-12-13-gis-v2-pin-342/QA-MAC.json) · otto test. Un ingresso respinto per variabili Git di prova, rimosse nella nuova invocazione. Primo rilascio simulato, 64 rifiuti per impronte mancanti o alterate, 11 per ricevute cambiate. Cinque test di manifest, una transizione locale su 23 file di inventario e sei percorsi, un caso successivo con dati inventati e chiave effimera. Verificati sul Mac i dieci file di codice e di prova dopo il push e l’ingresso aggiornato del preparatore per la 342. Nessuna firma reale, credenziale o pubblicazione di produzione.
4. [Apertura della 337 dal VPS](../orchestrator/evidence/2026-12-13-gis-v2-pin-342/STARTUP.md) · [campioni](../orchestrator/evidence/2026-12-13-gis-v2-pin-342/startup.json). Confermati HTTPS con verifica TLS e contenuto completo da entrambi i computer dopo trasferimenti incompleti. Mac 4,58 e 7,31 secondi per due GET riusciti, circa 2,83 MB gzip, no-store. A parità di file, 1,54 MB con Brotli 11 in memoria. Tre caricamenti locali per build e piattaforma con fornitori simulati. Nessuna modifica a gateway, cache, DNS, certificati, rete privata o server.
5. Rimangono aperti lentezza e interruzioni, dati divergenti fra schede precedenti, pausa GPS web, QA fisica e operatore, [limite del ripristino](../orchestrator/evidence/2026-12-12-gis-v2-single/FALLBACK.md), qualificazione effettiva di migrazione, HTTPS, isolamento, backup e rollback. [Blocco amministrativo](../orchestrator/evidence/2026-12-12-legacy-retirement-admin-block/REPORT.md) invariato. R2 in STOP senza tentativi, aggiramenti o deleghe. Nessuna Actions. Goal aperto.

### STATO FRESCO DA ORIGIN prima di F3

origin/main d7849f4cea7bbed0394e1707a1e4e183d8a276f7 coincide con HEAD e tracking locali su entrambi i computer, alberi di lavoro puliti. 336 ultima CLOSED, 337 LIVE, 338 e 339 storiche, 340 sviluppo separato, 341 precedente, 342 unica candidata in main e riferimento della regola. [FRONTIER](../FRONTIER.md) prevale. Autosync limitato a latest, inbox e rapporto. Verifica successiva esterna.

## C · Output Git prima dell’autosync

```text
d7849f4 GIS V2: bind the first release to Build342 and document private web startup timings [skip ci]
6c9c9f1 GIS V2: sync the verified Build342 integration and remaining release decision [skip ci]
32be66e GIS V2: verify the merged Build342 packet and automatic rollback on a private Mac site [skip ci]
fda5c76 GIS V2: integrate the exact tested Build342 profile writer into main [skip ci]
43f5b90 GIS V2: sync the Build342 review, two-tab recovery limits and current hold [skip ci]
d7849f4cea7bbed0394e1707a1e4e183d8a276f7
d7849f4cea7bbed0394e1707a1e4e183d8a276f7
main
d7849f4cea7bbed0394e1707a1e4e183d8a276f7 GIS V2: bind the first release to Build342 and document private web startup timings [skip ci]

 docs/FRONTIER.md                                   |  12 +-
 .../gis-runtime-artifact/INTEGRATION-CANDIDATE.md  |   4 +-
 .../production-candidate/CUTOVER-DECISIONS.md      |   4 +-
 .../production-candidate/MANIFEST.json             |  21 +-
 .../production-candidate/PHASE2-TRANSITION.md      |   2 +-
 .../production-candidate/PROCEDURE.md              |  10 +-
 .../production-candidate/SHA256.json               |  16 +-
 .../gis-runtime-artifact/release_authority.py      |   6 +-
 .../test_build342_first_release.py                 | 152 +++++++++
 .../gis-runtime-artifact/test_phase2_transition.py |  14 +-
 .../test_production_candidate.py                   |   2 +-
 .../gis-runtime-artifact/test_release_authority.py |   2 +-
 docs/hosting/gis-runtime-artifact/v2/SINGLE.md     |  10 +-
 .../gis-runtime-artifact/v2/browser_qa341.cjs      |   3 +-
 .../gis-runtime-artifact/v2/qualify_main341.py     |  31 +-
 .../hosting/gis-runtime-artifact/v2/startup342.cjs |  53 +++
 .../gis-runtime-artifact/v2/transfer342.cjs        |  31 ++
 .../verify_build341_evidence.py                    |  12 +-
 .../verify_build342_evidence.py                    | 205 ++++++++++++
 .../evidence/2026-12-13-gis-v2-pin-342/QA-MAC.json |  80 +++++
 .../evidence/2026-12-13-gis-v2-pin-342/REPORT.md   |  39 +++
 .../evidence/2026-12-13-gis-v2-pin-342/REVIEW.md   |  16 +
 .../evidence/2026-12-13-gis-v2-pin-342/STARTUP.md  |  46 +++
 .../2026-12-13-gis-v2-pin-342/startup.json         | 371 +++++++++++++++++++++
 24 files changed, 1078 insertions(+), 64 deletions(-)
d7849f4cea7bbed0394e1707a1e4e183d8a276f7	refs/heads/main
```
