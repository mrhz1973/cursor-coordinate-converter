# LAST_EXECUTION_REPORT

## A · Stato al 14 dicembre 2026, ora di Amman

| Campo | Valore |
| --- | --- |
| BLOCK | GIS-GPS-ROLLBACK-A · DELICATO |
| GATE | BUILD344_MAIN_INTEGRATION_PASS_SCOPED · RELEASE_AUTHORITY_REPIN_344_PASS_SCOPED · RECOVERY_NETWORK_337_CONTROL_FINDING · RECOVERY_CONSENT_MEMORY_ONLY_PASS_SCOPED · REVIEW_GPT_SOSTITUTIVA_PASS_SCOPED · EXTERNAL_REVIEW_POST_HOC_PENDING · ROLLBACK_337_NETWORK_AND_DEVICE_HOLD · PHASE2_HOLD · LEGACY_RETIREMENT_EXECUTION_POLICY_BLOCKED |
| NEXT | Decisione sulla copia di emergenza. 337 preservata, 344 unica candidata ordinaria. Nessun rilascio o intervento amministrativo. R2 STOP. |
| LIVE | 337 fase 1 · 02b5a7b80305057300b66047eaa940a59127281e · SHA-256 40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960 · ultimo riscontro mobile positivo |
| RUNTIME_CANDIDATE_SHA | ba8d6ae2d8647e31d8f8a391e054ba630921cce1 |
| Build / ID / blob | 344 · GIS-GPS-ROLLBACK-A · a61e0d019d15b1db91a0f50e4e5981937e691a8d · candidate/gis-gps-rollback-344 · in main |
| Runtime main | 344 · merge ced45ee71b58bb18e53f60d1453e392821214bab · SHA-256 83322445e21d1862f2363458da85683c080705cc7bd5890d8026fa1b8144ab5a · 11576573 byte |
| Commit prove vincolate | 9955ce8b30618d13b24e8b33992219cb54cc0e40 · 58 prove esatte |
| Esito | Indicatore incoerente con il solo filtro. Esperimento in memoria positivo su Edge Windows e Mac e WebKit Mac, rifiutato dal modello come 337 e 344. |
| Working tree | Windows e Mac puliti su main al commit tecnico prima di F3 |
| real_task_commit | df8be55fae90645e33916740fd79cce0a74a7e2b |
| REMOTE_HEAD_AT_EVIDENCE_TIME | df8be55fae90645e33916740fd79cce0a74a7e2b |
| previous_report_container | 7cc9b0495a07957b98368bebc8ea515ec81b6d4d |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

## B · Riepilogo completo

**Ti consiglio di conservare intatta la 337 e preparare una copia corretta solo per le emergenze.** La 344 resterebbe l’unico aggiornamento previsto, con un solo link.

