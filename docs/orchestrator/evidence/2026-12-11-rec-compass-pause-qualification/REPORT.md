# GPS-REC-HUD-A — qualificazione mirata Pausa e consenso bussola

11/12/2026, esito browser 19:05:03 UTC (22:05 Amman). HEAD ingresso ecb8462b21c5756abbbfd87b770079e542f193b4, verificata con git ls-remote via RDC Windows. Ripresa AUTO-VIA, un solo test nuovo mirato, nessuna ripetizione dei controlli conclusi.

## Riconciliazione e scope

[Finding e fix sperimentale precedente](../2026-12-11-rec-consent-a11y-resumption/REPORT.md). La Build338 canonica resta SHA256 ed5878f9d37eecc4aa4309bc7fed51609904e5636558a3da838ba0c9f39cb9d0, 11.562.774 byte. Il delta [COMPASS-DELTA.json](../2026-12-11-rec-consent-a11y-resumption/compass/COMPASS-DELTA.json) rimuove esclusivamente enableCompassForRecorder() in open(recenter=false), preservando Start, comando esplicito bussola e scelta orientamento. SHA256 sperimentale 0f987dbf8a03c4835c5e3b347b9656333c4400347ec7c70653070acb786d90ef, 11.562.743 byte, -31 byte, reverse esatto. Nessuna modifica ai byte del delta in questo pass.

Il precedente runner attendeva zero listener bussola in Pausa anche con REC visibile. Il sorgente effettivo disarma watchPosition e riporta la mappa a Nord, ma in disarm(reason) arresta i listener bussola soltanto in condizioni di non visibilità/hidden; minimize() disarma quando watch===null. La [revisione requisiti operatore 06/12](../2026-12-06-recorder-operator-rework/REPORT.md) richiede bussola disponibile durante uso REC quando autorizzata e Pausa distinta da Stop. Conservato questo comportamento senza introdurre un nuovo criterio prodotto. Il timeout precedente non è prova di mancato arresto GPS; non aveva registrato l'esito finale e non permetteva di escludere anche un click anticipato mentre il pulsante era disabilitato. Il nuovo runner attende pulsante abilitato e stato assestato; non modifica il runtime o i controlli di sicurezza. Apertura passiva continua a non chiedere permessi, coerente con il [contratto apertura REC](../2026-12-05-gps-track-recording-contract/CONTRACT.md).

## Unica prova mirata

[Runner](compass/run-pause-r3.cjs) · [Risultati grezzi](compass/PAUSE-R3-RESULTS.json). Edge Windows headless 158, profilo temporaneo, loopback, CSP connect-src none, GPS/compass sintetici, hash identico al precedente delta. Un'esecuzione, exit 0, 3/3 controlli completati PASS scoped.

| Controllo | Risultato |
| --- | --- |
| Pausa esplicita | GPS active=0, watch invocate=1, get=0, permission invocate=1, compass listener=2; HUD paused, azione start/resume abilitata, Nord in alto, finalizzazione nascosta |
| Minimizza REC in pausa | GPS active=0, compass listener=0; nessuna richiesta aggiuntiva |
| Riapri REC in pausa | GPS active=0, compass listener=0; nessuna nuova permission, draft ancora riprendibile |

Zero eccezioni, console error, intercettazioni fallite e richieste secondarie osservate. Gli undici controlli completati del run R2 precedente restano distinti; il run R2 originale rimane INCOMPLETE nel suo complesso. Nessuna prova hardware/iPhone, QA LIVE o attestazione operatore. Non presentare i due run come un'unica suite completa.

## Review circoscritta e NEXT

Review GPT in-pass limitata al delta esatto: rimozione di una singola chiamata sensore, reverse byte-identico; nessun endpoint, watcher, write path, whitelist, modal lifecycle o modifica a OPSEC/offline, sensor adapter, journal e gestione dati. Confermati comportamento esplicito Start/bussola e nessun GPS implicito nelle prove pertinenti. Non è review integrale DELICATO del bundle di rilascio. Nessun nuovo codice canonico, bump o deploy. Stato REC_COMPASS_FIX_DELTA_PASS_SCOPED; trovare composizione e identità release coerenti con i pin e l'autorità di rilascio, mantenendo la 338 storica immutata. Non distribuire la 338 non corretta. Routine a11y resta separata e INCOMPLETE. PRODUCTION_CHANNEL_BLOCKED / DEPLOY HOLD invariati; Build337 ultima LIVE attestata. Nessun accesso VPS, nessuna modifica altri servizi, cache/cartografie/P0/DTM.
