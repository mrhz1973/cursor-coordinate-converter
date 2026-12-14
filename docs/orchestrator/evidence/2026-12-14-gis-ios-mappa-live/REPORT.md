# GIS-IOS-MAP-A · Posizione e traccia sul GIS locale

14 dicembre 2026, Amman · **PASS circoscritto al simulatore** · [Decisione](DECISION.md) · [Revisione](REVIEW.md) · [Dispositivo fisico ancora aperto](IPHONE.md)

TMAR GIS Tool riunisce la mappa e il registratore nella stessa [app per iPhone](../../../../apps/ios/TMARTracce/README.md). Il GPX è facoltativo per il passaggio ad altri dispositivi. Il sito non viene modificato. Per compilare l’app si include la 345 del checkout, completa, senza modificare i byte di GIS.

## Verifiche su Mac

Xcode 27.2, iPhone 16 simulato iOS 27.2. Input numerici tramite Core Location simulato. I controlli della mappa leggono stato e pixel del livello cartografico dentro il GIS locale. Nessun profilo personale e nessuna posizione reale. Release senza firma per i due SDK, pilotaggio aggiunto solo alla copia di prova del simulatore. [Impronte](inputs.json).

| Prima integrazione · [esiti](integration.json) | Osservazione |
| --- | --- |
| Zoom, trascinamento simulato e ripristino del centraggio | Freccia e percorso presenti, passaggio da zoom 16 a 17 |
| Rientro dopo cambio app | 38 punti a video |
| Altra app e display virtuale spento per 90 secondi | 89 posizioni distinte confermate in background, tempo massimo fra due campioni interni 1.011 ms |
| Rientro dopo prova combinata | 163 punti riletti sulla mappa |
| Ripartenza del processo | Recuperati in pausa 168 punti su 168 anche sulla mappa |
| Archiviazione e importatori GPX | 171 punti, 3 segmenti. Percorso reale del simulatore e tre file di prova letti da entrambi i lettori 337 e 345 |
| Solo GPS | Posizione sulla traccia archiviata senza aggiungere punti. Arresto passando ad altra app |

L’ispezione visiva ha rilevato che il riquadro standard del punto convertito poteva essere scambiato per la posizione del GPS. Correzione nel solo livello locale di visualizzazione, con una lettura dedicata e un avviso quando manca lo sfondo. La prova successiva riguarda il delta. La prima misura da 90 secondi precede la correzione grafica.

| Versione finale · [esiti](map.json) | Osservazione |
| --- | --- |
| Posizione in movimento | Freccia visibile, lettura GPS nella zona della prova, coordinate originali di conversione preservate |
| Cartografia assente | Avviso visibile a zoom 16 e 17 |
| Simulazione di area offline | 9 immagini di griglia sintetica lette da IndexedDB, avviso rimosso e linea visibile |
| Altra app e display spento | 20 punti in 20 secondi confermati in background, 47 punti complessivi sulla mappa al rientro |
| Pausa, ripresa, fine e archivio | Ultimo punto in grigio, segmento separato, traccia nascondibile e richiamabile con Solo GPS |
| WebKit | Nessuna risorsa esterna osservata nei controlli di Resource Timing. Nessuna deduzione sul comportamento dopo scelta volontaria di usare la rete |

I due simulatori temporanei sono stati rimossi. L’area è una griglia generata solo per il test. Il display virtuale spento non dimostra il funzionamento col blocco protetto dell’iPhone. Non sono state verificate in questo passaggio la cartografia reale, la navigazione a lungo termine, le aree salvate dall’operatore, le fonti tramite proxy, la batteria o l’intero catalogo dei comandi web nella vista iOS. Restano aperti firma, installazione, QA fisica e revisione indipendente. Nessuna modifica al VPS, alla fase 2 o a R2.
