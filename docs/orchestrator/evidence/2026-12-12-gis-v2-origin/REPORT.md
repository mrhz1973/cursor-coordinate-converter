# GIS V2 · isolamento, rete e transazione TLS

12 dicembre 2026 · HEAD di ingresso `4960d691546597ae56d60b088d2f704872d7d143`. Mac, Python 3.13.0, Node 25.9.0, OpenSSL 3.6.2, Edge 158.0.4370.61. [Contratto e riproduzione](../../../hosting/gis-runtime-artifact/v2/README.md). Codice di laboratorio, nessun deploy.

## VPS in sola lettura

10:21:24 UTC. Servizio fase 1 active PID 87178. Nuove directory /opt/tmar-gis-v2 e /var/lib/tmar-gis-v2 e unità tmar-gis-v2-test.service assenti al controllo dell'account ordinario. Zero listener TCP locali sulla sola porta proposta 9443 in quel momento. Nessuna deduzione di autorizzazione, raggiungibilità, DNS o TLS. Nel preflight precedente /opt risultava root:root 0755, senza scrittura per il proponente. Nessun cambiamento di file o processi del VPS, nessun retry R2, nessuna nuova verifica del vecchio HTTPS in questo passaggio.

## Verifiche locali

| Prova | Evidenza |
| --- | --- |
| Layout | Verifica strutturale positiva e otto varianti rifiutate. Nessun certificato o origine VPS assegnati. |
| TEST HTTPS su loopback | test_origin.py, 6/6 in 0,137 s. Sei GET e HEAD con hash, risposta no-store, limitazione origine, percorsi estranei e POST respinti, TLS non fidato rifiutato, rifiuto 337/339, file alterato e link simbolico, snapshot indipendente dalle modifiche su disco. |
| Transazioni | [Risultati](tls-transaction.txt) 2/2. HTTP e TLS reali locali. Con fiducia corretta, 337 → 339. Con fiducia errata nel solo passaggio sulla 339, client TLS senza risposta HTTP (0), ripristino 337 byte esatti e ritorno 200. TEST 340 verificata separatamente a ogni passo. Backup privato 0600, stato coerente, journal chiuso. Approvazione e identità operative simulate, nessuna autorizzazione effettiva. |
| Browser, originali | [Ricevuta](browser-original.json). 5 passaggi di persistenza e sensori riusciti. Esito complessivo NETWORK_FINDING. |
| Browser, esperimento | [Ricevuta separata](browser-probe.json). 4 passaggi su byte modificati esclusivamente in memoria. Non è una correzione pubblicata. |

## Browser e OPSEC

Origini HTTP locali distinte e profilo vuoto. Nessun dato utente. Le pagine originali sono state provate in questa sequenza.

| Build e modalità | Esito |
| --- | --- |
| 337 desktop, prima apertura | Salvataggio di un waypoint, una traccia e un blob sintetico in CoordConvMapTiles. |
| 340 mobile emulato, prima apertura | Nessun dato dell'altra origine. Nuovo salvataggio indipendente. Apertura passiva REC. |
| 339 desktop, stessa origine di 337 | Stato 337 recuperato in memoria e in localStorage, blob IndexedDB presente. Apertura passiva REC. |
| 340 desktop | Dati TEST preservati. |
| 337 mobile emulato | Dati iniziali preservati al ritorno. Il cambio in questo browser seleziona snapshot di laboratorio, non aziona il publisher. |

**AUTOMATED BROWSER QA GIS-V2-ORIGIN-LOCAL FAIL — richieste esterne all'avvio dei byte originali.** Nessuna eccezione JavaScript non gestita, nessuna chiamata ai sensori osservata dalle sonde. Le notifiche CSP e gli errori di rete restano finding. Con protezione attiva non sono state osservate risposte esterne. Questo non prova il comportamento del VPS.

- Profilo nuovo 337 e 340. forceOffline e opsecStrict iniziano a false. Bloccati 8 tentativi verso l'API di quota e 64 per le mappe nelle due prime aperture complessive. Nessuna coordinata o query salvata nel rapporto. Dopo salvataggio offline non si sono ripetuti nella sequenza.
- Tutte e cinque le aperture. Import del font esterno segnalato cinque volte anche con opzioni offline salvate. Due 404 per l'icona automatica del browser. La 339 originale è stata osservata con dati offline ripristinati e non come primo avvio in questa sequenza.
- Esperimento isolato. Avvio offline predefinito, rimozione dell'import CSS esterno e icona inline, con marcatore DOM solo di laboratorio. Verifica di andata e ritorno degli hash. Derivati 339 e 340, prima apertura e ripresa, quattro casi senza richieste esterne rilevate, violazioni CSP o errori. Nessuna conclusione sulle sessioni che salvano esplicitamente rete attiva. I pin originali restano immutati.

## Anomalie della strumentazione

Nel primo tentativo il filtro iniziale bloccava anche le risorse locali. La diagnostica ha distinto le immagini dall'icona e dai blocchi CSP. La prova con filtro corretto ha identificato una richiesta tardiva della pagina precedente durante il cambio di dimensioni. Chiusura della pagina su about:blank prima del cambio. Nessun allargamento agli host esterni. Il primo controllo del derivato usava il titolo, riscritto da GIS, ed è rimasto incompleto. Il nuovo marcatore è su documentElement. La ricevuta originale precede l'aggiunta dell'opzione di esperimento. Le due esecuzioni non si sommano.

## Gate

Stato locale circoscritto. Nessun PASS della QA operatore o browser LIVE, nessuna prova su dispositivo fisico o attivazione su Linux. Resta sospesa l'installazione. Prima di un nuovo pin occorre integrare e rivedere separatamente il trattamento dell'avvio offline, verificare il comportamento con le preferenze esistenti e l'opt-in, poi riallineare le identità solo secondo i gate di release. L'autorizzazione di una nuova release non è implicita. L'amministrazione del VPS resta indipendentemente bloccata.
