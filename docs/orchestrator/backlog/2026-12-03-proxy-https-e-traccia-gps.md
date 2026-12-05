# Backlog operatore — HTTPS cartografie e registrazione traccia GPS — 03/12/2026

Stato: richieste autorizzate dall'operatore; non costituiscono una release, una WU attiva o un PASS QA. Numerazione Build330/331 proposta. FRONTIER resta l'unica LIVE STATE.

## Priorità 1 — Compatibilità HTTPS dei servizi cartografici esistenti

Evidenza acquisita 02–03/12/2026:
- Runtime Build329 verificato dal repository e dal VPS: 11.374.056 byte, SHA-256 2d5371cbd446424a0db98d0d907631b651e964c181ffa2d7ca8d02f43e7c52b2.
- Sei layer utilizzano URL HTTP sulla porta 5000 anche da pagina HTTPS. Il gateway esistente non espone percorsi dedicati ai sei layer.
- Da Dell via Tailscale: GIS HTTPS e proxy HTTP /status rispondono 200; TLS diretto sulla porta 5000 fallisce. Da VPS: goi-gis-app, goi-nav-proxy e goi-gis-https443-proxy active. Non dimostra disponibilità o autorizzazione degli upstream.
- Accesso SSH amministrativo tramite chiave temporanea verificato il 03/12; non si presume ancora valido.
- Equivalenza delle autorizzazioni di accesso non attestata: verifica interrotta. Nessun cambiamento VPS, runtime, ACL o firewall effettuato.

NEXT dello scope: acquisire attestazione amministrativa delle autorizzazioni dei servizi già autorizzati. Non ampliare accessi o aggirare restrizioni. Fino alla verifica, non modificare i percorsi del gateway. Conservare OPSEC strict, opt-in rete, forced-offline e archivi. Se il servizio non è consentito, mantenerlo indisponibile con diagnostica chiara.

## Priorità 2 — Registrazione e salvataggio locale della propria traccia

Richiesta dell'operatore: possibilità di salvare una traccia durante lo spostamento. Proposta di integrazione in Nuova traccia approvata in chat il 03/12. Nessuna implementazione o QA.

Requisiti proposti per il futuro contratto: avvio e arresto espliciti, indicatore visibile di registrazione, pausa e salvataggio locale, nessuna attivazione implicita o trasmissione automatica della posizione. Uso personale consensuale, in primo piano, anche senza rete ove supportato dal dispositivo. Conservare dati e quote effettivamente acquisiti, senza inventare campioni mancanti. Salvataggio nell'archivio esistente ed esportazione nei formati già supportati, previo collaudo persistenza e recupero. Non sovrascrivere la traccia in modifica o altre categorie di dati. Nessuna promessa di acquisizione in background o a schermo bloccato su iOS.

Acceptance futura: verificare permessi negati e revocati, assenza GPS, registrazione esplicitamente avviata/arrestata, interruzioni del browser e integrità dei dati locali; prove sintetiche senza dati personali reali. Verifica separata su iPhone reale, non dedotta da viewport emulata. Scope e contratto da definire nel gate pertinente.

## Invarianti e sequenza

Nessuna apertura concorrente di bundle runtime. Prima risolvere o chiudere esplicitamente il blocco HTTPS; poi valutare il contratto della registrazione locale. P0 e DTM restano separati e invariati. Singolo HTML standalone, vanilla JS, protezioni OPSEC e offline invariate, nessuna modifica non correlata. Non registrare PASS, deploy o incremento di versione senza evidenza.

## Aggiornamento priorità operatore — 05/12/2026

L'ordine storico sopra è superato dalla richiesta esplicita: prima GPS-TRACK-RECORDING-A, poi riesaminare HTTPS cartografie e prestazioni. Entrambi restano aperti; non attestare autorizzazioni upstream o modifiche gateway. [Contratto esteso registratore](../evidence/2026-12-05-gps-track-recording-contract/CONTRACT.md). Build331 LIVE/CLOSED; nessuna nuova candidata. FRONTIER prevale.
