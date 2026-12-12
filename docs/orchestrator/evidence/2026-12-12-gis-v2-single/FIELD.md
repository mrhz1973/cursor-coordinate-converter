# Uso su computer e telefoni · GPS e mappe offline

12 dicembre 2026 · Requisito espresso dall’operatore, verifica dello stato attuale e proposta da decidere. Nessuna apertura di un secondo sviluppo.

## Risposta pratica

Se la traccia deve continuare quando si spegne lo schermo, la sola pagina web non basta. Nella [341](https://github.com/mrhz1973/cursor-coordinate-converter/blob/834dd3f4a20f3c63f3a6ba1434c7b9b30854f640/coordinate_converter%20Claude.html#L111834-L111835) la pagina nascosta o in uscita richiede la pausa. Il [gestore di interruzione](https://github.com/mrhz1973/cursor-coordinate-converter/blob/834dd3f4a20f3c63f3a6ba1434c7b9b30854f640/coordinate_converter%20Claude.html#L111549-L111550) ferma l’osservazione, scarta callback tardive e conserva i campioni confermati. È il comportamento concordato nel [contratto GPS](../2026-12-05-gps-track-recording-contract/CONTRACT.md). Lo [standard web di geolocalizzazione](https://www.w3.org/TR/geolocation/#request-a-position) limita gli aggiornamenti ai documenti attivi e visibili. Cambiare VPS, certificato o icona di avvio non risolve questa limitazione.

### Evidenza sulla 341

[Edge Windows in profilo temporaneo](field-win.json), 9/9 nel perimetro simulato. Dopo Avvia, una sola osservazione simulata. Due campioni confermati, cambio reale di scheda nel browser di prova, pagina nascosta, stop dell’osservazione e pausa. Scartati due campioni tardivi. Due nuove aperture ritrovano la stessa bozza in pausa. Nessun dato reale, permesso GPS del dispositivo o schermo fisicamente bloccato. La prima prova si era interrotta per un parametro nullo nel controllo della scheda. Corretto il solo driver. [Prova di ritorno alla 337](single-win.json).

**Salvare l’area** conserva i confini, i livelli di zoom e il nome. **Scaricare una mappa** richiede anche le singole immagini. In prova l’app ha rilevato 0/2, poi 1/2 e infine 2/2 tasselli PNG sintetici. Dopo la riapertura, hash e decodifica confermati. Il test usa le API locali della 341, senza connessione a un fornitore. Non dimostra un download reale in background, persistenza della posizione esatta della vista, sincronizzazione fra dispositivi o conservazione illimitata. Gli [archivi del browser possono essere soggetti a quote e rimozione](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria).

## Proposta da valutare dopo la qualifica GIS

Riutilizzare l’HTML standalone per GIS, interfaccia, logica geografica e formati. Computer Windows e macOS sullo stesso indirizzo privato. Su iPhone, iPad e Android valutare un’app che includa il GIS e affidi alle API del sistema la registrazione e i trasferimenti. Si mantengono componenti specifici, firme e test per piattaforma. Nessuna duplicazione del motore GIS, nessuna sincronizzazione implicita, nessun ponte di privilegi verso pagine web arbitrarie.

| Bisogno | Percorso proposto | Verifica necessaria |
| --- | --- | --- |
| Traccia con telefono bloccato | Registrazione richiesta esplicitamente e indicatore visibile del sistema. [Core Location su Apple](https://developer.apple.com/documentation/corelocation/handling-location-updates-in-the-background) e [servizio di posizione con notifica su Android](https://developer.android.com/develop/sensors-and-location/location/permissions). Arresto sempre disponibile. | Schermo spento, cambio app, permessi revocati, risparmio energetico, segnale assente e riapertura. Provare su hardware reale. Nessuna promessa di continuità dopo uscita forzata o arresto del sistema. |
| Integrità dei dati | Un solo registratore attivo. Campioni locali ordinati e salvati progressivamente. Alla riapertura riprendere l’ultima scrittura confermata ed evidenziare i vuoti. | Nessun duplicato o campione inventato. Nessuna accensione implicita, trasmissione delle coordinate o cancellazione degli archivi esistenti. |
| Mappe disponibili senza rete | Area e livelli scelti, conteggio immagini mancanti, spazio controllato, pausa e ripresa. Solo sorgenti e licenze idonee. Valutare [trasferimenti Apple](https://developer.apple.com/documentation/foundation/downloading-files-in-the-background) e [trasferimenti avviati dall’utente su Android](https://developer.android.com/develop/background-work/background-tasks/uidt) secondo le versioni supportate. | Riavvio senza rete, spazio esaurito, perdita rete, interruzione e ripresa dei soli elementi mancanti. Distinguere sempre area salvata, download parziale e mappa verificata. |

La [roadmap, §§3, 4 e 8](../../../roadmap.md) oggi esclude le app mobili native. Serve una decisione strategica esplicita prima dell’implementazione. La richiesta dell’operatore viene registrata come priorità. Il runtime attuale, i consensi e il contratto del registratore restano invariati.
