# GIS web 348 · Comandi della mappa e disegno di poligoni

21 dicembre 2026, Amman. L’intervento riguarda la pagina web servita all’indirizzo GIS esistente. Nessun aggiornamento dell’app nativa. L’iPhone resta alla 0.19 fino alla prova sul campo.

## Versioni e richiesta

La 347 in esercizio ha SHA-256 `cd1909988d83b58f7fffc18be3aea34a06fc8ca52497fb3bd9e59c5ba87bb0fa`. Il sorgente della nuova pagina è `80be181dd11a5035c7ea1670229a91b729496bc6`. La 348 contiene 11582001 byte e ha SHA-256 `2fe8df8da38722fbb6cc5d10fc08c00b6d5c8a894c3c7da339580dd110f04fe3`.

Il proprietario chiede di lasciare Ricentra, Nuovo punto e R/B nella finestra di registrazione, mostrare il livello al decimo, eliminare il lampeggio a ogni vertice e ingrandire leggermente i pulsanti sugli schermi ad alta risoluzione.

## Comportamento

- Nella vista GIS, il comando REC traccia apre i tre strumenti sotto i comandi di registrazione, anche a registrazione ferma. La finestra iniziale mantiene libera la barra a destra. Sul web mobile gli stessi tre elementi si spostano nel pannello compatto. Il comando Waypoint principale rimane sulla mappa. Nuovo punto mantiene la selezione del punto mediante clic. Non avvia il GPS.
- Sui desktop con puntatore preciso e almeno 760 pixel CSS di altezza, la barra passa da 62 × 44 a 70 × 50 pixel quando la larghezza raggiunge 2304 pixel CSS, oppure 1600 con densità almeno 1,5, oppure 1200 con densità almeno 1,8. La scala segue la finestra effettivamente disponibile. Le dimensioni compatte restano disponibili per finestre basse. Il livello indica per esempio z13,1 in italiano, con zoom effettivo 13,09166.
- Ogni clic su un vertice costruiva di nuovo il contenitore della mappa e annullava il caricamento delle tessere. Ora cambiano solo l’anteprima del poligono e le informazioni sulla bozza. A inizio e fine disegno la mappa aggiorna anche le interazioni con i waypoint. Il cambio di zoom riproietta la geometria. Il secondo clic sul vertice appena aggiunto può concludere il disegno.

## Verifiche

1. [Edge su Windows](../../../hosting/gis-runtime-artifact/v2/recorder_map348.cjs) 159.0.4402.55 in profili temporanei, GPS e risposte dei fornitori simulati. 35 casi superati, nessun errore JavaScript e nessuna richiesta inattesa. Dieci casi di interazione su REC e poligoni, undici configurazioni dello schermo, quattordici prove della rete cartografica e della persistenza. Inclusi 3840 × 2160, 2560 × 1440, 2056 × 1186 e 1440 × 900 con densità 2, finestra compatta, telefono verticale e orizzontale fino a 568 × 320 con testi francesi. In orizzontale sui telefoni bassi resta lo scorrimento della colonna laterale.
2. Durante quattro clic, rimozione dell’ultimo vertice, trascinamento e salvataggio dal pannello di modifica delle coordinate la mappa e il piano delle tessere rimangono identici, con la stessa generazione e lo stesso segnale di caricamento. Nessuna richiesta aggiuntiva di immagini. Verificati anche misure, chiusura singola col doppio clic, annullamento, tre forme predefinite, aggancio a un waypoint e cambio di zoom.
3. [WebKit sul Mac](../../../hosting/gis-runtime-artifact/v2/RecorderMap348.swift) in archivio effimero e servizi esterni bloccati. Ricostruzione dalla 347 identica al file di Edge. Esito `CARTO_WEB_QUALIFICATION_PASS 347 348 347 348`. Ritorno alla 347 e nuovo passaggio alla 348 con traccia, waypoint, centro GPS e chiave fittizia. Sulla 347 effettiva HTTPS dal Mac risultano conformi pagina e cinque risorse. GraphHopper restituisce dati sui profili e un percorso sintetico di 699 m.
4. Revisione interna indipendente in sola lettura favorevole all’impronta indicata, ricostruita da 52 sostituzioni. Risolti i conflitti con gli altri strumenti di selezione e il ripristino di R/B dalla finestra minimizzata. Verificati i testi accessibili nelle tre lingue. La prova in movimento con GPS fisico resta distinta.

L’evidenza riguarda la candidata prima della consegna. Per pubblicare, il servizio verifica la revisione protetta sul VPS, la corrispondenza della 347, le prove e il mandato di firma. La conferma della pubblicazione richiede la verifica degli indirizzi HTTPS dopo il rilascio.
