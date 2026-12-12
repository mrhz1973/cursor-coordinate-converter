# GIS web · Misure di apertura dal VPS

13 dicembre 2026, ora di Amman · [Campioni completi](startup.json) · [Regola 342](REPORT.md)

## Risultato per chi usa l’app

L’indirizzo HTTPS privato esistente con percorso /gis serve la 337. L’accesso richiede Tailscale sul dispositivo autorizzato. Dal Mac e da Windows il contenuto completo coincide byte per byte con l’impronta prevista. Durante la verifica due trasferimenti si sono interrotti. Il sito può quindi impiegare diversi secondi o rimanere incompleto. Per un uso frequente tornare alla stessa scheda aperta. Evitare di aggiornarla durante una registrazione, una scrittura o quando dati visibili e dati salvati potrebbero differire.

## Trasferimento reale in sola lettura

Richieste HTTPS senza cookie, senza seguire reindirizzamenti o eseguire il JavaScript della pagina. Nessun accesso SSH o cambiamento al VPS. La prima prova Python sul Mac ha rifiutato la catena TLS nel proprio archivio di fiducia. Le misure successive hanno usato il client nativo con verifica TLS attiva.

| Client e campione | Riscontro |
| --- | --- |
| Windows, risposta senza compressione | Primo GET 200 incompleto con 5.444.412 byte. Secondo 200 con TLS 1.3, lunghezza dichiarata e ricevuta 11.557.899 byte, SHA-256 esatto. |
| Mac, client nativo | Primo trasferimento 200 interrotto dopo 1.889.565 byte in rete. Il client segnala trasferimento incompleto. |
| Mac, HTTP/1.1 compresso | 200 con verifica TLS riuscita, 2.830.647 byte trasferiti in 7,306 s. Decodifica esatta. |
| Mac, HTTP/1.1 con tempi e intestazioni | 200 con verifica TLS riuscita, 2.830.715 byte trasferiti in 4,582 s. Primo byte a 1,604 s dalla partenza. Circa 2,978 s per ricevere il resto. Decodifica esatta. |

Sono due download riusciti sul Mac in momenti diversi. Il codice HTTP da solo non garantisce la ricezione dell’intero file. La causa delle interruzioni non è isolata. Nessuna inferenza causale sulla versione HTTP, sull’operatore di rete o sul VPS. L’impronta dei trasferimenti validi è `40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960`.

La risposta misurata ha Content-Encoding gzip e Cache-Control no-store. Una nuova apertura richiede di nuovo il corpo della pagina. Il file include circa 6,22 MB di dati IGM su 11,56 MB prima della compressione. Mantenere il singolo HTML, le attribuzioni e i controlli di riservatezza. Nessun cambiamento ai dati locali della mappa.

## Apertura in laboratorio

[Misuratore](../../../hosting/gis-runtime-artifact/v2/startup342.cjs) · [driver](../../../hosting/gis-runtime-artifact/v2/browser_qa341.cjs) con opzione `--startup-342`. Tre navigazioni per build in Edge senza interfaccia, profilo temporaneo, pagina visibile al motore, risposte locali intercettate e sensori simulati. Il segnale è il fotogramma successivo alla comparsa del contenitore della mappa con dimensioni positive e avvio GIS completato. Nessuna misura della fine del caricamento di tutte le tessere. La cifra dopo la risposta misura la differenza tra quel fotogramma e responseEnd.

| Sistema | Build | Navigazione fino alla mappa, ms | Dopo la risposta, ms |
| --- | --- | --- | --- |
| Mac | 337 | 423, 261, 273 | 279, 117, 121 |
| Mac | 342 | 315, 383, 363 | 182, 252, 236 |
| Windows | 337 | 792, 498, 437 | 528, 250, 227 |
| Windows | 342 | 576, 1.007, 664 | 376, 795, 463 |

L’ordine è fisso, la 337 precede la 342. I risultati non sono una stima di regressione né una misura sul telefono. La risposta dei fornitori è simulata. Il trasferimento completo misurato sul Mac da solo ha richiesto diversi secondi. La 342 conserva praticamente il medesimo peso e non risolve questo problema.

## Riduzione possibile a parità di file

[Confronto in memoria](../../../hosting/gis-runtime-artifact/v2/transfer342.cjs) con Node, dodici cicli compressione e decompressione, uguaglianza binaria esplicita. Nessun file compresso pubblicato o aggiunto al runtime.

| Build | HTML in byte | gzip livello 9 | Brotli livello 6 | Brotli livello 11 |
| --- | --- | --- | --- | --- |
| 337 | 11.557.899 | 2.095.228 | 1.797.937 | 1.540.757 |
| 342 | 11.570.852 | 2.098.972 | 1.800.431 | 1.541.193 |

Per la 337 Brotli 11 riduce del 45,6% i byte rispetto ai 2.830.715 misurati. Il rapporto riguarda i byte, non i secondi. Valutare la precompressione per i soli byte autorizzati di GIS, evitando il calcolo costoso a ogni apertura. Prima di un’eventuale attivazione verificare supporto del componente HTTPS, isolamento, negoziazione del formato, risposta compatibile in assenza di Brotli, identità dei file decodificati e ripristino coerente. Conservare no-store e il singolo indirizzo. Nessuna modifica al gateway, alla cache o alla configurazione di produzione.
