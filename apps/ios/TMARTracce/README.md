# TMAR Tracce per iPhone

Registratore locale da usare insieme a TMAR GIS. Il collegamento al sito resta lo stesso. Per registrare con altre app aperte serve avviare la traccia **in TMAR Tracce**, installata da Xcode. La pagina web mantiene il comportamento precedente. Requisito scelto per questo primo collaudo, iOS 18 o successivo.

## Durante un’uscita

1. Apri TMAR Tracce e premi **Avvia traccia**. Al primo avvio consenti la posizione mentre usi l’app. Per la precisione migliore abilita Posizione esatta.
2. Aspetta che cresca **Punti salvati**. Se rimane a zero, l’app non ha ancora salvato una posizione valida. Controlla il segnale e il permesso prima di partire.
3. Puoi passare ad altre app e spegnere il display. La registrazione richiede il servizio di posizione di iOS e consuma batteria. Non chiudere l’app dal selettore. Riavvio del telefono, revoca del permesso, chiusura forzata, arresto del processo, spazio esaurito e perdita del segnale possono interrompere la traccia.
4. Premi **Pausa** per fermare la raccolta. **Riprendi** avvia un nuovo segmento. Dopo una chiusura imprevista, riapri la traccia sospesa e riprendi esplicitamente o concludila. Nessuna posizione mancante viene ricostruita.
5. Premi **Termina e salva** e conferma. Apri la traccia nell’archivio e scegli **Esporta GPX**. Scegli **Su iPhone** se vuoi una copia locale. Il GPX contiene posizioni e orari in chiaro. I file oltre 50.000 punti vengono proposti in più parti. Esportale tutte.
6. Nel pannello delle tracce GPS di GIS usa **Importa GPX/KML/KMZ · 50.000** per ciascuna parte. Verifica punti e segmenti prima di rimuovere la copia locale. La rimozione richiede conferma e riguarda solo la traccia selezionata. Le copie esportate sono indipendenti.

La linea durante l’uscita è l’anteprima degli ultimi 400 punti, senza cartografia esterna. La distanza è una stima GPS che può risentire del rumore anche da fermi. L’archivio è escluso dal backup e si perde disinstallando l’app. Il registratore non richiede accesso a GIS o a Tailscale. La consultazione del sito resta separata.

## Progetto e isolamento

Aprire [TMARTracce.xcodeproj](TMARTracce.xcodeproj/project.pbxproj) su una copia di lavoro privata. Nessuna libreria di terze parti. Usare Xcode 27.2 per riprodurre il collaudo. Il progetto non contiene un team o credenziali. Per l’uso fisico servono consenso, [firma e profilo Xcode](https://developer.apple.com/documentation/xcode/running-your-app-on-simulated-or-physical-devices). Non includere profili, database, GPX personali o coordinate nei commit.

- [Recorder.swift](Sources/Recorder.swift) usa Core Location avviato in primo piano, con indicatore e permesso durante l’uso. [Apple documenta la prosecuzione in background](https://developer.apple.com/documentation/corelocation/cllocationmanager/allowsbackgroundlocationupdates).
- [Journal.swift](Sources/Journal.swift) conserva tracce e punti in SQLite con commit per gruppo, ordine temporale e separazione dopo pause o buchi oltre 60 secondi. La [protezione dopo il primo sblocco](https://developer.apple.com/documentation/foundation/fileprotectiontype/completeuntilfirstuserauthentication) permette l’uso con display bloccato, con protezione inferiore alla modalità che chiude l’accesso a ogni blocco.
- [App.swift](Sources/App.swift) gestisce comandi, stato, archivio ed esportazione tramite File. Nessun caricamento di pagine o trasferimento automatico di coordinate.

## Ripetere il collaudo sul Mac

Dal checkout Git che contiene i due oggetti HTML storici eseguire `python3 -E -s -S -B apps/ios/TMARTracce/Tests/check.py`. Servono il runtime iOS 27.2 e il modello simulato iPhone 16. La prova costruisce le app Release senza firma per i due SDK e un eseguibile dedicato al simulatore. Il comando crea, verifica e rimuove esclusivamente un nuovo simulatore con dati sintetici. Il codice di pilotaggio è escluso dal target di distribuzione. Il test con WebKit esegue solo le funzioni di lettura GPX prelevate dalle versioni 337 e 345 verificate tramite SHA-256. Senza cronologia Git la verifica dei lettori non è disponibile.

La prova con display virtuale spento non riproduce il blocco con codice del telefono. Le misure del simulatore non stabiliscono autonomia, precisione sul campo o affidabilità del dispositivo fisico.
