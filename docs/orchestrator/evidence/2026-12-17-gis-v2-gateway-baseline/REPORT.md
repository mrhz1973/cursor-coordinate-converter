# GIS V2 · Baseline attuale del gateway prima della correzione HTTPS

17 dicembre 2026, Amman. Revisione osservata di origin/main `56be2bf47c59e9398de4b75a26e185d5311f627a`. Verifiche in sola lettura con l’account ordinario GIS, l’identità già configurata e la verifica stretta della chiave host. Nessun sudo o comando di gestione del servizio.

## Configurazione osservata

Il servizio statico GIS, il proxy HTTPS GIS e Nginx risultavano attivi. Il file `/etc/nginx/sites-enabled/goi-ors-gateway` risolve a `/etc/nginx/sites-available/goi-ors-gateway`. Contiene un solo blocco server, con ascolto sull’indirizzo privato Tailscale alla porta 443 e il nome privato di GIS. Il blocco include `goi-gis-https443.locations.conf`. Nel file del sito non sono state trovate regole esatte per i cinque percorsi aggiunti dal candidato. Il frammento proposto `goi-gis-https443.assets.conf` risulta assente.

| Oggetto letto | SHA-256 |
| --- | --- |
| File del sito attivo, 2.851 byte | `b57501bb9306127c6aef551a4afd8ecc720922ccb4979d8ab5461303478f5fd5` |
| Frammento Nginx comune | `35702da28f71a7ab59574784af6ed1dc430e60d80c26e4bd8f31f31284f0f5c5` |
| Frammento Nginx delle rotte GIS | `f01bba43f03d3b90aa35da4f70cd60d9ef7b1e75b8b4084796197abf938e9ab6` |
| Proxy Python GIS in uso | `e1fe1de07af53890322d7326f639d9920b16a0da01979e9dd635d484ea8358ed` |

I due frammenti coincidono con quelli del [collaudo locale](../2026-12-17-gis-v2-assets-tls/REPORT.md). Il proxy coincide con quello verificato dopo la [correzione dell’invio progressivo](../2026-12-13-gis-delivery-live/REPORT.md).

## Trasformazione verificata in memoria

Sul file del sito letto dal VPS è stata simulata, solo in memoria, l’aggiunta di una riga che include il nuovo frammento subito dopo l’inclusione delle rotte GIS. La variante ha 2.913 byte e SHA-256 `21230c6d00dc1ad9b256e1acf826b46531d283c29bc1c8a8f87a49d0fe7bb163`. Togliere la sola riga aggiunta restituisce esattamente i byte iniziali. Il [frammento candidato](../../../hosting/gis-runtime-artifact/v2/gis_delivery/assets.conf) ha SHA-256 `20d2ea215763d5fd8fc55b50d9ed30b8a4cfb6a4d8c0a6a2f5ce676672db04e9`. Non serve sostituire i due frammenti già vincolati.

La prova di inversione è sui byte. Rimangono da verificare la configurazione Nginx completa sul server, i metadati della copia di sicurezza e il ripristino effettivo via HTTPS prima del rilascio. Non sono stati creati file sul VPS, non sono state attivate regole e non sono stati riavviati servizi. La 337 rimane la versione in esercizio. R2 resta in STOP. La correzione del gateway richiede la propria decisione e verifica operativa, distinta dalla migrazione e dalla prima pubblicazione della 345.

## Preflight ripetibile in sola lettura

[preflight_assets.py](../../../hosting/gis-runtime-artifact/v2/gis_delivery/preflight_assets.py) verifica il collegamento del sito attivo, l’assenza del frammento nuovo, le impronte dei tre file ausiliari e la variante di configurazione in memoria. Il frammento locale va confrontato con l’impronta attesa restituita dal programma. Il programma non scrive file, non installa configurazioni e restituisce sempre `release_authorized=false`.

Prova con l’account ordinario GIS, tramite SSH con verifica stretta della chiave host. Il frammento locale coincide con lo SHA-256 atteso. La verifica con le impronte esatte ha restituito `GIS_GATEWAY_BASELINE_MATCH`. Con una cifra alterata nell’impronta della configurazione attiva e, separatamente, con una cifra alterata in quella proposta, il preflight ha restituito `GIS_GATEWAY_BASELINE_STOP` ed exit 1. Le alterazioni sono state fatte solo al programma di prova trasmesso in memoria. La configurazione effettiva del VPS è rimasta invariata.

## Verifica HTTP dopo l’attivazione o il ripristino

[check_assets_https.ps1](../../../hosting/gis-runtime-artifact/v2/gis_delivery/check_assets_https.ps1) confronta le risposte della 337 sullo stesso indirizzo privato. La modalità `Baseline` richiede HTML integro, risposta JSON del servizio itinerari e cinque 404 HTTPS per le risorse. La modalità `Candidate` richiede anche cinque risposte 200 con tipo, lunghezza e SHA-256 corrispondenti alla 337. Entrambe verificano DNS, destinazione e certificato TLS. Il controllo del servizio itinerari è una lettura del solo endpoint informativo. Il programma non carica la 345 e non modifica la configurazione.

Verificato da Windows il 17 dicembre sulla revisione `b9d09e1e259fe63438f617ff6418a53af4e0fc6f`. Prima esecuzione `Baseline`, 7/7 esiti attesi, incluso l’HTML di 11.557.899 byte con impronta esatta e la risposta informativa JSON del servizio itinerari. Seconda esecuzione `Candidate`, uscita 1 per i cinque 404 attesi, con HTML e itinerari ancora conformi. In entrambe TLS verificato per tutte le sette richieste. Il confronto identifica quindi il servizio attuale e respinge la dichiarazione che le cinque risorse siano già attive. La verifica non sostituisce il confronto delle impronte di configurazione e non attesta un ripristino eseguito.

## Autorizzazione e prova della transazione

17 dicembre 2026. L’operatore ha autorizzato la sola correzione HTTPS dei cinque file, con verifica della configurazione, backup prima della ricarica e ripristino in caso di errore. La Build337 resta LIVE e R2 in STOP. Il nuovo preflight sul VPS ha confermato la baseline. L’account ordinario può leggere i file ma non scrivere nei due percorsi Nginx. File del sito root:root 0644 con un solo link. Directory del sito, dei frammenti e dei backup root:root 0755.

[apply_assets.py](../../../hosting/gis-runtime-artifact/v2/gis_delivery/apply_assets.py) vincola le impronte, controlla i servizi e la 337 prima della modifica, crea e rilegge il backup privato, predispone il frammento con pubblicazione atomica e verifica tutta la configurazione con Nginx prima della ricarica. Verifica TLS, HTML 337, risorse, endpoint informativo itinerari e identità dei tre processi attesi. Il ripristino usa il backup verificato e rimuove solo il frammento creato dalla stessa esecuzione. Il ripristino richiede un riscontro separato.

Sul Mac, prova locale con file temporanei e processi di servizio simulati. Un caso di successo e quattro casi di ripristino superati con verifica byte per byte. Errori indotti nella validazione Nginx, nella ricarica, nella verifica HTTPS e interruzione. La revisione indipendente ha rilevato rischi di scrittura parziale del frammento e di rollback interrotto. Integrate pubblicazione atomica con verifica dell’identità del file, gestione separata dei segnali e log facoltativi in rollback. La modifica amministrativa al VPS non è stata eseguita durante il collaudo.
