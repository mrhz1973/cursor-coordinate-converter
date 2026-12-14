# 344 · Traccia interrotta e comandi di recupero su iPhone

14 dicembre 2026, Amman · GIS-GPS-ROLLBACK-A · DELICATO · [Revisione](REVIEW.md) · [Identità e impronte](provenance.json)

**HOLD sul rilascio della 344.** Se si interrompe la scrittura della pausa, il pannello compatto può lasciare la traccia senza comandi raggiungibili. Le due posizioni confermate sono ancora presenti e il GPS è spento. Il fatto che la bozza riporti `recording` descrive l’ultimo stato salvato nel registro. L’osservazione GPS è già terminata e nessun nuovo punto viene raccolto.

| Passaggio con lo stesso HTML della 344 | [iPhone 16 simulato](iphone-interrupted.json), 393 × 793 | [iPad Air 11 M4 simulato](ipad-interrupted.json), 820 × 1148 |
| --- | --- | --- |
| Passaggio ad altra app e interruzione di una scrittura | Una scrittura annullata, GPS fermato | Una scrittura annullata, GPS fermato |
| Rientro nello stesso processo | Riprova salvataggio irraggiungibile | Riprova salvataggio raggiungibile |
| Prima riapertura a processo nuovo | Recupera irraggiungibile anche aprendo le opzioni | Recupera raggiungibile. Rifiuto senza effetti, poi conferma esplicita e pausa |
| Seconda riapertura a processo nuovo | Bozza ancora marcata attiva, GPS spento | Bozza in pausa, GPS spento |
| Dati del profilo alla fine | Centro sull’ultimo punto, due tempi dei campioni, waypoint e tassello verificati | Stessi controlli superati |
| Risultato sul caso interrotto | FINDING, codice 2 | PASS_SCOPED, codice 0 |

## Come si presenta il problema

All’uscita dalla pagina la [disattivazione del GPS](https://github.com/mrhz1973/cursor-coordinate-converter/blob/ba8d6ae2d8647e31d8f8a391e054ba630921cce1/coordinate_converter%20Claude.html#L111796-L111797) precede la [scrittura della pausa](https://github.com/mrhz1973/cursor-coordinate-converter/blob/ba8d6ae2d8647e31d8f8a391e054ba630921cce1/coordinate_converter%20Claude.html#L111847-L111849). La prova ha annullato deliberatamente la sola transazione IndexedDB di pausa della bozza sintetica dopo il cambio app. Si è verificato l’evento di annullamento. I due campioni erano già confermati. Un aggiornamento in ritardo è stato scartato. Per misurare il recupero dopo la chiusura, il banco non ha ripetuto la scrittura annullata al rientro nell’app.

La 344 sceglie [quale comando rendere disponibile](https://github.com/mrhz1973/cursor-coordinate-converter/blob/ba8d6ae2d8647e31d8f8a391e054ba630921cce1/coordinate_converter%20Claude.html#L111762-L111770). Nella vista compatta il tasto principale è disabilitato. [Le opzioni](https://github.com/mrhz1973/cursor-coordinate-converter/blob/ba8d6ae2d8647e31d8f8a391e054ba630921cce1/coordinate_converter%20Claude.html#L112048-L112053) aprono direttamente le impostazioni, [nascondono il pannello principale](https://github.com/mrhz1973/cursor-coordinate-converter/blob/ba8d6ae2d8647e31d8f8a391e054ba630921cce1/coordinate_converter%20Claude.html#L111637-L111646) che contiene [i due comandi](https://github.com/mrhz1973/cursor-coordinate-converter/blob/ba8d6ae2d8647e31d8f8a391e054ba630921cce1/coordinate_converter%20Claude.html#L112175-L112178) e il [foglio di stile](https://github.com/mrhz1973/cursor-coordinate-converter/blob/ba8d6ae2d8647e31d8f8a391e054ba630921cce1/coordinate_converter%20Claude.html#L13838-L13843) nasconde anche il pulsante che permetterebbe di ritornarci. In entrambe le viste del telefono i comandi esistono e risultano abilitati ma non hanno un rettangolo disegnato. Il controllo non ha invocato un comando invisibile.

Nel [confronto mirato](comparison.json) con il sorgente della 337 sono uguali la transizione nel registro, l’interruzione, la pausa e la scelta di Riprova o Recupera. La 337 non contiene lo stesso selettore che nasconde il pulsante delle impostazioni. Non è stata eseguita una prova operativa sulla 337.

Il caso riproduce una conseguenza possibile di una scrittura interrotta. Non permette di attribuire alla stessa causa il [timeout precedente](../2026-12-14-gis-v2-ios-field-344/REPORT.md). I cicli senza interruzione restano validi nel loro perimetro. Il problema nuovo riguarda il recupero dopo l’errore.

## Prova di correzione separata

[LAB su un nuovo simulatore iPhone](lab-iphone.json) · PASS_SCOPED per la sola prova di interfaccia. Lo script del laboratorio porta nel pannello compatto il pulsante originale pertinente solo quando serve. Usa lo stesso testo, lo stesso gestore e le stesse condizioni di abilitazione. Quando il comando non serve più, torna nella finestra originaria. Nessun nuovo pulsante né cambio al file HTML registrato.

1. Interrotta la pausa al cambio di app, è visibile **Riprova salvataggio**. Per verificare anche la riapertura la prima interruzione viene lasciata senza nuovo tentativo.
2. Dopo la riapertura, **Recupera** è raggiungibile. Annullare lascia la bozza invariata. Confermare porta la bozza in pausa senza riattivare il GPS. La pausa rimane dopo un altro riavvio.
3. Dopo una ripresa esplicita, la prova annulla una seconda transazione durante una pausa manuale. Il comando **Riprova salvataggio** è raggiungibile e completa la pausa. Nessuna osservazione GPS residua. Controllati di nuovo il waypoint, la sequenza dei due tempi di campionamento, l’ultimo punto di riapertura e l’impronta dell’immagine conservata.

## Decisione e perimetro

La [344 registrata](../2026-12-14-gis-v2-main-344/REPORT.md) rimane la sola candidata in GitHub, con esito negativo sul recupero da telefono. L’operatore ha autorizzato il 14/12 la preparazione e, dopo le verifiche, l’integrazione della 345 come unico aggiornamento al posto della 344, il relativo adeguamento dei controlli e la [copia di sola emergenza](../2026-12-14-gis-v2-recovery-network-344/REPORT.md). Le 58 prove esistenti restano necessarie. Non coprono questo errore di interfaccia. Nessun aggiornamento ai controlli di produzione o ai file della 337 e della 344.

Le prove non autorizzano un rilascio. Non attestano il funzionamento su iPhone reale, Safari, Android, il GPS in background, i dati personali, i servizi di rete, il backup né il ripristino sul VPS. Nessuna installazione su dispositivi personali, nessuna operazione amministrativa. Un solo indirizzo GIS. GitHub Actions inutilizzate, R2 in STOP.
