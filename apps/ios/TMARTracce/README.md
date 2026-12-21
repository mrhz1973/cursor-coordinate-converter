# TMAR GIS Tool per iPhone

Il registratore nativo e la mappa GIS sono nella stessa applicazione. La vista principale è la mappa. Posizione e traccia appaiono direttamente durante la registrazione, anche al rientro dopo un cambio di app. Il collegamento web in Safari rimane separato. iOS 18 o successivo per questo primo collaudo.

## Prima dell’uscita

La mappa satellitare Google o Bing apre prima le immagini salvate. Per quelle mancanti usa automaticamente il VPS tramite Tailscale. Sul primo avvio con la mappa stradale predefinita viene selezionato Google Satellite. Per scegliere Bing apri **Livelli**. La cartografia, le preferenze e i waypoint del browser restano separati. Le richieste contengono sorgente, zoom e indici dei riquadri che rivelano la zona consultata. Il registratore rimane locale.

Lascia connesso Tailscale per visualizzare zone nuove. Per limitare il satellite alle immagini salvate seleziona la casella offline nel GIS. La scelta persiste. OPSEC rigoroso disabilita il caricamento automatico. I servizi aggiuntivi di GIS mantengono le rispettive autorizzazioni. Prima di partire controlla che la zona sia visibile ai livelli di zoom che userai. I punti interrogativi indicano immagini mancanti. La visualizzazione non garantisce la disponibilità di un’intera area offline.

## Orientarsi e registrare

Dalla 0.21, con la cronologia attiva, **Riapri sull’ultimo punto GPS** conserva sul telefono l’ultima posizione valida ricevuta in diretta dalla mappa. Alla riapertura ritrovi quella zona anche senza avviare il GPS. Per vedere la posizione attuale usa **GPS**. Un waypoint, il bersaglio R/B o lo spostamento manuale della mappa lasciano invariato il punto salvato. La registrazione della traccia in background è indipendente.

Per dimenticare il punto disattiva **Riapri sull’ultimo punto GPS** nelle impostazioni. Dopo la riattivazione serve una nuova posizione. Anche la cancellazione della cronologia rimuove il punto. Il livello di zoom mostra un decimale e mantiene la precisione usata dalla mappa.

Il pulsante con quattro angoli in alto a sinistra sulla mappa attiva **Tutto schermo**. Il titolo, le barre GIS e gli indicatori di stato si nascondono. Durante REC scorri in orizzontale la riga dei dati GPS per vedere i campi selezionati. Tocca di nuovo i quattro angoli per ritrovare i comandi, compresi Pausa e Termina. La registrazione continua durante il cambio di vista.

La freccia in alto a destra sulla mappa nasconde o mostra i comandi laterali, da **Livelli** a **GPS**. La scelta resta su questo dispositivo. Puoi spostare la mappa anche con la barra chiusa. La registrazione continua.

GIS si apre con il pannello traccia ridotto. In alto a sinistra, **Avvia** registra subito e mostra i dati. **Apri** mostra il pannello senza registrare. Durante REC la freccia in alto a destra libera la barra degli strumenti senza interrompere la traccia. Tocca **REC** per rivedere i dati. Dopo una pausa, **Riprendi** riapre il pannello.

