# Review GPT sostitutiva · Concorrenza durante un cambio di versione

12 dicembre 2026 · DELICATO · [Risultati ed esecuzioni](REPORT.md) · REVIEW ESTERNA POST-HOC PENDING

Revisione interna del laboratorio. Difetto confermato sui file originali. Esito positivo circoscritto alla prevenzione sperimentale su Edge Windows e Mac. Nessuna approvazione di prodotto o di installazione.

| Area | Controllo e limiti |
| --- | --- |
| Isolamento | Profilo Edge creato e rimosso per ogni sequenza, origine sintetica riservata, risposte intercettate, posizione e sensori simulati. Ogni richiesta è indirizzata alla propria scheda anche in background. Le richieste note della 337 ricevono dati sintetici. Nessun file utente, GPS reale o accesso LIVE. |
| Provenienza | Entrambi i runtime originali e i cinque file ausiliari sono controllati tramite Git e SHA-256. La modifica in memoria è abilitata solo in modalità sperimentale, con verifica inversa. I file di servizio e i loro criteri di rilascio sono invariati. |
| Perdita e recupero | La perdita è dimostrata nel salvataggio, non dedotta dall’aspetto del pannello. Due riaperture a processo chiuso. La rimozione del punto dall’archivio persiste al primo riavvio. Un recupero mirato ha cambiato l’ID. Esclusi i casi con punti ambigui, quote esaurite, schede già chiuse, relazioni complesse e corruzione di IndexedDB. |
| Protezione | Il prototipo usa una richiesta esclusiva distinta dal blocco GPS, senza sottrarlo ad altre schede. La scheda esclusa non avvia init o la normale inizializzazione del registratore. Concorrenza verificata dopo che la prima scheda ha acquisito il controllo. I contatori coprono setItem, removeItem e clear di localStorage e add, put, delete e clear di IDBObjectStore. Nessuna pretesa di coprire ogni API di storage. |
| Compatibilità | Il blocco in assenza dell’API impedirebbe l’uso su browser incompatibili. Le pagine precedenti non acquisiscono questa risorsa. Esaminare i percorsi che scrivono fuori da saveStore, il caricamento simultaneo, la ripresa da una pagina congelata, la navigazione avanti/indietro, il rilascio dopo chiusura forzata e l’interazione con REC e trasferimenti in corso. |
| Accessibilità | In laboratorio avviso in italiano, focus sul pulsante e resto della pagina escluso. Una versione applicativa richiede testi IT, EN e FR, verifica con tastiera e lettore di schermo, schermi stretti e dispositivi fisici. Nessun cambiamento alle traduzioni attuali. |

L’esperimento resta fuori dalle candidate. Una correzione applicativa si valuta separatamente senza alterare l’identità della 341 o far valere le prove storiche per byte nuovi. Non forzare la chiusura di una scheda che ha dati propri. Conservare la distinzione tra controllo su profilo locale, integrità delle copie sul VPS e backup degli archivi personali.
