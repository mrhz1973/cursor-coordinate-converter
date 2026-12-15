# GIS-IOS-IPHONE-010 · iPhone 12 Pro Max

15 dicembre 2026, Amman · [Guida dell’app](../../../../apps/ios/TMARTracce/README.md) · [Revisione](REVIEW.md) · [Prova sul campo](IPHONE.md)

## Decisione e perimetro

Un solo progetto iOS. Dispositivo di riferimento per sviluppo e prove, iPhone 12 Pro Max. Gli altri modelli e le altre piattaforme restano fuori dal collaudo. La 0.10, build 10, era già installata sul telefono autorizzato. La lettura dei metadati dell’app ne ha confermato il nome e la versione. Nessuna nuova installazione, disinstallazione, richiesta di firma o attivazione del sensore in questa verifica.

Il checkpoint riunisce il lavoro sulla 0.10 già presente con gli stessi dieci file su Mac e Windows e il nuovo criterio per le prove locali. I sorgenti distribuiti all’iPhone restano quelli della 0.10. Il confronto dei numeri di versione non attesta l’identità binaria della copia firmata.

- Mappa 345 incorporata, con cache e caricamento automatico delle immagini satellitari Google e Bing tramite il proxy privato. L’operatore ha confermato la disponibilità delle mappe con Tailscale attivo. Nessun nuovo accesso alle mappe reali per questo collaudo.
- Una sola coppia di comandi zoom. Pulsanti con le etichette del desktop, barra laterale richiudibile, pannello traccia ridotto all’apertura e aperto all’avvio o alla ripresa. In modalità Tutto schermo la barra di stato di iOS viene nascosta insieme agli strumenti. La freccia ripristina i comandi laterali.
- Dati del percorso nel pannello nativo. Il tempo campionato somma solo gli intervalli fra punti dello stesso segmento. La durata viene ricostruita dal registro quando si riapre la sessione. I dati di orientamento dipendono dai sensori disponibili.

## Prove ripetibili senza dispositivo

Sul Mac con Xcode 27.2 eseguire dalla radice `python3 -E -s -S -B apps/ios/TMARTracce/Tests/check.py --local`. Il test è stato eseguito sulla versione del file identificata dal blob Git `36a3fe450219ac8c8615d55b1cbd87a2a8307466`. Il collaudo non richiede un account Apple e usa dati sintetici. [Risultati](checks.json).

| Controllo | Risultato |
| --- | --- |
| Scelta runtime | 8 casi superati. Rifiutati elenco vuoto, versione antecedente a iOS 18, runtime indisponibile, modello diverso, variante specializzata e supporto non dichiarato. Selezione numerica corretta anche fra 18.9 e 18.10 e fra versioni principali diverse. |
| Mac in uso | Senza runtime compatibile, le modalità completa, mappa e satellite si fermano prima di creare un simulatore. Opzioni sconosciute e combinazioni ambigue respinte. Modalità locale eseguita con chiamate al simulatore interdette. |
| Release iOS | Build senza firma riuscita. Verificati identificatore, permesso durante l’uso, modalità location, contenuto HTML 345, Live.js e assenza del pilota di prova. Directory temporanea rimossa. |
| Registro e GPX | Ordinamento, continuità, dati invalidi, annullamento di una transazione, eliminazione isolata, riapertura, tempo e quota superati. Traccia da 7 punti in 4 segmenti. Traccia da 50.001 punti divisa in 50.000 e 1, con orari unici e ordinati. I lettori 337 e 345 su WebKit macOS hanno importato tutti e tre i file. |

## Prova grafica limitata al contenuto web

AUTOMATED BROWSER QA GIS-IOS-IPHONE-010 PASS scoped. Edge su Windows con profilo temporaneo, risposte locali intercettate, documento 345 verificato e Live.js dell’app. Geolocalizzazione disabilitata, due punti sintetici e messaggio di cambio vista simulato. Prova con tocchi, prima in verticale poi in orizzontale, con margini laterali simulati in orizzontale. Verificati una coppia zoom, un comando GPS, punto visibile, apertura e chiusura strumenti, pannello, tutto schermo e ritorno mantenendo i due punti. Nessun errore o richiesta rifiutata. Profilo eliminato.

| Vista in pixel CSS | Mappa iniziale | Zoom | Margine superiore con pannello aperto | Tutto schermo |
| --- | --- | --- | --- | --- |
| 428 × 926 | 428 × 831 | 16 → 17 → 16 | 0 | 428 × 926 |
| 926 × 428 | 926 × 380 | 16 → 17 → 16 | 0 | 926 × 428 |

La misura riguarda il riquadro web. L’area utile dell’iPhone dipende anche dal pannello SwiftUI e dalle aree protette del sistema. Mancano la prova fisica della continuità dei campioni in movimento, l’uso prolungato e il riscontro dell’operatore. Nessun PASS operatore dedotto.

La pagina web resta sulla 337. Unica candidata web 345, 337E di sola emergenza. Nessun cambio di pubblicazione, VPS o rete. Fase 2 sospesa. R2 in STOP.
