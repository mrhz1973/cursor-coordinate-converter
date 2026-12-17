# GIS V2 · Risorse della 337 su HTTP e HTTPS

17 dicembre 2026, Amman. Base GitHub origin/main `0ad074efd9f82f0e51ff0eccfcf7948a5ab14490`. Verifica in sola lettura da Windows sul VPS privato. I percorsi, le dimensioni e gli SHA-256 attesi provengono dall’inventario [della fase 1](../../../hosting/gis-runtime-artifact/phase1-static/phase1_static.py).

| Percorso | HTTP privato porta 8000 | HTTPS privato porta 443 |
| --- | --- | --- |
| /assets/coverage-tiles.svg | 200, 1.276 byte, SHA-256 esatto | 404 |
| /assets/measure-distance.svg | 200, 827 byte, SHA-256 esatto | 404 |
| /assets/measure-polygon.png | 200, 57.884 byte, SHA-256 esatto | 404 |
| /assets/waypoint-map.png | 200, 57.892 byte, SHA-256 esatto | 404 |
| /data/carto/igm/NOTICE.md | 200, 1.246 byte, SHA-256 esatto | 404 |

Tutte le dieci richieste GET hanno completato il trasferimento. La verifica TLS è riuscita per tutte le richieste HTTPS. Le cinque risposte HTTPS avevano 45 byte ciascuna. La pagina HTML HTTPS è stata verificata integralmente nel [controllo precedente](../2026-12-17-gis-v2-live-check/REPORT.md). La [verifica del 12 dicembre](../2026-12-12-artifact-static-phase1-live/REPORT.md) registrava già 404 per quattro HEAD HTTPS. Questo controllo estende il riscontro a GET e include la nota. La 345 contiene riferimenti relativi agli stessi percorsi. Un’icona incorporata per un comando desktop può mascherare il problema in una parte dell’interfaccia.

## Conseguenze per la prima pubblicazione

La baseline di rete della fase 1 ha disponibilità completa per queste risorse sulla porta privata 8000 e disponibilità parziale sull’origine HTTPS aperta dall’utente. L’HTML integro non basta quindi a provare che il pacchetto è integralmente raggiungibile tramite HTTPS. La prova locale dei sei percorsi non dimostra il comportamento del collegamento reale.

Per chiudere la differenza, la qualifica del passaggio deve verificare sull’origine privata esistente HTTP 200, TLS e hash dei cinque file, oltre all’HTML. L’eventuale delta della consegna riguarda soltanto questi cinque percorsi esatti e deve preservare il resto delle rotte. Un prefisso generico per risorse o documenti esporrebbe un perimetro più ampio di quello approvato. Il successivo controllo browser deve osservare icone e apertura della nota dalla stessa origine, con la 337 preservata nella transizione. Va documentato anche il riscontro dei percorsi dopo il ripristino.

Nessuna configurazione del VPS cambiata. Restano in vigore lo STOP R2 e il gate amministrativo. Il passaggio su una sola origine HTTPS e la regola della sola 345 restano quelli approvati. Nessuna prova su iPhone o GitHub Action.
