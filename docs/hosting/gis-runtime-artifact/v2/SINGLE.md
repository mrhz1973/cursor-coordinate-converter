# GIS V2 · Un indirizzo, un pacchetto, un ripristino

12 dicembre 2026 · [FRONTIER](../../../FRONTIER.md) · [Prova integrata](../../../orchestrator/evidence/2026-12-12-gis-v2-single/REPORT.md) · [Blocco della fase 2](../../../orchestrator/evidence/2026-12-12-legacy-retirement-admin-block/REPORT.md)

## Decisione dell’operatore

Sul VPS IONOS resta una sola versione accessibile all’indirizzo HTTPS privato esistente, con percorso /gis. La versione precedente serve al ripristino. Nessuna copia TEST permanente, porta 9443, nuova identità, CA, modifica DNS o certificato. Il collaudo si esegue in un ambiente locale temporaneo isolato con gli stessi byte che si intendono pubblicare. Nessun nuovo numero di build per il solo collaudo.

La scelta aggiorna il requisito di separazione e il criterio 4 del mandato iniziale. La separazione riguarda il laboratorio e i dati di esercizio. Il requisito storico di una seconda origine sul VPS è ritirato. I requisiti di HTTPS, autorizzazione, pubblicazione senza privilegi, integrità, conservazione dei dati, rollback effettivo e QA restano aperti fino alle rispettive prove. I documenti [V2 locale](README.md), [contratto 341](TEST341.md) e [ipotesi sui nomi](../../../orchestrator/evidence/2026-12-12-gis-v2-private-name/REPORT.md) conservano la storia delle valutazioni. Non avviare da lì una seconda installazione.

## Passaggio ordinario previsto

