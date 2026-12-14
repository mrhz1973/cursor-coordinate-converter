# GIS-IOS-MAP-A · Mappa e registratore in una sola app

14 dicembre 2026, Amman · [Base verificata](https://github.com/mrhz1973/cursor-coordinate-converter/commit/322e2672fe6c38ea2cbb137cdbf6dff5f74551c5) · DELICATO

L’operatore vuole vedere posizione e traccia in tempo reale dentro GIS Tool e usare la mappa per orientarsi durante il percorso. Questo aggiorna la [scelta iniziale di scambio manuale](../2026-12-14-gis-ios-tracce-background/DECISION.md) sullo stesso iPhone. Resta un’unica app nativa in sviluppo, con il medesimo identificatore del registratore per evitare un secondo archivio locale. Il nome visualizzato diventa TMAR GIS Tool. Il GPX rimane utile come copia portatile e per altri dispositivi.

## Confini

- La cartografia usa l’HTML 345 del repository, immutato, incluso nel pacchetto al momento della compilazione. Dimensione e SHA-256 sono bloccati nella vista. Un aggiornamento del monolite richiederà la verifica esplicita della nuova impronta e un nuovo collaudo mobile. Nessun server di appoggio, secondo sito, nuovo nome DNS o cambio del runtime web. La 337 online non acquisisce le capacità native.
- Il contenuto caricato proviene dai dati locali con origine riservata non instradabile. L’app nega le navigazioni verso altri documenti e non espone operazioni native richiamabili da JavaScript. [Le chiamate WebKit](https://developer.apple.com/documentation/webkit/wkwebview/callasyncjavascript%28_%3Aarguments%3Ain%3Acontentworld%3A%29) ricevono campioni numerici locali e rispondono con conteggi e stato di visualizzazione. Nessun GPS dentro la pagina. Il registratore conserva l’esclusiva del sensore.
- La sessione parte offline. La cartografia e le altre funzioni di GIS conservano i controlli di consenso della 345. L’utente che abilita la rete espone al fornitore della mappa almeno le aree richieste. Contenuti del sito in Safari, mappe offline e waypoint non vengono migrati. Un’installazione nuova può avere lo sfondo vuoto. Non presumere l’accesso ai servizi cartografici che richiedono il proxy del sito.
- Avvio della posizione solo su scelta esplicita. «Solo GPS» serve per consultazione in primo piano senza registrare punti SQLite, anche sopra una traccia già archiviata. «Avvia traccia» gestisce la registrazione attiva in background. Nel primo caso il passaggio in background ferma il sensore. Nel secondo la vista recupera i punti al rientro, senza riavviare il sensore. Il ripristino dopo terminazione recupera la sessione in pausa.
- La freccia indica il [corso del movimento restituito da iOS](https://developer.apple.com/documentation/corelocation/cllocation/course). La mappa mantiene il nord in alto. Nessuna promessa di svolte vocali, ricalcolo della rotta, accuratezza assoluta, cartografia scaricabile da tutte le fonti o funzionamento a processo chiuso.

## Passo successivo

Verificare la [procedura sul telefono](IPHONE.md) dopo consenso alla firma e installazione. Nessun accesso all’account Apple, profilo personale, rilascio, attività sul VPS o cambiamento alla regola web. Se l’app presenta problemi, terminare la registrazione e conservare i GPX prima di qualunque azione sui dati. L’uso del sito resta indipendente.
