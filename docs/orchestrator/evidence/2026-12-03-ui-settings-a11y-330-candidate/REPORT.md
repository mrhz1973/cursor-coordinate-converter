# Build330 — UI-SETTINGS-A11Y-A — candidato pubblicato, deploy non eseguito

UTC 2026-12-03T21:14:34.013510+00:00. Scope ROUTINE / STANDARD_RUNTIME_BUNDLE. Richiesta operatore di continuare la manutenzione indipendente, senza conferme intermedie. Assegnazione della numerazione 330 a questo candidato di manutenzione UI: la precedente associazione 330/331 a proxy/GPS era una proposta non aperta, ora superata soltanto nella numerazione; non si considera risolto né autorizzato un ampliamento dei relativi scope.

## Contratto e identità
- Base origin/main verificata 7933225423f9a0bb0c4ffa0898006df148f5cfb9; Build329 LIVE/CLOSED. Blob base e0e337d86e97b56d6514a5cc963173b37b9920a7.
- Perimetro: id del testo esistente della lingua e aria-labelledby del selettore; aggiornamento dei tre identificativi build. Niente nuovi endpoint, provider, modifiche di rete/OPSEC, storage, motori o acquisizione della posizione.
- Candidato 0a7667825d63b69c2dfa1e0114bace53586e3fe9; ref refs/heads/candidate/ui-settings-a11y-build330; blob 4984cbc3a1894f3d440f142e1597ad663bbea32b; SHA-256 9f9c81581367f7e0f62fa607175f9f69e59decded80216b97e5686cf8d2c2ef0; 11374100 byte. Ref remoto verificato con ls-remote. Il candidato è su branch separato, non ancora integrato in main. Nessuna sostituzione del runtime stabile.
- Diff esatto: invertendo i due attributi e i tre identificativi build si riottiene la base byte-identica. 1078 ID unici, riferimenti HTML statici risolti, sintassi dei due script inline PASS. Regola B ROUTINE: reviewer indipendente non richiesto.

## QA candidato
Chrome ed Edge macOS in profili isolati, file locale, rete pagina bloccata. 8/8 combinazioni viewport/browser a 1440x900, 768x1024, 390x844, 320x568: avvio, apertura/chiusura impostazioni, etichette accessibili Lingua e Tema, collegamento univoco label, build label 330 in title/footer/about, larghezza documento conforme, zero eccezioni JS intercettate. 6/6 cambi lingua it/en/fr: nome accessibile corrispondente. Risultati in RESULTS.json. Queste prove non costituiscono ABQA LIVE o collaudo su iPhone reale.

## Gate
CANDIDATE_LOCAL_QA_PASS / CANDIDATE_REF_PUBLISHED_VERIFIED / DEPLOY_BLOCKED. Preflight di accesso amministrativo al VPS interrotto dai controlli di sicurezza: non si attribuisce l'esito a credenziali scadute o VPS guasto senza evidenza. Nessun tentativo di aggiramento. Nessun intervento VPS, nessun merge runtime in main, nessun deploy, nessuna ABQA LIVE, nessuna QA operatore. NEXT: riprendere il rilascio esclusivamente attraverso un canale amministrativo autorizzato e disponibile, verificare base/identità/backup e gate, integrare il candidato secondo metodo, deploy e ABQA LIVE prima di QA operatore. P0 e DTM invariati; patch storage/sessione DELICATO separate e non integrate; proxy/GPS rimangono backlog.