1. Scegli **Solo GPS** per orientarti senza salvare punti. Il rilevamento finisce quando l’app passa in background. Per registrare scegli **Avvia traccia**. Al primo utilizzo consenti la posizione durante l’uso. Per una migliore precisione abilita Posizione esatta.
2. Attendi un segnale recente e, durante REC, controlla che il contatore dei punti aumenti. La linea verde acqua segue la traccia. Il punto blu indica la posizione recente. La freccia indica la direzione di marcia ricavata dal movimento, quando disponibile. Il grigio indica un dato passato. La vista della mappa ha il nord in alto.
3. Trascina la mappa per esplorare. Premi **Segui** per tornare alla tua posizione. Puoi cambiare zoom. La distanza GPS è una stima e può aumentare anche da fermi. La funzione aiuta a orientarsi sulla mappa. Non calcola indicazioni vocali o una rotta automatica.
4. Durante REC puoi passare a un’altra app e spegnere il display. Quando torni, GIS rilegge i punti mancanti direttamente dall’archivio del telefono e riprende il centraggio. Evita di chiudere forzatamente l’app. Perdita del segnale, esaurimento dello spazio o della batteria, revoca dei permessi e terminazione del processo possono interrompere la registrazione.
5. **Pausa** ferma il rilevamento e **Riprendi** apre un nuovo segmento. Dopo una chiusura imprevista, riapri la traccia sospesa e riprendi esplicitamente o concludila. Nessuna posizione mancante viene ricostruita.
6. Premi **Termina** e conferma. La traccia salvata resta visibile. Puoi nasconderla oppure selezionarne un’altra da **Tracce → Mostra sulla mappa** quando non c’è una sessione in corso. Con **Solo GPS** puoi confrontare la tua posizione con un percorso già registrato.
7. Per una copia esterna, apri la traccia e scegli **Esporta GPX**. Scegli **Su iPhone** per salvarla in locale. Il GPX contiene posizioni e orari in chiaro. Oltre i 50.000 punti esporta tutte le parti. Nel GIS di un altro dispositivo usa **Importa GPX/KML/KMZ · 50.000**. La rimozione di una traccia dall’archivio richiede conferma e lascia intatte le copie esportate. L’archivio SQLite è escluso dal backup. Disinstallando l’app si perdono i dati locali.

## Mappe online e waypoint rapidi

Dalla 0.16, scegli il livello in **Livelli**. Le mappe OSM, CARTO, CyclOSM, OpenTopoMap ed Esri caricano automaticamente i riquadri visibili da Internet. Google Satellite, Bing e Navionics usano il VPS via Tailscale. **Solo mappe salvate** interrompe il caricamento dei livelli gestiti. OPSEC rigoroso è sospeso per decisione del proprietario.

