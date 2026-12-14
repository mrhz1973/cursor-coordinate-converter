# GIS-IOS-TRACK-A · Decisione dopo la prova sul campo

14 dicembre 2026 · DELICATO · origine [main verificato](https://github.com/mrhz1973/cursor-coordinate-converter/commit/a33d4184095b38dfa6487f35cee6d3489a962345)

## Richiesta e perimetro

L’operatore ha provato la registrazione sul telefono. Segnala pausa e perdita di punti al cambio di applicazione e allo standby. Chiede espressamente un’app che prosegua anche in background. Questa richiesta successiva è la decisione di prodotto per sperimentare il solo registratore nativo personale, cominciando dall’iPhone che usa. Si registra qui l’eccezione mirata all’esclusione storica della distribuzione mobile nella [roadmap](../../../roadmap.md). Roadmap, bootstrap, monolite, rilascio web e autorità di pubblicazione rimangono invariati.

Il ciclo di vita web in 337 e la [prova precedente della 345](../2026-12-14-gis-v2-ios-offline-345/REPORT.md) spiegano il limite della pagina nascosta. Il ripristino dell’ultima posizione e il recupero della bozza riguardano la riapertura. I punti mai raccolti durante un’uscita restano sconosciuti. Si segue il [percorso nativo per le uscite](../2026-12-12-gis-v2-single/FIELD.md).

## Scelta

Un piccolo [registratore iPhone](../../../../apps/ios/TMARTracce/README.md) in SwiftUI usa Core Location, SQLite e File. Niente seconda mappa, browser incorporato, ponte JavaScript, chiavi, server aggiuntivo, dipendenze esterne o duplicazione del runtime. Il GPX è lo scambio esplicito con l’importatore esteso di GIS. Non c’è sincronizzazione automatica. Rimane un unico indirizzo web. Android, salvataggio delle cartografie in background, estensioni desktop e unione in un’app completa esulano da questa prima implementazione.

Sul dispositivo il consenso è circoscritto alla registrazione. Avvio tramite pulsante in primo piano, indicatore di sistema abilitato, Pausa e Termina accessibili, nessun riavvio autonomo. [Apple descrive questa modalità](https://developer.apple.com/documentation/corelocation/cllocationmanager/allowsbackgroundlocationupdates). La scelta di iOS 18 come minimo è tecnica e da confrontare con il telefono. Aggiornamenti frequenti e alta precisione consumano batteria. Il simulatore non misura consumi né acquisizione satellitare reale.

## Gate e ritorno

Il codice e le prove sintetiche sono locali. Firma, creazione di un profilo, associazione e installazione su un dispositivo richiedono autorizzazione specifica. Sul dispositivo si autorizza il GPS solo a cura dell’operatore. Nessuna pubblicazione App Store o TestFlight, modifica VPS, esecuzione GitHub Actions o riapertura di R2.

Per tornare all’uso web è sufficiente terminare la registrazione nativa e conservare i GPX desiderati. L’archivio nativo è separato dagli archivi del browser. Una disinstallazione lo eliminerebbe. Nessun automatismo di rimozione o migrazione dei dati fisici. Per ritirare il codice si può ripristinare il solo sottoalbero iOS con un nuovo commit mirato, preservando evidenze e storia.
