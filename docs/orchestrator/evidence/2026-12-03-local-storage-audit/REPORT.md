# Verifica persistenza locale e annullamento transazioni — 03/12/2026

Scope: audit isolato della Build329 su macOS, Chrome ed Edge, file locale, profili temporanei e rete pagina bloccata via CDP. Solo Blob testuali sintetici con chiavi non cartografiche. Nessun accesso agli archivi personali, nessuna acquisizione GPS, nessuna richiesta ai provider. HEAD verificata e94cff3eb89b4654a6d564b8eafd6eb30d3d60e7. Runtime SHA-256 2d5371cbd446424a0db98d0d907631b651e964c181ffa2d7ca8d02f43e7c52b2.

## Risultati
- Baseline: 10/10 verifiche delle funzioni IndexedDB per browser, 20/20 totali; lettura chiave assente, scrittura, aggiornamento, seconda chiave, ricaricamento, cancellazione selettiva, pulizia. Lingua it→en e tema dark→light persistono dopo ricaricamento, 2/2 browser.
- Fault injection isolata: dopo il successo della richiesta put, prima del completamento transazione, annullamento esplicito. Evento abort osservato, dato non scritto, ma Promise idbPut ancora pendente a 750 ms nei due browser. Questo è un difetto di completamento asincrono, non prova di perdita o corruzione dei dati.
- Correzione sperimentale: dentro idbPut, dopo tx.onerror, aggiungere tx.onabort = () => rej(tx.error || new Error("IndexedDB write aborted"));. Un'unica aggiunta, 78 byte; SHA-256 copia 5e3aca998cf69fd49e7ec7ae30da0e9d9745c786e75c90cdfc6650de02abde3f.
- Copia corretta: Promise rifiutata e rollback verificato 2/2; regressione funzioni IndexedDB 20/20; persistenza lingua/tema 2/2; zero eccezioni non gestite intercettate.

## Limiti
La prova non misura quota, saturazione cache, eviction, prestazioni cartografiche, recupero archivi, storage su iOS reale o ogni altra funzione IndexedDB. Non è una candidate canonica né un gate di release. Nessuna modifica al runtime LIVE o al VPS. Correzione da integrare nel futuro bundle pertinente dopo i gate previsti. P0, DTM, blocco HTTPS e registrazione GPS invariati.
