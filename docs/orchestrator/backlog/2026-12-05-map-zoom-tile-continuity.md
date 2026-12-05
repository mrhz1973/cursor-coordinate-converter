# MAP-ZOOM-TILE-CONTINUITY-A — richiesta operatore

Richiesta del 05/12/2026: durante zoom in/out la mappa diventa temporaneamente nera anche con dati in cache. L'operatore vuole zoom dinamico continuo e sostituzione graduale con tile di risoluzione migliore quando disponibili.

Acceptance: durante zoom in/out, anche con wheel/pinch ripetuti e tile asincrone da cache/rete, mantenere visibile la precedente copertura cartografica trasformata alla nuova camera; sostituire le tile solo dopo disponibilità/decodifica, con transizione graduale e senza flash nero. Fallback se tile mancanti: mantenere il dettaglio precedente dove esiste copertura, senza fingere dati non disponibili. Preservare coordinate/camera/overlay/hit-test, OPSEC/forced offline e cache; nessuna nuova rete implicita. Test cache calda, fredda, offline con cache, latenza/errori, zoom rapidi in/out e touch. Verificare memoria, cleanup e prestazioni. Non modificare il journal GPS.

Blocco distinto da GPS-TRACK-RECORDING-A; prima audit read-only del renderer e delle precedenti implementazioni fractional zoom. Nessun nuovo numero build assegnato, nessuna implementazione o QA attestata.
