# GIS V2 · Build341 isolata, TEST prima di LIVE

12 dicembre 2026 · [TASK DELTA e riproduzione](../../../hosting/gis-runtime-artifact/v2/TEST341.md) · [Review](REVIEW.md) · [FRONTIER](../../../FRONTIER.md)

## Esito

**GIS-V2-NET-CONSENT-A · rete e persistenza PASS scoped su Edge. WebKit visivo INCOMPLETE. TEST VPS in HOLD.** L’operatore ha scelto la sola 341 dalla 339 per TEST e la verifica preliminare del nome privato esistente sulla porta 9443. La verifica ha rilevato condivisione dei cookie per nome e nessun servizio TLS su quella porta. Non è stato attivato alcun endpoint. Build337 fase 1 continua a essere la baseline LIVE. Build336 ultima CLOSED. 338 superata, 339 su main invariata e 340 sul proprio ramo. Nessuna 342 o migrazione del runtime.

La HEAD di ingresso 1bb37c5520874126e9f01e4ea7b1231e7c9fe845 coincideva con il riferimento storico. Parent operativo dbcf5036704487a21ba2b9f7564a71eedf6ebccb. CORE BOOT senza WU. Nessun workflow sotto .github/workflows nei tree sorgente e di destinazione verificati prima dei push. Nessuna Actions, runner, dipendenza o modifica dei repository metodologici. Windows checkout dedicato e Mac sparse su main, verificati contro il repository canonico. Il primo contatto Mac ha avuto errori di inizializzazione del connettore. Il client tornato disponibile ha confermato le identità da Git.

