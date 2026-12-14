# Revisione interna · GIS-IOS-TRACK-A

14 dicembre 2026 · DELICATO · review GPT sostitutiva, limitata al pass tecnico. La revisione indipendente resta aperta. Nessuna approvazione di distribuzione.

| Punto esaminato | Controllo e limite |
| --- | --- |
| Avvio involontario | Una sola richiesta durante l’uso, su tocco in primo piano. Il callback ricontrolla identità del gestore e stato attivo. Andare in background con richiesta ancora aperta annulla l’avvio. Il ritorno in primo piano rilegge l’anteprima senza riattivare sessioni concluse. |
| Gestore GPS | `allowsBackgroundLocationUpdates` e indicatore espliciti mentre registra. Nessuna pausa automatica richiesta. Pausa, conclusione, errore persistente o revoca scollegano il gestore. Un errore temporaneo di posizione conserva l’ascolto. Callback di gestori dismessi ignorati. |
| Salvataggio | Scrittore unico sul thread principale, batch ordinato, timestamp intero in millisecondi, chiave univoca per sessione, commit SQLite sincrono prima del contatore. Se l’archivio fallisce si interrompe la ricezione, con messaggio di recupero. Provato l’aborto di una transazione al secondo inserimento. Spazio realmente esaurito e prestazioni su memoria fisica restano da misurare. |
| Continuità | Il rientro non modifica una registrazione in corso. Il riavvio di processo recupera una sessione aperta in pausa, senza includere nella durata il tempo a processo fermo. La distanza fra segmenti non viene aggiunta. La soglia di 60 secondi è una scelta per separare vuoti prolungati. |
| Privacy | Nessun canale di rete, localizzazione permanente, telemetria o coordinate nei log di prodotto. File nella cartella privata esclusa dal backup con protezione fino al primo sblocco. Il database resta accessibile all’app quando il telefono torna bloccato. L’esportazione è volontaria e genera file in chiaro, anche verso i fornitori scelti in File. La cancellazione locale non rimuove copie esterne. |
| Conservazione | La cancellazione richiede conferma e transazione sulla sola traccia conclusa. In corso e altre tracce preservate. Nessuna dipendenza da dati esistenti di GIS. Un utente che disinstalla senza esportare perde l’archivio. |
| Prove e isolamento | Due compilazioni Release senza firma. Il pilotaggio è aggiunto solo in un eseguibile del simulatore, dietro doppia condizione. Il simulatore riceve coordinate fittizie tramite simctl e chiama Core Location. Il test comanda il modello, senza premere i pulsanti con un dito. Nessun accesso ai dati di dispositivi fisici. |
| Compatibilità | File GPX 1.1 ripartiti a 50.000 punti, orari UTC e quote disponibili. Il lettore WebKit esegue la funzione originale verificata. Non è una scrittura end-to-end negli archivi reali del browser. |

## Esito

PASS scoped per il codice e le prove riportate nel [rapporto](REPORT.md). Da verificare sull’iPhone reale la sequenza di autorizzazione, la leggibilità dei comandi anche con caratteri grandi, lo stato di blocco protetto, eventuali pause o buchi in movimento, il consumo prolungato, il salvataggio tramite File e l’importazione. L’anteprima è geometrica e limitata. Non si deduce affidabilità operativa in campo da un’uscita simulata.
