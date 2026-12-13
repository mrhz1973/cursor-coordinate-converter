# GIS V2 · Integrazione della 343

14 dicembre 2026, Amman · GIS-LAST-GPS-A · DELICATO · MAIN_INTEGRATION_PASS_SCOPED

L’operatore ha scelto la 343 come unico prossimo aggiornamento e ha chiesto di adeguare i controlli di pubblicazione. [Prove del GPS](../2026-12-14-gis-last-gps-343/REPORT.md) · [Review](../2026-12-14-gis-last-gps-343/REVIEW.md) · [Provenienza](integration.json) · [Prova sul Mac](publisher-mac.json).

## Identità

- [Ramo integrato](https://github.com/mrhz1973/cursor-coordinate-converter/commit/42002ad5b2779d4d4b58e612a2033bd4336141d8) · `42002ad5b2779d4d4b58e612a2033bd4336141d8`. Base `a9e0319e664c1283b2a6cf94ef46d75d070f19ce`. La 342 integrata coincide con la base del file.
- [Integrazione](https://github.com/mrhz1973/cursor-coordinate-converter/commit/6a441bb860cbe7ab13ea4360b4eaeaca444eb3c7) · `6a441bb860cbe7ab13ea4360b4eaeaca444eb3c7`. Genitori ordinati `90f724849965930e24c9991606904358c568dce7` e `42002ad5b2779d4d4b58e612a2033bd4336141d8`. Il solo file modificato è `coordinate_converter Claude.html`. Riletti il contenuto e le prove del ramo remoto. Nessun workflow nei riferimenti di ingresso o nell’albero pubblicato. Nessuna GitHub Actions.
- Blob `f607854efd37748f09f7d8ff4c3150ae08d6342b` di 11.575.068 byte, SHA-256 `320215580a64b9d91b768331a9243ee83b2e7785c9bbcce5b403e8c36f2867a2`. File GitHub raw ricevuto con stato 200 sul commit sorgente e sul merge. Uguaglianza byte per byte con Git. Controllati anche Windows e Mac.
- La review interna copre gli stessi byte del ramo di sviluppo. Confermata la protezione del profilo della 342. La 343 riapre la mappa sull’ultima posizione GPS esplicita, con cancellazione locale. Restano da eseguire la review esterna e la prova sul telefono della versione effettivamente pubblicata.

## Qualifica locale del pacchetto

Sul Mac, account ordinario, sorgente Git pulita sul commit di integrazione. Il preparatore ha prodotto un pacchetto locale con HTML e manifesto. La prova usa una cartella privata temporanea, le sei risorse verificate, solo indirizzi locali per l’app e una conferma simulata. Il controllo di pubblicazione della 342 ha respinto la 343 come previsto prima dell’aggiornamento della regola. Nessuna firma o autorizzazione reale.

1. Con certificato non riconosciuto dal lettore di prova, controllo HTTPS negativo sulla 343 e riscontro positivo con la fiducia corretta sugli stessi byte. Ripristino automatico della 337 con verifica HTTP e HTTPS. Copia della 337 identica con permessi 0600.
2. Con fiducia corretta, passaggio locale 337 → 343 verificato con HTTP e HTTPS. In entrambi i casi sei file confermati, stato coerente e nessuna transazione rimasta aperta. Cartella temporanea rimossa.

Comando locale dalla radice del repository con la versione del verificatore registrata insieme a questo rapporto.

```text
python3 -E -s -S -B docs/hosting/gis-runtime-artifact/v2/qualify_main341.py --gps-start-343
```

A ogni avanzamento di main il pacchetto va rigenerato sul riferimento aggiornato. Il successivo aggiornamento della regola usa questa ricevuta anteriore al cambio. I suoi controlli provano separatamente il rifiuto della 342. Nessuna modifica al VPS, al proxy o alla 337 in servizio. Restano sospese la fase 2 e la procedura R2. Migrazione, firma e rilascio separati.
