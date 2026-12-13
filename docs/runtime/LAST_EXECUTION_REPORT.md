# LAST_EXECUTION_REPORT

## A · Stato al 14 dicembre 2026, ora di Amman

| Campo | Valore |
| --- | --- |
| BLOCK | GIS-GPS-ROLLBACK-A · DELICATO |
| GATE | BUILD344_GPS_ROLLBACK_PASS_SCOPED · BUILD344_MAIN_INTEGRATION_PASS_SCOPED · RELEASE_AUTHORITY_REPIN_344_PASS_SCOPED · ROLLBACK_337_NETWORK_AND_DEVICE_HOLD · REVIEW_GPT_SOSTITUTIVA_PASS_SCOPED · EXTERNAL_REVIEW_POST_HOC_PENDING · PHASE2_HOLD · LEGACY_RETIREMENT_EXECUTION_POLICY_BLOCKED |
| NEXT | 344 unica prossima versione. Rete e consenso della 337 al ripristino, dispositivi, qualifica amministrativa, migrazione e firma ancora aperti. R2 STOP. |
| LIVE | 337 fase 1 · 02b5a7b80305057300b66047eaa940a59127281e · SHA-256 40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960 · ultimo riscontro mobile positivo |
| RUNTIME_CANDIDATE_SHA | ba8d6ae2d8647e31d8f8a391e054ba630921cce1 |
| Build / ID / blob | 344 · GIS-GPS-ROLLBACK-A · a61e0d019d15b1db91a0f50e4e5981937e691a8d · candidate/gis-gps-rollback-344 · in main |
| Runtime main | 344 · merge ced45ee71b58bb18e53f60d1453e392821214bab · SHA-256 83322445e21d1862f2363458da85683c080705cc7bd5890d8026fa1b8144ab5a · 11576573 byte |
| Commit prove vincolate | 9955ce8b30618d13b24e8b33992219cb54cc0e40 · 58 prove esatte |
| Esito | 344 verificata e integrata in sostituzione della 343. Regola aggiornata e collaudata in locale. 337 LIVE preservata. Nessuna autorizzazione di installazione o pubblicazione. |
| Working tree | Windows e Mac puliti su main al commit tecnico prima di F3 |
| real_task_commit | e459eabe8ee71fbcdbaf47b9062c20c2712b0b26 |
| REMOTE_HEAD_AT_EVIDENCE_TIME | e459eabe8ee71fbcdbaf47b9062c20c2712b0b26 |
| previous_report_container | c3c2ccda268862946906acfcd1b89170cb644a76 |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

## B · Riepilogo completo

