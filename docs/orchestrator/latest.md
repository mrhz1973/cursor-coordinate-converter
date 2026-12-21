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

2026-12-19. L’operatore indica la 0.21 build 21 come prossimo aggiornamento diretto dalla 0.19 dopo la prova sul campo. La 0.19 resta sul telefono fino alla prova. La 0.21 con R/B e waypoint nel pannello Traccia è firmata sul Mac dalla revisione df2081a. Installazione in posto da eseguire dopo verifica sul campo, con backup prima e confronto degli archivi dopo. [Revisione della build](https://github.com/mrhz1973/cursor-coordinate-converter/commit/df2081ad0b1bd307d3d6105edd3d3f9cd02fccc3).

2026-12-20. Il prossimo aggiornamento diretto iPhone dalla 0.19 è la 0.21 build 21 firmata con configurazione CARTO Voyager (revisione ffccf8c). La prova sul campo precede il backup e l’installazione. La chiave personale va inserita in GPS e mappe nella 0.21. [Revisione della build](https://github.com/mrhz1973/cursor-coordinate-converter/commit/ffccf8c83c83ecf400602aaf38e0c76e77670354).

2026-12-20. L’operatore autorizza il rilascio del supporto CARTO Voyager desktop. Backup privato dei sei file della directory pubblica acquisito sul Mac via SSH e verificato contro gli hash VPS e il digest esatto della 337. Il servizio resta sul percorso statico della fase 1. L’unico helper delegato opera sulla vecchia directory Git e non può aggiornare i file statici serviti. La regola della prima pubblicazione resta vincolata alla 345, mentre CARTO è nel candidato 346 revisione 1ff5465. Nessun cambio sul VPS, nessun accesso alla chiave CARTO. La 0.19 iPhone resta in prova.

2026-12-20. L’operatore autorizza lo sblocco e il rilascio della 346 desktop. Riprovata localmente la sequenza 337 → 346 → 337 sul backup privato del VPS. I sei file coincidono con gli hash attesi a ogni risposta HTTP. Sul VPS verificati la 337 esatta via HTTP interno, i permessi di sola lettura della webroot statica per l’account GIS e l’unico helper delegato legato al vecchio checkout. Il percorso amministrativo per la 346 resta indisponibile. Chiave CARTO da configurare dopo il rilascio. 0.19 iPhone conservata per la prova.

2026-12-20 · [Mandato §9 aggiornato](../hosting/gis-runtime-artifact/production-candidate/PHASE2-TRANSITION.md#mandato-9). Il titolare consente un solo tentativo R2 con i controlli di esecuzione applicabili. Al checkpoint la vecchia delega GIS risulta efficace, la 337 risponde su HTTPS e il tentativo è **da prenotare, nessun invio**. Prima di inviare la richiesta amministrativa è obbligatorio [registrare la prenotazione esclusiva su main](inbox/2026-12-20_0351_gis-r2-mandato.md#prenotazione). Una prenotazione aperta consente solo verifiche in lettura a chi riprende la sessione. L’amministratore si autentica nel Terminale del Mac. La correzione HTTPS dei cinque file è separata. In laboratorio superata la sequenza 337 → 345 → 346 → 345 → 346. iPhone 0.19 in attesa della prova sul campo.

20 dicembre 2026 · [Tentativo R2 prenotato](inbox/2026-12-20_gis-r2-prenotazione.md). Riservato alla sessione attuale con il titolare al Mac. Ogni sessione successiva verifica l’esito in sola lettura. Ricevuta in attesa.

20 dicembre 2026 · **R2 chiusa con ripristino verificato. Tentativo consumato.** La delega GIS precedente è attiva. Servizio e proxy operativi, HTTPS 200 e 337 esatta. La cartella del backup esiste e va conservata. Stato di questo tentativo consultabile esclusivamente in lettura. Diagnosi riprodotta con risposte sintetiche. Un eventuale intervento successivo richiede una decisione distinta e un secondo backup. [Rapporto](evidence/2026-12-20-gis-r2-rollback/REPORT.md) · [Esito della prenotazione](inbox/2026-12-20_0406_gis-r2-rollback.md).

20 dicembre 2026 · [R3 prenotata una sola volta](inbox/2026-12-20_gis-r3-prenotazione.md). Il proprietario ha autorizzato un secondo backup e il ripristino automatico. Solo la sessione che ha registrato la prenotazione può inviare la richiesta. Dopo l’invio o il cambio di sessione lo stato è consultabile in sola lettura. R2 chiusa.

20 dicembre 2026 · **R3 chiusa, unico tentativo esaurito.** Connessione chiusa in attesa dell’autenticazione. Delega precedente attiva, backup R2 presente, destinazione R3 assente. 337 e proxy attivi, digest HTTPS esatto. Un nuovo invio richiede una decisione distinta del titolare. [Esito](evidence/2026-12-20-gis-r3/REPORT.md) · [Chiusura della prenotazione](inbox/2026-12-20_0421_gis-r3-chiusura.md).

20 dicembre 2026 · [Nuova autorizzazione R3 riservata alla sessione corrente](inbox/2026-12-20_1128_gis-r3-invio-mac.md). Un solo ulteriore tentativo con secondo backup e ripristino automatico. L’avvio SSH richiede la pressione di Invio da parte del titolare sul Mac.

20 dicembre 2026 · **R3 conclusa con successo. La precedente delega GIS è stata ritirata.** [Esito della prenotazione](inbox/2026-12-20_1133_gis-r3-ritiro-verificato.md) · [Ricevuta e controlli](evidence/2026-12-20-gis-r3-ritiro/REPORT.md). L’unico ulteriore tentativo è consumato. Conservare le due copie distinte R2 e R3. La 337 risponde su HTTPS con il digest previsto. Prossimi passaggi sul gateway e sul canale di fase 2. La 345 precede la 346 con CARTO. Telefono alla 0.19 fino alla prova.

20 dicembre 2026 · **Consegna firmata da Mac. 337 statica ancora in esercizio.** [Stato](inbox/2026-12-20_1216_gis-consegna-mac.md) · [Prove](evidence/2026-12-20-gis-consegna-mac/REPORT.md). Primo accesso HTTPS respinto prima dell’intervento. Verificare finestra B e ricevuta prima di proseguire. Nove prove sul client, quattro sulla sequenza e sui ripristini. In Linux verifica del pacchetto e della sorgente senza installazione. Attendere la migrazione qualificata della 337 prima di pubblicare 345 e 346 nell’ordine. iPhone 0.19 invariato.

20 dicembre 2026 · **Gateway GIS. Accesso B rifiutato, controllare la finestra C sul Mac prima di procedere.** [Ripresa](inbox/2026-12-20_1229_gis-https-invio-c.md) · [Riscontro](evidence/2026-12-20-gis-consegna-mac/REPORT.md). Configurazione iniziale confermata dopo B. Avvio C solo con Invio locale del titolare.

20 dicembre 2026 · **HTTPS C concluso. Migrazione della sola 337 predisposta sul Mac.** [Istruzioni di ripresa](inbox/2026-12-20_1255_gis-migrazione-337-mac.md) · [Prove](evidence/2026-12-20-gis-migrazione-337/REPORT.md). Controllare la nuova finestra prima di qualsiasi altra attività sul VPS. Nessun reinvio automatico.

20 dicembre 2026 · **Primo backup eseguito. 337 in fase 1, arresto prima del cambio.** [Ripresa sul Mac](inbox/2026-12-20_1307_gis-ripresa-337-mac.md) · [Prove](evidence/2026-12-20-gis-migrazione-337/RIPRESA.md). Controllare subito la finestra Ripresa 337 e la sua ricevuta. Non rieseguire la prima installazione.

20 dicembre 2026 · **337 ripristinata. Confronto amministrativo da verificare.** [Istruzioni](inbox/2026-12-20_1316_gis-verifica-337-mac.md) · [Prove](evidence/2026-12-20-gis-migrazione-337/RIPRESA.md). Verificare la finestra Verifica 337 senza altri accessi SSH durante il confronto.

20 dicembre 2026 · **337 attiva in fase 1. Verifica precedente chiusa prima delle modifiche.** [Confronto sul Mac](inbox/2026-12-20_1550_gis-confronto-337-mac.md) · [Prove](evidence/2026-12-20-gis-migrazione-337/RIPRESA.md). Durante la procedura leggere solo i marcatori sul Mac.

20 dicembre 2026 · **337 ripristinata e verificata. Tre copie conservate.** [Timer 337 sul Mac](inbox/2026-12-20_1603_gis-timer-337-mac.md) · [Esito e prove](evidence/2026-12-20-gis-migrazione-337/RIPRESA.md). Attendere la ricevuta locale prima di nuovi accessi.

20 dicembre 2026 · **337 attiva in fase 2, canale verificato.** [Qualifica](evidence/2026-12-20-gis-migrazione-337/QUALIFICA.md) · [Firma personale della 345](inbox/2026-12-20_1611_gis-firma-345-mac.md). Nessuna ulteriore migrazione o intervento amministrativo previsto.

20 dicembre 2026 · [Esito della richiesta 345 e preferenza dell'operatore](inbox/2026-12-20_1611_gis-firma-345-mac.md). 337 attiva, 345 e 346 non inviate. Nessuna finestra in attesa. Telefono alla 0.19.

20 dicembre 2026 · [Flusso GIS web concordato](inbox/2026-12-20_1611_gis-firma-345-mac.md). Prove utente solo sul VPS. Una richiesta ordinaria include il consenso alla pubblicazione. Situazione tecnica invariata.

20 dicembre 2026 · [Consegna dal Mac e dal PC](evidence/2026-12-20-gis-consegna-condivisa/REPORT.md). [Stato del firmatario indipendente](inbox/2026-12-20_1818_gis-consegna-condivisa.md). Controllati gli 86 file di prova della 345 su Mac e VPS. La 337 resta online e la [346](evidence/2026-12-20-gis-carto-346/COMPATIBILITA.md) è ancora separata.

2026-12-20. Ramo desktop CARTO. Aggiunto Chiave CARTO Voyager nelle impostazioni del browser. La chiave resta separata dagli export GIS e viene applicata ai soli riquadri Voyager. Verificati sintassi, percorsi mappa e download, cancellazione e salvataggio in WebKit desktop con chiave sintetica. Proposta desktop separata dalla 345 e dalla 337 in esercizio. Nessun aggiornamento VPS e nessun dato di autenticazione in Git.

21 dicembre 2026 · [Servizio di firma GIS web](evidence/2026-12-21-gis-web-firma/SERVER.md). Verificati Mac e Windows sullo stesso commit. La [345 pubblicata](../hosting/gis-runtime-artifact/production/history/345/VERIFIED.json) è stata osservata dal VPS e verificata dal Mac, con cinque risorse e calcolo GraphHopper su un percorso sintetico di 699 m. Eseguito il passaggio 345 → 346 → 345 → 346 in WebKit isolato sul codice effettivamente ricevuto, con traccia e waypoint sintetici e una chiave fittizia. [Riscontro per la 346](evidence/gis-web-automatic/346.json). Un solo invio per la 345. L’iPhone resta alla 0.19.

21 dicembre 2026 · [Web 346 pubblicata](../hosting/gis-runtime-artifact/production/history/346/VERIFIED.json) dopo la 345. Mac e Windows allineati sulla 346. Configurata e verificata CARTO Voyager su Edge Mac. [Evidenza 347](evidence/2026-12-21-gis-map-start-347/REPORT.md) per mappe online automatiche a ogni avvio e ritorno all’ultimo punto GPS. Superate 14 prove Edge e il ripristino WebKit. Serve ancora il riscontro indipendente protetto sul server per questo successore. Nessun aggiornamento nativo.

21 dicembre 2026, Amman. [Web 347 pubblicata](../hosting/gis-runtime-artifact/production/history/347/VERIFIED.json) con un invio e [qualifica](evidence/2026-12-21-gis-map-start-347/REPORT.md). HTTPS dal Mac, pagina e cinque risorse conformi, GraphHopper 699 m su percorso sintetico, WebKit 346 → 347 → 346 → 347 superato. Conferma indipendente registrata sul VPS. iPhone invariato alla 0.19.

21 dicembre 2026, Amman. [Candidata web 348](evidence/2026-12-21-gis-recorder-map-348/REPORT.md) con Ricentra, Nuovo punto e R/B in REC, barra su schermi ad alta densità, livello al decimo e aggiornamento locale dei vertici. 35 casi Edge, WebKit e revisione interna superati. Resta in esercizio la 347 fino alla consegna verificata.

21 dicembre 2026, Amman. [Web 348 pubblicata](../hosting/gis-runtime-artifact/production/history/348/VERIFIED.json) con un invio e verifica della versione sul VPS. Il Mac ha ricevuto la pagina e le cinque risorse previste via HTTPS. GraphHopper ha restituito i profili e un itinerario sintetico di 755 m. Ripetuti in Edge 35 casi isolati con il file identico a quello pubblicato. Il controllo HTTPS dal PC resta aperto. Con NordVPN attiva, Tailscale risulta offline e Windows nega la connessione. Nessuna modifica alle VPN. [Comandi spostati in REC traccia, zoom e poligoni](evidence/2026-12-21-gis-recorder-map-348/REPORT.md). iPhone invariato alla 0.19 in attesa della prova sul campo.

21 dicembre 2026, Amman. [La 348 sul VPS ha superato la prova simultanea Windows e Mac](evidence/2026-12-21-gis-computer/REPORT.md). Profili separati per i computer già autorizzati tramite Tailscale. Sul PC NordVPN disconnessa per scelta del proprietario. [iPhone 0.21](https://github.com/mrhz1973/cursor-coordinate-converter/blob/836f13a9d0b527cd6d5ad064e8b5a2890ea34dc7/docs/orchestrator/latest.md) con riapertura sull’ultimo punto GPS ricevuto dalla mappa, zoom al decimo e comandi spostati in Traccia. In simulazione 20 punti in 20 secondi con altra app e display spento. [Prossima prova sul telefono con 0.19](inbox/2026-12-21_gis-computer-iphone.md). Nessun rilascio web o aggiornamento del telefono in questo passaggio.

## 21 dicembre 2026 · web 349 in esercizio e iPhone 0.21 in sviluppo

[Esito sul VPS](../hosting/gis-runtime-artifact/production/history/349/VERIFIED.json) · [Prove di ricerca e inquadratura](./evidence/2026-12-21-gis-archive-349/REPORT.md) · [Stato operativo e istruzioni](inbox/2026-12-21_gis-349-iphone021.md). Un solo invio. Windows e Mac hanno ricevuto il medesimo HTML e cinque risorse conformi. Calcolo a piedi di prova di 653 m riuscito. Uso di ricerca, importazione GPX e inquadratura confermato in Edge sulla pagina distribuita. Nessuna apertura pubblica o Action di GitHub.

[iPhone 0.21](https://github.com/mrhz1973/cursor-coordinate-converter/commit/ca189044179ed65db5942cbf2a0f04aa86213b8e) con intervalli GPS per fascia oraria, verificata con dati sintetici su Mac. Rimane installata la 0.19 per la prova. Nessun passaggio intermedio alla 0.20, nessuna cancellazione di tracce o waypoint.

## 21 dicembre 2026 · GIS web 350 in esercizio e nomi delle tracce su iPhone 0.21

[Ripresa e risultati](inbox/2026-12-21_gis-350-iphone021.md). Il titolare ha autorizzato il canale di revisione GIS per entrambe le postazioni. Configurazione iniziale completata. Per i rilasci ordinari usare [la procedura autenticata](../hosting/gis-runtime-artifact/review-channel/README.md) senza intervento amministrativo ricorrente. Firma e pubblicazione della [350](../hosting/gis-runtime-artifact/production/history/350/VERIFIED.json) verificate. Orari GPS disponibili nelle registrazioni e nei GPX importati. Sul telefono conservare la 0.19 per la prova, poi controllare tracce e waypoint prima dell’aggiornamento diretto alla 0.21.

## 21 dicembre 2026 · Segmenti GPS

[Web 351 verificata](../hosting/gis-runtime-artifact/production/history/351/VERIFIED.json), singola registrazione ordinaria da Windows con controllo anche da Mac. [Prove](evidence/2026-12-21-gis-segmenti-351/REPORT.md) e [ripresa](inbox/2026-12-21_gis-351-iphone021.md). [iPhone 0.21](https://github.com/mrhz1973/cursor-coordinate-converter/commit/729ec62fd655632685c70813018ceeefba3be8c9) in sviluppo. Tenere la 0.19 sul telefono fino alla prova sul campo e alla verifica degli orari.

## 21 dicembre 2026 · Distanza GPS per segmento e fascia

[352 verificata](../hosting/gis-runtime-artifact/production/history/352/VERIFIED.json). Prova incrociata con la [0.21 in sviluppo](https://github.com/mrhz1973/cursor-coordinate-converter/commit/2e9801c27fbe7d35b4865dbd77eac1b1454611eb), otto punti su due segmenti. [Verifiche](evidence/2026-12-21-gis-distanze-352/REPORT.md) e [ripresa](inbox/2026-12-21_gis-352-iphone021.md). Tenere la 0.19 sull’iPhone fino alla prova e alla lettura degli orari.
