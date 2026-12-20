# GIS · Preparazione del passaggio alla nuova infrastruttura con la 337

20 dicembre 2026 · [Intervento C concluso](../2026-12-20-gis-https-337/REPORT.md) · [Procedura](../../../hosting/gis-runtime-artifact/production-candidate/MIGRATION-337.md)

## Stato

La 337 rimane attiva in fase 1 alla rilevazione. I cinque file accessori e la pagina rispondono correttamente. Le autorizzazioni per il ritiro precedente sono chiuse. L'operatore ha richiesto il completamento del canale di pubblicazione, seguito dalla 345 e dalla 346. Il prossimo intervento è limitato alla migrazione della 337. Richiede l'avvio personale sul Mac nella finestra dedicata. L'esito di C riguarda il solo gateway.

## Prove e revisione

- Prima implementazione `f5cba0c95a81bb94ae71620df14b0c332c002561`. Sette prove su cartelle temporanee del Mac, controllo del pacchetto e ispezione ordinaria Linux. Baseline osservata di 39 altri servizi e 50 indirizzi di ascolto. Acquisire valori freschi per il cambio.
- Due revisioni interne in lettura sul codice. Controllare i file delle copie R2 e R3, ripetere la verifica della revoca, invalidare la conferma in caso di ritorno, distinguere il timer dall'avvio manuale e verificare il vero aggiornamento Git tra account. La verifica del diniego corrisponde al programma R3 realmente usato, confrontato sul Mac con l'impronta della [ricevuta R3](../2026-12-20-gis-r3-ritiro/REPORT.md).
- Correzioni `6d936cd047581c1b4fbc3707616f848cd3093539`. Riesame indipendente interno dei rilievi favorevole sul codice. Programma di 42.218 byte, SHA256 `2baa0ee91389aac03c591ebdcc5c6e5ff38f45ea2ecf55a8658096eb9f6458da`. Test SHA256 `82bcbc6b56ed583f644ac2b07c58fcd6311203f1360f48129bc92fb35b635362`.
- Dieci test superati sul Mac, compresi rifiuto di archivi vuoti e metadati errati, ripristino dopo scrittura della conferma e rifiuto di un avvio già osservato. Inventario di 27 file verificato. Pacchetto valido accettato, troncato e con coda respinti. Ispezione Linux ordinaria sulla nuova versione riuscita. In una directory temporanea il Mac ha scaricato da GitHub un antenato preciso e la successiva main senza checkout e ha verificato la discendenza. La prova Linux tra account reali resta distinta.
- Verificati localmente avvio subordinato a Invio, identità pubblica di firma e presenza dell'host conosciuto. Formato della ricevuta provato con un esito sintetico completo e quattro varianti da respingere. Nessuna firma o credenziale acquisita, nessun invio amministrativo per la fase 2 durante queste prove.

## Attività successive

Prima del cambio verificare nuovamente lo stato reale, proteggere la copia, provare le identità e la fonte indipendente con i ruoli finali. Confermare la sequenza 337, ritorno alla fase 1 e nuova 337, i servizi estranei invariati e il vero avvio periodico. In assenza di ricevuta completa, ispezionare e fermarsi senza reinviare. Verifiche indipendenti e browser prima di chiudere la migrazione. Le versioni 345 e 346 richiedono decisioni firmate distinte. Nessuna modifica all'iPhone, nessuna GitHub Action.
