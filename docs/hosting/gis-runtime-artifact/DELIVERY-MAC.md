# Consegna condivisa di TMAR GIS web

Il mittente ordinario è unico, sull'host GIS. Mac e Windows inviano lo stesso programma verificato attraverso il profilo SSH GIS esistente. Nessun caricamento della chiave di firma sul computer chiamante. Il mittente non genera decisioni né firme. La prima versione consentita dopo la 337 resta la 345, seguita dalla 346 solo dopo aver verificato la 345 sul VPS.

## Uso del coordinatore

Nel checkout pulito e aggiornato di main verificare la revisione e lo script. Usare Bash sul Mac e Git Bash su Windows. L'operatore prova la versione effettivamente pubblicata su /gis. Non deve eseguire questi comandi.

```bash
ref=$(git rev-parse --verify HEAD)
bash docs/hosting/gis-runtime-artifact/deliver_signed.sh check "$ref"
```

Il controllo verifica il riferimento remoto, il programma, il canale, le impronte del servizio e la presenza della coppia firmata. `NO_SIGNED_DECISION` indica assenza di decisione. `SIGNATURE_PRESENT_NOT_AUTHORIZATION` indica soltanto che la firma è presente e verificabile. Nessuno dei due esiti pubblica o prenota un invio.

## Pubblicazione firmata

Dopo la verifica delle prove della versione, della decisione indipendente e della sua firma, fissare il commit che contiene la coppia. Non modificare main durante la consegna. L'operazione `deliver` dello stesso programma è riservata alla decisione valida al commit fissato. Prima di aprire la connessione per un invio il client verifica di poter leggere e calcolare l'impronta dell'HTML dal commit richiesto. Il client richiede la cache dell'emittente sincronizzata, ripete la verifica della firma e delle evidenze, attende un giro nuovo dell'emittente e controlla su HTTP e HTTPS la versione di partenza. Il relay e il publisher mantengono le verifiche di produzione, la gestione del backup e il ritorno in caso di guasto. Verificare anche sul Mac o PC pagina, cinque file ausiliari, routing e dati sintetici.

## Interruzione

Prima di qualsiasi invio al relay, il mittente riserva la decisione sul filesystem del VPS sotto l'account ordinario in `.tmar-gis-signed-delivery`. Nome esclusivo, contenuto sincronizzato sul disco, nessuna cancellazione automatica. Entrambe le postazioni usano quella stessa riserva. Non usare simultaneamente client precedenti con riserve locali. Il relay non coordina da solo le riserve di client diversi.

Su entrambe le postazioni il programma limita la connessione SSH a 40 minuti, con altri 15 secondi per la sua chiusura. La scadenza locale non annulla un invio già avvenuto sul server. Se una risposta manca o la parità finale è incerta, non ritentare da nessuna postazione. Riconciliare la versione, lo stato della transazione e le registrazioni protette attraverso il canale autorizzato. La sola uscita positiva del client non sostituisce la verifica applicativa. Non modificare a mano i file di stato o la cache Git.

## Perimetro della prova

Il 20 dicembre entrambi i computer hanno ottenuto `GIS_HOST_CHECK` e `NO_SIGNED_DECISION` sullo stesso commit 0bce90b70386f9127c043da5f6122e7e5f75edde. Il test era di sola lettura. Superati 15 casi locali, inclusi esecuzione concorrente di due chiamanti, rifiuto di coppie incomplete, esito ambiguo, errore di sincronizzazione sul disco e nessun nuovo invio dopo una riserva. La prova non attesta un rilascio, l'abilitazione del firmatario automatico o il ripristino della connettività del browser Windows.
