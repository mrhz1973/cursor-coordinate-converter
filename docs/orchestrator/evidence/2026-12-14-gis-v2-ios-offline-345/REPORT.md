# 345 su iPhone simulato senza server

14 dicembre 2026, Amman · GIS-GPS-RECOVERY-A · DELICATO · PASS circoscritto al simulatore · [Revisione](REVIEW.md) · [Origine e impronte](inputs.json)

## TASK DELTA

La [prima prova iOS](../2026-12-14-gis-compact-recovery-345/REPORT.md) usava un server di prova sul Mac. Un telefono fisico avrebbe bisogno di un percorso diverso per raggiungerlo. Il [nuovo contenitore](../../../hosting/gis-runtime-artifact/v2/ios_offline345.swift) apre invece l’HTML della 345 dai propri file privati. Per i dati del browser usa un’origine logica riservata alla prova. Non apre porte, non crea un sito, non usa il VPS e non richiede un secondo link per l’operatore.

La [sorgente](https://github.com/mrhz1973/cursor-coordinate-converter/commit/1ed89672d82b1e6c1fa552da537775c89cc4349f) è identica al file di [main in ingresso](https://github.com/mrhz1973/cursor-coordinate-converter/commit/74d344524fbac7eaa8c2eb29a8647bc49f0fb689). Verificati 11576980 byte e SHA-256 `96170c2bb917d9d2eec1028618760a971fe2fcbeb6a6193c3c5272b71783d6ee` sia nel preparatore sia all’apertura nel contenitore. Il codice di collaudo resta separato dal file HTML. Nessuna modifica alla versione, ai controlli di pubblicazione o alle 86 prove già obbligatorie.

## Esiti

Il Mac ha usato due simulatori iPhone 16 temporanei distinti con iOS 27.2, ciascuno con tre avvii in processi diversi. La prova usa due rilevamenti GPS fittizi, un punto sulla mappa e due immagini sintetiche. Le interazioni con i comandi sono automatiche.

| Momento | [Salvataggio normale](field.json) | [Salvataggio interrotto](recovery.json) |
| --- | --- | --- |
| Apertura | Nessun avvio implicito del GPS. Dopo l’avvio esplicito, due campioni salvati e un’immagine su due | Stessi dati iniziali in un profilo nuovo |
| Cambio app e ritorno | Registrazione in pausa. Ignorato il campione arrivato in ritardo | Sensore fermo. La scrittura della pausa viene interrotta apposta. La bozza risulta ancora in registrazione e «Riprova» è raggiungibile |
| Prima riapertura da zero | Vista sull’ultimo punto. Ritrovata la parte salvata, aggiunta solo quella mancante | «Recupera» raggiungibile. Annullamento senza perdita della bozza, poi conferma e pausa |
| Seconda riapertura da zero | Entrambe le immagini conservate, due campioni ancora in pausa, nessuna riattivazione GPS | Punto, bozza e immagine conservati. Un secondo errore alla pausa manuale è risolto con «Riprova» |

Il [programma di prova](../../../hosting/gis-runtime-artifact/v2/ios_offline345.py) ha eliminato i due simulatori e le cartelle temporanee. Verificata l’assenza di simulatori residui della prova. Sul PC Windows ricostruite e controllate le due sequenze di verifica. Le impronte dei file effettivi coincidono con quelle del Mac.

## Limiti e prossimo passo

Il compilatore ha controllato il sorgente Swift anche con l’SDK per iPhone fisico. Nessuna app è stata firmata per il telefono o installata sul dispositivo. Non è stata eseguita una prova in Safari, sul collegamento del VPS, a schermo bloccato o con GPS reale. Il cambio app non dimostra il comportamento al blocco schermo. Le verifiche non attribuiscono una causa al precedente timeout della pausa. La pagina web ha fermato il rilevamento passando in secondo piano.

Attendere il consenso esplicito già richiesto prima di utilizzare l’iPhone personale. Verificare prima l’identità del dispositivo e la possibilità di usare la firma di sviluppo locale già disponibile, senza creare profili o certificati. Se autorizzato e tecnicamente possibile, usare solo l’ambiente di prova isolato. Distinguere cambio app e blocco schermo. Annotare separatamente arresto del rilevamento, stato della bozza, riapertura al punto giusto e integrità della mappa. Conservare solo esiti privi di dati personali e rimuovere esclusivamente la prova creata per l’occasione. Non chiudere, cancellare o modificare le schede e gli archivi dell’operatore.

Resta un solo indirizzo privato per la 337 operativa. 345 unica candidata, 337E solo per il recupero. Verifica esterna, apparati reali, firma indipendente e qualifica effettiva della fase 2 restano aperte. LEGACY_RETIREMENT_EXECUTION_POLICY_BLOCKED, R2 in STOP senza tentativi, aggiramenti o deleghe. Nessuna GitHub Action.