| Oggetto | Identità verificata |
| --- | --- |
| Candidata [candidate/gis-v2-offline-341](https://github.com/mrhz1973/cursor-coordinate-converter/commit/834dd3f4a20f3c63f3a6ba1434c7b9b30854f640) | 834dd3f4a20f3c63f3a6ba1434c7b9b30854f640 |
| Blob 341 | af89071bb5dcd35b7c2016a49b9f118c73432c16 |
| SHA-256 341, 11.563.702 byte | d4c3692e985c2f7248d32e9817048249a7c68979715ae29fbf04b0cfb545118b |
| Source 339, SHA-256 | c6294bad03619dbd0a669bbea17b5aae48a583ab · 305d1e9939aec320413a36f03baefdacff308d0793db15f89adf20a426ba0608 |
| Source 340 | e3d9d0ff97edd1f163ba61712880ead7d09acc67 |

## Riscontri sul VPS esistente

12/12, 10:49:53 UTC. SSH ordinaria dedicata, verifica host stretta, exit 0, sole letture. Servizio GIS active/running, PID 87178, DynamicUser=yes, directory /opt/tmar-gis-static-phase1. File in servizio SHA-256 40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960. Drop-in f53ebc94dc5b5cf5dfd8e2eab0fba3f4a506a63efd7df27fc0500bdd5b542ab0. Entrambi corrispondono alla [fase 1](../2026-12-12-artifact-static-phase1-live/REPORT.md). Il comando non ha indicato scrittura per l’account su /opt e /var/lib (root:root 0755). I nuovi percorsi GIS V2 erano assenti o non visibili, unità TEST non trovata, nessun listener TCP locale su 9443. Questo esito non riserva la porta.

Client Windows senza cookie, redirect o proxy, GET /gis sulla 443 HTTPS. HTTP 200, TLS verify 0, 11.557.899 byte decodificati, SHA-256 identico al file 337. Zero intestazioni Set-Cookie in questa singola risposta. Nessuna API document.cookie o cookieStore trovata nel controllo testuale mirato della 337 e della 341. Non è un inventario degli altri servizi, dei profili reali o degli altri percorsi. Un controllo supplementare via nome è scaduto dopo sei secondi. Alle 10:56 UTC una connessione al bind privato noto sulla 443 ha completato TLS 1.3 con SNI e validazione nativa del nome esistente. Fine validità del certificato osservato 04/02/2027 06:51:11 UTC. Nessuna lettura di chiavi private. Non esiste prova TLS end-to-end su 9443.

## Isolamento e decisione di origine

Il browser ha verificato la disponibilità di cookie sintetici tra https://gis-qa.invalid/gis e https://gis-qa.invalid:9443/gis tramite il proprio archivio cookie. Un cookie Secure, HttpOnly e SameSite=Strict con Path=/ e un secondo cookie Secure con Path=/gis erano entrambi applicabili alla seconda porta. Vale anche il verso inverso. Il cookie con percorso estraneo e i cookie host-only verso un altro nome di prova sono rimasti esclusi. Nessuna richiesta a questi nomi. Nessun accesso a cookie reali.

L’esito è coerente con [RFC 6265 §8.5](https://www.rfc-editor.org/rfc/rfc6265#section-8.5). La separazione di [Web Storage e IndexedDB](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Same-origin_policy#cross-origin_data_storage_access) rimane distinta da quella dei cookie. Rifiutare una richiesta contenente Cookie limita l’uso lato server, ma il browser ha già trasmesso l’intestazione. La prova non dimostra che nel profilo dell’operatore esistano cookie sensibili. Impedisce di dichiarare isolamento per il solo cambio di porta. Per un nome dedicato vanno verificati anche i Domain degli antenati, il certificato, le destinazioni di routing e l’accesso privato dai dispositivi autorizzati.

## AUTOMATED BROWSER QA GIS-V2-NET-CONSENT-A PASS scoped · Edge, candidata

[Edge 159 Windows](edge-win.json) e [Edge 158 macOS](edge-mac.json), 12/12 controlli per piattaforma sugli stessi byte. Due profili temporanei separati, rimossi. Ciascun pass comprende 7 caricamenti con cache-buster su due origini HTTP loopback, viewport 1440, 390 e 320. I casi includono una verifica tecnica dei cookie. Non sono 24 proprietà distinte.

- Prime aperture, vecchi valori false/true e tipo stringa, salvataggio incidentale, persistenza della preferenza e revoca della sessione al reload. Stato di rete, interruttore, impostazione OPSEC, prova di connessione ripristinata e clic sintetico. Nessuna chiamata osservata ai sensori o ai provider prima del consenso.
- Controlli reali con eventi di input Edge, annullamento, Esc, ×, tentativo di sostituire la domanda, consenso da entrambi gli ingressi, ritorno offline e rete ancora negata da OPSEC strict. Risposte sintetiche a 48 richieste di cartografia e 10 di quota in ciascuna esecuzione, zero trasferimenti a provider reali, zero errori Console/JS, CSP o di intercettazione nei pass finali. Non è un test della disponibilità dei provider.
- Waypoint, traccia, poligono, LocalStorage e blob IndexedDB per origine. Export e reimport di geometrie mediante le funzioni applicative dopo ricarica, persistenza al successivo reload. Apertura passiva REC. Nessun profilo operativo o dato personale del browser usato.
- Primo tentativo Windows incompleto dopo cinque controlli. La CSP del driver consentiva le immagini CARTO, ma bloccava il caricamento cartografico tramite fetch dopo l’opt-in. Corretto il solo criterio connect-src di laboratorio per CARTO, con intercettazione obbligatoria e risoluzione esterna bloccata. Nessuna variazione dell’HTML tra tentativi.

### WebKit su macOS · INCOMPLETE

[Prova su WKWebView non persistente](webkit-mac.json) con lo stesso pacchetto locale e CSP offline. La prima versione Swift non compilava per la cattura della URL da parte del delegato. Corretto il passaggio esplicito della URL. Due timeout prima dell’esito (il secondo in valutazione) hanno portato all’uso di un timer nativo. Riscontrato ancora gis-boot, con modalità GIS inizializzata, visibilità hidden e zero errori rilevati. Con misurazioni distinte del salvataggio e della visibilità, larghezze 1024 e 390, avvio nuovo e preferenza false con OPSEC attivo al reload hanno verificato rete offline, waypoint, nessun errore JS/CSP o sensore, REC in stato di apertura. In entrambe le viste visibility=hidden e revealed=false. L’HTML rilascia il velo di avvio mediante requestAnimationFrame. Nessuna forzatura di eventi di rendering, nessun cambio al monolite. Il risultato non convalida la visualizzazione e non costituisce QA Safari o iOS. Riprendere il solo controllo WebKit in sessione visibile.

## HTTPS locale e confine di rilascio

[Prova Python 3.13.0, OpenSSL 3.6.2 su Mac](tls-mac.json). Nuova copia privata 0700, 341 più quattro asset e NOTICE verificati per contenuto e inventario. Metadati separati. GET e HEAD 6/6 ciascuno con TLS effimero. Rifiutati sei casi con intestazioni di credenziali sintetiche, cinque percorsi privati o incompatibili, Host errato, POST e TLS senza trust. Prove effettuate sul server temporaneo limitato a loopback con CSP offline. Il preparatore LIVE rifiuta il ramo non integrato. Il lettore storico della 340 rifiuta la 341. Nessun cambiamento alle autorità esistenti.

Le prove di backup e rollback già registrate sui [pacchetti precedenti](../2026-12-12-gis-v2-origin/REPORT.md) rimangono storiche. Non sono un collaudo della nuova 341 o del server. Trasferimento, installazione, pubblicazione, rollback reale e verifiche post-deploy non eseguiti. Nessun cambiamento al VPS, protezioni, proxy, certificati, ruoli, accessi o archivi utente. [R2 resta in STOP](../2026-12-12-legacy-retirement-admin-block/REPORT.md) senza retry né aggiramento. Nessun PASS operatore o chiusura.
