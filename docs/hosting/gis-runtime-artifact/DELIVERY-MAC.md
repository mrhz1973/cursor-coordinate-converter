# Consegna della versione firmata dal Mac

Il client [deliver_signed.py](deliver_signed.py) è esterno ai 27 file del servizio. Si avvia dopo la firma personale di ogni decisione. L’operatore mantiene il controllo della firma. Il client non crea firme, non aggiorna main e non modifica i servizi. Non richiede privilegi amministrativi né GitHub Actions.

## Requisiti

- Migrazione della 337 qualificata con ricevuta reale, impronta di configurazione verificata e chiave pubblica installata. Il [percorso di fase 2](production-candidate/PHASE2-TRANSITION.md) comprende la verifica del ripristino.
- Timer dell’emittente e socket già qualificati e attivi. Sorgente senza checkout, aggiornabile soltanto in avanti. Il ruolo ordinario deve già poter leggere gli oggetti Git e lo stato pubblico delle unità. Nessuna lettura della directory privata delle approvazioni.
- Mac dell’operatore con checkout verificato, file di configurazione SSH dedicato, account ordinario e host noto. Usare il checkout pulito di main con questi moduli disponibili. Il client confronta la chiave pubblica con l’impronta già registrata e usa curl di macOS per le verifiche di rete.
- Una decisione firmata e la sua firma distaccata su main, con una sola candidata, versione attiva e prove esatte. Prima la 345 sulla 337, poi la 346 sulla 345 verificata. Non integrare la 346 in main prima della verifica della 345.

## Procedura

Dalla radice verificata eseguire il client con il commit completo della decisione già pubblicata. Verificare che coincida con main locale, origin/main e main remoto. Non aggiornare main durante l’operazione.

```sh
python3 -EsSB docs/hosting/gis-runtime-artifact/deliver_signed.py "$(git rev-parse HEAD)"
```

Il client convalida firma, ricevuta della migrazione, dati della candidata, prove, versione di partenza e scadenza. Attende che entrambi i riferimenti Git sul server raggiungano quel commit. Richiede poi un’intera esecuzione riuscita dell’emittente, iniziata dopo questa osservazione sullo stesso avvio Linux e con gli stessi riferimenti alla fine. L’esito precedente del timer non basta. L’emittente resta il solo soggetto che scrive i record protetti. Il publisher verifica direttamente quei record.

Il client verifica di nuovo la versione di partenza e main. Prima del primo byte verso il relay riserva la decisione sul Mac in una directory privata. La riserva è locale a quel Mac. Non avviare due postazioni in parallelo. La consegna usa il solo relay fisso via SSH e un frame. Nessuna sonda di prova sul socket. Servono risposta esatta, stato zero e corrispondenza dei byte della nuova versione su HTTP e HTTPS.

## Arresto

Se la connessione si interrompe, la risposta manca o la verifica finale fallisce, conservare la riserva. Non ripetere l’invio. Riconciliare la versione attiva, il registro della transazione e il blocco del publisher sul VPS prima di ogni altra operazione. Un recupero richiede la [procedura prevista](production-candidate/PROCEDURE.md) e una nuova decisione. Per pubblicazioni successive conservare le decisioni precedenti nella storia Git e sostituire i due file della decisione in modo atomico.

Il client e le prove locali non attestano da soli il collaudo del canale Linux. Le prove sintetiche sono in [test_deliver_signed.py](test_deliver_signed.py).
