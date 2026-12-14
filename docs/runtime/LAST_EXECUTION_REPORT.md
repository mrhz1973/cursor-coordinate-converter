# LAST_EXECUTION_REPORT

## A · Stato al 14 dicembre 2026, ora di Amman

| Campo | Valore |
| --- | --- |
| BLOCK | GIS-GPS-RECOVERY-A · DELICATO |
| GATE | BUILD345_MAIN_INTEGRATION_PASS_SCOPED · RELEASE_AUTHORITY_REPIN_345_PASS_SCOPED · RECOVERY_337E_LOCAL_PASS_SCOPED · REVIEW_GPT_SOSTITUTIVA_PASS_SCOPED · EXTERNAL_REVIEW_POST_HOC_PENDING · IOS_345_BUNDLED_SIM_PASS_SCOPED · PHYSICAL_DEVICE_QA_PENDING · ROLLBACK_337_NETWORK_AND_DEVICE_HOLD · PHASE2_HOLD · LEGACY_RETIREMENT_EXECUTION_POLICY_BLOCKED |
| NEXT | Verificare la 345 su dispositivo fisico solo con consenso specifico, separatamente dalla fase 2. Nessun rilascio o intervento amministrativo. R2 STOP. |
| LIVE | 337 fase 1 · 02b5a7b80305057300b66047eaa940a59127281e · SHA-256 40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960 · ultimo riscontro mobile positivo, nessun nuovo intervento sul VPS |
| RUNTIME_CANDIDATE_SHA | 1ed89672d82b1e6c1fa552da537775c89cc4349f |
| Build / ID / blob | 345 · GIS-GPS-RECOVERY-A · e46960b9cbf67061494da8f61af2447f26ad560d · candidate/gis-compact-recovery-345 · in main |
| Runtime main | 345 · merge 866c128345cae5becf736db41571ce7156ef1491 · SHA-256 96170c2bb917d9d2eec1028618760a971fe2fcbeb6a6193c3c5272b71783d6ee · 11576980 byte |
| Sola emergenza | 337E · GIS-EMERGENCY-337E · 3a2e866072057d498ca21e8138790c40ab681f44 · SHA-256 67a7f733c83b4641afba0f6d7b39e321df82b52e4c249ce209474f52d8ae9a6b · 11558891 byte · ramo recovery/gis-337e-offline separato, escluso come pubblicazione ordinaria |
| Commit prove vincolate | 749b14d3c4578e4ace9ef9c5da1c204ffbfad4c7 · 86 prove esatte |
| Esito | 345 caricata dai file privati nel simulatore senza server. Due cicli, tre avvii ciascuno. Recupero della bozza e persistenza della mappa verificati. Il rilevamento si ferma in secondo piano. |
| Working tree | Windows e Mac puliti su main al commit tecnico prima di F3 |
| real_task_commit | a4258ddbd5387fa1e44e4b79c27a7e3790215fad |
| REMOTE_HEAD_AT_EVIDENCE_TIME | a4258ddbd5387fa1e44e4b79c27a7e3790215fad |
| previous_report_container | 74d344524fbac7eaa8c2eb29a8647bc49f0fb689 |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

## B · Riepilogo completo

**Ho verificato la 345 su un iPhone simulato senza usare il VPS né creare un secondo link.** La prova apre una copia identica della 345 e usa dati fittizi.

- Dopo due riaperture, GIS ha ritrovato l’ultimo punto GPS, la traccia in pausa e la mappa salvata. Ha aggiunto solo la parte di mappa mancante.
- Ho interrotto il salvataggio di proposito. Annullando il recupero la bozza è rimasta intatta. Confermando, la traccia è tornata in pausa. Anche «Riprova» ha funzionato dopo un secondo errore.

**Il GPS web si ferma quando cambi app.** Il comportamento a schermo bloccato resta da verificare sull’iPhone reale. Non ho installato nulla sul telefono.

**WAIT.** Mi serve solo la conferma già richiesta per usare il tuo iPhone nella prova temporanea. Ripartirò dal cambio app e dal blocco schermo. Il passaggio amministrativo sul VPS resta sospeso e R2 rimane ferma.

