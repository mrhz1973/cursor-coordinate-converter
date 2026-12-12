# Review GPT sostitutiva · Protezione del profilo GIS

12 dicembre 2026 · GIS-V2-PROFILE-WRITER-A · DELICATO · [Prove e limiti](REPORT.md) · REVIEW ESTERNA POST-HOC PENDING

**PASS scoped per la candidata isolata.** Revisione interna del delta da 341 e dei percorsi conservati. Nessuna attestazione di qualità su dispositivi fisici o di prontezza al rilascio.

| Area | Osservazione |
| --- | --- |
| Identità | Build342 nuova, un solo genitore e un solo HTML cambiato. Conservati sia il ramo precedente sia la 341 su main. Nessuna modifica alla 337 o al materiale di rilascio. |
| Ingresso | Il documento è inerte all’avvio. Il gestore DOMContentLoaded acquisisce prima di init e dell’avvio del componente GPS un Web Lock esclusivo, distinto da REC. Nessuna sottrazione del blocco. Le altre schede non inizializzano la normale applicazione. Il cambiamento di visibilità non rilascia il controllo. |
| Archivio | state.mapWaypoints resta canonico. Verificati 23 setItem e 24 removeItem, comprese scritture dirette e ripristini. Controllo prima di salvare e prima della singola operazione locale. Formato, chiavi, esportazione GeoJSON e schema IndexedDB invariati. In assenza di controllo, aggiunta del punto e salvataggio centrale restituiscono false. |
| Ambito | Vale fra pagine partecipanti che condividono l’archivio e l’origine. Profili diversi, contenitori, browser e dispositivi conservano dati separati. Nessuna sincronizzazione remota implicita. I contatori osservano setItem, removeItem, clear e add, put, delete, clear di IDBObjectStore. Nessuna affermazione di copertura di ogni API o trasferimento in corso. |
| Cambiamenti esterni | Con evento storage per coordconv_v2 o cancellazione dell’archivio, o pageshow persisted, la 342 sospende le scritture protette e consente il recupero dei punti visibili. Il segnale arriva dopo la modifica e non offre atomicità rispetto a pagine precedenti. Non rende in sola lettura tutte le funzioni IndexedDB. Non chiudere pagine divergenti senza esportazione. |
| Recupero | La seconda scheda deve riaprire i dati. Nessun passaggio automatico o unione di archivi. La prova mista dimostra un download effettivo di due punti anche quando ne rimane uno nell’archivio. Il ripristino del servizio non recupera i dati sul dispositivo. |
| GPS e rete | Nessun GPS silenzioso rilevato. Due fix simulati, registrazione sospesa con documento nascosto. API dei sensori simulate, nessuna dimostrazione di registrazione o salvataggi continuativi in background. Consenso esplicito e OPSEC verificati nel browser, nessun fornitore reale. |
| Interfaccia | Avviso in italiano, pulsante con focus, testo di stato, parte sottostante esclusa, Escape inefficace, area del pulsante alta almeno 44 pixel CSS. Testi nuovi solo in italiano con fallback esistente in applicazione della [regola 32](../../../method-rules/32-l10n-en-fr-freeze.md). Il suggerimento storico di traduzione non prevale sul congelamento. Lettore di schermo, uso touch reale e interruzione forzata del processo restano da verificare. |
| Compatibilità | Con API mancante o bloccata l’utente non entra nella mappa. Requisito da verificare sui dispositivi previsti. In Edge il ritorno dalla cronologia ha creato un nuovo documento. Persisted simulato non prova tutte le forme di congelamento o ripristino. Nessuna prova su esaurimento spazio, interruzione di alimentazione o download di aree già in corso. |
| Operazioni | Solo laboratorio isolato. Cinque file ausiliari immutati e verificati. Il preparatore richiede un antenato di main e rifiuta correttamente la 342 isolata. Nessuna promozione, firma, installazione o deroga. Fase 2 sospesa, R2 in STOP. |

**Prima di un cambio di versione** occorrono una gestione verificata delle vecchie schede, controllo di compatibilità, review e gate di rilascio separati. La procedura [un solo indirizzo](../../../hosting/gis-runtime-artifact/v2/SINGLE.md) distingue un errore di pubblicazione da una perdita di dati locali.
