# GIS V2 · Consegna firmata da Mac e controlli della 337

20 dicembre 2026. Ingresso `e29c87787240eaf18ac6a5034adbfbbebb6f75cb`. [Ritiro precedente completato](../2026-12-20-gis-r3-ritiro/REPORT.md). Autenticazione dell’amministratore, decisione firmata e qualifica di esercizio restano distinte.

## Gateway

Le quattro immagini di interfaccia e la nota IGM arrivano con codice 200 e byte corretti dal servizio privato sulla porta 8000. I cinque indirizzi HTTPS restituiscono 404. La pagina /gis e il controllo del routing rispondono 200. Corrispondono la configurazione iniziale, i tre file accessori e il collegamento al sito attivo. Il frammento dei cinque indirizzi è assente. Proposta verificata e reversibile.

| File | SHA256 |
| --- | --- |
| Configurazione iniziale | `b57501bb9306127c6aef551a4afd8ecc720922ccb4979d8ab5461303478f5fd5` |
| Configurazione prevista | `21230c6d00dc1ad9b256e1acf826b46531d283c29bc1c8a8f87a49d0fe7bb163` |
| Frammento | `20d2ea215763d5fd8fc55b50d9ed30b8a4cfb6a4d8c0a6a2f5ce676672db04e9` |
| Preflight | `1eb7e4a92081bafe8c72d99f09b41d3d85e27042d46a8b2b50a1d0fadf9305e6` |
| Applicazione | `a1cd92ab3301603d82c8dd3624e7f62b099b579d82bb0e35b901b4b24f32c2ad` |

La revisione interna ha segnalato il rischio di perdere il ripristino se l’output su terminale remoto fallisce. Avvio senza PTY remoto e uscita del processo raccolta da un processo locale sul server, con restituzione del risultato a transazione conclusa. Sul Mac il programma esatto ha superato un successo e due interruzioni simulate, dopo la sostituzione e dopo la ricarica. File temporanei, Nginx e identità amministrativa simulati. Verificato anche il rifiuto di esecuzione senza privilegi.

Primo accesso da Terminale dopo Invio locale rifiutato da OpenSSH, stato 255. Il controllo ordinario ha ritrovato gli stessi byte iniziali, frammento assente e stessi PID dei tre servizi. Un trasferimento HTTPS incompleto dal Mac ha dato errore 18. Due letture successive hanno confermato HTML 337 esatto e TLS valido. La finestra B, avviata dopo questo riscontro, aspetta Invio locale. Alla rilevazione non risultavano una connessione B o una ricevuta. Prima di ogni prosecuzione controllare il suo esito senza aprire finestre duplicate. Nessun backup nuovo o reload attestato.

## Canale di consegna

[Client e procedura](../../../hosting/gis-runtime-artifact/DELIVERY-MAC.md) nel commit `c3d56dfdc530c5bc58d76e7051dae49991e395b9` e correzione della persistenza nello stesso commit di questo rapporto. L’avvio è successivo alla firma personale. Il nuovo comando automatizza verifica, attesa dell’emittente e singola consegna dal Mac dell’operatore. La riserva è per decisione e per Mac. La revisione interna ha individuato la necessità di sincronizzare la directory padre anche al primo utilizzo. Integrato il controllo e provato il rifiuto prima della consegna quando fallisce. Il publisher conserva le sue verifiche indipendenti.

- Nove test Mac sui tempi e sul risultato dell’emittente, scadenza, cambi di revisione, riavvio, timeout, firma assente, errore della directory, ripetizioni, risposte e verifica HTTP. Le varianti con trasporto sono sintetiche. Rifiuto reale della preparazione senza decisione e dell’osservazione senza servizi. Nessun invio al relay.
- Libreria HTTPS Python del Mac senza prova valida sul collegamento privato. Verifica sostituita nel solo client con curl di sistema su entrambe le origini, senza proxy o redirect, con codice, MIME, verifica TLS, lunghezza e impronta. Parità reale della 337 confermata.
- Sul VPS, come utente ordinario, controllati identità del proponente, assenza di collisioni per i tre ruoli e per le nuove unità, configurazione esistente, sei file pubblici e quattro componenti della fase 1. I 27 oggetti corrispondono all’inventario. In una directory temporanea privata il Python Linux ha compilato i 21 moduli e caricato gli ingressi principali. Connessione Unix locale di prova tra pari dello stesso utente e parità delle due origini reali. Con la unità di base copiata e il solo nuovo drop-in, systemd-analyze verify ha restituito zero senza messaggi. Nessuna unità installata o avviata.
- Nuova cache temporanea separata senza checkout da GitHub su Linux, cronologia completa di main, HTTPS verificato senza credenziali, sincronizzazione corrente. Verificati 86 riferimenti, ricostruzione della 337E e serializzazione della 345. Mac e VPS hanno ottenuto lo stesso frame di 11 577 477 byte con SHA256 `855ee184158eeb149765426fecfb89a93d392045bf744fa6160a88290b53f24f` per la sola revisione `c3d56dfdc530c5bc58d76e7051dae49991e395b9`. Cache eliminata a fine prova. Rigenerare il frame alla revisione firmata. Verificata la sola chiave pubblica dell’operatore.
- Quattro prove [della sequenza](../../../hosting/gis-runtime-artifact/test_carto_delivery.py) sul Mac con i byte Git reali di 337, 345 e 346, file temporanei e trasporto, autorità e disponibilità simulati. 337 → 345 → 346, errore della 345 con ritorno a 337E, errore della 346 con ritorno alla 345 e rifiuto del secondo invio, rifiuto del salto alla 346 con partenza non corrispondente. Controllati il registro corrente, la chiusura del journal e le copie private 0600. Nessuna firma o ricevuta di produzione generata.

## Stato

Rimangono la verifica dei cinque indirizzi corretti, inventario e backup amministrativo, ruoli e isolamento reali, migrazione e ritorno alla fase 1 sul VPS, prova del socket e dell’emittente, ricevuta della migrazione e firma dell’operatore per ciascuna versione. Prima la 345 su main. La 346 resta separata sul ramo `codex/web-carto-voyager` a `093cf10752cc738aa81c29a0350f2609734c4b30`. Conservare gli archivi dei profili. Configurare la chiave CARTO soltanto nel profilo Mac interessato dopo la 346 e verificare le immagini reali. iPhone 0.19 invariato. Nessuna GitHub Action.

## Aggiornamento del 20 dicembre · Accesso dal Mac

Anche il Terminale B ha concluso con accesso rifiutato da OpenSSH e codice 255. Verificati nuovamente la configurazione originale, l’assenza del frammento e i servizi attivi. Nessun reload o backup attestato per questi accessi. Su richiesta del titolare è stata predisposta la finestra C con le stesse tre impronte e conferma visibile dell’avvenuta autenticazione. Alla rilevazione era in attesa di Invio locale. Alla ripresa controllare per prima cosa i marcatori in Downloads/TMAR-GIS-HTTPS-Invio-78ff1d8-C e verificare sul server lo stato attuale. Non avviare connessioni duplicate. R3 resta conclusa.
