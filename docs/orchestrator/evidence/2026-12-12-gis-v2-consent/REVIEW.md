# REVIEW GPT-SOSTITUTIVA · GIS-V2-NET-CONSENT-A

12 dicembre 2026 · DELICATO · [TASK DELTA](../../../hosting/gis-runtime-artifact/v2/TEST341.md) · [Esecuzione](REPORT.md)

**Verdetto circoscritto.** Delta 339 → 341 esaminato per il percorso locale e per presentazione a review TEST. Nessuna attestazione di produzione o autorizzazione al rilascio. Reviewer esterno non disponibile in questo passaggio. REVIEW ESTERNA POST-HOC PENDING. Nessuna attestazione umana.

## Provenienza e perimetro

- [Raw della 341 allo SHA completo](https://raw.githubusercontent.com/mrhz1973/cursor-coordinate-converter/834dd3f4a20f3c63f3a6ba1434c7b9b30854f640/coordinate_converter%20Claude.html), risposta HTTPS 200 con verifica TLS. 11.563.702 byte, blob af89071bb5dcd35b7c2016a49b9f118c73432c16, SHA-256 d4c3692e985c2f7248d32e9817048249a7c68979715ae29fbf04b0cfb545118b. Corrispondenza con Git e col secondo checkout Mac. [Diff integrale](https://github.com/mrhz1973/cursor-coordinate-converter/compare/1bb37c5520874126e9f01e4ea7b1231e7c9fe845...834dd3f4a20f3c63f3a6ba1434c7b9b30854f640).
- Un solo file, 41 righe aggiunte e 24 rimosse. Ricomposizione in memoria delle 18 sostituzioni esatte dal blob 339 e confronto byte per byte con raw@FULL_SHA. Sintassi di entrambi gli script controllata con Node. Nessun marcatore della prova precedente. Nessun pacchetto, script o foglio di stile remoto aggiunto.
- I punti seguenti si riferiscono alle righe della 341. Sono stati verificati il diff cumulativo e i percorsi interessati. Il controllo non certifica l’intero monolite.

## Checklist per categoria

| Categoria | Riscontro |
| --- | --- |
| Rete, mappe, OPSEC | Rimosso l’import di Google Fonts e aggiunta icona data inline. Nessun nuovo URL remoto, nessuna variazione ai conteggi delle chiamate fetch, dei gate internetApiFetchAllowed e tileFetchAllowed, degli accessi OPSEC o dei sensori. Il controllo degli URL e dei conteggi integra la lettura del diff e le prove dinamiche. La rete effettiva parte disabilitata anche con preferenza false. I pulsanti alle righe 83880 e 83905 usano setSessionOffline, riga 83410. Conferma esplicita, annullamento, Escape, chiusura, seconda richiesta concorrente respinta, salvataggio e ritorno offline verificati. OPSEC resta indipendente. Le prove positive usano provider simulati. |
| Persistenza e sanitizzazione | Il campo transitorio _savedForceOffline (25655) conserva la preferenza booleana. init (108990) la legge solo con controllo di tipo booleano. Nessuna nuova chiave persistente. saveStore (29623) e getSessionExportObject (79999) conservano il valore esistente finché l’utente non agisce sui controlli. Il consenso attivo non è ripristinato. Nessuna scrittura alternativa, modifica ai tipi geografici, alla whitelist, ai limiti o ai percorsi di creazione. Salvataggio, reload, export GeoJSON e nuovo import mediante classificazione, prevalidazione e applicazione del GIS, poi ulteriore reload per traccia e poligono. Waypoint canonico e blob in CoordConvMapTiles conservati. |
| Conferma | Riutilizzata la conferma di sicurezza esistente (106131, 106159). Non cambia la modalità di apertura del dialog di sicurezza. La rete richiede un evento utente e una conferma attendibile. Il focus iniziale è Annulla, il testo non può essere sostituito da una seconda richiesta. Chiusura specifica preesistente con classe app-modal-close, nessun selettore di chiusura globale aggiunto. Nessun intervento sulle finestre strumenti, minimizzazione, logica GIS/non-GIS o sul CSS condiviso. Prove del comando e del pannello, anche su viewport mobile. |
| Lingua e interfaccia | Solo IT per net.allowTitle, net.allowBody e aggiornamento tip.netStatus. Fallback tIt. EN e FR preservati. Etichetta di rete sincronizzata da updateNetStatus (83427). Non è stato ampliato innerHTML. |
| Confini | Nessun cambio dei byte 337/339/340, della policy, del firmatario, del publisher, del runtime di main o del servizio V2. Il ramo della 341 non supera il gate di discendenza del preparatore per main. La fixture storica della 340 respinge la 341. Nessuna deroga a questi controlli. |

## Limiti e rilascio

Le prove di rete usano due profili temporanei Edge, con intercettazione e protezione esterna. La 341 consente i servizi dopo conferma entro le regole del singolo provider. Il CSP del lettore TLS sperimentale resta offline. Una decisione esplicita sulla policy dell’origine e prove degli effettivi servizi autorizzati saranno necessarie prima di attribuire compatibilità operativa. Il risultato locale non trasferisce autorizzazioni all’origine condivisa, alle credenziali o al canale legacy. Le prove su dispositivo fisico e la QA post-deploy restano separate. Nessun test OPSEC/rete è demandato all’operatore.
