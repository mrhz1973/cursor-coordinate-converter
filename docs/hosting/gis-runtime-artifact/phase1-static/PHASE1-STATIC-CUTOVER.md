# GIS — fase 1: pubblicazione statica immutabile

Decisione operatore del 12/12/2026: suddividere la migrazione in due fasi. Questa è una nuova procedura strettamente statica, separata dall'installatore/helper e dall'autorità di rilascio precedentemente non qualificati. Non annulla i rifiuti delle operazioni precedenti e non autorizza a ritentarle.

## Fase 1

Baseline Build337, commit 02b5a7b80305057300b66047eaa940a59127281e. Copia locale sul VPS delle sei risorse già presenti: HTML, quattro asset, e NOTICE IGM esplicitamente referenziata nell'HTML. La nota legale è l'unica eccezione alla superficie dei cinque path originari; non si espongono repository, documentazione generica o dati cartografici. Snapshot verificato all'avvio e mantenuto immutabile in memoria, server non-root con DynamicUser, stessa porta e indirizzo GIS, allowlist esatta. Nessun nuovo publisher, timer, socket, trust anchor, account persistente, grant sudo o modifica del gateway. Nessuna nuova release. Si preservano unit base, helper e checkout legacy intatti.

Per questa fase il canale legacy rimane fisicamente intatto ma tutti i rilasci sono congelati; non è una revoca tecnica. L'operatore deve mantenere esclusione operativa di release concorrenti. La nuova unit usa un solo drop-in dedicato e non installa alcuna nuova autorità. La transizione della delega è rinviata alla fase 2.

## Artefatto e limiti

`TMAR-GIS-static-phase1.sh`, SHA256 b0f44499820745d759dc72bcdbf49eb02bd038f14fcea5162b8182056299ba97, 32344 byte, copia già verificata nella cartella Downloads del Mac. Il sorgente qui registrato è ricostruito esclusivamente dal codice già scritto in questa sessione e dai moduli canonici, con identico SHA256; non è una nuova acquisizione del file locale tramite un comando rifiutato. Il test locale unico ha verificato 6 file esatti, 12 GET/HEAD, 9 path negati, POST negato, immutabilità durante il servizio e rifiuto di bytes alterati/symlink. Sintassi Bash e quattro payload incorporati verificati. Non equivale a una prova di systemd/privilegi o migrazione LIVE. Nessuna Actions.

## Operazione amministrativa residua

L'amministratore proprietario esamina questo nuovo intervento statico e opera nel proprio terminale Linux. Lo script è dedicato esclusivamente alla nuova fase 1: verifica baseline e collisioni, conserva backup e stato, valida unit con systemd-analyze prima del reload, esegue attivazione GIS, ripristino di prova e riattivazione finale, confronta metadati dei servizi estranei e listener. Sono previsti brevi arresti del solo GIS. In caso di errore tenta esclusivamente il ripristino del drop-in riconosciuto e della baseline; non sovrascrive modifiche inattese. Il risultato positivo dello script è PHASE1_CUTOVER_APPLIED_PENDING_HTTP_HTTPS_PARITY, non chiusura del gate. La successiva verifica client HTTP/HTTPS e la verifica effettiva della configurazione devono essere acquisite prima di dichiarare la fase 1 conclusa. Non eseguire installer precedentemente bloccati.

## Fase 2

Il candidato completo GIS-ARTIFACT-RELEASE-A resta separatamente HOLD: qualificazione del canale amministrativo per l'automazione, nuova autorità indipendente, transizione legacy con rollback, publisher/servizi reali. Solo dopo i gate della fase 2 è ammissibile Build339. Build340 resta sviluppo isolato. Nessuna modifica agli altri servizi o alle credenziali. FRONTIER unica LIVE STATE.


## Esito effettivo 12/12/2026

L'operatore ha eseguito lo script verificato. Attivazione statica, rollback service-ready e riattivazione finale confermati. Verifica indipendente via SSH ordinaria: PID 87178, DynamicUser=yes, directory nuova, hash Build337 e drop-in esatti; proxy HTTPS stesso PID precedente. Parità client HTTP/HTTPS con curl nativo, TLS verificato, byte/hash identici; quattro asset e NOTICE HTTP corretti, superficie privata negata, 404 HTTPS storici mantenuti. Prima prova Python incompleta per trasporto e trust store, controllo residuo nativo riuscito. Ricevuta mostrata si ferma nel pager dopo i confronti dello script, exit finale non acquisito; nessuna nuova attestazione endpoint durante rollback. Fase 1 operativa nel perimetro verificato, non qualifica della fase 2. [Rapporto](../../../orchestrator/evidence/2026-12-12-artifact-static-phase1-live/REPORT.md).
