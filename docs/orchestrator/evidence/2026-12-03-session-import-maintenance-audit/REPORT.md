# Audit importazione sessione e verifica congiunta manutenzione — 03/12/2026

Scope: prove isolate su macOS, Chrome ed Edge, file locale, rete pagina bloccata via CDP, profili temporanei. Nessun dato personale o servizio cartografico, nessun intervento VPS. HEAD base b64b477f4c99997479cfed2a134940bea67ff535, runtime Build329 SHA-256 2d5371cbd446424a0db98d0d907631b651e964c181ffa2d7ca8d02f43e7c52b2.

## Finding
La funzione getSessionExportObject esporta una sessione parziale (settings, history, favorites, lastBatchRows, batchInputText), non un backup completo del GIS. Prova roundtrip in memoria delle sole preferenze lingua/tema superata 2/2. La Build329 non verifica il campo coordconvSession: importazione con versione esplicita 999 altera una preferenza in entrambi i browser. Un elemento null nella lista favorites provoca eccezione dopo la mutazione di una preferenza in entrambi i browser. Il test non dimostra persistenza della mutazione parziale dopo riavvio. Non collaudati file reali, download, quote, archivi completi o cache cartografica.

## Esperimento di manutenzione
Tre correzioni combinate: associazione nome accessibile languageSelect; gestione tx.onabort di idbPut; preflight importSessionObject per oggetto valido, versione esplicita supportata (1) e struttura elementare favorites. Mantenuta la compatibilità preesistente per oggetti senza marker in attesa di contratto; non si afferma che tali oggetti siano sessioni valide. Il preflight non è uno schema completo né una transazione atomica. Le impostazioni di rete/OPSEC e i loro guard non sono stati modificati o collaudati in questo pass.

SHA-256 copia 236d51d0dd1b0452bcf523f27093b770566bb2e13a1c98eb543e7d3f2a8fd470; 11.374.642 byte. EXPERIMENT.patch contiene il diff della copia, verifica git apply --check --cached riuscita sulla base. Non applicare direttamente al runtime LIVE: evidenza sperimentale, non candidate canonica.

## Risultati
- Preferenze lingua/tema roundtrip 2/2; versioni esplicite incompatibili rifiutate prima della mutazione 2/2; caso favorites=[null] rifiutato prima della mutazione 2/2.
- Nome accessibile in 8/8 combinazioni browser/viewport e 6/6 cambi lingua; tema invariato.
- Scrittura IndexedDB annullata: rollback e Promise rejected 2/2; regressione CRUD 20/20 e persistenza lingua/tema modificati 2/2.
- Zero eccezioni JS non gestite intercettate nei casi esaminati.

## Gate
Nessun nuovo bundle runtime aperto, nessun deploy o QA operatore. P0 e DTM invariati. Blocco HTTPS/provider e registrazione traccia GPS restano separati. Integrare solo dopo definizione scope, verifica compatibilità dei file sessione, review e QA pertinenti. Restano aperti backup completo, validazione estesa, gestione atomica delle mutazioni e protezione delle impostazioni di sicurezza in importazione. Le prove Chrome/Edge macOS non certificano dispositivi reali iOS/Android.
