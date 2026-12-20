# GIS web 347 · Mappe e riapertura sulla posizione GPS

21 dicembre 2026, Amman. Il proprietario richiede il caricamento automatico delle mappe a ogni avvio e il ritorno all’ultima posizione trovata. Il lavoro interessa la pagina web. Resta installata la 0.19 sul telefono.

## Origine del problema

La 337 aveva la rete disponibile per impostazione iniziale e ripristinava la scelta precedente. Dalla 345 e nella 346 la pagina si avvia in modalità offline forzata. La preferenza precedente viene letta separatamente senza riaprire la rete. Questo è stato osservato su Edge per macOS con la 346 effettivamente pubblicata. Quando la rete era disabilitata il contatore delle nuove tessere indicava zero. Dopo l'attivazione, Esri ha caricato 146 tessere nella sessione. Verificata la risposta PNG di due indirizzi del fornitore con HTTPS e origine GIS. Chiave inserita nel campo protetto del browser, stato di configurazione verificato. Selezionato Voyager dalla mappa, sono comparse le attribuzioni CARTO e OpenStreetMap. Il conteggio di sessione è salito a 173 e successivamente a 436. Il conteggio è cumulativo, comprende le richieste degli altri livelli nella stessa scheda.

## Versione verificata

Sorgente `b131475577289d25a8acead508c56a235dcde356`, blob `c4953d354e3145974cf9baa50e71e47d89c469be`, 11583194 byte, SHA-256 `cd1909988d83b58f7fffc18be3aea34a06fc8ca52497fb3bd9e59c5ba87bb0fa`. Versione precedente 346, SHA-256 `ea31cb68d3ef6a0b9d40027ef0af78a94df651f902c73fd143b3150765738d77`. [Ricevuta 346](../../../hosting/gis-runtime-artifact/production/history/346/VERIFIED.json).

- La rete per le immagini cartografiche è disponibile ad ogni avvio, senza riaprire le altre API. I fornitori ricevono le richieste dell’area visibile. La mappa usa le tessere salvate se manca la connessione o si sceglie la sola cache. La connessione ripristinata ridisegna la vista corrente.
- Con Voyager selezionato e chiave assente si visualizza temporaneamente Esri Topo. Il livello è solo online. La preferenza rimane Voyager e le sue tessere già salvate sono disponibili offline. Le restrizioni preesistenti e la disattivazione esplicita della memoria sono rispettate.
- Riapertura e azzeramento del convertitore riutilizzano l’ultimo fix valido dello stesso profilo. Le coordinate memorizzate sono un centro mappa, mai un segnale GPS attuale. Un collegamento a coordinate esplicite prevale solo per quell’apertura. Una posizione inesistente o cancellata non viene ricostruita.

## Prove sulla 347

- Edge 159.0.4402.55 su Windows, 14 casi superati in profilo temporaneo con risposte e posizione simulate. Nessun errore JavaScript e nessuna richiesta inattesa. Verificati primo riquadro sul fix, nessun accesso ai sensori all’avvio, scelta del livello, pan, ridimensionamento, cancellazione e reset, collegamento esplicito, coordinate rifiutate, cache, assenza di chiave e riconnessione. Eseguito il passaggio 346 → 347 → 346 → 347 con traccia, waypoint, chiave e fix sintetici.
- Sul Mac, ricostruzione dalla 346 ricevuta dal VPS con identico SHA-256 finale. WebKit in archivio effimero con fornitori esterni bloccati, stesso passaggio di andata e ritorno e controllo degli archivi, della chiave fittizia e della visuale. Esito `CARTO_WEB_QUALIFICATION_PASS 346 347 346 347`. Sulla 346 HTTPS verificati la pagina, cinque file ausiliari, informazioni di routing e percorso sintetico GraphHopper di 699 m.
- Revisione interna indipendente in sola lettura favorevole alla versione identificata sopra. Ricostruito l’intero documento a partire da 52 sostituzioni. Risolti il caso Voyager senza chiave al ritorno della rete e la richiesta indesiderata del raster ATM09 in sola cache. Chiarito l’avviso della registrazione e verificato il passaggio fra Esri Topo e Voyager salvato. Esito limitato al perimetro descritto. Nessuna prova del GPS fisico.
- [Test Edge](../../../hosting/gis-runtime-artifact/v2/map_start347.cjs) e [test WebKit](../../../hosting/gis-runtime-artifact/v2/MapStart347.swift). Le prove usano solo profili effimeri. Non includere chiavi, indirizzi di posizione reali o dati di navigazione nei risultati.

La presente evidenza precede il rilascio. Il servizio separato verifica il mandato, la presenza del riscontro indipendente protetto e lo stato osservato della 346. La pubblicazione richiede la decisione firmata e la conferma successiva degli endpoint.
