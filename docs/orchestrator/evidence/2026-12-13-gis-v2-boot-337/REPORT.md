# GIS V2 · Pagina blu all’avvio della 337

13 dicembre 2026, Amman · GPS-REC-HUD-A · DELICATO · LIVE_337_PARTIAL_RESPONSE_REPRODUCED

[FRONTIER](../../../FRONTIER.md) · [Trasferimenti](DELIVERY.json) · [Edge Mac](QA-MAC.json) · [Edge Windows](QA-WINDOWS.json) · [Laboratorio di invio](LAB.json) · [Review](REVIEW.md)

## TASK DELTA

L’operatore segnala minuti di attesa con Edge sul Mac all’indirizzo privato consueto. La schermata mostra un riquadro blu, la barra nascosta e «build 95». Un solo aggiornamento nella stessa scheda ha ripristinato mappa e comandi secondo l’operatore. Nessuna immagine, sessione, posizione, preferenza o dato del profilo personale acquisiti per il repository. La conferma vale per la riapertura. Rimangono da qualificare il servizio e il prodotto.

Ingresso [main](https://github.com/mrhz1973/cursor-coordinate-converter/commit/0e7efa8454341d7f799d00178f67542385afb6da) verificato da GitHub, Windows e Mac. Nessuna WU attiva. 337 LIVE, 342 unica candidata in main e [regola di pubblicazione](../2026-12-13-gis-v2-pin-342/REPORT.md) invariata. Diagnosi per differenza dopo le [misure iniziali](../2026-12-13-gis-v2-pin-342/STARTUP.md), i [precedenti della 334](../2026-12-06-build334-transport/REPORT.md) e le [interruzioni della 337 con due browser](../2026-12-08-build337-transport-r3/REPORT.md). Accesso ordinario in lettura. Nessuna modifica al VPS.

## Perché la pagina resta blu

Nel [documento distribuito](https://github.com/mrhz1973/cursor-coordinate-converter/blob/02b5a7b80305057300b66047eaa940a59127281e/coordinate_converter%20Claude.html) di 11.557.899 byte, il piè di pagina statico contiene «build 95» attorno al byte 794.767. La classe iniziale `gis-boot` nasconde i comandi e rende visibile il contenitore della mappa ancora vuoto. Il programma principale inizia a 7.244.992 byte e la registrazione di `init` è vicina al byte 11.546.268. Una risposta che termina prima della fine dello script può lasciare questo stato anche a caricamento concluso. La 337 completa imposta l’etichetta corretta. Lo stesso sintomo può avere altre cause. Non abbiamo letto la risposta della scheda personale.

L’[esperimento Edge](../../../hosting/gis-runtime-artifact/v2/diagnose337.cjs) usa profili temporanei eliminati, un contesto nuovo per caso, sensori disattivati e richieste secondarie bloccate. Senza opzioni sono documenti simulati. Solo `--private-get` aggiunge un singolo GET del documento reale. L’esito sul Mac verifica TLS, lunghezza e le impronte dei quattro blocchi script. L’impronta dell’intero HTML proviene dai GET indipendenti. Prima prova interrotta per timeout del recupero integrale del corpo tramite il driver dopo la prima osservazione. Il driver finale confronta i blocchi dentro Edge. Zero chiamate GPS nelle osservazioni. La prova non attesta la disponibilità dei fornitori di cartografia.

| Documento e ambito | Risultato |
| --- | --- |
| Prefissi sintetici di 5.444.412 e 8.274.492 byte su Mac e Windows | Stato completo del browser, sfondo RGB 10 26 45, barra nascosta, build 95, GIS non inizializzato in entrambi i casi e su entrambe le piattaforme |
| Controllo integrale su Mac e Windows | Etichetta 337, barra visibile, modalità GIS attiva, quattro script conformi |
| HTTPS dal Mac con Edge isolato | HTTP 200, gzip, 11.557.899 byte, fine ricezione a 2.328 ms, evento DOM a 2.455 ms. Controlli e interfaccia GIS presenti alla verifica successiva |

Le lunghezze dei due casi sintetici riprendono le misure precedenti. I loro SHA-256 differiscono da quelli delle risposte interrotte. Sono prove del meccanismo visivo, senza ricostruzione byte per byte delle richieste iniziali.

## Individuazione del punto di interruzione

Servizio statico e inoltro GIS attivi, zero riavvii automatici rilevati. Il primo controllo interno con il percorso pubblico restituisce 404 come previsto dal contratto interno. Il percorso statico effettivo serve il documento corretto in 0,013 s. Lo stesso GET via HTTPS privato dal VPS impiega 0,177 s. SHA-256 `40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960`. Gzip con trasferimento a blocchi e `no-store`. Il Mac ha completato un GET in 1,234 s, uno limitato a 256 KiB/s in 11,624 s e uno a 80 KiB/s in 34,695 s. I tempi includono anche dati già accodati. La durata totale al browser può superare cinque secondi senza problemi.

Lettura mirata del codice e delle impostazioni del percorso GIS. Il componente Python riceve il documento e lo scrive in una sola operazione con limite del socket di cinque secondi. Il processo usa il valore predefinito. Nginx ha l’accumulo delle risposte disattivato per GIS e un limite di lettura separato di 25 secondi. Se il tratto a valle smaltisce i dati lentamente e le code si riempiono, l’operazione singola può scadere anche durante un trasferimento in corso.

| Richiesta HTTPS verificata | Esito HTTP | Durata lato lettore | Byte HTML decodificati | Fine gzip | Prima chiusura osservata dal mittente interno |
| --- | --- | --- | --- | --- | --- |
| VPS, lettura a 192 KiB/s e buffer richiesto di 32 KiB | 200 | 14,468 s | 11.557.899 | presente | entro 0,5 s |
| Windows, stesso limite, prima prova | 200 | 11,422 s | 8.227.324 | assente | non campionata |
| Windows, stesso limite, osservazione simultanea | 200 | 10,657 s | 8.311.036 | assente | 5,265 s |
| Windows, controllo senza limite e con buffer predefinito | 200 | 3,750 s | 11.557.899 | presente | 2,323 s |

Un solo trasferimento alla volta. Campioni della coda TCP del solo inoltro GIS sul VPS ogni 150 ms circa a partire dalla prima osservazione. Nessuna connessione in corso prima delle due misure abbinate. Consegna rallentata, ultimo stato aperto a 5,111 s e primo FIN a 5,265 s. Byte riconosciuti più coda residua al primo FIN pari a 8.311.247. Controllo completo 11.558.110. Entrambi superano di 211 il conteggio decodificato del rispettivo lettore, compatibile con intestazioni e fine TCP. La differenza fra i due invii interni coincide esattamente con i 3.246.863 byte mancanti al client. Il tratto finale di 252 byte decodificati nelle due prove incomplete diverge dal prefisso Git. Scartare l’intera risposta incompleta. Il solo codice HTTP 200 non basta.

Questo localizza il taglio riprodotto nel tratto di invio interno e indica con forte evidenza il limite di scrittura. Mancano un’eccezione di servizio registrata e i dati di rete della scheda originaria. Nessuna attribuzione certa a un percorso Tailscale, al Mac o a un’estensione. Registri riservati non consultati. Nessun cambiamento di privilegi.

## Prova locale separata

Il [modello](../../../hosting/gis-runtime-artifact/v2/delivery337.py) sul Mac riproduce con due estremi locali il trasferimento del corpo non compresso a 1.280 KiB/s. Scrittura singola, interruzione a 5,001 s dopo 6.619.136 byte. Scrittura con controllo dell’avanzamento, 337 integra in 8,755 s e 342 integra in 8,776 s. Blocco senza avanzamento interrotto a 5,002 s. Limite totale di 60 s verificato con soglia ridotta a 0,7 s in un caso dedicato. Ripristino dei limiti e sette combinazioni di metodo, percorso, stato o tipo escluse. Prova sul solo modello, senza installazione, dipendenze o ascolto in rete.

## Gestione immediata

Se il riquadro blu con «build 95» permane all’avvio senza lavoro in corso, aggiornare una sola volta la stessa scheda. Con GIS già utilizzabile lasciare aperta una sola scheda per profilo. Nessuna cancellazione di dati o cache. Salvare ed esportare eventuali copie divergenti prima di chiudere o ricaricare una sessione di lavoro. L’attuale 337 non ha le protezioni della candidata 342.

## Decisione e limite di perimetro

La priorità è eliminare la consegna parziale prima di misurare ulteriori ottimizzazioni di compressione. La [migrazione adottata](../../../hosting/gis-runtime-artifact/MIGRATION-PLAN.md) esclude modifiche al proxy HTTPS. Richiesta separata la possibilità di preparare e qualificare in isolamento il solo invio della pagina, con prova di ripristino. Nessuna attivazione o riavvio. Conservare i limiti su intestazioni, richieste e percorsi diversi, evitare attese illimitate, mantenere un unico URL e convalidare il trasferimento completo. Nessuna firma o pubblicazione. Fase 2 sospesa, LEGACY_RETIREMENT_EXECUTION_POLICY_BLOCKED, R2 in STOP. Nessuna GitHub Actions.
