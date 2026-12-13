# Build344 · GPS al ripristino

14 dicembre 2026, Amman · GIS-GPS-ROLLBACK-A · DELICATO · [Revisione](REVIEW.md) · [Origine del problema](../2026-12-14-gis-v2-restore-343/REPORT.md) · [Preparazione](../2026-12-14-gis-gps-rollback-prep/REPORT.md)

## TASK DELTA

L’operatore autorizza la 344 in sostituzione della 343 come unico prossimo aggiornamento, dopo verifica, integrazione e adeguamento dei controlli. Rimane un solo indirizzo privato. Nessuna attivazione, firma o operazione amministrativa. La 337 continua in esercizio. R2 in STOP.

[Unico HTML modificato](https://github.com/mrhz1973/cursor-coordinate-converter/commit/ba8d6ae2d8647e31d8f8a391e054ba630921cce1) dal [main verificato](https://github.com/mrhz1973/cursor-coordinate-converter/commit/c3c2ccda268862946906acfcd1b89170cb644a76). Sorgente `ba8d6ae2d8647e31d8f8a391e054ba630921cce1`. Blob `a61e0d019d15b1db91a0f50e4e5981937e691a8d`, 11 576 573 byte, SHA-256 `83322445e21d1862f2363458da85683c080705cc7bd5890d8026fa1b8144ab5a`. [Provenienza](provenance.json). La differenza dall’anteprima approvata riguarda esclusivamente identificativo, descrizione e contatore. Inversione fino alla 343 esatta. Sono cambiati 12 tratti, 53 righe inserite e 25 rimosse. Nessun duplicato del programma o nuova dipendenza.

La 344 ricorda l’ultimo punto accettato per ciascun profilo. Il campo facoltativo nel documento salvato scompare alla prima riscrittura riuscita della 337. Nelle prove questo è avvenuto al primo avvio della versione precedente. Nessuna cancellazione remota sui dispositivi che non la aprono. Un’eventuale posizione residua nella chiave separata della 343 viene ignorata e rimossa. La scelta di disattivazione rimane separata e sopravvive. Un errore di scrittura è segnalato e può impedire una cancellazione fino al salvataggio successivo.

## Prove sulla sorgente esatta, prima dell’integrazione

| Ambito | Esito |
| --- | --- |
| [Edge Windows](edge-win.json) e [Edge Mac](edge-mac.json) | 16 controlli e 19 aperture per piattaforma. Riavvio, spostamento manuale, zero geografico, link, qualità, quota, cronologia, REC, dati offline, schede concorrenti e azzeramento simulato. Nessuna rete esterna o ripartenza GPS all’avvio. |
| [Consenso Windows](consent-win.json) e [Mac](consent-mac.json) | 11 casi per piattaforma con 7 aperture locali. Precedente preferenza conservata, conferma esplicita, revoca, modalità OPSEC e due origini locali isolate. Nessun trasferimento ai fornitori reali. |
| [Ripristino Windows](restore-win.json) e [Mac](restore-mac.json) | 17 controlli su 20 aperture per sistema. Passaggio dati e cancellazione del punto PASS scoped, anche senza azzeramento. Due waypoint, traccia, poligono, preferenze, due immagini offline e bozza con due campioni restano leggibili. Esito complessivo FINDING e codice 2 per i tentativi di rete della sola 337, intercettati dal laboratorio. |
| [WebKit Mac](webkit-mac.json) | 9 verifiche fuori schermo nella sequenza 344 → 344 → 337 → 344 → 344. Lettura del waypoint, nessun ritorno della posizione e nuovo uso esplicito del GPS verificati. Nessuna attestazione per un telefono reale. |
| [HTTPS locale su Mac](tls-mac.json) | 6 GET e 6 HEAD. Cinque percorsi privati e sei richieste con credenziali rifiutati. Negati anche nome errato, TLS non attendibile e POST. I lettori precedenti e il preparatore di produzione prima del merge rifiutano la candidata. |

La conferma della rete al ripristino resta separata. La correzione non cambia l’HTML della 337. Prima di firmare un ripristino positivo restano necessari gestione delle sue richieste implicite e delle vecchie schede, verifica dei dispositivi, migrazione qualificata della 337 e verifica reale dei file e degli archivi. Nessuna GitHub Actions. Mancano le autorizzazioni e le prove operative.

## Riproduzione

I comandi per l’HTML leggono la sorgente Git esatta. HTTPS preintegrazione richiede il checkout pulito del punto di ingresso sul Mac con i moduli di prova in una directory temporanea. Le prove non applicano la patch a una copia della 343. I controlli della versione precedente rimangono riferiti ai rispettivi commit storici.

```sh
node docs/hosting/gis-runtime-artifact/v2/browser_qa341.cjs --gps-start-344
node docs/hosting/gis-runtime-artifact/v2/browser_qa341.cjs --restore-344
node docs/hosting/gis-runtime-artifact/v2/browser_consent.cjs ba8d6ae2d8647e31d8f8a391e054ba630921cce1
python3 -E -s -S -B docs/hosting/gis-runtime-artifact/v2/webkit_writers341.py --restore-344
```