1. Usare GitHub origin/main e i riferimenti verificati. Una sola candidata, ora [341 derivata dalla 339](https://github.com/mrhz1973/cursor-coordinate-converter/commit/834dd3f4a20f3c63f3a6ba1434c7b9b30854f640). Congelare il digest dell’HTML, quattro risorse e la nota IGM. Confrontare la versione attiva e accertarsi di poter ripristinare i dati. Il backup dei sei file non contiene gli archivi dei dispositivi.
2. Far passare le verifiche mirate sul pacchetto in una directory e in un profilo privati temporanei. L’uso del medesimo URL viene simulato senza accesso a LIVE. Per ogni modifica a storage o formato qualificare lettura nei due sensi, recupero dopo un’interruzione e compatibilità del rollback. Bloccare il passaggio se il formato nuovo rende il precedente inutilizzabile senza migrazione sicura. Nessuna raccolta di dati personali.
3. Dopo review, autorizzazione di pubblicazione e gate reali, il publisher GIS dovrà conservare l’ultima copia funzionante fuori dalla superficie web, confrontarne gli hash e sostituire solo il pacchetto approvato. Nessuna compilazione del runtime, checkout pubblico, runner, firma generata in autonomia o comando amministrativo ordinario. Verificare subito da client autorizzato /gis, TLS, hash dei sei file, risorse negate, apertura GIS e assenza di rete implicita. Qualificare il comportamento delle schede già aperte e una riapertura offline. Evitare ricaricamenti forzati durante registrazione o scritture.
4. A un controllo bloccante fallito ripristinare l’ultima copia verificata e ricontrollare servizio, byte e dati. Se il difetto consente di mantenere il servizio in sicurezza, preparare una correzione tracciabile con controllo del solo delta. Mai correggere silenziosamente byte già identificati. Se il ripristino fallisce, arrestare la pubblicazione e conservare evidenze e backup. La 337 ha un limite noto di rete all’avvio che si ripresenta in caso di ritorno. Valutarlo nel piano di ripristino prima di autorizzare il cambio. Nella [prova di emergenza](../../../orchestrator/evidence/2026-12-12-gis-v2-single/FALLBACK.md) la protezione del browser ha bloccato i tre provider, ma la 337 segnalava online. Non adottare questa variante come ripristino ordinario.

## Schede già aperte e salvataggi

**Rischio di perdita confermato sulla 337 e sulla 341.** [Prova con due schede e recupero](../../../orchestrator/evidence/2026-12-12-gis-v2-handover/REPORT.md). Anche un cambio di tema in una scheda vecchia può sovrascrivere i punti salvati nell’altra scheda dello stesso profilo. Se il punto è ancora visibile, potrebbe essere rimasto solo in memoria.

- Utilizzare una sola scheda GIS per profilo, incluse finestre separate e copie ripristinate dal browser. Per un aggiornamento programmato, completare e verificare i salvataggi, interrompere le scritture e verificare che non restino vecchie schede. Non imporre riavvii o ricaricamenti a un dispositivo che potrebbe avere una registrazione o un trasferimento attivo.
- Se due schede hanno dati diversi, sospendere le modifiche. Prima di ricaricare o chiudere, esportare i punti da ciascuna scheda in file GeoJSON distinti, custoditi localmente. Verificare i contenuti. Per le tracce e gli altri oggetti usare gli strumenti dedicati. L’esportazione della sessione non conserva l’intera mappa. Una copia dei file sul VPS non contiene i dati dei browser.
- Confrontare le copie prima di un eventuale recupero. L’importazione dei punti è additiva. Non importare alla cieca tutti i file o dedurre duplicati solo dalla posizione. La prova ha recuperato un singolo punto sintetico con un nuovo identificativo. In caso di dubbio mantenere le copie separate.

La [protezione sperimentale](writers341.cjs) usa una sola scheda di scrittura in laboratorio. Nessun effetto sulle versioni distribuite. La gestione delle schede resta aperta per il rilascio, inclusi i documenti precedenti che non partecipano al controllo.

## Prova locale eseguita

Dalla radice del checkout canonico verificato, solo se cambia un oggetto della prova, con Node ed Edge già disponibili e oggetti Git già presenti.

```sh
node docs/hosting/gis-runtime-artifact/v2/browser_qa341.cjs --single
```

[Il driver](browser_qa341.cjs) usa un profilo Edge temporaneo, risposte intercettate e DNS esterno disabilitato per la prova. [La sequenza](rehearse341.cjs) verifica la 337, prepara la 341, mantiene i cinque file secondari identici, rifiuta un HTML corrotto, sostituisce l’unico file cambiato e forza il ramo di recupero in locale. [Dati e sensori sintetici](field341.cjs). Le versioni e i digest sono fissati, nessuna approvazione viene creata. Non usare il driver come publisher. Non attesta TLS, atomicità o riavvio del servizio Linux, perdita di alimentazione, rollback sul VPS o un controllo reale di disponibilità.

## Pacchetto 341 da main

[Integrazione e prova del publisher sul Mac](../../../orchestrator/evidence/2026-12-12-gis-v2-main-341/REPORT.md). La sorgente rimane il commit esatto della 341, ora antenato di main. Il [preparatore](../prepare_artifact.py) genera il solo HTML e candidate.json. Il campo observed_local_main deve corrispondere a GitHub anche dopo aggiornamenti documentali. [Verifica unificata](qualify_main341.py) sul sito locale con backup e recupero effettivi in directory temporanea. Le prove precedenti sul ramo isolato sono storiche.

## Confine di rilascio attuale

La [fase 1](../phase1-static/PHASE1-STATIC-CUTOVER.md) conserva la 337 immutabile. La [fase 2](../production-candidate/PHASE2-TRANSITION.md) e il [piano amministrativo](../MIGRATION-PLAN.md) restano soggetti ai gate esistenti. La 341 integrata in main è la sola [prima pubblicazione ammessa dalla regola candidata](../../../orchestrator/evidence/2026-12-12-gis-v2-pin-341/REPORT.md) dopo una migrazione verificata della 337. La [regola](../verify_build341_evidence.py) richiede gli stessi byte e le prove indicate, comprese le limitazioni documentate. La prova storica del publisher riportava il rifiuto della 341 prima di questa modifica. L’aggiornamento della regola non cambia l’app né i dati. Nessun rilascio autorizzato. L’identità di firma già verificata non equivale a una firma. LEGACY_RETIREMENT_EXECUTION_POLICY_BLOCKED resta in STOP, senza tentativi diretti, indiretti o demandati all’operatore.
