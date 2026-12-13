# GIS-HTTPS-DELIVERY-A · Review GPT sostitutiva

13 dicembre 2026, Amman · DELICATO · PASS scoped per preparazione e laboratorio. Review esterna post-hoc pendente. [Risultati](REPORT.md) · [Impronte](IDENTITY.json) · [Diff](../../../hosting/gis-runtime-artifact/v2/gis_delivery/delivery.patch)

## Perimetro

Il testo analizzato è la modifica esatta all’oggetto di origine `cacb9283a6a80ea4e797f29b60073edf1e4e26d2` del [commit di partenza](https://github.com/mrhz1973/cursor-coordinate-converter/commit/c2fa665f71a8b91f60046e8e09a345e011d625e1). Verificate le impronte del proxy e dei due frammenti Nginx sul VPS all’inizio e alla fine. Stessi servizi attivi, identificativi dei processi, riavvii, orari di attivazione e impronte. Nessun codice eseguito sul VPS per queste prove, oltre alla lettura dello stato.

- **Selezione.** Il percorso pubblico viene riscritto prima del proxy. La condizione usa origine GIS, metodo GET, nome canonico esatto senza query, stato 200 e tipo HTML senza parametri. Rimangono attivi i controlli di host, percorso e query precedenti. Per HEAD e gli altri percorsi resta la scrittura già in uso. Gli indirizzi di tutti i servizi e i limiti di ingresso sono identici.
- **Integrità.** La lettura limitata dell’originale poteva produrre meno byte di quelli dichiarati senza eccezione. Rifiuto esplicito di vuoto, lunghezza assente o diversa e codifica di trasferimento a monte sul documento selezionato. Il contratto del servizio statico corrente richiede lunghezza esplicita. Un futuro cambio di quel contratto impone di riqualificare l’invio.
- **Invio.** Prima i metadati della risposta, poi lo svuotamento del buffer e la scrittura sul socket esistente. Nessun secondo invio del prefisso. La vista in memoria avanza del numero di byte realmente inviati. Il limite per inattività si applica a ciascun tentativo, il limite complessivo usa l’orologio monotono. Il timeout iniziale viene ripristinato anche su eccezione. Il ramo di errore di scrittura chiude la connessione senza inviare un secondo stato HTTP. Confermata la presenza di un 504 in coda nella prova lenta originale sul Mac.
- **Riservatezza e applicazione.** Nessun nuovo endpoint, fornitore, log di richieste o accesso a credenziali, GPS, dati utente, profili browser o archivi locali. Nessuna modifica al runtime, alle traduzioni, al funzionamento offline, alle regole di pubblicazione o alle firme. Nessuna modifica a modali, persistenza o creazione di dati. Documenti HTML trattati come byte. Certificati temporanei solo nella cartella di collaudo e fiducia limitata al client di prova.
- **Recupero.** Impronte rigide per file di partenza, delta, destinazione e inversione. Materiale alterato respinto. Il laboratorio usa file temporanei, processi distinti e verifica il servizio dopo il ripristino. La sostituzione locale non esegue né autorizza un aggiornamento della macchina remota.
- **Rischi residui.** Fino a 24 connessioni condivise nel proxy attuale. Una lettura lenta può occupare una risorsa più a lungo. Provata una richiesta concorrente, senza simulare il carico massimo della macchina. Il test completo usa il ponte locale e non riproduce Nginx, sistema operativo, gestione dei servizi, rete privata o dispositivo fisico di produzione. Prima di un intervento reale ricontrollare stato, capacità, catena HTTPS e sicurezza del rollback. Non aggirare lo STOP amministrativo.

## Decisione

Candidato e ripristino locale verificati, rilascio non autorizzato. Conservare la 337 LIVE e la regola 342. La preparazione non risolve il difetto sul VPS. Nessuna chiusura del blocco applicativo.
