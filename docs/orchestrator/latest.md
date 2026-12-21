# TMAR GIS Tool · ultimo passaggio

15 dicembre 2026, Amman · [Installazione 0.11](inbox/2026-12-15_2355_gis-ios-011-install.md) · [Evidenza](evidence/2026-12-15-gis-ios-intervals/IPHONE_INSTALL.md) · [Stato vivo](../FRONTIER.md)

La 0.11, build 11, è installata su iPhone 12 Pro Max. Archivio delle tracce verificato prima e dopo, con corrispondenza byte per byte. Prossima prova fisica in movimento con blocco schermo e cambio app. Web 337 in esercizio, 345 unica candidata e 337E di sola emergenza. Fase 2 sospesa. R2 STOP.

16 dicembre 2026. La 0.11 (11) è stata reinstallata in posto su iPhone 12 Pro Max con il profilo annuale Apple. La scadenza è il 16 dicembre 2027 alle 00:43, ora di Amman. L’archivio verificato prima e dopo è identico byte per byte. La prova GPS sul campo resta aperta. [Verifica della firma annuale](evidence/2026-12-15-gis-ios-intervals/IPHONE_PAID_SIGNING.md).

Il [protocollo per la prova in movimento](evidence/2026-12-15-gis-ios-iphone-010/IPHONE.md) include il controllo locale dei campioni nelle singole finestre. I casi sintetici sono stati verificati sul Mac. Prova fisica ancora aperta.

La 0.12, build 12, aggiunge al riepilogo delle tracce i cinque intervalli più lunghi da 10 secondi in su. Compilazione Release senza firma, test del registro sintetico, ordinamento dei distacchi e lettura dei GPX 337 e 345 superati su Mac con Xcode 27.2. Installata la 0.11. Prova fisica e verifica della nuova vista su telefono aperte.

La 0.12 build 12 è installata con archivio verificato. La 0.13 build 13 prepara il caricamento di Esri, OpenStreetMap OSMF e CARTO con consenso limitato al livello, oltre a Salva GPS e WP R/B. Compilazione locale, regressioni di archivio e GPX e controlli JavaScript superati. Verifica della 0.13 sul dispositivo aperta. [Aggiornamento 0.12](evidence/2026-12-15-gis-ios-intervals/IPHONE_012_INSTALL.md).

La 0.13 build 13 è installata su iPhone 12 Pro Max. L’archivio è identico byte per byte prima e dopo. Restano da provare Esri, OSM, waypoint rapidi e GPS in movimento a schermo bloccato. [Evidenza](evidence/2026-12-15-gis-ios-intervals/IPHONE_013_INSTALL.md).

La 0.14 build 14 abilita la richiesta di una posizione per i waypoint anche con la traccia in pausa. La registrazione resta sospesa. Compilazione Release senza firma, registro e GPX verificati in locale. Il caso di regressione sul simulatore richiede un runtime compatibile con il 12 Pro Max, assente sul Mac. La 0.13 resta installata per il collaudo sul campo.

La 0.14 build 14 firmata con profilo annuale è installata su iPhone 12 Pro Max. Il database delle tracce e i file WebKit, incluso LocalStorage, coincidono byte per byte prima e dopo. Restano da provare sul telefono Esri, OSM, waypoint con traccia in pausa e GPS durante il blocco schermo. [Evidenza](evidence/2026-12-15-gis-ios-intervals/IPHONE_014_INSTALL.md).

La 0.15 build 15 prepara l’attesa del fix dopo un solo tocco sui waypoint rapidi, con annullamento e limite di 20 secondi. Test rinviati su richiesta dell’operatore. La 0.14 resta installata. Nella prova precedente il waypoint non risultava nel database WebKit riletto dal Mac. La causa della mancata persistenza resta da chiarire.

La 0.15 conferma il salvataggio rapido solo dopo aver riletto dall’archivio l’identificativo, il nome e le coordinate. Distingue archivio in sola lettura, archivio pieno, punto coincidente con l’ultimo waypoint ed errore di scrittura. Resta da collaudare la persistenza dopo aver chiuso e riaperto l’app, anche durante la pausa della traccia.

