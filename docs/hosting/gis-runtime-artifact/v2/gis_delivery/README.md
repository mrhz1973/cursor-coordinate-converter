# Consegna della pagina GIS · pacchetto isolato

[Diagnosi dell’avvio blu](../../../../orchestrator/evidence/2026-12-13-gis-v2-boot-337/REPORT.md) · [Prove e ripristino](../../../../orchestrator/evidence/2026-12-13-gis-v2-delivery/REPORT.md) · [Review](../../../../orchestrator/evidence/2026-12-13-gis-v2-delivery/REVIEW.md)

## Oggetto

[Modifica](delivery.patch) limitata al proxy Python già in uso. L’ingresso Nginx esatto `/gis` viene inoltrato con il percorso interno `/coordinate_converter%20Claude.html`. La decisione usa il percorso canonico a monte, con eventuale query già validata. Si applica a GET con risposta 200 HTML dal servizio GIS. Nessun nuovo indirizzo o endpoint. L’applicazione, gli asset, i percorsi di calcolo itinerari e Nginx restano invariati.

La singola scrittura con scadenza di cinque secondi diventa un invio progressivo. Fino a 64 KiB offerti per operazione, avanzamento dei soli byte accettati, limite di inattività esistente e tetto complessivo di 60 secondi per il corpo. Ripristino del timeout della connessione in uscita anche su errore. Per il documento statico, un corpo vuoto, una codifica di trasferimento a monte o una lunghezza mancante o discordante producono 502 prima di iniziare la risposta. La compressione a valle resta compatibile. Dopo l’inizio della risposta, un errore di scrittura chiude la connessione senza aggiungere un secondo messaggio HTTP.

## Riproduzione locale

Dal checkout del progetto con Python 3.12 o 3.13, Git e OpenSSL disponibili. Oggetti Git indicati in [prepare.py](prepare.py) già presenti nel clone. La lettura locale disattiva il recupero automatico di oggetti assenti. Non servono password, chiavi reali o modifiche ai certificati dei dispositivi. Nessun comando di installazione, pubblicazione o gestione di servizi.

```sh
cd docs/hosting/gis-runtime-artifact/v2/gis_delivery
python3 -ESB prepare.py
python3 -ESB verify.py
python3 -ESB rehearse.py
```

- La preparazione crea una nuova cartella privata temporanea e ne stampa il percorso. I quattro file sono `original.py`, `candidate.py`, `delivery.patch` e `manifest.json`. Il manifest esclude il rilascio. La trasformazione in entrambe le direzioni controlla l’hash in ingresso, quello della modifica e quello risultante.
- [verify.py](verify.py) verifica percorsi, limiti e integrità. L’opzione `--compatibility` aggiunge due trasferimenti lenti, arresto, disconnessione e ripristino. È il controllo aggiuntivo usato su Windows, dove la coda del sistema ha accettato in un solo invio anche il documento originale.
- [rehearse.py](rehearse.py) richiede la riproduzione del difetto iniziale e dopo il ripristino. Una piattaforma che accoda tutto il file può fallire questa precondizione. Il confronto completo è riuscito sul Mac. Ogni passaggio avvia un nuovo processo del proxy su loopback, con destinazioni locali. Il gestore statico è quello del repository. Il livello di ingresso simula riscrittura e trasferimento senza accumulo, con gzip, HTTP a blocchi e TLS reale con certificato temporaneo, verificato e circoscritto al test.
- Il ripristino opera esclusivamente nella directory temporanea di collaudo. Un controllo finale fallisce di proposito per verificare la restituzione del file originale tramite sostituzione atomica, il confronto col backup e l’avvio del proxy ripristinato. Il ritorno al comportamento precedente include il difetto sulle connessioni lente.

Le prove non autorizzano interventi sul VPS. Il piano di servizio dovrà conservare lo stato valido prima della modifica, controllare nuovamente le impronte, qualificare l’avvio e il ripristino del solo proxy GIS e verificare via HTTPS privato la risposta completa e i percorsi invariati. Se il servizio effettivo è cambiato, rivalutare la modifica sulla nuova base.

## Candidato per le cinque risorse HTTPS

[assets.conf](assets.conf) propone cinque regole esatte per i quattro asset e la nota IGM identificati nel [riscontro sul VPS](../../../../orchestrator/evidence/2026-12-17-gis-v2-live-assets/REPORT.md). Ogni regola inoltra GET e HEAD alla risorsa omonima del servizio statico privato sulla porta 8000. Le regole riusano la configurazione comune e la sede prevista è esclusivamente il server HTTPS privato esistente. La fase 1 e la fase 2 condividono lo stesso indirizzo e la stessa porta a monte. Gli HTML 337, 345 e la copia 337E non fanno parte di questa modifica.

Su Windows sono stati confrontati tutti e cinque i percorsi e le destinazioni con l'inventario della fase 1. Nessuna sovrapposizione con le regole storiche per /gis e itinerari nel commit c2fa665f. Esito confermato da revisione indipendente in sola lettura. La verifica è strutturale. La prova locale seguente copre avvio Nginx, byte e metadati di GET e HEAD su HTTPS e ritorno alla configurazione precedente. Restano da verificare il gateway effettivo e il browser. Il controllo della configurazione completa del VPS dovrà includere il contesto in cui è inserito il frammento e i vincoli di accesso effettivi.

Questo candidato riguarda il gateway, soggetto a verifica e autorizzazione separate dal passaggio di versione. Il contratto di migrazione della fase 2 prevede il gateway invariato rispetto alla baseline approvata. Un eventuale nuovo riferimento del gateway va quindi verificato e approvato prima di aggiornare tale baseline. Nessuna installazione, modifica a R2 o pubblicazione.

## Prova locale con Nginx e TLS

[rehearse_assets.cjs](rehearse_assets.cjs) riproduce configurazione storica, configurazione candidata e ripristino storico in processi Nginx separati. Serve Node, Git con gli oggetti già presenti, Nginx e OpenSSL. Dalla radice del checkout:

```sh
node docs/hosting/gis-runtime-artifact/v2/gis_delivery/rehearse_assets.cjs /percorso/nginx /percorso/openssl
```

Tutti gli indirizzi sono di loopback. Il programma verifica il certificato temporaneo del laboratorio e verifica ogni risorsa contro il relativo hash prima di usarla come contenuto del servizio statico simulato. I due file Nginx storici sono verificati prima di cambiare, per il solo laboratorio, porte, percorso dell’include e destinazione dei log. I processi non usano la configurazione Nginx installata sul VPS. [Esito del 17 dicembre](../../../../orchestrator/evidence/2026-12-17-gis-v2-assets-tls/REPORT.md).

### Browser facoltativo

Passare il percorso di Edge come terzo argomento per aprire la 345 nel gateway HTTPS di laboratorio. Il laboratorio verifica TLS direttamente prima di aprire Edge. Il profilo Edge è temporaneo e ammette il certificato autofirmato soltanto per l’origine di loopback della prova, dopo la verifica diretta. Le richieste della pagina fuori da quell’origine sono intercettate. Il test verifica un’icona caricata dal DOM, decodifica separatamente le quattro immagini e confronta i byte della nota IGM. L’HTML riporta il percorso della nota come testo. [Riscontro browser](../../../../orchestrator/evidence/2026-12-17-gis-v2-assets-tls/REPORT.md#browser-edge).
