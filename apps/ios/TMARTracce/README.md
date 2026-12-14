# TMAR GIS Tool per iPhone

Il registratore nativo e la mappa GIS sono nella stessa applicazione. La vista principale è la mappa. Posizione e traccia appaiono direttamente durante la registrazione, anche al rientro dopo un cambio di app. Il collegamento web in Safari rimane separato. iOS 18 o successivo per questo primo collaudo.

## Prima dell’uscita

GIS parte offline. La cartografia, le preferenze e i waypoint del browser non compaiono automaticamente nell’app. Verifica nella mappa dell’app che sia visibile la zona di interesse, con gli zoom che userai. I punti interrogativi indicano immagini mancanti. Se vuoi le immagini online, abilita volontariamente la rete dal menu impostazioni di GIS per la sessione. Il fornitore della cartografia può dedurre la zona consultata. Usa i comandi delle aree offline di GIS per conservare la cartografia nell’app e ricontrollala prima di partire. Le sorgenti che richiedono un proxy del server possono risultare indisponibili. Il solo registratore non richiede Internet o Tailscale.

## Orientarsi e registrare

1. Scegli **Solo GPS** per orientarti senza salvare punti. Il rilevamento finisce quando l’app passa in background. Per registrare scegli **Avvia traccia**. Al primo utilizzo consenti la posizione durante l’uso. Per una migliore precisione abilita Posizione esatta.
2. Attendi un segnale recente e, durante REC, controlla che il contatore dei punti aumenti. La linea verde acqua segue la traccia. Il punto blu indica la posizione recente. La freccia indica la direzione di marcia ricavata dal movimento, quando disponibile. Il grigio indica un dato passato. La vista della mappa ha il nord in alto.
3. Trascina la mappa per esplorare. Premi **Segui** per tornare alla tua posizione. Puoi cambiare zoom. La distanza GPS è una stima e può aumentare anche da fermi. La funzione aiuta a orientarsi sulla mappa. Non calcola indicazioni vocali o una rotta automatica.
4. Durante REC puoi passare a un’altra app e spegnere il display. Quando torni, GIS rilegge i punti mancanti direttamente dall’archivio del telefono e riprende il centraggio. Evita di chiudere forzatamente l’app. Perdita del segnale, esaurimento dello spazio o della batteria, revoca dei permessi e terminazione del processo possono interrompere la registrazione.
5. **Pausa** ferma il rilevamento e **Riprendi** apre un nuovo segmento. Dopo una chiusura imprevista, riapri la traccia sospesa e riprendi esplicitamente o concludila. Nessuna posizione mancante viene ricostruita.
6. Premi **Termina** e conferma. La traccia salvata resta visibile. Puoi nasconderla oppure selezionarne un’altra da **Tracce → Mostra sulla mappa** quando non c’è una sessione in corso. Con **Solo GPS** puoi confrontare la tua posizione con un percorso già registrato.
7. Per una copia esterna, apri la traccia e scegli **Esporta GPX**. Scegli **Su iPhone** per salvarla in locale. Il GPX contiene posizioni e orari in chiaro. Oltre i 50.000 punti esporta tutte le parti. Nel GIS di un altro dispositivo usa **Importa GPX/KML/KMZ · 50.000**. La rimozione di una traccia dall’archivio richiede conferma e lascia intatte le copie esportate. L’archivio SQLite è escluso dal backup. Disinstallando l’app si perdono i dati locali.

## Progetto e isolamento

Aprire [TMARTracce.xcodeproj](TMARTracce.xcodeproj/project.pbxproj) dentro il checkout o nella cartella completa estratta dallo ZIP. Mantenere la struttura delle directory e il file HTML alla radice. Componenti iOS di sistema, senza nuovi pacchetti. Usare Xcode 27.2 per riprodurre il collaudo. Il progetto non contiene un team o credenziali. Per l’uso fisico servono consenso, [firma e profilo Xcode](https://developer.apple.com/documentation/xcode/running-your-app-on-simulated-or-physical-devices). Non includere profili, database, GPX personali o coordinate nei commit.

- [Recorder.swift](Sources/Recorder.swift) usa Core Location avviato in primo piano, con indicatore e permesso durante l’uso. [Apple documenta la prosecuzione in background](https://developer.apple.com/documentation/corelocation/cllocationmanager/allowsbackgroundlocationupdates).
- [Journal.swift](Sources/Journal.swift) conserva tracce e punti in SQLite con commit per gruppo, ordine temporale e separazione dopo pause o buchi oltre 60 secondi. La [protezione dopo il primo sblocco](https://developer.apple.com/documentation/foundation/fileprotectiontype/completeuntilfirstuserauthentication) permette l’uso con display bloccato, con protezione inferiore alla modalità che chiude l’accesso a ogni blocco.
- [App.swift](Sources/App.swift) gestisce comandi, stato, archivio ed esportazione tramite File. [GISMap.swift](Sources/GISMap.swift) carica in WebKit il monolite 345 locale completo solo dopo verifica di dimensione e SHA-256. Nessuna navigazione verso documenti remoti. [Live.js](Live.js) aggiunge la linea e il punto nel piano cartografico di GIS. Le coordinate passano come argomenti numerici alla vista locale. Nessuna richiesta di rete del registratore, esportazione automatica o accesso da JavaScript a servizi nativi. Il GIS conserva la scelta esplicita della rete per sessione.

## Ripetere il collaudo sul Mac

Dal checkout Git che contiene i due oggetti HTML storici eseguire `python3 -E -s -S -B apps/ios/TMARTracce/Tests/check.py`. Servono il runtime iOS 27.2 e il modello simulato iPhone 16. La prova costruisce le app Release senza firma per i due SDK e un eseguibile dedicato al simulatore. Il comando crea, verifica e rimuove esclusivamente un nuovo simulatore con dati sintetici. Il codice di pilotaggio è escluso dal target di distribuzione. La prova iOS usa la mappa locale integrale, con controlli del livello disegnato. Il test GPX separato in WebKit su Mac esegue le funzioni di importazione delle versioni 337 e 345 verificate tramite SHA-256. Senza cronologia Git la verifica dei lettori non è disponibile.

Con `--map` lo stesso comando verifica separatamente la lettura delle coordinate, lo zoom, la segnalazione di immagini mancanti, una griglia sintetica caricata in IndexedDB nel solo simulatore, il ripristino della linea e il GPS sopra una traccia salvata. Il codice richiede un Mac con il simulatore indicato. Non sono necessarie credenziali Apple per queste prove.

La prova con display virtuale spento non riproduce il blocco con codice del telefono. Le misure del simulatore non stabiliscono autonomia, precisione sul campo o affidabilità del dispositivo fisico.
