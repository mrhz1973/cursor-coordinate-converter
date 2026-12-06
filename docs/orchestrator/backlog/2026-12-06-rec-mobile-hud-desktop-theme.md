# REC — HUD mobile e uniformità del tema desktop

Feedback operatore 06/12/2026, base Build334. Runtime LIVE verificato: SHA256 bfd11117674d17164d839875ed670008c2e54a360d84c0ce991dc8448d2debdd. Non è una attestazione QA.

## Desktop Windows (richiesta aggiuntiva)
Il pannello REC deve avere la stessa palette degli altri pannelli GIS. Eliminare le forzature bianche e i colori locali di sfondo, testo, bordi, header, campi e pulsanti neutri. Usare i token già esistenti di app-modal e tema attivo, senza palette autonoma o rilevamento del sistema operativo. Tema scuro coerente su Windows desktop; tema chiaro segue il tema generale. Colori semantici REC/qualità fix/permessi conservati. Nessuna variazione del layout desktop o dei dati per la sola correzione cromatica. Verificare contrasto, dark/light e parità con pannelli esistenti.

## Mobile (richiesta precedente nello stesso pass)
REC deve mostrare un HUD nella fascia header al posto di titolo e toolbar, non coprire la freccia con il dialog. Mappa visibile, pannello completo solo su richiesta Configura/dettagli. Sei statistiche selezionabili: velocità, tempo trascorso dall'avvio della registrazione, distanza, quota, precisione orizzontale, bussola. Punti salvati e tempo campioni solo nei dettagli. Timer UI distinto dai campioni; se il tempo di avvio non è noto, non inventarlo. Preferenze UI strettamente whitelist nel meccanismo esistente. Ripristinare header/toolbar all'uscita; minimizzazione non interrompe registrazione foreground esplicitamente avviata. Controlli touch raggiungibili, safe area, portrait/landscape, verifica 320/390/768 e desktop.
Autocentro sempre visibile e feedback del motivo se non disponibile; conserva forced-offline. Nord in alto selezionabile direttamente anche quando Auto non disponibile. Auto seleziona sorgente qualificata esistente (bussola con consenso esplicito, fallback rotta GPS valida, altrimenti Nord), senza avvio implicito di sensori o rete. Conservare guard di consultazione/rotazione e hidden/pagehide. Nessuna modifica journal, codec, schema tracce, waypoint, cache o OPSEC.

## Stato
Analisi sorgente conferma sfondo bianco imposto da #gpsRecorderDialog e colori hardcoded nel REC, non il tema globale. Patch preparata come proposta ma non applicata: Desktop Commander Mac session terminated; Windows SSE 429. Nessuna nuova build/deploy o test attestati. Il gate LIVE precedente resta incompleto; seguire FRONTIER. Riprendere con scope UI, verifiche mirate e regressioni prima di qualsiasi deploy.
