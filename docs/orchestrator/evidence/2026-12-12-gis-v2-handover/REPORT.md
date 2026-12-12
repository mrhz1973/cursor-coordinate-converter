# GIS V2 · Due schede nello stesso profilo possono perdere un punto

12 dicembre 2026 · GIS-ARTIFACT-RELEASE-A · DELICATO · FINDING_STALE_TAB_OVERWRITE

[Procedura unica](../../../hosting/gis-runtime-artifact/v2/SINGLE.md) · [Review circoscritta](REVIEW.md) · [Riferimento della prima pubblicazione](../2026-12-12-gis-v2-pin-341/REPORT.md) · [FRONTIER](../../../FRONTIER.md)

## TASK DELTA

Verificare il caso aperto nella procedura di aggiornamento. Una scheda già caricata può restare in memoria mentre un’altra usa l’archivio sullo stesso indirizzo. Confrontare la mappa visibile e i dati persistiti, riaprire un profilo dopo la chiusura del processo, cercare una via di recupero e sperimentare la prevenzione senza modificare la 337 o la 341. Ingresso GitHub, Windows e Mac allineati su [f6890dd](https://github.com/mrhz1973/cursor-coordinate-converter/commit/f6890dd3c3f51b6b150bcd3e9fb3c0a25211ae3d). Nessuna WU attiva. Un solo indirizzo simulato, risposte intercettate e risoluzione esterna disabilitata per Edge. Nessun dato del profilo personale, segnale GPS reale o chiamata al VPS.

## Difetto riprodotto sui byte originali

| Scheda aperta prima · seconda scheda | Punti salvati nella seconda | Punti salvati dopo cambio tema nella prima | Punti ancora visibili nella seconda |
| --- | --- | --- | --- |
| [337 · 337](same-337-win.json) | 2 | 1 | 2 |
| [341 · 341](same-341-win.json) | 2 | 1 | 2 |
| [337 · 341](switch-win.json) | 2 | 1 | 2 |

Edge Windows, profili temporanei distinti. Entrambe le schede leggono un punto iniziale. La seconda ne salva un altro con [waypointAdd](https://github.com/mrhz1973/cursor-coordinate-converter/blob/834dd3f4a20f3c63f3a6ba1434c7b9b30854f640/coordinate_converter%20Claude.html#L71312-L71333). La prima legge due punti nell’archivio, ma ne ha uno in memoria. Il driver invia l’evento change al selettore del tema. [Il gestore](https://github.com/mrhz1973/cursor-coordinate-converter/blob/834dd3f4a20f3c63f3a6ba1434c7b9b30854f640/coordinate_converter%20Claude.html#L83513-L83519) richiama [applyThemePreference](https://github.com/mrhz1973/cursor-coordinate-converter/blob/834dd3f4a20f3c63f3a6ba1434c7b9b30854f640/coordinate_converter%20Claude.html#L80948-L80957), che salva l’intero [payload di coordconv_v2](https://github.com/mrhz1973/cursor-coordinate-converter/blob/834dd3f4a20f3c63f3a6ba1434c7b9b30854f640/coordinate_converter%20Claude.html#L29612-L29726). Il controllo sul registratore GPS ha un altro scopo. Nessun errore JavaScript nelle tre prove. Il problema è presente anche senza aggiornamento.

## Recupero verificato su dati inventati

Con la 341 ancora aperta e il secondo punto già assente dall’archivio, il driver ha scaricato il GeoJSON dei punti tramite la funzione reale dell’app. Conteneva entrambi i punti. Dopo aver chiuso le schede e riavviato Edge con lo stesso profilo temporaneo, la 341 leggeva un solo punto. Il driver ha isolato il solo oggetto mancante riconoscibile con certezza nell’esempio e lo ha passato a [waypointsImportGeoJSON](https://github.com/mrhz1973/cursor-coordinate-converter/blob/834dd3f4a20f3c63f3a6ba1434c7b9b30854f640/coordinate_converter%20Claude.html#L108244-L108319).

- Recuperati nome, coordinate, colore e nota del punto. L’import assegna un **nuovo ID**. Primo ID conservato. Nessun riconciliatore automatico o prova di recupero completo di riferimenti incrociati.
- Seconda chiusura e riapertura completa con la 337. Due punti, tema, linea, poligono, area salvata e due PNG decodificati con gli stessi hash. Le risposte HTML sono state fornite dal laboratorio. Nessuna attestazione di avvio senza server o recupero di archivi personali.
- [Esporta sessione](https://github.com/mrhz1973/cursor-coordinate-converter/blob/834dd3f4a20f3c63f3a6ba1434c7b9b30854f640/coordinate_converter%20Claude.html#L79993-L80013) omette mapWaypoints, savedTracks, gisPolygons e namedAreas. Il salvataggio dei sei file sul VPS non sostituisce il recupero degli archivi sui dispositivi. Prima di ricaricare schede divergenti, conservare esportazioni locali separate. Evitare la reimportazione indiscriminata e i duplicati.

## Prova di prevenzione limitata al laboratorio

[Driver](../../../hosting/gis-runtime-artifact/v2/writers341.cjs) · [Edge Windows](lock-win.json) · [Edge Mac](lock-mac.json). La trasformazione parte dalla 341 esatta, verifica il ritorno ai byte iniziali e la sintassi di entrambi gli script. HTML prodotto soltanto in memoria, SHA-256 94050fbd61280041ffddb2124be4713960e15989302a04cac41c1b20aaf9a313. Nessun nuovo pacchetto d’applicazione. Un solo documento partecipante può inizializzare la mappa e avviare la normale procedura GPS. Il controllo usa un [Web Lock esclusivo](https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API) con [richiesta immediata](https://developer.mozilla.org/en-US/docs/Web/API/LockManager/request) diversa dal blocco del registratore. La seconda scheda resta su un avviso e può riprovare manualmente dopo la chiusura della prima.

In Edge su entrambi i computer i controlli hanno conservato i due punti e i due ID anche dopo il cambio di scheda e il successivo subentro. Nessuna scrittura osservata dai metodi strumentati nella scheda esclusa. Rifiutati il tentativo di chiudere l’avviso con Esc, la scrittura diretta tramite saveStore e l’evento di cambio tema. Con API assente o richiesta rifiutata il laboratorio blocca l’avvio e mostra un avviso. Questo comportamento richiede una scelta di compatibilità per l’applicazione reale.

La prima prova Windows si è fermata sul controllo dell’avviso. Dopo aver reso più precisa l’asserzione, la seconda ha individuato la chiusura del dialog con Esc. Nella terza prova una sezione dedicata con gli altri elementi nascosti e inerti ha superato i controlli, poi riprodotti sul Mac. Le prime due esecuzioni erano incomplete. Prima delle prove browser è stata corretta anche la sintassi del nuovo driver di passaggio.

### WebKit sul Mac

[Avvio locale](../../../hosting/gis-runtime-artifact/v2/webkit_writers341.py) e [due viste WebKit](../../../hosting/gis-runtime-artifact/v2/webkit_writers341.swift). **INCOMPLETE**. La prima compilazione si è fermata per la cattura di URL in una classe Swift. Il driver corretto passa l’indirizzo al delegato nel costruttore. Il collegamento al Mac si è interrotto alla seconda chiamata e manca un esito verificabile. Controllare prima la presenza della ricevuta della prova nel laboratorio Mac. Non ripetere un caso già concluso. In assenza di un risultato verificato, usare solo `python3 -E -s -S -B webkit_writers341.py` da v2 nel checkout Mac sincronizzato. La precedente prova WebKit sulla 341 intatta non attesta questo esperimento. Nessuna prova su iPhone fisico.

## Riproduzione mirata

Dalla radice del checkout canonico sincronizzato, con gli oggetti Git già presenti, Node ed Edge. Se cambia il relativo oggetto, selezionare solo la modalità necessaria di [browser_qa341.cjs](../../../hosting/gis-runtime-artifact/v2/browser_qa341.cjs).

| Modalità | Oggetto e risultato osservato |
| --- | --- |
| `--handover` | [Passaggio 337 → 341 e recupero](../../../hosting/gis-runtime-artifact/v2/handover341.cjs), uscita 2 per perdita confermata |
| `--writers-337` e `--writers-341` | Controlli con due copie identiche, uscita 2 per ciascuna |
| `--lock-lab` | Esperimento in memoria con protezione, uscita 0 nel perimetro indicato |

## Stato

**Rilascio sospeso.** L’esperimento non protegge le pagine 337 o 341 già aperte. Nessuna garanzia tra profili, dispositivi o origini differenti. Gestire esplicitamente il passaggio dalle pagine precedenti. La [limitazione di rete della 337](../2026-12-12-gis-v2-single/FALLBACK.md), la [sospensione GPS nel web](../2026-12-12-gis-v2-single/FIELD.md) e il [blocco amministrativo](../2026-12-12-legacy-retirement-admin-block/REPORT.md) sono distinti. R2 resta ferma, senza tentativi, aggiramento o delega all’operatore. Nessuna firma, nuova autorizzazione di pubblicazione, modifica del VPS o GitHub Actions.