Il controllo di scrittura ora precede la richiesta GPS, con esito immediato se l’archivio è pieno o in sola lettura. Lo stesso limite di 15 secondi per l’età della posizione si applica al tocco e alla fine dell’attesa. Collaudi rinviati fino al prossimo collegamento dell’iPhone.

La richiesta GPS del waypoint ha un ciclo di vita distinto dalla navigazione e dalla registrazione. Il GPS temporaneo termina al fix, all’annullamento o alla scadenza. La posizione usata dal modulo R/B resta fissata quando il modulo si apre. Da verificare su iPhone il ritorno a Riprendi con la traccia in pausa e la prosecuzione del GPS se era già attivo prima del waypoint.

17 dicembre 2026. La 337 originale risponde via HTTPS. Pagina ricevuta e verificata integralmente dal Mac al secondo tentativo, primo tentativo scaduto e misura Windows completa. Pacchetto 345 rigenerato sul Mac sulla revisione GitHub osservata. Fase 2 sospesa e R2 in STOP. [Verifica VPS](evidence/2026-12-17-gis-v2-live-check/REPORT.md).

17 dicembre 2026. Cinque risorse della 337 integre sulla porta interna e non disponibili sull’origine privata HTTPS. La parità dei sei file via HTTPS resta aperta prima della prima pubblicazione. [Verifica HTTP e HTTPS](evidence/2026-12-17-gis-v2-live-assets/REPORT.md).

17 dicembre 2026. Baseline Nginx del VPS rilevata in sola lettura. Frammenti invariati rispetto al collaudo locale. Inserimento separato del frammento asset e inversione esatta verificati in memoria. Modifica del gateway e pubblicazione ferme ai rispettivi gate. [Riscontro VPS](evidence/2026-12-17-gis-v2-gateway-baseline/REPORT.md).

18 dicembre 2026. La 0.15 build 15 firmata con profilo annuale è installata in posto su iPhone 12 Pro Max. Tracce, WebKit e preferenze identici byte per byte prima e dopo. Resta il collaudo fisico. [Installazione 0.15](evidence/2026-12-15-gis-ios-intervals/IPHONE_015_INSTALL.md).