**CARTO Voyager** nella 0.21 usa la chiave personale. Apri **Traccia → Impostazioni
GPS e mappe → CARTO Voyager**, incolla la chiave e tocca **Salva chiave**. La chiave
si conserva nel Portachiavi dell’iPhone. I riquadri già salvati restano disponibili
anche in modalità **Solo mappe salvate**. La chiave si richiede dal [sito CARTO](https://www.carto.com/basemaps/apikey/).

Nella 0.21 apri **Traccia** anche a registrazione ferma. **Ricentra** riporta la vista al punto di riferimento. Durante la navigazione, dopo aver trascinato la mappa, usa **Segui** per tornare alla posizione GPS.

**Nuovo punto** ti consente di scegliere un punto toccando la mappa per leggerne le coordinate. Puoi annullare la scelta. Per memorizzare la posizione GPS usa **Salva waypoint**. Il comando **Waypoint** sulla barra laterale rimane disponibile per l’archivio.

**R/B** usa sulla mappa la linea, la freccia e la
distanza di **Misura distanza**. La partenza segue il GPS e il bersaglio si
sceglie con un tocco oppure si sposta trascinando il punto finale. Per salvarlo,
apri il menu di **Salva waypoint** e scegli **Salva bersaglio R/B**, oppure tieni premuto sul punto finale
per un secondo. **Misura distanza** nella barra della mappa misura ancora fra
due punti scelti liberamente.

Dalla 0.14 i pulsanti GPS della mappa possono richiedere una posizione anche con la traccia in pausa. Dopo il fix puoi salvare il waypoint. Per tornare ai comandi della traccia premi **Ferma GPS**, quindi **Riprendi** quando vuoi ricominciare a registrare.

Se manca una posizione recente, **Salva waypoint** attende fino a 20 secondi e salva il punto alla prima posizione valida. Tocca di nuovo lo stesso pulsante per annullare la richiesta. Passare in background annulla l’attesa. Il GPS avviato dal waypoint si ferma alla fine della richiesta, così dopo un waypoint in pausa puoi usare subito **Riprendi**. Il GPS già acceso per orientarti o registrare continua a funzionare.

Se l’archivio waypoint è pieno o in sola lettura, il messaggio compare subito, prima dell’attesa del GPS. L’app conferma il salvataggio dopo aver riletto le coordinate e il nome del punto dall’archivio locale.

## Controllare gli intervalli di una traccia salvata

Nella 0.21, da **Tracce → traccia salvata → Intervalli GPS**, apri **Segmenti GPS**. Puoi farlo anche dopo **Verifica fascia** per vedere solo i punti dei minuti scelti. Sfoglia 25 segmenti alla volta con le frecce e tocca **Fine** per tornare al riepilogo.

Per ciascun segmento leggi il numero originale, i punti e gli orari locali. Con più punti vedi anche il tempo dal primo all’ultimo. I segmenti senza punti vengono saltati e i successivi conservano il loro numero. Il distacco dal segmento precedente riguarda solo i punti della selezione e continua da una pagina all’altra. Gli orari da soli non spiegano il motivo di un’interruzione.

**Distanza GPS** mostra la distanza di ciascun segmento e il totale di tutte le pagine. Quando scegli una fascia, contano solo le coppie di punti consecutivi che rientrano entrambe nella fascia e nello stesso segmento. Se metti in pausa la traccia e ti sposti, il tratto tra l’ultimo punto prima della pausa e il primo dopo la ripresa resta escluso. Un punto da solo vale zero metri. Il calcolo usa la posizione orizzontale e ignora la quota.

Se una posizione o il suo dato di precisione sono illeggibili, il dettaglio mostra **Non disponibile** per quel segmento e per il totale che lo include. Nella scheda generale resta il valore salvato dal registratore. **Copia riepilogo GPS** mantiene solo le informazioni sugli orari.

Dalla 0.11 apri **Tracce**, scegli una traccia salvata e tocca **Intervalli GPS**. Puoi controllare gli orari sul telefono senza esportare un file. Il primo e l’ultimo punto indicano quando ci sono campioni effettivi. Il numero di segmenti considera soltanto quelli con almeno un punto.

- **Attesa più lunga nello stesso segmento** mostra il tempo fra due punti consecutivi dello stesso segmento. Può evidenziare un intervallo anche dove la linea appare continua.
- **Intervallo più lungo tra segmenti** confronta l’ultimo punto di un segmento con il primo del successivo. Può comprendere una pausa volontaria, una ripresa dopo una chiusura o un intervallo superiore a 60 secondi. A 60 secondi esatti la registrazione nello stesso segmento continua.

Gli orari sono locali, con precisione al millisecondo. In caso di parità viene indicato il primo intervallo. Con un solo punto non si può calcolare un intervallo. Il riepilogo mostra i massimi e non distingue le cause o lo stato dello schermo. Per esaminare tutti i punti di un periodo specifico conserva il GPX in locale.

Dalla 0.12 puoi espandere **Intervalli da 10 s in su** per vedere quanti distacchi raggiungono quella durata e i cinque più lunghi con i relativi orari. L’elenco indica se ciascuno attraversa due segmenti, come accade anche con una pausa volontaria. Confronta gli orari con le fasi della prova sul telefono.

Dalla 0.21, dopo aver aperto una traccia salvata sulla mappa, usa **Inquadra traccia**
nel pannello traccia. **Intera traccia** adatta lo zoom al percorso salvato e
**Vai alla partenza** e **Vai all’arrivo** inquadrano il primo e l’ultimo campione
registrato. L’inquadratura resta ferma anche
se il GPS è attivo. Con **Segui** puoi tornare alla tua posizione.

Nella 0.21 apri **Tracce salvate**, scegli una traccia e tocca **Aggiungi nome**.
Puoi inserire fino a 80 caratteri, cambiare il nome con **Modifica nome** o ripristinare
il titolo originale. Il numero rimane visibile anche quando due tracce hanno lo stesso nome.
Puoi cercare per nome, numero o parte della data visualizzata. Svuota la ricerca per rivedere
tutte le tracce. Il nome resta sul dispositivo ed è incluso nei nuovi GPX esportati.

Dalla 0.21, **Copia riepilogo GPS** salva negli appunti numero di punti, primo e ultimo orario
e gli intervalli del riepilogo. Gli orari includono il fuso e i millisecondi. Il testo omette
le coordinate e il nome personalizzato.

Nella 0.21, in **Intervalli GPS**, tocca **Verifica fascia oraria**, scegli data e ora di inizio e fine e premi **Verifica fascia**. Puoi selezionare anche un solo minuto o una fascia che attraversa la mezzanotte. I due minuti estremi sono inclusi per intero. Controlla lo scarto da UTC mostrato accanto agli orari, soprattutto al cambio dell’ora.

La verifica legge i punti salvati nella fascia, segnala eventuali attese ai bordi e distingue gli intervalli nello stesso segmento da quelli tra segmenti. Puoi copiare il riepilogo degli orari senza coordinate. Per interpretarlo, annota quando hai bloccato lo schermo, usato un’altra app o messo in pausa la registrazione. Gli orari dei campioni da soli non identificano la causa di una pausa.

## Progetto e isolamento

Aprire [TMARTracce.xcodeproj](TMARTracce.xcodeproj/project.pbxproj) dentro il checkout o nella cartella completa estratta dallo ZIP. Mantenere la struttura delle directory e il file HTML alla radice. Componenti iOS di sistema, senza nuovi pacchetti. Usare Xcode 27.2 per riprodurre il collaudo. Il progetto non contiene un team o credenziali. Per l’uso fisico servono consenso, [firma e profilo Xcode](https://developer.apple.com/documentation/xcode/running-your-app-on-simulated-or-physical-devices). Non includere profili, database, GPX personali o coordinate nei commit.

- [Recorder.swift](Sources/Recorder.swift) usa Core Location avviato in primo piano, con indicatore e permesso durante l’uso. [Apple documenta la prosecuzione in background](https://developer.apple.com/documentation/corelocation/cllocationmanager/allowsbackgroundlocationupdates).
- [Journal.swift](Sources/Journal.swift) conserva tracce e punti in SQLite con commit per gruppo, ordine temporale e separazione dopo pause o buchi oltre 60 secondi. La [protezione dopo il primo sblocco](https://developer.apple.com/documentation/foundation/fileprotectiontype/completeuntilfirstuserauthentication) permette l’uso con display bloccato, con protezione inferiore alla modalità che chiude l’accesso a ogni blocco.
- [App.swift](Sources/App.swift) gestisce comandi, stato, archivio ed esportazione tramite File. [GISMap.swift](Sources/GISMap.swift) carica in WebKit il monolite 345 locale completo solo dopo verifica di dimensione e SHA-256. Nessuna navigazione verso documenti remoti. [Live.js](Live.js) aggiunge la linea e il punto nel piano cartografico di GIS. Le coordinate passano come argomenti numerici alla vista locale. Il registratore non esegue richieste di rete o esportazioni automatiche. La pagina locale può chiedere al componente nativo riquadri Google, Bing e Navionics con indici interi validi. Il client usa HTTP sulla porta 5000 all’interno del tunnel Tailscale, verifica la rotta locale, rifiuta i redirect e controlla il tipo e le dimensioni delle immagini JPEG o PNG. L’eccezione ATS riguarda un solo indirizzo privato. Se cambia l’indirizzo del VPS occorre aggiornare il client e la configurazione ATS.

Per confrontare gli orari di una prova sul campo con i campioni registrati, usa il [controllo locale per finestre](Tests/field_gpx.py) con il GPX o una copia del registro SQLite. Per ogni fase restituisce il numero di punti e gli orari del distacco massimo entro la finestra. Se i campioni lo permettono, indica se il distacco cade nello stesso segmento, tra segmenti o al confine tra file GPX. Il cambio di segmento da solo non identifica la causa. Il riepilogo omette le coordinate.

Per verificare i due waypoint usa il [controllo LocalStorage](Tests/field_waypoints.py)
su una copia privata della cartella WebKit di GIS acquisita a fine prova. Conserva
`localstorage.sqlite3` e l’eventuale `localstorage.sqlite3-wal` nella stessa cartella.
Usa `--finestra gps INIZIO FINE` per **Salva GPS** e `--finestra rb INIZIO FINE`
per il waypoint sul bersaglio. Inserisci data, ora e fuso ISO 8601. Il riepilogo
include gli estremi e mostra solo conteggi e orari. Per confermare che **Salva GPS**
è stato usato in pausa, confronta il suo orario con la finestra di pausa indicata
dall’operatore e con i campioni della traccia.

## Verificare i dati dopo un aggiornamento in posto

Prima di installare, acquisisci una copia privata delle cartelle `TMAR`, `WebKit`
e `Preferences` di GIS, inclusi i file associati di SQLite. Sul Mac esegui
`python3 -B apps/ios/TMARTracce/Tests/check_upgrade_backup.py /percorso/prima`.
Il controllo verifica che siano leggibili il registro delle tracce e l’archivio waypoint.
Dopo l’installazione acquisisci una seconda copia prima di aprire GIS e aggiungila
come ultimo argomento. Il confronto controlla nomi e contenuto dei file nelle tre
cartelle. Segnala la cartella coinvolta e lascia intatte entrambe le copie.
Una differenza nei file tecnici di WebKit richiede un controllo prima di
attribuirla alla perdita di dati.

## Ripetere il collaudo sul Mac

Da Mac o Windows, `node apps/ios/TMARTracce/Tests/map_actions.cjs` verifica con dati sintetici il caricamento dei livelli, il salvataggio dei waypoint e il calcolo R/B. La prova usa il JavaScript dell’app con rete, interfaccia e archivio simulati. La visualizzazione e i tocchi su iPhone richiedono una prova sul dispositivo.

Sul Mac, `python3 -E -s -S -B apps/ios/TMARTracce/Tests/check.py --web-map` carica la pagina GIS incorporata in viste WebKit temporanee. Verifica la mappa in verticale e in orizzontale, i comandi spostati nella scheda Traccia, i waypoint della 0.19, il salvataggio in pausa, lo zoom e la riapertura prima e dopo la cancellazione del punto. Il test blocca i servizi esterni, disabilita la geolocalizzazione e usa posizioni simulate.

Il dispositivo di riferimento è **iPhone 12 Pro Max**. Dalla radice del checkout Git, con le due versioni storiche del documento HTML già presenti nella cronologia locale, eseguire

```sh
python3 -E -s -S -B apps/ios/TMARTracce/Tests/check.py --local
```

Questa modalità compila la Release iPhone senza firma. Verifica le risorse incorporate, i permessi dichiarati, il registro SQLite e l’esportazione con dati sintetici. WebKit su Mac legge i GPX con i lettori 337 e 345 verificati tramite SHA-256. La prova non avvia simulatori, non installa l’app e non misura la continuità del GPS.

Per la prova completa omettere `--local`. Serve un runtime iOS 18 o successivo che supporti esplicitamente iPhone 12 Pro Max. Il comando usa il più recente compatibile già installato. Se manca, si ferma prima della compilazione senza cambiare modello o scaricare componenti. La prova costruisce le app Release senza firma per i due SDK e un eseguibile dedicato al simulatore. Crea e rimuove esclusivamente il proprio simulatore temporaneo. Verifica anche la traccia simulata sulla mappa locale integrale e il suo GPX. Il codice di pilotaggio è escluso dal target di distribuzione.

Con `--satellite` la prova usa il VPS reale e la vista iniziale di un simulatore pulito per controllare Google, Bing, zoom e riapertura dalla cache. Richiede Tailscale sul Mac. Le altre prove non attivano il caricamento automatico dal VPS.

Con `--map` lo stesso comando verifica separatamente la lettura delle coordinate, lo zoom, la segnalazione di immagini mancanti, una griglia sintetica caricata in IndexedDB nel solo simulatore, il ripristino della linea e il GPS sopra una traccia salvata. Il codice richiede un Mac con il simulatore indicato. Non sono necessarie credenziali Apple per queste prove.

La prova con display virtuale spento non riproduce il blocco con codice del telefono. Le misure del simulatore non stabiliscono autonomia, precisione sul campo o affidabilità del dispositivo fisico.
