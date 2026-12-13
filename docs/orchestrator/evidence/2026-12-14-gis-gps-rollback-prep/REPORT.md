# GIS V2 · dimenticare il punto GPS al ripristino

14 dicembre 2026, Amman · [Rilievo sulle due versioni originali](../2026-12-14-gis-v2-restore-343/REPORT.md) · [Modifica preparata](../../../hosting/gis-runtime-artifact/v2/reopen_after_rollback.patch) · [Revisione](REVIEW.md)

L’operatore autorizza la preparazione della correzione che al ritorno alla 337 dimentica soltanto il punto GPS usato per centrare la mappa. La 343 registrata resta intatta. Nessuna pubblicazione sul VPS, nuova candidata, modifica dei numeri di build o delle firme.

## Comportamento verificato

- A una riapertura normale, l’anteprima centra la mappa sull’ultimo punto GPS valido, anche se l’utente ha spostato manualmente la mappa. Nessuna nuova richiesta del sensore.
- Alla prima riscrittura locale riuscita della 337 il punto viene dimenticato. Nelle prove questa riscrittura è avvenuta all’apertura, senza un comando di cancellazione. Ripassando all’anteprima il punto precedente non ricompare. È ancora possibile usare il GPS e memorizzare un nuovo punto.
- I due waypoint, la traccia, il poligono, le impostazioni controllate, l’area offline con due immagini e la registrazione con due campioni in pausa restano leggibili. Una scelta esplicita di non ricordare il punto rimane disattivata durante il passaggio.
- L’effetto è locale a ciascun profilo. Il solo cambio di file sul server non può cancellare un punto su un dispositivo chiuso, rimasto su una scheda vecchia o con scritture impedite. La prova non attesta la cancellazione remota.

## Come cambia la memorizzazione

L’anteprima salva soltanto latitudine, longitudine e tempo nel campo facoltativo `gpsReopen` del documento locale `coordconv_v2`. Il salvataggio a ogni rilevamento idoneo aggiorna la copia già persistita senza includere altre modifiche ancora aperte. La 337 riscrive il documento con i campi che riconosce. La posizione non vi rientra e viene scartata. La chiave separata mantiene solo l’esclusione esplicita `off`. Un eventuale punto separato già presente viene ignorato e rimosso, anche se valido, perché potrebbe essere rimasto dopo una cancellazione nella versione vecchia. La 343 originale non è stata pubblicata.

La patch è separata dal programma. La prova locale applica e inverte la modifica in una directory temporanea. Nessun HTML derivato nel repository. Il sorgente ammesso per l’unico prossimo aggiornamento resta `42002ad5b2779d4d4b58e612a2033bd4336141d8`. La funzione attiva sul VPS appartiene alla 337.

| Oggetto | SHA-256 |
| --- | --- |
| 343 integrata | `320215580a64b9d91b768331a9243ee83b2e7785c9bbcce5b403e8c36f2867a2` |
| Modifica preparata | `2ad88ee0ec35cc910c602fc1ab66e412b1488b420ca8a3de7449aacbb8f5003d` |
| Anteprima locale di 11 576 550 byte, esclusa dal rilascio | `9587fcfdc6175a51d3e7fb1bfe305fca59a7add7c212ba493830b5d14ddadb48` |

[Integrità](integrity.json). Controllo di identità Windows e verifica della modifica rispetto alla 342 sul Mac. In entrambi i casi la copia modificata viene respinta se presentata come 343. La prova inversa restituisce i byte di partenza. Restano le 43 evidenze firmabili della regola 343. Le prove di questa pagina non le sostituiscono.

## Verifiche

| Esecuzione | Risultato e limite |
| --- | --- |
| [Edge Windows](edge-win.json) e [Edge Mac](edge-mac.json) | 17 controlli registrati e 20 caricamenti in ciascun profilo isolato. Passaggio dei dati e rimozione del punto superati. Esito complessivo FINDING per i tentativi di rete della 337, intercettati localmente. Il codice di uscita atteso è 2. |
| [WebKit Mac](webkit-mac.json) | 9 controlli superati, cinque caricamenti su un solo indirizzo locale. Finestra fuori schermo e profilo temporaneo. Nessuna conferma su iPhone fisico. |
| Errori di memorizzazione | Una scrittura negata conserva il valore precedente e segnala l’errore. Dopo un tentativo di cancellazione fallito, il primo salvataggio completo riuscito elimina il punto. Un documento illeggibile resta invariato quando arriva una nuova posizione. |
| Carico locale | Dodici aggiornamenti simulati su un documento con un campo aggiuntivo di 1 MiB. Totale 61 ms su Windows e 19 ms sul Mac, picchi rispettivamente di 6 e 2 ms. Contenuto estraneo invariato. La prova non misura i tempi con archivi reali o i consumi mobili. |

Per riprodurre le prove dalla radice, con Git e gli oggetti locali disponibili, usare le modalità dedicate. La seconda esecuzione richiede macOS.

```sh
node docs/hosting/gis-runtime-artifact/v2/browser_qa341.cjs --gps-rollback-343
python3 -E -s -S -B docs/hosting/gis-runtime-artifact/v2/webkit_writers341.py --gps-rollback-343
```

### Decisione di rilascio

Preparazione e verifica locale concluse nel perimetro autorizzato. La modifica richiede una decisione tracciata sull’identità dell’aggiornamento prima di qualsiasi integrazione, con nuova qualifica e vincolo delle prove ai byte risultanti. Nessuna sostituzione della 343. Il limite delle richieste implicite al ripristino della 337 rimane aperto. Fase 2 sospesa, R2 in STOP. Restano da verificare gli apparati e la migrazione con pubblicazione, backup e ripristino effettivi sul VPS.
