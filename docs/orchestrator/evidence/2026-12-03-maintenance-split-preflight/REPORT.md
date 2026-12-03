# Manutenzione: split routine/delicato e preflight sessione — 03/12/2026

HEAD base verificata 866d69a391840be1c0524127522ca0e318bfe8a2. Build329 originale SHA-256 2d5371cbd446424a0db98d0d907631b651e964c181ffa2d7ca8d02f43e7c52b2. Prove isolate macOS, Chrome/Edge, file locale, profili temporanei e rete pagina bloccata. Solo dati sintetici. Nessun intervento su VPS, archivi reali, cartografie, GPS o P0.

## Metodo e scope
Regole B/G: separare modifiche ROUTINE (accessibilità) da DELICATE (storage/sanitizer/OPSEC). Il precedente esperimento combinato rimane storico, non proposta di rilascio congiunto. Le due patch sono evidence sperimentali, non candidate canoniche.

- ROUTINE-A11Y.patch: due attributi HTML del selettore lingua, già verificati 8/8 viewport e 6/6 cambi lingua. SHA-256 copia 6bdbaefd2d07350a3838712169cb7b52a4f00487607fcc8d351a46ba8fb1be23.
- DELICATE-STORAGE-SESSION.patch: idbPut con gestione abort; preflight strutturale importSessionObject, controllo esito saveStore e ripristino dei campi direttamente toccati in caso di errore nella fase di mutazione/salvataggio. Aggiornamento UI batch dopo scrittura riuscita. SHA-256 copia efe4c192d23848b803b866dc57557838ed64d87f22aeebc3a7e6a93be93eeb25, 11.375.333 byte.

Decisione sperimentale fail-closed: il file sessione non modifica più le sei impostazioni locali forceOffline, opsecStrict, geocodeEnabled, geocodeReverseAuto, geocodeEndpoint, geocodeBatchLoc. Ripristino delle preferenze non di rete testato; gli oggetti legacy senza marker restano accettati se superano i controlli strutturali. Non viene attestata compatibilità con ogni file storico. Nessuna modifica ai guard di rete o ai provider.

## Risultati
12 strutture malformate per browser (24/24) rifiutate senza modifica dei campi esportabili e dello storage osservati; import valido e caso legacy 2/2 ciascuno; sei impostazioni locali immutate 2/2; errore quota sintetico iniettato 2/2 con rifiuto, preferenze, batch UI e storage invariati nel caso provato; persistenza successiva al reload 2/2. Regressioni IndexedDB 20/20 e abort 2/2. Zero eccezioni non gestite intercettate.

## Limiti / gate
Preflight strutturale, non validazione profonda completa. Snapshot mirato dei campi importati, non prova di atomicità globale; non collaudati errori UI successivi a scrittura riuscita, batch complessi, compatibilità completa dei file storici e roundtrip di Tracce/poligoni richiesto dalla review delicata. Nessuna modifica al backup completo o recupero P0. Per il rilascio occorrono apertura bundle, review pertinente, QA e deploy secondo metodo; non attribuire PASS release a queste prove. Il blocco HTTPS e il backlog GPS restano separati e invariati.
