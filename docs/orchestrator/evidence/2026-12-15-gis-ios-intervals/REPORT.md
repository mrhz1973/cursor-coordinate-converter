# GIS-IOS-INTERVALS · Intervalli GPS nelle tracce salvate

15 dicembre 2026, Amman · [Guida](../../../../apps/ios/TMARTracce/README.md#controllare-gli-intervalli-di-una-traccia-salvata) · [Revisione interna](REVIEW.md) · [Regole di progetto](../../../../AGENTS.md)

## Decisione e sviluppo

La [0.10](../2026-12-15-gis-ios-iphone-010/REPORT.md) resta l’ultima installazione verificata su iPhone 12 Pro Max. La 0.11, build 11, è la prosecuzione dello stesso progetto. Per distinguere una traccia continua sulla mappa da una sequenza regolare di campioni, il dettaglio di ogni traccia salvata offre **Intervalli GPS**.

Il riepilogo mostra orari locali del primo e dell’ultimo punto, numero di segmenti con punti e durata con estremi dei due intervalli maggiori, rispettivamente nello stesso segmento e fra segmenti. In caso di parità mostra il primo. Non attribuisce automaticamente i distacchi a una perdita di segnale. Pause e riprese creano segmenti anche a distanza di pochi millisecondi.

Il proprietario ha autorizzato la delega interna permanente. Primo impiego su questo intervento, da main `45fb96687a2b89c59067c78be4935ea4e1b96048` pulito su Mac e Windows. GPT-6.2 Sol con ragionamento medio ha preparato i test di regressione nel solo JournalTest.swift. GPT-6.3 Astra con ragionamento alto ha svolto la revisione indipendente in lettura. Il coordinatore ha implementato e integrato la vista, la lettura dal registro e le correzioni emerse, completato i test e gestito Xcode e Git.

## Verifiche locali

Xcode 27.2 su Mac. Copia temporanea dei soli file di progetto, confronto delle impronte Git con i sorgenti Windows prima della prova, pulizia a fine esecuzione. Dalla radice del checkout con i due oggetti HTML locali il comando è `python3 -E -s -S -B apps/ios/TMARTracce/Tests/check.py --local`.

| Oggetto | Esito |
| --- | --- |
| Release iOS 0.11 build 11 | Compilata senza firma. Verificati pacchetto, permessi e risorse incorporate. |
| Registro sintetico | Superati test di ordine, duplicati, interruzione, transazione annullata, cancellazione isolata e riapertura. |
| Misura degli intervalli | Stesso segmento a 59.999 e 60.000 ms, segmento distinto a 60.001 ms. Due intervalli di cinque minuti a pari durata. Verificato il primo massimo anche a cavallo dei punti 2.048 e 2.049. |
| Casi limite | Un solo punto, segmenti vuoti dopo pause, pausa di 500 ms, traccia aperta o eliminata, annullamento prima della scansione, conteggio dichiarato minore di quello effettivo al limite di pagina. |
| Orari | Il codice di formattazione estratto dalla vista produce due stringhe diverse per due orari distanti 500 ms nello stesso secondo. |
| GPX | WebKit macOS ha verificato i lettori 337 e 345 con tre file ciascuno. Sette punti in quattro segmenti e 50.001 punti in due parti da 50.000 e 1. Analisi unica sull’intera traccia salvata. |

Dopo l’ultima prova completa è stato isolato il test di eliminazione su una traccia integra distinta dalla prova di conteggio errato. Ricompilato il test con gli avvisi trattati come errori, risultato `JOURNAL_PASS`. I sorgenti dell’app sono rimasti identici alla Release provata. [Impronte e risultati](checks.json).

AUTOMATED BROWSER QA GIS-IOS-INTERVALS NOT APPLICABLE. Cambia solo il codice nativo iOS. Restano invariati il documento GIS 345, Live.js, i permessi, la logica del GPS, la scrittura dei punti e il formato GPX. Nessuna traccia personale letta. Nessuna installazione, GitHub Action o modifica del VPS. R2 in STOP.

## Prova su iPhone

Alla prossima installazione autorizzata verificare che le tracce già salvate siano accessibili. In **Tracce** aprire una traccia, espandere **Intervalli GPS**, chiudere e riaprire. Controllare leggibilità degli orari, testo grande e rotazione. Provare anche una traccia breve con una pausa volontaria e una lunga, verificando reattività e possibilità di annullare la lettura.

Rimane aperta la [prova fisica in movimento](../2026-12-15-gis-ios-iphone-010/IPHONE.md). I massimi non dimostrano che ogni singola finestra a schermo bloccato contenga campioni. Per esaminare un periodo preciso confrontare gli orari dei punti nel GPX locale. Non inviare il file o le posizioni. Nessuna attestazione di QA operatore.
