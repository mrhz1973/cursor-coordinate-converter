# GIS V2 · Un indirizzo, un pacchetto, un ripristino

12 dicembre 2026 · [FRONTIER](../../../FRONTIER.md) · [Prova integrata](../../../orchestrator/evidence/2026-12-12-gis-v2-single/REPORT.md) · [Blocco della fase 2](../../../orchestrator/evidence/2026-12-12-legacy-retirement-admin-block/REPORT.md)

## Decisione dell’operatore

Sul VPS IONOS resta una sola versione accessibile all’indirizzo HTTPS privato esistente, con percorso /gis. La versione precedente serve al ripristino. Nessuna copia TEST permanente, porta 9443, nuova identità, CA, modifica DNS o certificato. Il collaudo si esegue in un ambiente locale temporaneo isolato con gli stessi byte che si intendono pubblicare. Nessun nuovo numero di build per il solo collaudo.

La scelta aggiorna il requisito di separazione e il criterio 4 del mandato iniziale. La separazione riguarda il laboratorio e i dati di esercizio. Il requisito storico di una seconda origine sul VPS è ritirato. I requisiti di HTTPS, autorizzazione, pubblicazione senza privilegi, integrità, conservazione dei dati, rollback effettivo e QA restano aperti fino alle rispettive prove. I documenti [V2 locale](README.md), [contratto 341](TEST341.md) e [ipotesi sui nomi](../../../orchestrator/evidence/2026-12-12-gis-v2-private-name/REPORT.md) conservano la storia delle valutazioni. Non avviare da lì una seconda installazione.

## Passaggio ordinario previsto

