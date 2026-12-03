# Proposta di separazione privilegi per il deploy GIS — 04/12/2026

Stato: PROPOSTA INFRASTRUTTURA, non implementata. Nessun accesso permanente nuovo, modifica VPS o autorizzazione concessa. Il gate Build330 UI-SETTINGS-A11Y-A resta DEPLOY_BLOCKED. La configurazione infrastrutturale non è un nuovo bundle runtime né una condizione aggiuntiva obbligatoria per il normale rilascio attraverso un canale già autorizzato.

## Evidenza

- Da TMAR Desktop Commander Mac: 03/12/2026 22:58 UTC, GIS HTTPS HTTP 200; HEAD main 7873b42dba5982c2e557de7e07613db2dc52b7dc; ref candidato 0a7667825d63b69c2dfa1e0114bace53586e3fe9.
- Output amministrativo fornito dall'operatore: goi-gis-app con User/Group non specificati, DynamicUser=no, NoNewPrivileges=no; WorkingDirectory nel checkout sotto /root, root:root 755. ExecStart riportato avvia python3 -m http.server sulla porta 8000 vincolata all'IPv4 Tailscale. ExecStartPre attende l'indirizzo Tailscale. Non è stato acquisito un inventario completo di unit, drop-in, mount, permessi o dipendenze effettive.
- Accesso amministrativo interattivo dell'operatore riuscito. Non disponibile una sessione amministrativa gestita da Desktop Commander. Non riutilizzare o ampliare autorizzazioni temporanee, non aggirare i controlli di sicurezza.

## Architettura proposta

1. Identità del servizio statico non privilegiata, distinta dall'identità di rilascio. Directory di pubblicazione dedicata al solo artefatto HTML approvato, leggibile dal servizio; niente esposizione del checkout Git, file di amministrazione o backup. Verificare prima eventuali risorse effettivamente necessarie al gateway.
2. Processo di rilascio ristretto al GIS, attivabile esclusivamente attraverso un canale amministrativo autorizzato; nessun accesso shell root permanente o sudo generale. Il processo e la sua configurazione non devono essere modificabili dall'identità che propone un artefatto. L'autenticazione e la delega vanno predisposte e approvate dall'amministratore del server, con revoca documentata.
3. Il rilascio accetta esclusivamente il runtime approvato dal gate, identificato da commit/blob e SHA-256. Verifica di provenienza e identità, dimensione e nome attesi; nessuna esecuzione di script provenienti dalla directory di staging o dal candidato. Conservare l'ultima versione approvata e poter ripristinare esattamente i byte precedenti.
4. Conservare origine HTTPS canonica, percorso richiesto dal gateway, bind Tailscale e restrizioni di accesso esistenti; nessuna pubblicazione Internet nuova, modifica ACL o accesso ai provider. Nessuna modifica al proxy/routing, dati browser, P0, DTM o altri servizi.
5. Prima di qualsiasi migrazione: inventario effettivo, backup e rollback verificati, test isolato e approvazione amministrativa. Dopo: verifica identità processo, directory esposta, raggiungibilità, protezioni e byte serviti; QA pertinente. Se un controllo fallisce, mantenere o ripristinare il servizio precedente. Non effettuare aggiornamenti Ubuntu o riavvii generali in questo intervento.

## NEXT

Il candidato Build330 è già pubblicato. Non è necessario migrare il servizio per distribuirlo con la procedura ordinaria autorizzata. La progettazione di un accesso permanente è separata; non dichiararla configurata. Il rilascio rimane subordinato a disponibilità del canale amministrativo autorizzato, backup, verifica origine e candidato, deploy e ABQA LIVE, poi QA operatore secondo metodo. Non aprire bundle runtime concorrenti.
