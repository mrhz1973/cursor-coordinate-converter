# GIS · Riapertura sull’ultimo punto GPS

14 dicembre 2026, Amman · GIS-LAST-GPS-A · Build343 · DELICATO · CANDIDATE_QA_PASS_SCOPED

## Risultato per chi usa la mappa

L’operatore conferma che l’app attuale si apre sul telefono e chiede di ritrovare l’ultimo punto GPS ad ogni apertura. Il riscontro riguarda la 337. La modifica è stata sviluppata sulla 342, verificata su Windows e Mac e mantenuta separata dalla pubblicazione. Nessuna modifica al VPS o all’indirizzo.

In questa candidata, alla prima posizione ricevuta da **La mia posizione**, dal convertitore, da un punto itinerario confermato via GPS o da una registrazione avviata esplicitamente, il browser ricorda un punto. Ogni nuovo rilevamento valido più recente lo sostituisce. Con la registrazione attiva si applica il limite di precisione scelto anche fra due campioni del tracciato.

A ogni nuova apertura o ricarica la mappa si centra su quel punto con lo zoom già salvato. Il segnaposto ordinario è un riferimento passato. GPS, sensori, indicatore di precisione, inseguimento e registrazione restano inattivi. Il trascinamento e i punti manuali non spostano il riferimento salvato. Un collegamento a coordinate specifiche ha priorità per quell’apertura. Tornare alla pagina già aperta dopo un cambio di app lascia la vista in corso. Senza punto valido rimane La Spezia.

**Impostazioni → Riapri sull’ultimo punto GPS** è attivo per impostazione predefinita quando la memoria della cronologia è abilitata. Disattivarlo elimina il punto e mantiene la scelta nel browser. Riattivarlo richiede una nuova posizione. Pulire la cronologia, disabilitare la sua memoria o completare il reset locale fa dimenticare il punto. La scelta è locale al profilo e all’origine. Un altro telefono, un browser diverso o un sito senza dati locali ripartono senza il punto. La cronologia del convertitore e il diario REC conservano le loro regole autonome. Le tessere offline visibili dipendono dalla copertura già scaricata.

## TASK DELTA e identità

- Obiettivo e perimetro limitati all’ultimo punto, al comando per dimenticarlo e al ripristino della vista iniziale. Nessuna acquisizione automatica, nessuna cronologia GPS aggiuntiva, nessuna nuova rete o sincronizzazione, nessuna variazione di campionamento o di autorizzazioni.
- [Sorgente completa su GitHub](https://github.com/mrhz1973/cursor-coordinate-converter/commit/42002ad5b2779d4d4b58e612a2033bd4336141d8) · ramo `candidate/gis-last-gps-343` · commit `42002ad5b2779d4d4b58e612a2033bd4336141d8` · genitore unico `a9e0319e664c1283b2a6cf94ef46d75d070f19ce`.
- Solo `coordinate_converter Claude.html`. Blob `f607854efd37748f09f7d8ff4c3150ae08d6342b` · 11.575.068 byte · SHA-256 `320215580a64b9d91b768331a9243ee83b2e7785c9bbcce5b403e8c36f2867a2`. Stesso risultato su Windows e Mac. Riletti gli identificatori dal connettore GitHub al commit esatto.
- [Provenienza e verifiche](provenance.json) · [Review per categoria](REVIEW.md) · [Tentativi](attempts.json). Il confronto delle 19 modifiche mirate e l’inversione in memoria restituiscono esattamente la 342. Nessun ripristino eseguito sul server.
- Criteri di arresto applicati in caso di differenze di identità, deriva dei file, scritture concorrenti, richieste implicite, perdita di dati o errori del browser. Nessuna GitHub Actions. Un solo sito privato.

## Prove in ambienti isolati

| Prova | Esito | Copertura |
| --- | --- | --- |
| [Edge Windows](edge-win.json) | 16/16 | Profilo temporaneo, avvio mobile 390 × 844, riavvio del browser, riapertura desktop 1360 × 720. |
| [Edge macOS](edge-mac.json) | 16/16 | Stessi controlli. Su ciascun sistema 19 documenti, 0 errori, 0 richieste rifiutate e 0 risposte esterne simulate. Profilo finale rimosso. |
| [WebKit macOS](webkit-mac.json) | 5/5 | WKWebView fuori schermo, profilo effimero, due ricariche effettive. Punto valido all’equatore, pan, waypoint, disattivazione e ritorno al centro predefinito. |
| [HTTPS locale su Mac](tls-mac.json) | PASS circoscritto | HTML e cinque risorse identiche verificati con GET e HEAD. Controlli negativi del laboratorio superati. Preparatore ordinario e lettori precedenti respingono la candidata isolata. Laboratorio rimosso. |

I sensori e tutti i dati delle prove sono sintetici. I controlli Edge includono permessi negati, coordinate e date anomale, link diretto, storage corrotto o non scrivibile, concorrenza tra schede, registrazione in pausa, limite di precisione, geometrie dopo riesportazione e reimportazione e identità di due PNG offline. L’avvio ripristina il centro anche con vecchia preferenza online e OPSEC rigoroso senza inviare richieste esterne.

## Riproduzione locale

Su un checkout pulito con gli oggetti Git delle versioni richieste già disponibili, dalla radice. Il controllo HTTPS di isolamento richiede un main ancora sulla 342, il ramo remoto della 343 e un Mac con account ordinario.

```text
node docs/hosting/gis-runtime-artifact/v2/browser_qa341.cjs --gps-start-343
python3 -E -s -S -B docs/hosting/gis-runtime-artifact/v2/webkit_writers341.py --gps-start-343
python3 -E -s -S -B docs/hosting/gis-runtime-artifact/v2/test_gps_start343.py
```

## Limiti

Prova fisica iOS o Android, GPS reale e QA operatore sulla 343 da svolgere dopo il rilascio. Rimane il limite web della sospensione REC a pagina nascosta. Il punto locale non sostituisce l’archivio delle tracce. Un profilo che perde i dati perde anche il punto. Le versioni precedenti ignorano la nuova chiave e il loro reset non la conosce. Per dimenticarla prima di un ritorno di versione, disattivare la funzione nella 343.

Al momento delle prove restano la [337 LIVE](../2026-12-13-gis-delivery-live/REPORT.md), la [342 integrata](../2026-12-13-gis-v2-main-342/REPORT.md) e la [regola di prima pubblicazione della 342](../2026-12-13-gis-v2-pin-342/REPORT.md). Integrazione, aggiornamento della regola, migrazione verificata, firma, rilascio e riscontro operatore restano passaggi distinti. Fase 2 sospesa. LEGACY_RETIREMENT_EXECUTION_POLICY_BLOCKED, R2 ferma senza nuovo tentativo o delega.