**La 344 ha sostituito la 343 come unico prossimo aggiornamento di GIS.** L’ho integrata su GitHub e ho aggiornato i [controlli di pubblicazione](https://github.com/mrhz1973/cursor-coordinate-converter/blob/e459eabe8ee71fbcdbaf47b9062c20c2712b0b26/docs/orchestrator/evidence/2026-12-14-gis-v2-pin-344/REPORT.md). Tutte e otto le prove locali sono passate. La 343 viene rifiutata.

**[Apri GIS sull’iPhone](https://ionos-n8n-new.tailc01234.ts.net/gis)** con Tailscale attivo. Sul VPS è ancora in uso la **337**. La riapertura sull’ultimo punto GPS sarà disponibile dopo il rilascio della 344.

Nelle [prove su Windows e Mac](https://github.com/mrhz1973/cursor-coordinate-converter/blob/e459eabe8ee71fbcdbaf47b9062c20c2712b0b26/docs/orchestrator/evidence/2026-12-14-gis-gps-rollback-344/REPORT.md), la 344 ha riaperto la mappa sull’ultimo punto senza riattivare il GPS. Tornando alla 337, il primo salvataggio riuscito sul dispositivo ha dimenticato solo quel punto. Waypoint, tracce e mappe offline di prova sono rimasti disponibili. Se il telefono non riapre la 337, il punto resta memorizzato.

**WAIT per il rilascio.** La 337 tenta ancora connessioni automatiche al ripristino. Le ho intercettate nelle prove. Restano da verificare il recupero senza quelle connessioni, il funzionamento su iPhone e, sul VPS, la migrazione, il backup e il ripristino reali. Servono anche la revisione esterna e la firma indipendente. R2 resta ferma. Non ho usato GitHub Actions.

Per ora puoi continuare a usare GIS senza intervenire sul VPS. Se cambia la disponibilità dell’accesso amministrativo per GIS, segnalamelo senza inviare password. Riprenderò dalla verifica del ripristino prima di qualsiasi pubblicazione.

### Esecuzione e autosync

1. [Ingresso](https://github.com/mrhz1973/cursor-coordinate-converter/blob/c3c2ccda268862946906acfcd1b89170cb644a76/docs/runtime/LAST_EXECUTION_REPORT.md) e scelta esplicita della 344 corretta al posto della 343. Il [commit sorgente](https://github.com/mrhz1973/cursor-coordinate-converter/commit/ba8d6ae2d8647e31d8f8a391e054ba630921cce1) modifica soltanto l’HTML a partire dalla 343. È stato preservato il file precedente. Il primo comando locale aggregato è stato rifiutato prima dell’esecuzione. Provenienza, controlli e sincronizzazione sono stati completati separatamente. Nessuna operazione R2.
2. [QA prima dell’integrazione](https://github.com/mrhz1973/cursor-coordinate-converter/commit/cb139fd92deb8f3c5c72c0ca457e250b27d44c15) con 21 file, 657 righe aggiunte e 54 rimosse. [Prove](../orchestrator/evidence/2026-12-14-gis-gps-rollback-344/REPORT.md) e [revisione](../orchestrator/evidence/2026-12-14-gis-gps-rollback-344/REVIEW.md). Edge sui due computer, 16 verifiche di riapertura e 11 di consenso per sistema, 17 controlli sul ritorno con esito positivo per dati e punto e rilievo di rete sulla 337. WebKit Mac fuori schermo 9/9, HTTPS locale verificato. Posizioni e archivi sintetici.
3. [Merge](https://github.com/mrhz1973/cursor-coordinate-converter/commit/ced45ee71b58bb18e53f60d1453e392821214bab) del solo HTML, 53 righe aggiunte e 25 rimosse. Riscontro sul file GitHub esatto. [Ricevute](https://github.com/mrhz1973/cursor-coordinate-converter/commit/e1b1ee801843b4ce9a94ca3d92bbf6fe90a9eb41) con 6 file, 198 aggiunte e 7 rimozioni, [precisazione](https://github.com/mrhz1973/cursor-coordinate-converter/commit/9955ce8b30618d13b24e8b33992219cb54cc0e40) di una riga sull’unico sito temporaneo. [Prova con il selettore storico](../orchestrator/evidence/2026-12-14-gis-v2-main-344/REPORT.md) e lettura rallentata completa.
4. [Regola e inventario](https://github.com/mrhz1973/cursor-coordinate-converter/commit/e459eabe8ee71fbcdbaf47b9062c20c2712b0b26) con 18 file, 624 aggiunte e 62 rimozioni. [Esiti](../orchestrator/evidence/2026-12-14-gis-v2-pin-344/REPORT.md) e [revisione](../orchestrator/evidence/2026-12-14-gis-v2-pin-344/REVIEW.md). Verificati i 25 elementi dell’inventario, respinte 15 configurazioni, 116 prove mancanti o cambiate, 15 ricevute alterate e otto reinterpretazioni degli esiti di recupero. Prima autorizzazione simulata in memoria, operazioni reali escluse. Nessun dato del cliente o materiale di firma usato nel laboratorio.
5. Dopo il cambio, controllo sul Mac sincronizzato. Il preparatore vincola la nuova main e la 344. La 343 è respinta. Recupero della 337 con errore TLS, prova positiva successiva della 344 sullo stesso sito temporaneo, sei file, backup integro, nessun journal aperto. Ricevuta nella memoria dell’orchestratore. Nessuna modifica al VPS. R2 resta in STOP, senza tentativi, aggiramenti o deleghe.
6. Solo report, inbox e [latest](../orchestrator/latest.md) nell’ultimo autosync. Verifica dei percorsi autorizzati, albero HTML immutato, nessun workflow prima dei push. Non estendere le prove a un secondo sito o a una registrazione GPS web in background. Una sola scheda GIS per profilo. Le vecchie schede aperte richiedono ancora cautela.

### Stato fresco da origin prima di F3

- origin/main HEAD `e459eabe8ee71fbcdbaf47b9062c20c2712b0b26`
- Windows e Mac allineati su main con stato breve e diff vuoti. Ultima chiusa 336, LIVE 337, candidata unica 344. Nessuna firma, installazione o pubblicazione.
- WAIT per i vincoli di rete e di qualifica effettiva. Riprendere solo le operazioni consentite al cambiamento degli input. Verificare esternamente il commit contenitore e rigenerare il pacchetto di prova legato alla nuova main.

## C · Output Git al commit tecnico

Ordine di esecuzione `git log --oneline -5`, `git status --short`, `git rev-parse HEAD`, `git rev-parse origin/main`, `git branch --show-current`, `git show --stat --format='%H %s' HEAD`, `git ls-remote origin refs/heads/main`.

```text
e459eab GIS: pin only 344 after migrated 337 with verified GPS recovery and 58 evidence files [skip ci]
9955ce8 GIS: clarify both 344 trials used one disposable site [skip ci]
e1b1ee8 GIS: verify 344 integration, recovery and transfer locally [skip ci]
ced45ee GIS: integrate exact Build344 with rollback-safe GPS start point [skip ci]
cb139fd GIS: verify 344 as the only next candidate and record consent, data recovery and TLS [skip ci]
e459eabe8ee71fbcdbaf47b9062c20c2712b0b26
e459eabe8ee71fbcdbaf47b9062c20c2712b0b26
main
e459eabe8ee71fbcdbaf47b9062c20c2712b0b26 GIS: pin only 344 after migrated 337 with verified GPS recovery and 58 evidence files [skip ci]

 docs/FRONTIER.md                                   |  10 +-
 .../production-candidate/MANIFEST.json             |  21 +-
 .../production-candidate/PHASE2-TRANSITION.md      |   2 +-
 .../production-candidate/PROCEDURE.md              |  12 +-
 .../production-candidate/SHA256.json               |  14 +-
 .../gis-runtime-artifact/release_authority.py      |   6 +-
 .../test_build344_first_release.py                 | 181 ++++++++++++++++
 .../gis-runtime-artifact/test_phase2_transition.py |   8 +-
 .../test_production_candidate.py                   |   2 +-
 .../gis-runtime-artifact/test_release_authority.py |   6 +-
 docs/hosting/gis-runtime-artifact/v2/LAYOUT.json   |  24 +--
 docs/hosting/gis-runtime-artifact/v2/SINGLE.md     |  22 +-
 .../gis-runtime-artifact/v2/check_layout.py        |   7 +-
 .../verify_build343_evidence.py                    |  10 +-
 .../verify_build344_evidence.py                    | 232 +++++++++++++++++++++
 .../evidence/2026-12-14-gis-v2-pin-344/QA-MAC.json |  90 ++++++++
 .../evidence/2026-12-14-gis-v2-pin-344/REPORT.md   |  31 +++
 .../evidence/2026-12-14-gis-v2-pin-344/REVIEW.md   |   8 +
 18 files changed, 624 insertions(+), 62 deletions(-)
e459eabe8ee71fbcdbaf47b9062c20c2712b0b26	refs/heads/main
```
