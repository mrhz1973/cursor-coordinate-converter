# Audit UI: equivalenza controlli e prestazioni iniziali — 03/12/2026

Scope: verifiche indipendenti Build329 in ambiente isolato su Mac Apple M2 Pro, 16 GiB RAM. Nessun intervento runtime, archivi personali, proxy cartografico o VPS; non QA di release. HEAD base verificata 1d1213d8011367adad2d193f45d0535a1eae7b81. SHA-256 runtime 2d5371cbd446424a0db98d0d907631b651e964c181ffa2d7ca8d02f43e7c52b2.

## Chiusura finding di parita UI

La prova precedente con WKWebView non visibile manteneva la classe anti-flash gis-boot; la rimozione e' prevista al termine di gisInit mediante requestAnimationFrame. Nel nuovo test con finestra visibile, dopo 1,4 s, gis-boot e' assente in tutti i quattro casi. Firefox e WKWebView presentano gli stessi 24 pulsanti secondo il criterio DOM adottato e lo stesso multinsieme di identificativi/etichette, alle risoluzioni 1440x900, 768x1024, 390x844 e 320x568. Layout orizzontale e menu impostazioni concordi. Finding numerico risolto nelle condizioni testate senza patch. Fixture locale con CSP e data store isolati; non dimostra comportamento di Safari/iOS in background o parita' funzionale completa.

## Misurazioni di avvio

File HTML originale, Chrome 158.0.8127.89 e Edge 158.0.4370.45 in headless, profili temporanei, rete pagina disabilitata via CDP e blocco URL HTTP(S)/WS(S). Tre navigazioni per viewport/browser, non cold start indipendenti; rilevazione del completamento gis-boot mediante MutationObserver a document-start (non misura first paint, download HTTPS o latenza server).
- Chrome: mediana desktop 187,9 ms (358,1 / 187,9 / 118,8); viewport mobile 141,9 ms (123,0 / 180,4 / 141,9).
- Edge: mediana desktop 238,7 ms (629,7 / 199,6 / 238,7); viewport mobile 156,5 ms (153,7 / 175,4 / 156,5).
- 12/12 navigazioni valide, zero eccezioni JS intercettate, heap JS rilevato circa 3,75–7,59 MiB. Primo tentativo Chrome interrotto da timeout di avvio harness; ripetizione con finestra di attesa aumentata riuscita. Un errore di sintassi nel primo harness e' stato corretto prima delle misure.
- Payload 11.374.056 byte; testo inline script 10.461.868 byte, style 533.504 byte (analisi statica). Non sono misure del traffico compresso o della memoria totale.

## Stress test mirato menu Impostazioni

Chrome ed Edge, viewport desktop e mobile. Cinque cicli di warm-up per configurazione, poi due gruppi da 25 cicli apertura/chiusura, con raccolta garbage collection esplicita prima delle tre letture CDP. 200 cicli misurati (+20 warm-up), tutti completati. Zero eccezioni intercettate. Numero nodi e listener invariato in ciascuna configurazione; delta heap dopo GC +3864 byte nei due casi desktop, 0 nei due casi mobile. Non emergono accumuli significativi in questo specifico percorso UI; nessuna conclusione su memoria complessiva, rendering cartografico o altri workflow.

## Esito e limiti

Nessuna ottimizzazione prestazionale giustificata nel menu esaminato. Nessuna nuova build, candidate, deploy o attestazione QA. Registrazione GPS, P0, DTM e blocco HTTPS/provider invariati. Compatibilita mobile reale e carichi con cache/archivi non verificati. Prossimi approfondimenti prestazionali separati, su dati sintetici e senza operazioni di rete non autorizzate.
