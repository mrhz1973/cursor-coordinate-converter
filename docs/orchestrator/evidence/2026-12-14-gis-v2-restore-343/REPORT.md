# GIS V2 · ripristino fra 337 e 343 sullo stesso dispositivo

14 dicembre 2026, Amman · [Stato iniziale](https://github.com/mrhz1973/cursor-coordinate-converter/tree/ad1dc261133e14af970ce57710a69efd4c178dcc) · [Un indirizzo](../../../hosting/gis-runtime-artifact/v2/SINGLE.md) · [Regola di prima pubblicazione](../2026-12-14-gis-v2-pin-343/REPORT.md) · [Revisione](REVIEW.md)

**HOLD sul ripristino e sul rilascio.** Il VPS continua a servire la 337 originale. La sola 343 integrata ha sorgente `42002ad5b2779d4d4b58e612a2033bd4336141d8` e SHA-256 `320215580a64b9d91b768331a9243ee83b2e7785c9bbcce5b403e8c36f2867a2`. HTML, risorse, prove firmabili, permessi e regola di firma invariati. Nessuna azione amministrativa o modifica al VPS.

## Dati nel browser

Prova su Edge con un profilo temporaneo per esecuzione, un solo URL HTTPS simulato, sensori simulati e risposte intercettate. La prova ripete chiusura del browser, riapertura e ripristino sullo stesso profilo. Le versioni esatte si alternano nello stesso percorso. Nessuna sessione personale, geolocalizzazione reale o cancellazione su un dispositivo operativo.

| Verifica | Esito |
| --- | --- |
| Passaggio 337 → 343 → 337 → 343 | [Windows](restore-win.json) e [Mac](restore-mac.json), 10 documenti per prova. Conservati due waypoint creati in momenti diversi, geometrie di traccia e poligono, preferenze, due PNG della stessa area offline e bozza REC in pausa con due campioni. Nessuna ripartenza del GPS. |
| Ripristino nelle versioni esatte | La 337 ignora la voce GPS separata. Cancella cronologia e azzeramento completo in 337 lasciano entrambi il punto. La 343 lo ripresenta. La cancellazione nella 343 lo rimuove. Il caso riguarda profili transitati per la 343. |
| Preparazione manuale di una prova programmata | Disattivare la memoria GPS nella 343 elimina il punto e conserva la scelta disattivata e gli oggetti GIS dopo il ritorno. Non copre l’emergenza in cui il client non può eseguire la 343. |
| Consenso 343 | [Windows](consent-win.json) e [Mac](consent-mac.json), 11 casi su ciascun sistema, 7 documenti per prova su due origini HTTP locali temporanee. Avvio offline anche con preferenza online salvata, rifiuto, gesto simulato senza consenso, conferma esplicita, revoca e OPSEC strict. Nessun trasferimento ai fornitori reali. |
| Rete della 337 | Avvio con tentativi per font, meteo e cartografia intercettati localmente. [Limite già noto](../2026-12-12-gis-v2-single/FALLBACK.md). Non attestare assenza di richieste dopo un ritorno alla 337. |

### Esperimento isolato sulla cancellazione

[Windows](experiment-win.json) e [Mac](experiment-mac.json) hanno ricevuto una risposta sperimentale generata in memoria e contrassegnata come tale. L’HTML di ingresso viene verificato prima della sostituzione nel solo profilo virtuale. Il punto finisce nel documento salvato che la 337 sa riscrivere. La preferenza di disattivazione resta separata. Al riavvio ordinario il punto resta disponibile, è escluso dall’esportazione di sessione e dopo entrambe le cancellazioni non riappare. **La 337 lo scarta già all’apertura**, anche senza una cancellazione, poiché riscrive il documento senza il nuovo campo. Resta la criticità delle richieste esterne della 337.

Questo esperimento non è una candidata. Il campo aggiuntivo richiede una riscrittura dell’archivio per ogni posizione accettata. Prima di adottarlo occorre qualificare tempi, errore per quota esaurita, scritture interrotte, preferenza di esclusione, importazioni, sessioni concorrenti e passaggio su dispositivi fisici. Nessun nuovo numero di build né rilascio.

## Distribuzione della pagina

[Rilievi in sola lettura](live-read.json). Il nome e il certificato HTTPS del percorso privato /gis sono stati verificati da Windows e Mac. Entrambi hanno ricevuto tutti gli 11 557 899 byte della 337 con impronta esatta in 1,812 s e 7,264 s rispettivamente. Sono singole misure di download. Non misurano il tempo di comparsa della mappa o l’iPhone.

Nel collegamento HTTP interno diretto, il PC ha ricevuto un 200 seguito da interruzione dopo 15,299 s, con 5 582 339 byte mancanti. Cinque risorse integre. Il Mac ha ricevuto tutti e sei i file. Un altro trasferimento incompleto è registrato senza attribuzione del percorso. Nessuna prova che l’interruzione riguardi il link HTTPS attuale. Il modulo statico installato corrisponde alla copia congelata della fase 1. Le due implementazioni precedenti usano una sola scrittura con limite di 15 s.

[Confronto sul Mac](direct.json) a 512 KiB/s con contenuti Git esatti, stessa finestra di invio e servizio locale non privilegiato. Il controllo usa il precedente modulo della fase 2. La correzione per la sola infrastruttura candidata invia blocchi di 32 KiB, preserva Content-Length, limite per scrittura, capacità e scadenza assoluta di 45 s.

| Risposta diretta in laboratorio | Durata | Risultato |
| --- | --- | --- |
| Controllo prima della modifica con 337 | 15,647 s | Interruzione dopo 8 202 300 byte malgrado HTTP 200 |
| Invio a blocchi con 337 | 22,047 s | 11 557 899 byte, SHA-256 identico |
| Invio a blocchi con 343 | 22,080 s | 11 575 068 byte, SHA-256 identico |
| 343 senza limitazione introdotta dal test | 0,026 s | Integra |
| 343 con scadenza ridotta a 2 s | 2,661 s inclusa lettura del buffer | Interruzione prevista, slot liberato |

Cinque controlli del servizio e della transizione superati, compreso il passaggio atomico e il ritorno locale. Inventario di 24 file, sei percorsi, 12 GET e HEAD, nove percorsi negati, POST negato e nota legale conservata. Riconciliata in LAYOUT la voce futura rimasta alla 339 con la 343 di MANIFEST. La proposta separata è marcata storica, ritirata e inibita. Tredici configurazioni incompatibili respinte. Nessun cambiamento al servizio attivo, all’installatore della fase 1 o alla configurazione del proxy.

## Riproduzione e limiti

[Provenienza e tentativi](provenance.json). Dalla radice del repository, con i blob Git locali e profili nuovi creati dai programmi. Entrambe le prove di ritorno escono con codice 2 perché rilevano limiti reali. Un codice 1 segnala invece una prova incompleta.

```sh
node docs/hosting/gis-runtime-artifact/v2/browser_qa341.cjs --restore-343
node docs/hosting/gis-runtime-artifact/v2/browser_qa341.cjs --erasure-lab-343
node docs/hosting/gis-runtime-artifact/v2/browser_consent.cjs 42002ad5b2779d4d4b58e612a2033bd4336141d8
cd docs/hosting/gis-runtime-artifact
python3 -E -s -S -B v2/check_layout.py
python3 -E -s -S -B -m unittest -v test_production_candidate.StaticServiceTests test_phase2_transition
python3 -E -s -S -B v2/slow_response343.py
```

Identità GIS ordinaria sul VPS. Tre nomi proposti liberi, nessun altro membro visibile del gruppo primario e dieci percorsi previsti assenti. Il controllo non fornisce privilegi né dimostra le proprietà di oggetti ancora da creare. R2 in STOP per LEGACY_RETIREMENT_EXECUTION_POLICY_BLOCKED, senza tentativo, aggiramento o delega. Mancano verifica Linux effettiva, migrazione, pubblicazione ordinaria, backup e ripristino sul VPS, review completa, firma indipendente e verifica dell’operatore sugli apparati. Nessuna Actions. La 337 resta LIVE.
