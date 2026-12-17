# GIS V2 · Risorse HTTPS e ripristino con Nginx locale

17 dicembre 2026, Amman. Base origin/main `894cd6f6729afa5e60c165a14a37330df0d4f494`. Nginx per Windows 1.30.9 in versione portatile, firma PGP verificata con impronta del firmatario `43387825DDB1BB97EC36BA5D007C8D7C15D87369`. [Distribuzione ufficiale](https://nginx.org/en/download.html) · [Chiavi PGP Nginx](https://nginx.org/en/pgp_keys.html).

## Perimetro

Il [collaudo](../../../hosting/gis-runtime-artifact/v2/gis_delivery/rehearse_assets.cjs) parte dagli include storici vincolati in `prepare.py` e da `assets.conf`. Il laboratorio adatta gli indirizzi a loopback, il percorso dell’include e il log locale. Il backend HTTP simulato usa le tre pagine e i cinque file originali letti da Git con verifica SHA-256. Il client HTTPS verifica il certificato temporaneo. Nessuna richiesta al VPS durante il collaudo. Le due esecuzioni preliminari di `nginx -t` hanno individuato la directory temporanea mancante e l’uso del percorso Linux `/dev/null` nel laboratorio Windows. L’esecuzione finale ha completato tutte le verifiche.

| Configurazione | Verifica |
| --- | --- |
| Storica | HTML 337 esatto, cinque GET delle risorse con HTTP 404. |
| Candidata | HTML esatto per 337, 345 e 337E. Per ogni pagina, cinque GET con byte e MIME attesi e cinque HEAD con lunghezza attesa e corpo vuoto. |
| Candidata, richieste escluse | Le cinque query sui file rendono HTTP 400. I cinque POST rendono HTTP 403. Due percorsi estranei restano HTTP 404. |
| Ritorno alla configurazione storica | HTML 337 esatto, cinque GET delle risorse di nuovo HTTP 404 come nella baseline. |
| Itinerari | GET di controllo `/_routing/gh/info` riuscito in tutte e tre le configurazioni con il backend di prova. |

Il passaggio da 345 a 337E verifica che la configurazione candidata continui a servire le risorse quando cambia il solo HTML. Il ritorno alla configurazione storica riguarda invece la consegna HTTPS. Il collaudo non esercita il gateway Linux del VPS, i servizi reali di itinerari, la persistenza dei profili browser o il ripristino sul server. I 404 HTTPS effettivi sono [registrati a parte](../2026-12-17-gis-v2-live-assets/REPORT.md). Restano aperti il gate del gateway effettivo, il riscontro browser e la qualifica di migrazione e pubblicazione sul VPS. R2 in STOP. Nessuna GitHub Action o prova su iPhone.

## Browser Edge

17 dicembre 2026. Base origin/main `4e21e6bd0b8be9843b8486f3d994a40bcae4328f`. La 345 esatta è stata aperta in un profilo Edge temporaneo a 390 × 844 attraverso Nginx su loopback. La verifica TLS diretta è riuscita prima dell’apertura del browser. Edge non ha accettato il certificato autofirmato con la regola di avvio basata sulla chiave pubblica. Nell’esecuzione conclusiva il test ha consentito l’errore di autorità solo per l’origine di loopback appena verificata, senza installare una CA o cambiare la fiducia del computer.

Il DOM della 345 ha caricato `/assets/measure-polygon.png`. Quattro immagini richieste separatamente dal browser sono state decodificate con larghezze naturali di 150, 150, 1.024 e 1.024 pixel. Il testo di attribuzione fa riferimento a `data/carto/igm/NOTICE.md` senza collegamento cliccabile. La richiesta separata dal browser ha restituito HTTP 200 e SHA-256 esatto. Zero tentativi GPS e zero richieste esterne intercettate durante questa prova. Verifiche di rete e ritorno alla baseline locale completate.

L’esecuzione finale ha restituito codice 1 perché la rimozione del profilo Edge è rimasta parziale. Windows ha rifiutato l’accesso a file di blocco creati dal browser nel profilo temporaneo. Il codice mantiene distinto il completamento delle verifiche dalla pulizia del laboratorio. Nessun profilo utente utilizzato. Il risultato riguarda Edge con viewport mobile simulata, non Safari su iPhone. Gate del VPS, collaudo operatore e R2 invariati.