Puoi continuare a [usare GIS con Tailscale](https://ionos-n8n-new.tailc01234.ts.net/gis). Sul VPS resta la 337 originale. La 345 è ancora l’unico prossimo aggiornamento. Ho sincronizzato [le prove](https://github.com/mrhz1973/cursor-coordinate-converter/blob/a4258ddbd5387fa1e44e4b79c27a7e3790215fad/docs/orchestrator/evidence/2026-12-14-gis-v2-ios-offline-345/REPORT.md) su GitHub, Windows e Mac senza usare GitHub Actions.

### Esecuzione e autosync

1. [Ingresso](https://github.com/mrhz1973/cursor-coordinate-converter/blob/74d344524fbac7eaa8c2eb29a8647bc49f0fb689/docs/runtime/LAST_EXECUTION_REPORT.md) confermato con origin/main e i due checkout. AI-BOOT invariato e nessuna WU attiva. La [345 integrata](../orchestrator/evidence/2026-12-14-gis-v2-pin-345/REPORT.md) rimane la sola candidata ordinaria. Nessuna modifica alla 337, al runtime, alla ricetta di emergenza, alle 86 prove vincolate, al criterio di firma o al piano di installazione.
2. [Delta tecnico](https://github.com/mrhz1973/cursor-coordinate-converter/commit/a4258ddbd5387fa1e44e4b79c27a7e3790215fad) di otto file, 711 aggiunte e tre rimozioni. Nuovo [contenitore Swift](../hosting/gis-runtime-artifact/v2/ios_offline345.swift) e [pilota per il simulatore](../hosting/gis-runtime-artifact/v2/ios_offline345.py). Dimensione e SHA-256 dell’HTML controllati prima di aprirlo dai file dell’app. Nessun server di prova o ulteriore origine pubblicata. I risultati non dimostrano un’apertura in Safari o su un telefono fisico.
3. [Salvataggio normale](../orchestrator/evidence/2026-12-14-gis-v2-ios-offline-345/field.json) e [errore forzato](../orchestrator/evidence/2026-12-14-gis-v2-ios-offline-345/recovery.json). Due simulatori iPhone 16 temporanei distinti, WebKit iOS 27.2, due riaperture a processo nuovo per ciclo. Controllati arresto del sensore simulato, persistenza di due punti, centro, waypoint, immagini e recupero. Il primo errore lascia temporaneamente la bozza in stato di registrazione pur avendo fermato il rilevamento. Il recupero confermato la porta in pausa. Nessuna spiegazione presunta per il precedente timeout della 344.
4. [Impronte](../orchestrator/evidence/2026-12-14-gis-v2-ios-offline-345/inputs.json) delle dipendenze e dei nuovi sorgenti confrontate tra Mac e Windows. Il controllo delle sequenze iniettate ha riscontrato un singolo LF finale rimosso dal lettore preesistente. Verificati i byte esatti dopo tale passaggio e la sintassi. Controllo di compilazione anche con SDK iPhone fisico. Eseguibile creato solo per il simulatore. Entrambi i simulatori temporanei e le cartelle della prova rimossi. [Rapporto](../orchestrator/evidence/2026-12-14-gis-v2-ios-offline-345/REPORT.md) e [revisione](../orchestrator/evidence/2026-12-14-gis-v2-ios-offline-345/REVIEW.md).
5. Resta da acquisire il consenso richiesto per provare il dispositivo fisico. Nessuna interazione con il telefono, identità di firma o profili di sviluppo in questo passaggio. Distinguere il cambio app dal blocco schermo. Una prova con posizioni sintetiche non dimostra la continuità di rilevamento in background. Mancano revisione esterna, verifiche hardware e operatore e qualifica operativa della fase 2. Non è emerso un nuovo ambiente Linux locale pronto per la qualifica. Nessun intervento sul VPS o tentativo su R2.
6. Controllati 15 collegamenti nel delta, stato dei due checkout, riferimenti e assenza di workflow. L’ultimo aggiornamento include solo il rapporto, [la nota](../orchestrator/inbox/2026-12-14_0425_gis-v2-ios-offline-345.md) e [latest](../orchestrator/latest.md). Nessuna GitHub Action.

### Stato fresco da origin prima di F3

- origin/main HEAD `a4258ddbd5387fa1e44e4b79c27a7e3790215fad`
- Windows e Mac puliti su main. Ultima chiusa 336, LIVE 337, 345 unica candidata, 337E solo di emergenza.
- WAIT per il consenso fisico già richiesto e i vincoli della fase 2. Restano necessari la migrazione verificata della 337, la pubblicazione senza privilegi, backup e ripristino sul VPS e la firma indipendente. R2 in STOP senza nuovi tentativi, aggiramento o delega. Verifica esterna del riferimento dopo il push del rapporto.

## C · Output Git al commit tecnico

Ordine di esecuzione `git log --oneline -5`, `git status --short`, `git rev-parse HEAD`, `git rev-parse origin/main`, `git branch --show-current`, `git show --stat --format='%H %s' HEAD`, `git ls-remote origin refs/heads/main`.

```text
a4258dd GIS: exercise exact 345 on iOS Simulator without a server or an external address [skip ci]
74d3445 GIS: synchronize 345 release checks, recovery and physical device verification status [skip ci]
d055206 GIS: require exact 345 after migration and bind offline 337E to recovery only [skip ci]
749b14d GIS: verify merged 345 packet, offline recovery and slow delivery locally [skip ci]
866c128 GIS: integrate only verified 345 with compact journal recovery [skip ci]
a4258ddbd5387fa1e44e4b79c27a7e3790215fad
a4258ddbd5387fa1e44e4b79c27a7e3790215fad
main
a4258ddbd5387fa1e44e4b79c27a7e3790215fad GIS: exercise exact 345 on iOS Simulator without a server or an external address [skip ci]

 docs/FRONTIER.md                                   |   6 +-
 .../gis-runtime-artifact/v2/ios_offline345.py      | 182 ++++++++++++++++
 .../gis-runtime-artifact/v2/ios_offline345.swift   | 240 +++++++++++++++++++++
 .../2026-12-14-gis-v2-ios-offline-345/REPORT.md    |  30 +++
 .../2026-12-14-gis-v2-ios-offline-345/REVIEW.md    |  20 ++
 .../2026-12-14-gis-v2-ios-offline-345/field.json   |  84 ++++++++
 .../2026-12-14-gis-v2-ios-offline-345/inputs.json  |  54 +++++
 .../recovery.json                                  |  98 +++++++++
 8 files changed, 711 insertions(+), 3 deletions(-)
a4258ddbd5387fa1e44e4b79c27a7e3790215fad	refs/heads/main
```
