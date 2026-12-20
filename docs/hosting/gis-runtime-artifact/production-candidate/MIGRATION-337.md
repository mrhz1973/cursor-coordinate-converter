# Migrazione GIS della 337 in esercizio

[Programma](phase2_337.py) una tantum per il solo VPS IONOS, successivo al [gateway verificato](../../../orchestrator/evidence/2026-12-20-gis-https-337/REPORT.md). La [procedura di fase 2](PHASE2-TRANSITION.md) e le verifiche di produzione rimangono applicabili. La presenza dei file e il superamento dei controlli locali non attestano un’installazione.

## Prima dell’intervento

Confrontare la revisione completa di main, i file del manifest, le 27 impronte e la sola chiave pubblica. Il programma riceve da stdin un oggetto JSON compresso con zlib. Le chiavi sono i percorsi interni dell’inventario e i tre nomi manifest, inventory e signer. I valori sono byte in base64. Il manifest ammesso è quello già registrato. Il comando esige il commit completo. La modalità `--bundle` verifica il contenuto offline. La modalità `--inspect` usa il ruolo ordinario sul VPS senza installare nulla.

Il titolare avvia personalmente la connessione amministrativa dopo la verifica indipendente. La modalità `--activate-337` richiede la sua autenticazione e l’impronta del programma verificata anche sul server prima di eseguirlo. Non ci sono prompt per password nel codice. Non avviare altre operazioni sul VPS o push su main durante questa finestra. Non trasmettere chiavi private o dati di navigazione.

## Effetti e arresto

1. Verifica delle identità, dell’unità corrente, della dismissione R3, del vecchio checkout, della configurazione HTTPS e delle risposte dei due accessi. Controllo delle collisioni dei nuovi oggetti.
2. Backup protetto della 337, della configurazione del servizio e della situazione precedente. Nuove identità di sistema senza login per servizio statico, emittente e publisher. Moduli e unità con impronte esatte, fonte Git senza checkout, separazione dei permessi e controlli di lettura tra gli account.
3. Brevi riavvii del solo servizio GIS. Passaggio alla 337 sulla nuova infrastruttura, ritorno esplicito alla fase 1 e riattivazione. Ciascun passaggio mantiene un solo drop-in e ricontrolla contenuti, TLS, risorse non accessibili, routing, servizi e porte. La configurazione di Nginx rimane invariata.
4. Con il socket locale verificato e nessuna decisione reale presente, chiusura del flusso senza inviare dati per provare l’identità del relay e il rifiuto prima della transazione. Nuova verifica di inattività. Controlli finali dell’emittente e del timer. La ricevuta del programma richiede riscontro indipendente prima di attestare la migrazione.
5. In caso di errore durante il cambio, chiudere gli ingressi e ripristinare il solo drop-in originale dai byte verificati. Davanti a una transazione inattesa, a modifiche concorrenti o a un ripristino non confermato, arrestarsi e riconciliare i dati. Un’interruzione prima del cambio può lasciare oggetti nuovi non attivi. Non sovrascriverli, non ripetere l’installazione e conservare il backup. Mai riavviare la sola unità di base priva di drop-in.

## Prove richieste per la conferma

- Verificare le copie R2 e R3, l'originale ritirato in R3 e i metadati associati. Ripetere il controllo della revoca prima di confermare l'esito finale e dopo un ritorno alla fase 1. Non viene eseguito il vecchio comando.
- Inizializzare la nuova fonte senza checkout alla revisione già pubblicata `f5cba0c95a81bb94ae71620df14b0c332c002561`. Richiedere un avanzamento reale fino alla main approvata tramite il modulo di sincronizzazione. Verificare nuovamente entrambe le ref e la lettura degli oggetti successivi da parte di proponente e publisher privi di permesso di scrittura.
- Distinguere l'avvio manuale dell'emittente da una nuova esecuzione riuscita dopo l'attivazione del timer. La verifica confronta il tempo monotono dell'uscita e il marcatore di attivazione del timer.
- Durante il ripristino, dopo la chiusura degli ingressi, conservare copia privata del digest di configurazione verificato e invalidarne la copia attiva. In caso di discordanza ripristinare comunque il drop-in noto quando gli ingressi sono chiusi e richiedere verifica amministrativa. Il ritorno non può risultare confermato con una qualifica residua.

