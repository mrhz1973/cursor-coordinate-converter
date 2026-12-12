> Archivio · Nomi e percorsi normalizzati. Per citazioni e dati originali consultare la revisione `da4ce7741774581cc49607d3eb913a6bc10d9112`.

# Build331 — STORAGE-SESSION-GUARDS-A — candidato verificato, integrazione main

Registrazione UTC 2026-12-04T05:28:38.483075+00:00. DELICATO / STANDARD_RUNTIME_BUNDLE. Base Build330 CLOSED 28a01be7a28ea9853d72d3de93dc25cd08b7a251; operatore ha autorizzato il proseguimento dopo la chiusura Build330.

## Perimetro
Manutenzione delle funzioni esistenti idbPut e importSessionObject: gestione evento abort, preflight strutturale prima delle mutazioni, rifiuto versione esplicita incompatibile e liste non valide (inclusi elementi null/scalari nelle righe batch), controllo del risultato saveStore e ripristino dei campi direttamente interessati in caso di errore prima del completamento della scrittura. Nessuna modifica automatica delle sei preferenze locali forceOffline, opsecStrict e geocoding già individuate; preferenze ordinarie e caso legacy strutturalmente valido preservati. Aggiornamento dei tre identificativi build. Nessun cambiamento schema storage, normalizzatori, funzioni di import/export spaziale, provider, endpoint, motori, acquisizione GPS o runtime server. Non è un backup integrale né un nuovo create-path.

## Identità e collaudo
Candidato remoto 74bd8919e16787163fbcf609404dfe45bce2a801, ref refs/heads/candidate/storage-session-guards-build331; blob 3cfa1ff1fe82ee12c415b9c8aed03b7688c760e1, SHA256 f9e7d3c150769f91cbaf98ad78de8d101d85e63bcb2a32a3fda0a3f404a0e84d, 11375447 byte. Fetch del ref e verifica del commit esatto, parent, blob e SHA completati. Diff confinato al monolite, due funzioni e identificativi versione; inversione delle sole sezioni modificate ricostruisce byte-identicamente Build330. Sintassi due script inline PASS.
Chrome ed Edge macOS, profili temporanei, file locale, rete pagina bloccata e offline emulato. Nessun archivio utente. Risultati grezzi in RESULTS.json.
- Strutture non valide: 14 per browser, 28/28 rifiutate con stato esportabile e storage osservati invariati.
- Import valido, caso legacy, preservazione sei preferenze locali, errore quota sintetico, reload delle preferenze: PASS 2/2 per ciascuna famiglia.
- IndexedDB: CRUD 20/20, abort 2/2, preferenze reload 2/2.
- Regressione archivi sintetici: 10 verifiche per browser, 20/20. Import esistente, salvataggio, reload, confronto archivio prima/dopo importazione sessione riuscita e fallita, export GeoJSON in memoria tramite builder esistenti, reimportazione e confronto geometrie. Nessuna operazione reale o contatto con provider.
- Restrizioni locali attive: 2/2 preservazione e 2/2 reload; rete bloccata nel test. Zero eccezioni JS non gestite nei casi esaminati.

## REVIEW GPT-SOSTITUTIVA — PASS limitato al perimetro
Reviewer esterno indipendente non disponibile nel pass; non attribuire review allo strumento dell’epoca o altro agente. Regola B, verifica diff e sorgente Git pin al commit remoto completo.
1. Storage/sanitizer: nessun nuovo campo persistito, nessun type-check esistente allentato; preflight rafforzato. Stessi percorsi di salvataggio e sanitizzazione esistenti, nessuna scrittura diretta alternativa. Rollback dei campi direttamente importati verificato con errore di quota e con archivi canonici sintetici. Roundtrip obbligatorio su traccia e poligono eseguito nei due browser attraverso i percorsi esistenti. PASS.
2. Rete/OPSEC/offline: nessuna nuova chiamata o endpoint; rimosse assegnazioni delle sei impostazioni locali dall'importazione. Test sia con valori iniziali ordinari sia con offline e OPSEC attivi e tentativo di disattivazione tramite file. Preferenze restrittive preservate al reload; percorsi locali funzionanti in ambiente senza rete. PASS.
3. Diff e integrità: cambiamenti limitati al perimetro, runtime singolo HTML invariato fuori dalle sezioni dichiarate, QA candidato PASS. Lifecycle modali e altri create-path non toccati. PASS.

Limiti: preflight strutturale, non schema semantico completo; snapshot mirato, non atomicità globale in ogni condizione. Non certificati dati non canonici preesistenti, tutti i formati storici, errori UI dopo scrittura riuscita, backup completo, dispositivi mobili fisici e disponibilità dei provider. I test osservano canonicalizzazione e geometrie nei casi sintetici; non attestano accuratezza geografica. Review esterna post-hoc PENDING quando disponibile. Nessun nuovo endpoint né mutazione delle protezioni di rete durante prove o release.

## Gate
CANDIDATE_LOCAL_QA_PASS / REVIEW_GPT_SOSTITUTIVA_PASS / INTEGRATED_MAIN / DEPLOY_PENDING. Build330 LIVE/CLOSED fino a verifica del deploy. Amministratore autorizzato: backup Build330, verifica base e candidato, rilascio ordinario GIS-only; ABQA LIVE e QA operatore ancora da eseguire. Nessun nuovo accesso amministrativo, modifica SSH, VPS, proxy o archivi in questo pass. P0 e DTM invariati; GPS e proxy restano separati.