18 dicembre 2026. La 0.16 build 16 carica automaticamente il livello selezionato su iPhone. Per la consultazione di OSM HOT, CyclOSM, OpenTopoMap, Esri Topografica, Esri Strade, Ombreggiatura, Rilievo e Navionics la scelta del livello basta. Il client nativo usa il percorso PNG Navionics già disponibile sul VPS via Tailscale. Solo mappe salvate e OPSEC rigoroso continuano a limitare il caricamento. Verificati riquadri campione da tutti i fornitori richiesti, inclusi PNG Navionics 256 × 256 dal VPS, test JavaScript, compilazione Release, SQLite, GPX e WebKit su Mac. La 0.16 è firmata con il profilo annuale e pronta sul Mac. iPhone non raggiungibile al controllo. La 0.15 resta installata e il riscontro sul dispositivo è aperto. [Modifica](https://github.com/mrhz1973/cursor-coordinate-converter/commit/2c955a0e73850a97dd1f9313cb4ff2c7d7397245).

18 dicembre 2026. L’operatore sospende OPSEC e chiede di conservare il codice per una possibile ripresa futura. [Regola di sviluppo](../../AGENTS.md#priorità-di-sviluppo--18-dicembre-2026). La stessa 0.16 ancora in preparazione ignora anche una vecchia preferenza OPSEC attiva e nasconde il controllo su iPhone. Solo mappe salvate resta disponibile.

18 dicembre 2026, Amman. Installazione in posto di GIS 0.16 build 16 con OPSEC sospeso su iPhone 12 Pro Max, revisione 4986e3d. Profilo Apple annuale verificato, scadenza 16 dicembre 2027 alle 00:43:23 locali. Backup privati sul Mac, SQLite integro e dati delle tracce, WebKit (incluso LocalStorage) e preferenze identici byte per byte prima e dopo. Restano da provare sul telefono i livelli e il GPS in background.

19 dicembre 2026, Amman. Installazione in posto di GIS 0.17 build 17 su iPhone 12 Pro Max, revisione b138c4d. Verificati firma annuale, catalogo e metadati della nuova icona Home. Backup privati sul Mac, SQLite integro e dati delle tracce, WebKit (incluso LocalStorage) e preferenze identici byte per byte prima e dopo.

19 dicembre 2026, Amman. Operatore conferma che nella 0.17 le mappe si vedono e non si bloccano. La 0.18 build 18 sostituisce il modulo manuale con R/B GPS sulla mappa, aggiorna distanza e rilevamento a ogni fix e mantiene Misura distanza per i due punti. Barra laterale da 68 a 60 px con controlli principali da almeno 44 px. Corretta la sequenza Ferma GPS e nuovo waypoint. Verificati tocco, pan, pausa, doppio tocco e nuovo fix con dati sintetici. Release, SQLite, GPX e WebKit verticale e orizzontale superati sul Mac dopo aver incluso il catalogo icone nel progetto temporaneo di test. Build firmata e pronta. iPhone resta sulla 0.17. La prova reale del nuovo R/B resta aperta.

19 dicembre 2026, Amman. GIS Tool 0.18 build 18 con R/B GPS su mappa installata in posto su iPhone 12 Pro Max dalla revisione ee3e673. Profilo Apple verificato. Backup privati sul Mac, SQLite integro e archivi di tracce, WebKit (incluso LocalStorage) e preferenze identici byte per byte prima e dopo. Resta la verifica del R/B con posizione in movimento.

19 dicembre 2026, Amman. GIS Tool 0.19 build 19 salva il bersaglio R/B come waypoint dopo un secondo di pressione. Verificati coordinate esatte salvate, rilascio anticipato, trascinamento e sostituzione del riquadro. Collaudi SQLite, GPX e WebKit verticale e orizzontale superati sul Mac. Build Release con firma verificata e pronta. La 0.18 è installata sul telefono. Il gesto della 0.19 resta da provare sul dispositivo.

19 dicembre 2026, Amman. GIS Tool 0.19 build 19 installata in posto su iPhone 12 Pro Max dalla build firmata della revisione f49c04d. Versione e build confermate dal dispositivo. Backup privato sul Mac, registro SQLite integro e dati delle tracce, WebKit (incluso LocalStorage dei waypoint) e preferenze identici byte per byte prima e dopo. GPS in background, waypoint in pausa e pressione sul bersaglio R/B da verificare sul campo.

19 dicembre 2026, Amman. Esteso il controllo locale per la prova sul campo della 0.19. Il riepilogo per fase indica i punti interni e gli orari del massimo distacco entro la finestra, con distinzione fra stesso segmento, passaggio di segmento, confine fra file GPX e copertura insufficiente. Verificato sul Mac con GPX e SQLite sintetici, compresa la lettura senza modifica della copia. GPS a schermo bloccato, salvataggio in pausa e pressione sul bersaglio R/B in attesa degli orari e della prova sul dispositivo.

19 dicembre 2026, Amman. GIS Tool 0.20 build 20 aggiunge Salva bersaglio accanto alla misura R/B dopo la scelta del punto. Il comando e la pressione prolungata usano lo stesso salvataggio verificato. Test JavaScript di posizione esatta, archivio in sola lettura, scrittura fallita, doppio gesto consecutivo e fix assente superati. WebKit verticale e orizzontale, SQLite, GPX e firma Release verificati sul Mac. La 0.19 resta installata per la prova sul campo. Il nuovo comando resta da provare su iPhone.

19 dicembre 2026, Amman. Aggiunto il controllo locale dei waypoint dalla copia WebKit di GIS. Verificati con dati sintetici il WAL, gli orari inclusivi, i due tipi di waypoint e la copia invariata. La 0.19 resta installata per il collaudo e la 0.20 firmata resta il prossimo aggiornamento.

2026-12-19. Aggiunto il controllo delle copie iPhone per il passaggio alla 0.20. Valida integrità e coerenza del registro tracce, leggibilità del payload waypoint e uguaglianza byte per byte di TMAR, WebKit e preferenze. Verificato con le copie private del passaggio alla 0.19 e con differenze sintetiche. 0.19 installata, 0.20 firmata pronta dopo la prova sul campo.

2026-12-19. Ramo iPhone 0.21 build 21. Aggiunto Copia riepilogo GPS alla vista Intervalli GPS. Il testo contiene punti, segmenti e orari ISO con fuso e millisecondi, senza coordinate. Release senza firma, test registro e lettura GPX 337/345 superati sul Mac. Verifica del tocco su iPhone aperta. La 0.19 resta installata e la 0.20 firmata resta il prossimo aggiornamento.

2026-12-19. Ramo iPhone 0.21. Aggiunta la ricerca in Tracce salvate per numero o data visualizzata. Il filtro conserva ordine e accesso a dettaglio, mappa, esportazione e riepilogo. Verificati filtro su dati sintetici, Release iOS senza firma, registro e GPX su Mac. La prova su iPhone resta aperta. La 0.20 resta il prossimo aggiornamento.

2026-12-19. Ramo iPhone 0.21. Vai alla partenza inquadra il primo campione della traccia salvata visibile e sospende il centraggio GPS. Segui ripristina il centraggio. Verifica WebKit verticale e orizzontale con 2049 campioni in due blocchi, regressioni JavaScript, build Release senza firma, registro e GPX superati sul Mac. Prova del comando su iPhone aperta. La 0.20 firmata resta il prossimo aggiornamento.

2026-12-19. Ramo iPhone 0.21. Il menu Inquadra traccia offre Intera traccia e Vai alla partenza. Verificati in WebKit verticale e orizzontale antimeridiano, spazio per la barra, singolo punto e ricezione a blocchi. Release senza firma, SQLite e GPX verificati sul Mac. Verifica su iPhone aperta. La 0.20 firmata resta il prossimo aggiornamento.

2026-12-19. Ramo iPhone 0.21. Inquadra traccia include Vai all’arrivo, che centra l’ultimo campione dopo il caricamento di tutti i blocchi e resta fermo durante nuovi fix. Verificati in WebKit verticale e orizzontale una traccia di un punto e una di 2049 punti in due blocchi, con fix distante. Release senza firma, JavaScript, SQLite e GPX verificati sul Mac. Verifica su iPhone aperta. La 0.20 firmata resta il prossimo aggiornamento.

2026-12-19. Ramo iPhone 0.21. Rimossi dalla mappa i comandi aggiuntivi R/B, Salva GPS e Salva bersaglio. Nel pannello Traccia R/B usa il disegno di Misura distanza con origine GPS, tocco e trascinamento del bersaglio. Salva waypoint è nel pannello Traccia. Verificati comandi e archivio con JavaScript, visualizzazione in WebKit verticale e orizzontale, antimeridiano, build Release senza firma, SQLite e GPX. Resta la prova su iPhone. La 0.19 resta sul telefono e la 0.20 firmata resta il prossimo aggiornamento.

2026-12-19. Ramo iPhone 0.21. Aggiunto collaudo di riapertura WebKit 0.19 → 0.21 con due viste temporanee e archivio condiviso privato. Verificati due waypoint sintetici creati con la 0.19 (GPS e R/B), integri nello stato e in LocalStorage della 0.21, in verticale e in orizzontale. La build firmata df2081a è utilizzabile per il prossimo aggiornamento e il suo JavaScript coincide col sorgente. Nessuna installazione su iPhone.

2026-12-19. Ramo iPhone 0.21. Dopo la riapertura di archivio sintetico dalla 0.19, provato in WebKit il salvataggio dal pannello con traccia in pausa: fix vecchio ignorato, nuovo fix salvato una sola volta, due waypoint esistenti intatti. Regressione JavaScript superata. La prova del registratore nativo sul telefono resta aperta. Nessuna modifica alla build firmata.

2026-12-20. Ramo iPhone 0.21. CARTO Voyager usa una chiave personale inserita in GPS e mappe e conservata nel Portachiavi. Richieste autenticate solo per i riquadri Voyager, con rispetto della modalità Solo mappe salvate. Verifiche con chiave sintetica, WebKit, SQLite, GPX e firma superate sul Mac. Resta la prova con chiave reale. La 0.19 resta sul telefono fino al collaudo.

21 dicembre 2026, Amman. [iPhone 0.21 build 21](https://github.com/mrhz1973/cursor-coordinate-converter/commit/b4d35b5671a5f3c52acd3247fc6c9ea34735bb61) sul ramo dedicato. La mappa ritrova l’ultimo punto GPS valido ricevuto in diretta, con cronologia e preferenza attive. Le posizioni ricevute in ritardo dopo la cancellazione vengono escluse dalla memoria. Zoom al decimo. Tolte le tre scorciatoie laterali ereditate dalla 345. Ricentra, Nuovo punto e R/B sono in Traccia. Salva waypoint e Nuovo punto restano distinti. La scelta del punto si annulla passando a Misura. Il documento 345 incorporato è invariato.

Verifiche locali del 21 dicembre con dati sintetici. In Edge con interazione tattile simulata riusciti Nuovo punto, cambio di strumento nei due ordini, Ricentra senza avviare il GPS e aggiornamento della linea R/B al movimento. Prove WebKit in verticale e orizzontale, incluse riapertura, cancellazione, zoom e conservazione dei waypoint nel passaggio da 0.19. Xcode 27.3, compilazione senza firma, archivio e GPX verificati. Nel simulatore iPhone 12 Pro Max con iOS 27.2, riapertura della pagina incorporata, zoom, trascinamento, pausa, ripresa e ritorno alla mappa riusciti. Con un’altra app in primo piano e schermo spento, 20 campioni sintetici registrati in 20 secondi. Nessuna risorsa esterna osservata. Simulatore temporaneo rimosso. Resta la prova fisica di GPS in background e dei waypoint sulla 0.19 prima del passaggio diretto alla 0.21. Nessuna installazione né modifica sul telefono o sul VPS. Nessun uso di GitHub Actions.

## 2026-12-21 · iPhone 0.21 · verifica di una fascia nella traccia salvata

Sul ramo `codex/ios-021-gps-summary` la revisione `ca189044179ed65db5942cbf2a0f04aa86213b8e` aggiunge **Tracce → traccia salvata → Intervalli GPS → Verifica fascia oraria**. I minuti estremi sono inclusi. Il riepilogo distingue attesa iniziale e finale, intervalli nello stesso segmento e separazioni tra segmenti. Mostra gli scarti da UTC e permette la copia dei soli tempi su richiesta. Nessuna migrazione o modifica al formato GPX, al registratore o alla pagina incorporata.

Prove su Mac con Xcode 27.3 e dati sintetici. Build Release 0.21 (21) senza firma e controllo locale superati, compresi i casi a cavallo della mezzanotte, fascia vuota, paginazione, interruzione, metadati incoerenti, timestamp non valido o testuale e GPX invariato. Codec 337 e 345 verificati con 7 punti e 4 segmenti e con 50.001 punti in due parti. Revisione indipendente della lettura e dei limiti temporali, poi nuovo collaudo con i controlli di tipo e l’indicazione dei due scarti da UTC. Nessun test fisico o con posizione reale.

L’operatore tiene sul telefono la 0.19 per la prova sul campo. Quando comunicherà gli orari si confronteranno con i campioni, senza dedurre dallo scarto lo stato dello schermo o dell’app in primo piano. Prima di passare direttamente da 0.19 a 0.21 verificare la copia di tracce e waypoint e procedere senza disinstallazione. Nessun intervento sul telefono in questa sessione.

## 21 dicembre 2026 · iPhone 0.21 (21) · nomi delle tracce salvate

[Codice e prove](https://github.com/mrhz1973/cursor-coordinate-converter/commit/84d05f557232af215f71c61c1422fa8f3868299b) sulla base `5ca2c0eb6ce3c801c0e20cb1a6fa2ff51993b6c8`. Dal dettaglio si aggiunge, modifica o ripristina il nome. Il numero rimane disponibile nella ricerca, anche con nomi duplicati o composti da cifre. La ricerca di «2026» trova anche «Giro 2026». Il GPX contiene il nome personalizzato. Il nome del file e il riepilogo degli orari mantengono il numero della traccia. Il salvataggio resta locale, transazionale e separato dai punti.

Prove su copia temporanea sul Mac con Xcode 27.3. Compilazione Release senza firma per iPhone, archivio sintetico compatibile 0.19 invariato alla prima apertura, modifica e ripristino, riapertura, nomi duplicati, ricerca numerica, caratteri XML, errore di scrittura e annullamento. Verificati anche gli intervalli, l’esportazione in due parti da 50.000 e 1 punto e la lettura dei file di riferimento nei lettori 337 e 345. Prove WebKit della mappa in verticale e orizzontale con waypoint preesistenti, aggiunta in pausa, riapertura, cancellazione simulata e zoom. Comandi di prova `Tests/check.py --local`, `Tests/map_actions.cjs` e `Tests/check.py --web-map`.

Nessun accesso al telefono. Restano da provare i comandi sullo schermo fisico. Conservare la 0.19 per la prova all’aperto, attendere gli orari e confrontarli con i campioni. Prima del passaggio diretto alla 0.21 controllare copia e inventario di tracce e waypoint, aggiornare senza disinstallare e confrontare di nuovo i dati. Nessuna installazione della 0.20.

## 21 dicembre 2026 · Segmenti GPS della 0.21

[Sorgente verificata](https://github.com/mrhz1973/cursor-coordinate-converter/commit/729ec62fd655632685c70813018ceeefba3be8c9). Dalla scheda **Intervalli GPS** o dal risultato di **Verifica fascia** si consultano i segmenti con punti. Le pagine da 25 mantengono la numerazione originale e il tempo dal precedente anche cambiando pagina. Nessuna attesa inventata prima del primo campione della fascia. I punti registrati e lo schema restano invariati.

Prove in copia temporanea sul Mac con Xcode 27.3. Compilazione Release senza firma per iPhone e prove dell’archivio superate con `Tests/check.py --local`. Coperti 51 segmenti in tre pagine, filtro, ordine inverso, salto di numerazione, numeri danneggiati, punto singolo, annullamento, archivi di prova invariati, cancellazione isolata e lettura durante una registrazione. Verificati 50.001 punti e lettura GPX nei lettori 337 e 345. Revisione interna indipendente del codice conclusa senza blocchi. Con `Tests/check.py --web-map` e `Tests/map_actions.cjs` superate le prove WebKit della mappa in verticale e orizzontale, waypoint in pausa, riapertura, zoom e R/B.

Nessun accesso all’iPhone. Da provare a mano la navigazione rapida tra pagine. Conservare la 0.19 per la prova all’aperto e confrontare gli orari con i punti salvati. Passare direttamente alla 0.21 solo dopo la prova, con copia e inventario di tracce e waypoint prima dell’aggiornamento senza disinstallazione e riscontro successivo.

## 21 dicembre 2026 · Distanze GPS per segmento e fascia nella 0.21

[Codice verificato](https://github.com/mrhz1973/cursor-coordinate-converter/commit/2e9801c27fbe7d35b4865dbd77eac1b1454611eb). Da **Tracce → traccia salvata → Intervalli GPS → Segmenti GPS** si leggono i metri per segmento e il totale di tutte le pagine. **Verifica fascia** applica lo stesso calcolo ai punti selezionati. I tratti iniziano e terminano nei punti effettivamente registrati, senza collegare i segmenti o interpolare gli estremi. La quota non modifica la distanza. Il dettaglio segnala eventuali dati illeggibili, mentre la scheda generale conserva il totale salvato. Nessuna scrittura nuova, variazione dello schema o modifica degli appunti.

Xcode 27.3 sul Mac, copia temporanea. Release iPhone senza firma e `Tests/check.py --local` superati, con antimeridiano, pausa, limiti di fascia, quota, punto singolo, 51 segmenti, passaggio fra blocchi di 2.048 campioni, 50.001 punti, dati anomali e GPX per i lettori 337 e 345. Superate anche le prove della mappa con `Tests/map_actions.cjs` e `Tests/check.py --web-map`, inclusi waypoint in pausa e riapertura. Revisione interna indipendente senza rilievi bloccanti. Da verificare sul dispositivo la reattività su tracce lunghe e i comandi.

Lasciare la 0.19 sull’iPhone fino alla prova sul campo e al confronto degli orari. Prima del passaggio diretto alla 0.21, verificare la copia e l’inventario di tracce e waypoint, aggiornare senza disinstallare e ricontrollare i dati.