Nelle [prove su Windows e Mac](https://github.com/mrhz1973/cursor-coordinate-converter/blob/df8be55fae90645e33916740fd79cce0a74a7e2b/docs/orchestrator/evidence/2026-12-14-gis-v2-recovery-network-344/REPORT.md), la 337 originale ha mostrato “online” in tre profili su cinque anche se il filtro bloccava le connessioni. La copia sperimentale è partita offline in tutti e cinque i profili su entrambi i computer e ha chiesto conferma prima di usare la rete.

Negli otto cicli con dati di prova sono rimasti disponibili waypoint, traccia, poligono, mappe offline e registrazione in pausa. È stato dimenticato solo il punto GPS di riapertura. Anche WebKit sul Mac ha superato i 12 controlli. Manca la prova su iPhone fisico.

**[Apri GIS sull’iPhone](https://ionos-n8n-new.tailc01234.ts.net/gis)** con Tailscale attivo. Sul VPS resta la 337. Ho sincronizzato GitHub, Windows e Mac senza usare GitHub Actions.

**WAIT per la scelta sul ripristino.** La correzione è stata provata solo in memoria. I controlli la rifiutano sia come 337 sia come 344. Serve la tua decisione per preparare e verificare separatamente la copia di emergenza. Questo passaggio lascia invariati il VPS e le autorizzazioni di rilascio. R2 resta ferma.

### Esecuzione e autosync

1. [Stato iniziale](https://github.com/mrhz1973/cursor-coordinate-converter/blob/7cc9b0495a07957b98368bebc8ea515ec81b6d4d/docs/runtime/LAST_EXECUTION_REPORT.md), 344 integrata. [Primo delta](https://github.com/mrhz1973/cursor-coordinate-converter/commit/2a0cdfaaf59802833cbc4b86a96da3df5e0e7733) con 11 file, 1 053 aggiunte e 10 rimozioni. [Controlli a confronto](../orchestrator/evidence/2026-12-14-gis-v2-recovery-network-344/CONTROL.md), cinque profili per piattaforma. Tre discordanti all’avvio e un quarto al cambio di rete. Richiesta del carattere in tutti i casi. Zero contatti con fornitori osservati oltre la protezione del laboratorio. Prova in memoria di 16 regioni di consenso con due marcatori di identità LAB. Undici casi aggiuntivi per sistema per conferma, revoca e preferenze. Primo avvio Mac incompleto per un modulo assente prima dell’apertura del browser. Corretto nella directory temporanea e completato.
2. [Secondo delta](https://github.com/mrhz1973/cursor-coordinate-converter/commit/df8be55fae90645e33916740fd79cce0a74a7e2b) con 13 file, 831 aggiunte e 31 rimozioni. [Esiti](../orchestrator/evidence/2026-12-14-gis-v2-recovery-network-344/REPORT.md) e [revisione interna](../orchestrator/evidence/2026-12-14-gis-v2-recovery-network-344/REVIEW.md). Prima prova su Windows incompleta in preparazione del GPS. Reimpostata la dimensione desktop a ogni riavvio. Dieci aperture su Edge senza attivazioni involontarie. Otto cicli completi con dati, più due primi accessi. [WebKit Mac](../orchestrator/evidence/2026-12-14-gis-v2-recovery-network-344/recovery-lab-webkit.json) 12/12 fuori schermo. Nessuna misura su apparato fisico.
3. I dati erano simulati. I file della 337 e della 344 sono invariati. [Controllo inverso e rifiuto di identità](../orchestrator/evidence/2026-12-14-gis-v2-recovery-network-344/lab-checks.json). Nessuna sostituzione nel pacchetto, nelle 58 prove, nel servizio o nella procedura operativa. La variante in memoria non è una destinazione ammessa per il ritorno. Il punto salvato su un profilo chiuso non viene cancellato da remoto. Registrazione web in pausa a pagina nascosta.
4. Restano attese la decisione sul diverso obiettivo di recupero, la revisione esterna e le prove sui dispositivi. La qualifica amministrativa, la migrazione della 337, la pubblicazione ordinaria, il backup, il recupero reale, la firma e i controlli operatore restano separati. Nessun avvio, aggiramento o delega di R2. Un solo indirizzo secondo la scelta dell’operatore. Nessuna Actions.
5. Prima dei push, controlli su main, ramo, HTML, percorsi, impronte e alberi privi di workflow. Gli archivi reali del cliente restano esclusi. Nell’ultimo autosync soltanto questo rapporto, inbox e [latest](../orchestrator/latest.md).

### Stato fresco da origin prima di F3

- origin/main HEAD `df8be55fae90645e33916740fd79cce0a74a7e2b`
- Windows e Mac allineati al commit tecnico su main. Stato breve e diff vuoti. Ultima chiusa 336, LIVE 337, candidata 344. Stato su GitHub e prove aggiornati.
- WAIT per la decisione sul ripristino e i vincoli della fase 2. Verifica esterna dopo il push del contenitore, pacchetto temporaneo legato al nuovo riferimento di main.

## C · Output Git al commit tecnico

Ordine di esecuzione `git log --oneline -5`, `git status --short`, `git rev-parse HEAD`, `git rev-parse origin/main`, `git branch --show-current`, `git show --stat --format='%H %s' HEAD`, `git ls-remote origin refs/heads/main`.

```text
df8be55 GIS: verify recovery data, offline consent and WebKit with a non-release laboratory document [skip ci]
2a0cdfa GIS: qualify recovery network behavior and isolate the consent change in memory [skip ci]
7cc9b04 GIS: synchronize 344 evidence, recovery outcome and release hold [skip ci]
e459eab GIS: pin only 344 after migrated 337 with verified GPS recovery and 58 evidence files [skip ci]
9955ce8 GIS: clarify both 344 trials used one disposable site [skip ci]
df8be55fae90645e33916740fd79cce0a74a7e2b
df8be55fae90645e33916740fd79cce0a74a7e2b
main
df8be55fae90645e33916740fd79cce0a74a7e2b GIS: verify recovery data, offline consent and WebKit with a non-release laboratory document [skip ci]

 docs/FRONTIER.md                                   |   6 +-
 docs/hosting/gis-runtime-artifact/v2/SINGLE.md     |   6 +
 .../gis-runtime-artifact/v2/browser_qa341.cjs      |   2 +-
 .../v2/recovery_network344.cjs                     |  77 +++++-
 .../gis-runtime-artifact/v2/rehearse341.cjs        |  26 +-
 .../gis-runtime-artifact/v2/webkit_writers341.py   |  31 ++-
 .../v2/webkit_writers341.swift                     |  27 ++-
 .../REPORT.md                                      |  42 ++++
 .../REVIEW.md                                      |   8 +
 .../lab-checks.json                                |  64 +++++
 .../recovery-lab-mac.json                          | 269 +++++++++++++++++++++
 .../recovery-lab-webkit.json                       |  35 +++
 .../recovery-lab-win.json                          | 269 +++++++++++++++++++++
 13 files changed, 831 insertions(+), 31 deletions(-)
df8be55fae90645e33916740fd79cce0a74a7e2b	refs/heads/main
```
