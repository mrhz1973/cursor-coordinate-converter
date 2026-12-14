# 344 · Riapertura sul punto GPS, traccia e mappa fuori rete

14 dicembre 2026, Amman · GIS-GPS-ROLLBACK-A · DELICATO · [Revisione](REVIEW.md) · [Identità e impronte](provenance.json)

**PASS limitato ai quattro cicli conclusivi. Rimane aperta la verifica della pausa su iOS.** La 344 ha riaperto la mappa sull’ultima posizione confermata senza chiedere una nuova posizione. Il registratore si è fermato quando la pagina è passata in secondo piano. La traccia è rimasta in pausa. Per continuare a registrare serve un’azione esplicita. La prova non copre GPS continuo o download in background.

| Ambiente isolato | Riscontro conclusivo | Evidenza |
| --- | --- | --- |
| Edge 159 su Windows | 11/11, tre caricamenti, due eventi GPS tardivi ignorati | [Risultati Windows](edge-win.json) |
| Edge 159 su macOS | 11/11, tre caricamenti, due eventi GPS tardivi ignorati | [Risultati Mac](edge-mac.json) |
| iPhone 16 simulato, WebKit 393 × 793 | Pannello compatto, un cambio app e due riaperture a processo nuovo | [Risultati iPhone](iphone-simulator.json) |
| iPad Air 11 M4 simulato, WebKit 820 × 1148 | Finestra del registratore, un cambio app e due riaperture a processo nuovo | [Risultati iPad](ipad-simulator.json) |

## Che cosa è stato verificato

- [HTML della 344](https://github.com/mrhz1973/cursor-coordinate-converter/commit/ba8d6ae2d8647e31d8f8a391e054ba630921cce1) invariato e cinque risorse vincolate. Base GitHub `aed555ef2231d2d50e82108de7ee7d9d262762fa`. Prove aggiuntive rispetto ai [controlli per pubblicare la 344](../2026-12-14-gis-v2-pin-344/REPORT.md). Le 58 ricevute obbligatorie e la selezione della versione restano invariate.
- Partenza offline da profilo vuoto. Due posizioni simulate solo dopo **Avvia**. Al cambio di scheda o app si interrompe l’osservazione. Le chiamate tardive non spostano il centro. Le due nuove aperture ritrovano il secondo punto sintetico, senza avviare localizzazione o registrazione. La verifica della bozza confronta identità, stato e sequenza temporale dei due campioni.
- Il nome dell’area e i suoi confini non bastano per consultarla fuori rete. La prova salva localmente uno dei due tasselli, verifica che alla riapertura ne manchi uno, aggiunge il solo tassello mancante e alla riapertura successiva decodifica entrambi. I confronti includono metadati, dimensioni e impronte delle immagini. I PNG sono generati in locale. Non è stato contattato alcun fornitore di mappe.
- Sul simulatore sono stati controllati anche un waypoint di prova e la continuità della bozza attraverso tre processi distinti. Al rientro nella stessa app e nelle due riaperture lo stato osservato era `paused`. Le verifiche coprono quei passaggi e solo i dati sintetici descritti.

## Limite da conservare

[Due prove preliminari su iPhone simulato](initial-attempts.json) si sono interrotte al rientro. Nella prima il confronto completo della bozza è fallito. Il controllo dipendeva dall’ordine delle chiavi dopo il passaggio attraverso Swift. Non abbiamo il dettaglio delle chiavi per attribuirgli con certezza la causa. Nella seconda prova il GPS simulato era già fermo ma il controllo non ha confermato la pausa entro 90 tentativi a intervalli di 120 ms. Lo stato intermedio non era registrato. Una preparazione successiva è stata rifiutata prima di avviare il simulatore perché conteneva anche una modifica del banco Edge.

Il controllo finale registra separatamente lo stato del registratore, il contenuto e il fermo dell’osservazione. Non è emersa alcuna perdita nei cicli completati. Rimane da verificare la tempestività della pausa con dati di prova su un dispositivo reale. Un esito positivo successivo non spiega il precedente timeout. Prima della qualifica su dispositivo controllare cambio app, blocco schermo, riapertura, dati della bozza e ripresa esplicita. Se la bozza resta attiva o chiede recupero, registrare lo stato prima di proseguire. Il [contratto GPS](../2026-12-05-gps-track-recording-contract/CONTRACT.md) e i [requisiti di utilizzo sul campo](../2026-12-12-gis-v2-single/FIELD.md) restano distinti.

## Come riprodurre le prove quando cambia l’oggetto

Da radice del checkout con i commit e gli strumenti già disponibili, in un profilo di prova. Il [controllo Edge](../../../hosting/gis-runtime-artifact/v2/browser_qa341.cjs) usa HTTPS virtuale, risposte intercettate e un profilo temporaneo. Per i simulatori occorrono Mac Apple Silicon, Xcode, Node, Python e runtime iOS Simulator 27.2 già installato. Il [controllo per iOS](../../../hosting/gis-runtime-artifact/v2/ios_field344.py) usa un contenitore WebKit temporaneo, HTTP solo su loopback e restrizioni di rete. Ogni esecuzione crea e rimuove il proprio simulatore.

```text
node docs/hosting/gis-runtime-artifact/v2/browser_qa341.cjs --field-344
python3 -E -s -S -B docs/hosting/gis-runtime-artifact/v2/ios_field344.py phone
python3 -E -s -S -B docs/hosting/gis-runtime-artifact/v2/ios_field344.py tablet
```

Rimossi i profili e i simulatori di prova, nessun simulatore della serie temporanea residuo. Nessuna app di distribuzione, nessun dato personale o sensore reale. Restano fuori prova Safari fisico, durata degli archivi nel tempo, Tailscale, TLS sul VPS, mappe reali, Android, backup e ripristino reali. Non cambia la [decisione attesa sul ripristino della 337](../2026-12-14-gis-v2-recovery-network-344/REPORT.md). La 337 rimane in esercizio. 344 unica candidata. Nessuna operazione sul VPS, nessuna firma o pubblicazione, GitHub Actions inutilizzate, R2 in STOP.
