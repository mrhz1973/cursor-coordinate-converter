# Prova in movimento su iPhone 12 Pro Max

La versione installata è la 0.11, build 11. La prova verifica se i campioni hanno orari interni agli intervalli in cui GIS resta in background. Per la cartografia nuova tenere Tailscale connesso oppure preparare prima l’area salvata.

1. Aprire l’app dall’icona. Il pannello traccia deve partire ridotto. Verificare zoom, freccia laterale, tutto schermo e ritorno ai comandi. **Solo GPS** serve alla consultazione in primo piano.
2. All’aperto, avviare **Avvia traccia**. Verificare l’apertura del pannello e l’aumento dei punti. Camminare due minuti con la mappa visibile.
3. Continuando a muoversi, bloccare lo schermo per almeno cinque minuti. Riaprire e osservare posizione e linea. Tenere poi un’altra app in primo piano per almeno cinque minuti. Rientrare in GIS e confrontare. Ripetere anche passando a un’altra app prima di bloccare lo schermo. Non chiudere forzatamente GIS.
4. Annotare ora di inizio e fine di ciascuna fase, con i secondi se possibile. Provare Pausa e Riprendi al di fuori di queste finestre. Terminare la registrazione e riaprire la traccia da **Tracce**. In **Intervalli GPS** si vedono i distacchi maggiori. Per verificare ciascuna fase usare una copia dell’archivio dell’app sul Mac oppure un GPX esportato.
5. Come riscontro bastano l’esito per schermo bloccato e per cambio app, eventuali buchi e loro durata. Restano da valutare anche autonomia e stabilità durante un’uscita abituale.

[Protocollo di base](../2026-12-14-gis-ios-tracce-background/IPHONE.md) · [Mappa e posizione](../2026-12-14-gis-ios-mappa-live/IPHONE.md)

## Controllo locale degli orari

Il [controllo locale](../../../../apps/ios/TMARTracce/Tests/field_gpx.py) restituisce il numero di campioni interni e il maggior intervallo senza campioni in ciascuna fase, tenendo conto anche dei margini. La copia consolidata di `tracce.sqlite` si può leggere in sola lettura con `--archivio tracce.sqlite --traccia 3` al posto di `traccia.gpx`. Usare il numero della traccia salvata mostrato da GIS Tool. Il controllo SQLite legge orari e conteggio, senza leggere le coordinate. Gli orari qui sotto sono un esempio.

```sh
python3 apps/ios/TMARTracce/Tests/field_gpx.py traccia.gpx \
  --finestra blocco 2026-12-16T15:00:00+03:00 2026-12-16T15:05:00+03:00 \
  --finestra cambio-app 2026-12-16T15:07:00+03:00 2026-12-16T15:12:00+03:00
```

Per una traccia esportata in più file, passare tutte le parti in ordine. Il riepilogo contiene solo etichette, conteggi e durate. Durante una fase in movimento, zero punti interni indica che in quella finestra non risultano campioni salvati. Un intervallo lungo richiede di confrontare i tempi annotati e le condizioni della prova.
