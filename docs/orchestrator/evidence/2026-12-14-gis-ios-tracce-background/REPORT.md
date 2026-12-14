# GIS-IOS-TRACK-A · Registrazione personale in background

14 dicembre 2026, Amman · **PASS scoped su simulatore** · [Decisione](DECISION.md) · [Progetto](../../../../apps/ios/TMARTracce/README.md) · [Revisione](REVIEW.md) · [Prova fisica aperta](IPHONE.md)

## Delta

Nuova app iPhone per la registrazione su comando. Il telefono salva direttamente ogni gruppo di punti. Il rilevamento continua dopo il cambio di app. Il registratore non dipende dalla pagina, da una rete o dal VPS. Il passaggio a GIS richiede un GPX scelto dall’utente. Nessuna variazione al monolite, alla cartografia, ai dati web, alle regole di pubblicazione o agli ambienti di esercizio. Nessun nuovo indirizzo. Nessuna prova con posizione reale.

## Misure del ciclo finale

Xcode 27.2 su Mac, iPhone 16 simulato iOS 27.2, percorso artificiale in movimento a 4 metri al secondo. Le due compilazioni Release per dispositivo e simulatore, senza firma, sono separate dall’eseguibile strumentato di prova. Il driver si limita al simulatore nuovo e chiama i comandi del modello. L’acquisizione avviene dal gestore Core Location. Il conteggio usa la lettura esterna del database e il numero di nuovi campioni confermati nei callback mentre UIKit dichiara background.

| Finestra di misura | Secondi | Nuovi punti salvati | Di cui in stato background |
| --- | ---: | ---: | ---: |
| Altra app aperta | 22 | 22 | 21 |
| Solo display virtuale spento | 22 | 22 | 0 |
| Altra app e display spento insieme | 90 | 90 | 90 |

Nella finestra combinata 90 posizioni distinte. Intervallo massimo osservato fra i punti interni alla finestra, 1013 ms. Il solo spegnimento virtuale non ha portato UIKit in background. Nessuna inferenza sul blocco protetto reale. L’inizio e la fine di ciascuna finestra includono transizioni asincrone. Il totale dell’uscita comprende anche il tempo fuori dalle finestre.

## Integrità e interoperabilità

- Permesso negato, zero tracce create. Permesso durante l’uso concesso nel solo simulatore. Avvio esplicito, fermata volontaria, conclusione e assenza di nuove scritture dopo lo stop verificati.
- Dopo terminazione del processo il riavvio ha recuperato 161 punti in pausa. Dopo ripresa e conclusione, 164 punti, 164 posizioni distinte e 3 segmenti nel GPX. Coordinata per coordinata confrontata con SQLite.
- Test separati su ordine, duplicati, timestamp precedenti alla ripresa, coordinate non valide, interruzioni oltre 60 s, durata, annullamento completo del lotto in errore, recupero, rimozione selettiva, orari e quote. Una traccia da 50.001 punti ha prodotto 50.000 e 1 punto in ordine e senza duplicati.
- In WebKit effimero su Mac, le funzioni originali di importazione spaziale prese dagli HTML 337 e 345 verificati hanno letto i quattro GPX sintetici ciascuna. Controllati punti, orari e numero di segmenti. Nessun caricamento completo della pagina né scrittura negli archivi reali.
- [Input e impronte](inputs.json) dei sorgenti e della prova. [Risultato](simulation.json) senza dati di posizione. Rimosso il simulatore creato per il test. Il primo tentativo di riaccensione non trovava il display predefinito, corretto nel driver specificando il display interno. Il codice di collaudo è escluso dal target di distribuzione.

## Limite del passaggio

Nessuna installazione reale. Ancora da verificare precisione, batteria, schermata bloccata con protezione dati attiva e salvataggio in File sul telefono personale. L’app non recupera punti mai raccolti e non registra a processo terminato. Nessuna abilitazione al rilascio. Restano 337 in esercizio, 345 unica candidata web, 337E di emergenza, fase 2 sospesa e R2 in STOP.
