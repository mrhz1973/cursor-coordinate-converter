# LAST_EXECUTION_REPORT

## A · Stato al 14 dicembre 2026, ora di Amman

| Campo | Valore |
| --- | --- |
| BLOCK | GIS-GPS-ROLLBACK-A · DELICATO |
| GATE | BUILD344_MAIN_INTEGRATION_PASS_SCOPED · RELEASE_AUTHORITY_REPIN_344_PASS_SCOPED · RECOVERY_NETWORK_337_CONTROL_FINDING · RECOVERY_CONSENT_MEMORY_ONLY_PASS_SCOPED · FIELD_344_EDGE_IOS_SIM_PASS_SCOPED · IOS_PAUSE_TIMING_OPEN · REVIEW_GPT_SOSTITUTIVA_PASS_SCOPED · EXTERNAL_REVIEW_POST_HOC_PENDING · ROLLBACK_337_NETWORK_AND_DEVICE_HOLD · PHASE2_HOLD · LEGACY_RETIREMENT_EXECUTION_POLICY_BLOCKED |
| NEXT | Decisione sulla copia di emergenza. Pausa e riapertura da verificare su apparati reali. 337 preservata, 344 unica candidata ordinaria. Nessun rilascio o intervento amministrativo. R2 STOP. |
| LIVE | 337 fase 1 · 02b5a7b80305057300b66047eaa940a59127281e · SHA-256 40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960 · ultimo riscontro mobile positivo |
| RUNTIME_CANDIDATE_SHA | ba8d6ae2d8647e31d8f8a391e054ba630921cce1 |
| Build / ID / blob | 344 · GIS-GPS-ROLLBACK-A · a61e0d019d15b1db91a0f50e4e5981937e691a8d · candidate/gis-gps-rollback-344 · in main |
| Runtime main | 344 · merge ced45ee71b58bb18e53f60d1453e392821214bab · SHA-256 83322445e21d1862f2363458da85683c080705cc7bd5890d8026fa1b8144ab5a · 11576573 byte |
| Commit prove vincolate | 9955ce8b30618d13b24e8b33992219cb54cc0e40 · 58 prove esatte |
| Esito | Edge Windows e Mac 11/11 ciascuno, simulatori iPhone e iPad con due riavvii per dispositivo. Pausa verificata nei cicli conclusivi, due precedenti interruzioni da conservare. |
| Working tree | Windows e Mac puliti su main al commit tecnico prima di F3 |
| real_task_commit | ec6da636c0926933e4d30828f8c8d86018417f9c |
| REMOTE_HEAD_AT_EVIDENCE_TIME | ec6da636c0926933e4d30828f8c8d86018417f9c |
| previous_report_container | aed555ef2231d2d50e82108de7ee7d9d262762fa |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

## B · Riepilogo completo

**La 344 è l’unico prossimo aggiornamento di GIS.** La mappa si è riaperta sull’ultimo punto GPS salvato su Windows, Mac e sui simulatori di iPhone e iPad. La traccia e le parti di mappa già salvate sono rimaste disponibili.