Per le verifiche indipendenti usare [il client Mac](../DELIVERY-MAC.md) solo dopo la firma di una decisione valida. Il programma di migrazione non firma decisioni e non pubblica la 345 o la 346. Per i casi di guasto simulati consultare [i test](test_phase2_337.py).

## Ripresa dopo arresto prima dell'attivazione · 20 dicembre

La prima esecuzione su `eac466dc80a74c7e37e02d4812dd5c2ef02f8d83` ha salvato la configurazione e predisposto i tre ruoli. Il verificatore storico della 338 deduceva la radice della repository al caricamento. Nel percorso installato il quarto antenato non esiste. Il processo si è fermato prima dell'avanzamento Git e di ogni cambio del servizio. Non rieseguire l'installazione iniziale.

La modalità `--inspect-staged` effettua le verifiche di sola lettura consentite all'account ordinario. La modalità `--resume-337` è riservata all'amministratore per quello stato esatto. Richiede un unico backup precedente verificato, identità e file già predisposti, vecchio verificatore integro, fonte ancora al primo commit previsto, assenza di transazioni, timer e socket disattivati e 337 in fase 1. Rifiuta una seconda ripresa automatica. Prima della sostituzione atomica del singolo modulo crea una nuova copia della configurazione e dei byte precedenti. Il verificatore installato richiede ora una fonte esplicita, senza modifiche alle prove o alle regole di pubblicazione.

Un errore prima del primo cambio lascia in esercizio la fase 1. Conservare file, copie e ricevute. Dopo l'avvio del cambio valgono i controlli di ripristino precedenti. Nessuna autorizzazione di rilascio deriva dal completamento della ripresa.

## Confronto dopo il ripristino delle 10:09:14 UTC

La seconda esecuzione ha verificato il primo backup, creato il secondo, corretto il singolo modulo e completato il controllo iniziale. Il cambio è stato annullato. Il servizio è tornato in fase 1, con pagine, risorse e routing verificati. La ricevuta richiede di confrontare nuovamente i servizi estranei. Il timer di sistema fwupd-refresh si è attivato alle 10:09:12 UTC. L'avvio autonomo è osservato, mentre il confronto con l'inventario iniziale richiede il backup privato.

`--inspect-returned` controlla la parte pubblica dello stato senza modifiche. `--after-return-337` richiede un nuovo avvio personale e due backup integri. Controlla l'istanza della 337 ripristinata e la corrispondenza delle porte e dei servizi del secondo backup. Confronta l'intero inventario con la copia verificata, senza alcuna eccezione per fwupd. Prima del confronto attende, in sola lettura, che il servizio e l'aggiornamento periodico siano inattivi e che il prossimo avvio previsto disti più di quattro minuti. Il margine viene ricontrollato dopo la preparazione e prima del primo cambio, seguito da una nuova verifica di main, inattività e inventario. Ciascuna attesa ha un limite di undici minuti. Il superamento del limite ferma il passaggio. Non interviene su fwupd o su altri servizi. Eventuali altre differenze impediscono di procedere. Solo con esito verificato crea una terza copia ed esegue il passaggio sulla 337 senza reinstallare utenti, moduli e unità. Ogni nuovo confronto richiede uguaglianza integrale. L'accesso ordinario di verifica rimane chiuso durante l'intervento per evitare di avviare sessioni aggiuntive.

La verifica della qualifica definitiva rimane successiva. Nessun altro tentativo implicito.

## Riscontro del 20 dicembre, ore 12:43 UTC

Il timer conserva solo l'ultimo avvio. Il valore è passato dalle 10:09:12 alle 11:40:08, e poi alle 12:46:13 UTC. La verifica precedente si è fermata correttamente prima della nuova copia, ma chiedeva che l'ultimo evento coincidesse ancora con quello storico. L'ora osservata resta nel rapporto. Il confronto attuale richiede uguaglianza dei servizi, PID, tempi di avvio e indirizzi di ascolto. Il verificatore non attribuisce al sistema alcuna modifica al firmware. Se la copia e lo stato attuale divergono, nessun passaggio. I controlli successivi sulla stessa fotografia restano integrali.