1. Usare GitHub origin/main e i riferimenti verificati. Unica candidata per il prossimo aggiornamento è la [344](https://github.com/mrhz1973/cursor-coordinate-converter/commit/ba8d6ae2d8647e31d8f8a391e054ba630921cce1). Il [merge ced45ee](https://github.com/mrhz1973/cursor-coordinate-converter/commit/ced45ee71b58bb18e53f60d1453e392821214bab) conserva i byte provati. Dopo la migrazione qualificata della 337 la regola consente come primo passaggio soltanto la 344. Congelare il digest dell’HTML, quattro risorse e la nota IGM. Confrontare la versione attiva e accertarsi di poter ripristinare i dati. Il backup dei sei file non contiene gli archivi dei dispositivi.
2. Far passare le verifiche mirate sul pacchetto in una directory e in un profilo privati temporanei. L’uso del medesimo URL viene simulato senza accesso a LIVE. Per ogni modifica a storage o formato qualificare lettura nei due sensi, recupero dopo un’interruzione e compatibilità del rollback. Bloccare il passaggio se il formato nuovo rende il precedente inutilizzabile senza migrazione sicura. Nessuna raccolta di dati personali.
3. Dopo review, autorizzazione di pubblicazione e gate reali, il publisher GIS dovrà conservare l’ultima copia funzionante fuori dalla superficie web, confrontarne gli hash e sostituire solo il pacchetto approvato. Nessuna compilazione del runtime, checkout pubblico, runner, firma generata in autonomia o comando amministrativo ordinario. Verificare subito da client autorizzato /gis, TLS, hash dei sei file, risorse negate, apertura GIS e assenza di rete implicita. Qualificare il comportamento delle schede già aperte e una riapertura offline. Evitare ricaricamenti forzati durante registrazione o scritture.
4. A un controllo bloccante fallito ripristinare l’ultima copia verificata e ricontrollare servizio, byte e dati. Se il difetto consente di mantenere il servizio in sicurezza, preparare una correzione tracciabile con controllo del solo delta. Mai correggere silenziosamente byte già identificati. Se il ripristino fallisce, arrestare la pubblicazione e conservare evidenze e backup. La 337 ha un limite noto di rete all’avvio che si ripresenta in caso di ritorno. Valutarlo nel piano di ripristino prima di autorizzare il cambio. Nella [prova di emergenza](../../../orchestrator/evidence/2026-12-12-gis-v2-single/FALLBACK.md) la protezione del browser ha bloccato i tre provider, ma la 337 segnalava online. Non adottare questa variante come ripristino ordinario.

## Verifica della rete al ripristino

[Prova del 14 dicembre](../../../orchestrator/evidence/2026-12-14-gis-v2-recovery-network-344/REPORT.md). Il vecchio file 337 può riattivare la rete all’avvio. Il filtro del laboratorio ha fermato i contatti, ma la pagina può dichiararsi online. Anche un profilo che parte offline tenta di caricare un carattere esterno. **Ripristino operativo sospeso.**

La gestione del consenso della 341, isolata in memoria e verificata in Edge sui due computer e WebKit sul Mac, ha mantenuto offline l’apertura e conservato le preferenze. Il contenuto di prova identificato da LAB viene respinto come 337 e come 344. Non inserirlo nel backup o nella procedura di pubblicazione. Un’eventuale copia di recupero corretta richiede una decisione sul diverso obiettivo di ripristino, identificazione separata e verifiche specifiche, lasciando la 337 originale intatta. Una sola candidata ordinaria 344 e un solo indirizzo.

## Dati del profilo dopo il ritorno alla 337

[Prova con 344 → 337 → 344](../../../orchestrator/evidence/2026-12-14-gis-gps-rollback-344/REPORT.md). La 337 rilegge i dati della mappa e la registrazione in pausa. Al primo salvataggio riuscito in quel profilo scarta il campo del punto di riapertura. Il punto è rimasto assente al ritorno alla 344 anche senza cancellare la cronologia. Conservati i waypoint, la traccia, il poligono, le impostazioni e le immagini offline di prova.

Aggiornare il server non cancella i dati nei browser chiusi. Se un dispositivo non ha mai riaperto la 337 o se il salvataggio locale fallisce, la cancellazione può non essere avvenuta. Evitare di azzerare gli archivi reali. Tenere distinta la [prova storica della 343](../../../orchestrator/evidence/2026-12-14-gis-v2-restore-343/REPORT.md), esclusa dalla pubblicazione.

Resta aperto il problema delle connessioni automatiche della 337. Le prove locali le hanno intercettate. Il ripristino operativo rimane sospeso.

## Schede già aperte e salvataggi

**Rischio di perdita confermato sulla 337 e sulla 341.** [Prova con due schede e recupero](../../../orchestrator/evidence/2026-12-12-gis-v2-handover/REPORT.md). Anche un cambio di tema in una scheda vecchia può sovrascrivere i punti salvati nell’altra scheda dello stesso profilo. Se il punto è ancora visibile, potrebbe essere rimasto solo in memoria.

- Utilizzare una sola scheda GIS per profilo, incluse finestre separate e copie ripristinate dal browser. Per un aggiornamento programmato, completare e verificare i salvataggi, interrompere le scritture e verificare che non restino vecchie schede. Non imporre riavvii o ricaricamenti a un dispositivo che potrebbe avere una registrazione o un trasferimento attivo.
- Se due schede hanno dati diversi, sospendere le modifiche. Prima di ricaricare o chiudere, esportare i punti da ciascuna scheda in file GeoJSON distinti, custoditi localmente. Verificare i contenuti. Per le tracce e gli altri oggetti usare gli strumenti dedicati. L’esportazione della sessione non conserva l’intera mappa. Una copia dei file sul VPS non contiene i dati dei browser.
- Confrontare le copie prima di un eventuale recupero. L’importazione dei punti è additiva. Non importare alla cieca tutti i file o dedurre duplicati solo dalla posizione. La prova ha recuperato un singolo punto sintetico con un nuovo identificativo. In caso di dubbio mantenere le copie separate.

## Riapertura della mappa nella 344

La [344](../../../orchestrator/evidence/2026-12-14-gis-gps-rollback-344/REPORT.md) mantiene le protezioni della 342. Dopo il primo rilevamento richiesto dall’utente ricorda nel browser solo l’ultimo punto utile per la riapertura della mappa. La pagina si apre su quel punto senza richiedere il GPS. I link a coordinate specifiche hanno la precedenza. Trascinare la mappa o tornare alla stessa scheda lascia la vista in corso.

**Impostazioni → Riapri sull’ultimo punto GPS** permette di cancellare il riferimento disattivando l’opzione. La memoria della cronologia deve essere abilitata. Pulendo la cronologia si dimentica anche il riferimento. Il riferimento resta locale al profilo e non riattiva il sensore o la registrazione in background.

## Accesso da una sola scheda

La [342](../../../orchestrator/evidence/2026-12-12-gis-v2-writer-342/REPORT.md) applica il controllo sperimentato con la 341. Se compare «GIS è già aperto», proseguire nella prima scheda. Per cambiare scheda, terminare e salvare il lavoro, chiudere la prima e premere «Riprova» nella seconda. Il cambio di app non trasferisce il controllo. Se il browser non supporta Web Locks, la mappa resta chiusa. Le prove su computer comprendono il riavvio completo, il ritorno alla 337 in locale e il consenso alla rete.

**Avviso «Salvataggio della mappa sospeso».** Una pagina precedente può ancora modificare l’archivio. Fermarsi ed esportare i dati ancora visibili prima di ricaricare. Il pulsante salva i punti in GeoJSON. Per gli altri oggetti seguire le precauzioni sopra. I dati restano nel profilo locale del singolo dispositivo. La registrazione GPS web si mette in pausa quando la pagina viene nascosta. [Limiti della verifica](../../../orchestrator/evidence/2026-12-12-gis-v2-writer-342/REVIEW.md).

## Prova locale storica sulla 341

Dalla radice del checkout canonico verificato, solo se cambia un oggetto della prova, con Node ed Edge già disponibili e oggetti Git già presenti.

```sh
node docs/hosting/gis-runtime-artifact/v2/browser_qa341.cjs --single
```

[Il driver](browser_qa341.cjs) usa un profilo Edge temporaneo, risposte intercettate e DNS esterno disabilitato per la prova. [La sequenza](rehearse341.cjs) verifica la 337, prepara la 341, mantiene i cinque file secondari identici, rifiuta un HTML corrotto, sostituisce l’unico file cambiato e forza il ramo di recupero in locale. [Dati e sensori sintetici](field341.cjs). Le versioni e i digest sono fissati, nessuna approvazione viene creata. Non usare il driver come publisher. Non attesta TLS, atomicità o riavvio del servizio Linux, perdita di alimentazione, rollback sul VPS o un controllo reale di disponibilità.

## Pacchetto 344 da main

14 dicembre 2026 · [Integrazione e prova sul Mac](../../../orchestrator/evidence/2026-12-14-gis-v2-main-344/REPORT.md). Il preparatore verifica che il commit sorgente sia antenato di main e che il file abbia lo stesso contenuto. Il pacchetto contiene l’HTML e candidate.json. Il riferimento observed_local_main va aggiornato a ogni avanzamento di main, compresi i commit di documentazione. Il pacchetto della precedente prova isolata resta storico.

Il [controllo locale](qualify_main341.py) con l’opzione `--restore-344` verifica due transazioni nella stessa directory temporanea. Un errore HTTPS indotto ha ripristinato la 337. Al secondo passaggio la 344 ha superato entrambi i controlli. Le autorizzazioni simulate hanno effetto solo nel laboratorio. La [prima ricevuta](../../../orchestrator/evidence/2026-12-14-gis-v2-main-344/publisher-mac.json) conserva il rifiuto della 344 da parte della precedente regola. Dopo l’aggiornamento il controllo richiede la 344 e respinge la 343 e le altre versioni intermedie.

## Pacchetto 341 da main · storico

[Integrazione e prova del publisher sul Mac](../../../orchestrator/evidence/2026-12-12-gis-v2-main-341/REPORT.md). La sorgente rimane il commit esatto della 341, ora antenato di main. Il [preparatore](../prepare_artifact.py) genera il solo HTML e candidate.json. Il campo observed_local_main deve corrispondere a GitHub anche dopo aggiornamenti documentali. [Verifica unificata](qualify_main341.py) sul sito locale con backup e recupero effettivi in directory temporanea. Le prove precedenti sul ramo isolato sono storiche.

## Confine di rilascio attuale

La [fase 1](../phase1-static/PHASE1-STATIC-CUTOVER.md) conserva la 337 immutabile. La [fase 2](../production-candidate/PHASE2-TRANSITION.md) e il [piano amministrativo](../MIGRATION-PLAN.md) restano soggetti ai gate esistenti. La [regola della prima pubblicazione](../verify_build344_evidence.py) è vincolata alla sola 344 dopo migrazione verificata della 337. Le [58 prove e i controlli sul Mac](../../../orchestrator/evidence/2026-12-14-gis-v2-pin-344/REPORT.md) includono la ricostruzione delle modifiche fino alla 337 e i limiti delle versioni precedenti. Nessun rilascio autorizzato. L’identità di firma già verificata non equivale a una firma. LEGACY_RETIREMENT_EXECUTION_POLICY_BLOCKED resta in STOP, senza tentativi diretti, indiretti o demandati all’operatore.

## Tempi di apertura

[Misure sul collegamento privato e in locale](../../../orchestrator/evidence/2026-12-13-gis-v2-pin-342/STARTUP.md). La 337 restituisce no-store. Per evitare un nuovo trasferimento, tornare alla scheda già aperta. Non forzare la ricarica con modifiche o registrazioni in corso. La compressione alternativa è stata misurata solo in memoria, senza cambiare il servizio o il file.