**[Apri GIS sull’iPhone](https://ionos-n8n-new.tailc01234.ts.net/gis)** con Tailscale attivo. Sul VPS resta la 337. La riapertura sull’ultimo punto sarà disponibile dopo il rilascio della 344.

Nelle [prove della 344](https://github.com/mrhz1973/cursor-coordinate-converter/blob/ec6da636c0926933e4d30828f8c8d86018417f9c/docs/orchestrator/evidence/2026-12-14-gis-v2-ios-field-344/REPORT.md) Edge ha superato 11 controlli su 11 per computer. Nei due simulatori la registrazione web si è fermata al cambio di app. Due tentativi iniziali su iPhone simulato sono rimasti incompleti, uno per il confronto della bozza e uno per il tempo di attesa della pausa. Servono ancora verifiche su iPhone reale. La pagina web non registra in background.

**WAIT sul ripristino.** La 337 originale tenta una connessione automatica e può indicare “online” anche quando il filtro blocca la rete. Ti consiglio di conservarla intatta e preparare una copia corretta solo per le emergenze. Rimane un solo link.

**Mi autorizzi a preparare e verificare in locale questa copia di emergenza e ad adeguare i controlli di ripristino?** La scelta lascia invariati il VPS e le autorizzazioni di rilascio.

GitHub, Windows e Mac sono sincronizzati. Nessuna GitHub Actions. R2 resta ferma.

### Esecuzione e autosync

1. [Ingresso](https://github.com/mrhz1973/cursor-coordinate-converter/blob/aed555ef2231d2d50e82108de7ee7d9d262762fa/docs/runtime/LAST_EXECUTION_REPORT.md) riconciliato con origin/main. Nessuna WU attiva. [Delta di prova](https://github.com/mrhz1973/cursor-coordinate-converter/commit/ec6da636c0926933e4d30828f8c8d86018417f9c) di 13 file, 1 114 aggiunte e 13 rimozioni. [Rapporto](../orchestrator/evidence/2026-12-14-gis-v2-ios-field-344/REPORT.md) e [revisione sostitutiva](../orchestrator/evidence/2026-12-14-gis-v2-ios-field-344/REVIEW.md). L’HTML resta quello della 344 integrata. Nessuna modifica alle regole di pubblicazione o alle 58 ricevute vincolate.
2. [Windows](../orchestrator/evidence/2026-12-14-gis-v2-ios-field-344/edge-win.json) e [Mac](../orchestrator/evidence/2026-12-14-gis-v2-ios-field-344/edge-mac.json) su Edge 159 in profili temporanei. Tre caricamenti per sistema, passaggio di scheda durante REC, due posizioni tardive ignorate, controllo del centro e della copertura della mappa. Undici controlli per sistema. Nessun errore o rifiuto osservato.
3. [iPhone 16](../orchestrator/evidence/2026-12-14-gis-v2-ios-field-344/iphone-simulator.json) e [iPad Air M4](../orchestrator/evidence/2026-12-14-gis-v2-ios-field-344/ipad-simulator.json), simulatori 27.2 su Mac. Contenitore WebKit circoscritto alla prova, posizioni GPS simulate, nessun sensore reale. Un cambio app e due riaperture a processo nuovo per dispositivo. Bozza, waypoint e mappa parziale, completamento del solo tassello mancante e controllo offline delle immagini. Nessuna ripresa silenziosa. Eliminati i simulatori della prova, nessuna interazione con dispositivi personali.
4. [Limiti delle prove](../orchestrator/evidence/2026-12-14-gis-v2-ios-field-344/initial-attempts.json). Prima verifica incompleta nel confronto della bozza, reso indipendente dall’ordine delle chiavi. Seconda verifica incompleta nell’attesa della pausa. Preparazione successiva fermata prima del lancio per eccesso di file nel pacchetto di prova. Ripresa con i soli tre file necessari e stato del registratore osservato separatamente dai due campioni. I due esiti positivi conclusivi non spiegano il timeout. La qualifica su dispositivi reali è pendente.
5. [Rete della 337 al ripristino](../orchestrator/evidence/2026-12-14-gis-v2-recovery-network-344/REPORT.md) in attesa della scelta sulla copia di emergenza. Restano revisione esterna, qualifica amministrativa della fase 2, migrazione della 337, operazioni ordinarie senza privilegi, backup e ripristino sul VPS, firma indipendente e verifiche operatore. Un solo indirizzo secondo la scelta dell’operatore. Nessuna operazione sul VPS, nessun tentativo, aggiramento o delega di R2. Nessun uso di Actions.
6. Verificati identità, ramo, impronte del codice, 24 riferimenti locali nel delta, percorsi e assenza di workflow. L’ultimo aggiornamento comprende solo il presente rapporto, la [nota di passaggio](../orchestrator/inbox/2026-12-14_0311_gis-v2-ios-field-344.md) e [latest](../orchestrator/latest.md).

### Stato fresco da origin prima di F3

- origin/main HEAD `ec6da636c0926933e4d30828f8c8d86018417f9c`
- Windows e Mac allineati su main con stato breve vuoto. Ultima chiusa 336, LIVE 337, candidata 344. Nessuna distribuzione.
- WAIT per la decisione sul ripristino e i vincoli della fase 2. Verifica esterna del nuovo riferimento dopo il push del rapporto, con pacchetto temporaneo locale.

## C · Output Git al commit tecnico

Ordine di esecuzione `git log --oneline -5`, `git status --short`, `git rev-parse HEAD`, `git rev-parse origin/main`, `git branch --show-current`, `git show --stat --format='%H %s' HEAD`, `git ls-remote origin refs/heads/main`.

```text
ec6da63 GIS: verify 344 field behavior on temporary iOS simulators and desktop browsers [skip ci]
aed555e GIS: synchronize recovery consent evidence and the outstanding rollback decision [skip ci]
df8be55 GIS: verify recovery data, offline consent and WebKit with a non-release laboratory document [skip ci]
2a0cdfa GIS: qualify recovery network behavior and isolate the consent change in memory [skip ci]
7cc9b04 GIS: synchronize 344 evidence, recovery outcome and release hold [skip ci]
ec6da636c0926933e4d30828f8c8d86018417f9c
ec6da636c0926933e4d30828f8c8d86018417f9c
main
ec6da636c0926933e4d30828f8c8d86018417f9c GIS: verify 344 field behavior on temporary iOS simulators and desktop browsers [skip ci]

 docs/FRONTIER.md                                   |   6 +-
 .../gis-runtime-artifact/v2/browser_qa341.cjs      |  34 ++--
 .../gis-runtime-artifact/v2/ios_field344.cjs       | 143 +++++++++++++++
 .../gis-runtime-artifact/v2/ios_field344.py        | 193 +++++++++++++++++++++
 .../gis-runtime-artifact/v2/ios_field344.swift     | 109 ++++++++++++
 .../2026-12-14-gis-v2-ios-field-344/REPORT.md      |  37 ++++
 .../2026-12-14-gis-v2-ios-field-344/REVIEW.md      |  16 ++
 .../2026-12-14-gis-v2-ios-field-344/edge-mac.json  |  33 ++++
 .../2026-12-14-gis-v2-ios-field-344/edge-win.json  |  33 ++++
 .../initial-attempts.json                          | 114 ++++++++++++
 .../ipad-simulator.json                            | 183 +++++++++++++++++++
 .../iphone-simulator.json                          | 183 +++++++++++++++++++
 .../provenance.json                                |  43 +++++
 13 files changed, 1114 insertions(+), 13 deletions(-)
ec6da636c0926933e4d30828f8c8d86018417f9c	refs/heads/main
```
