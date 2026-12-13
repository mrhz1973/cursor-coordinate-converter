# GIS · Invio progressivo della pagina in servizio

13 dicembre 2026, Amman · GIS-HTTPS-DELIVERY-A · DELICATO · GIS_DELIVERY_LIVE_PASS_SCOPED

[FRONTIER](../../../FRONTIER.md) · [Preparazione e ripristino locale](../2026-12-13-gis-v2-delivery/REPORT.md) · [Ricevuta](LIVE.json) · [Edge Mac](EDGE-MAC.json) · [Review](REVIEW.md)

## TASK DELTA

L’operatore autorizza separatamente l’applicazione della correzione di consegna al solo GIS e richiede il link per iPhone. [Ingresso GitHub](https://github.com/mrhz1973/cursor-coordinate-converter/commit/cf5cba21548bbb6d0c597838a82eb54b576b21e7) verificato nativamente su Windows e Mac. Nessuna WU. Stessa origine privata, stesso percorso `/gis`, stessa Build337. La 342 rimane candidata. Nessuna dismissione della delega precedente, procedura R2 in STOP.

## Attivazione

Verificata l’identità dei due pacchetti e ricostruita la trasformazione dalla base Git in entrambe le direzioni. L’accesso ordinario ha confermato la configurazione dei servizi, i processi, l’integrità del proxy originale e di due frammenti Nginx, la capacità disponibile e la risposta della pagina e degli itinerari. La delega ordinaria non consente di aggiornare questo file. L’operatore ha utilizzato OpenSSH nativo sul PC Windows per la sola operazione autorizzata. Nessuna password acquisita o salvata. Nessuna modifica a utenti, permessi di accesso, chiavi o deleghe.

Il [programma eseguito](../../../hosting/gis-runtime-artifact/v2/gis_delivery/service_delivery.py) controlla identità, metadati, stato e dipendenze, assenza di connessioni attive sull’inoltro immediatamente prima del cambio e integrità della 337. Directory di backup riservata, copia verificata e sostituzione atomica con file a impronta prestabilita. Il solo servizio `goi-gis-https443-proxy.service` è stato riavviato alle 13:39:41 UTC. Il controllo successivo conferma il nuovo processo e gli stessi processi di GIS e Nginx. Nessuna modifica all’app, agli itinerari, a Nginx, DNS, Tailscale, certificati o profili browser.

| Identità | SHA-256 |
| --- | --- |
| Proxy precedente e backup | `ae32a22ac5b66fc4771e3d19d5fe7f89b34ce6ccfec0e1c02dc792a4165dc06d` |
| Proxy attuale | `e1fe1de07af53890322d7326f639d9920b16a0da01979e9dd635d484ea8358ed` |
| Unico HTML LIVE, Build337 | `40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960` |

Percorso di ripristino registrato nella [ricevuta](LIVE.json). Nessun ripristino forzato sul servizio reale. La procedura di applicazione rifiuta una base diversa da quella originale, quindi non è da ripetere. In caso di regressione verificare prima l’identità del file corrente e del backup. Un ritorno al componente precedente ripristinerebbe anche il difetto al caricamento lento.

## Riscontro indipendente

- Prova interna a velocità ridotta sul proxy, 11,02 secondi con hash integrale. Verifiche HTTPS private sul VPS prima e dopo, risposta 200 e SHA-256 esatto. Controllo informativo del calcolo itinerari con risposta JSON 200. Nessun dato geografico inviato.
- Windows, stesso limite di 192 KiB/s e buffer richiesto di 32 KiB del [caso interrotto](../2026-12-13-gis-v2-boot-337/REPORT.md). Prima 8.311.036 byte, adesso 11.557.899 in 15,422 s, gzip completo, TLS verificato, confronto esatto con Git.
- Mac, Edge isolato su HTTPS effettivo. Ricezione a 12,685 s e DOM a 12,829 s. Quattro blocchi conformi, interfaccia GIS visibile e 337 inizializzata. Richieste secondarie bloccate, zero GPS, profilo temporaneo rimosso. Non è un collaudo dei fornitori cartografici. Il tempo di rete può ancora variare.
- Accesso con iPhone tramite Tailscale e Safari. Link consegnato in chat. Nessuna attestazione indipendente di avvio su iPhone o di funzionamento GPS in background.

La verifica riguarda l’invio della pagina. Nessuna dichiarazione di chiusura del prodotto. 336 ultima CLOSED, 337 LIVE, 342 candidata. Fase 2 sospesa, R2 in STOP, nessuna GitHub Actions.
