# Revisione della correzione GPS preparata

14 dicembre 2026 · DELICATO · GPT sostitutiva sul solo delta · review indipendente successiva aperta

- **Identità.** La [patch](../../../hosting/gis-runtime-artifact/v2/reopen_after_rollback.patch) contiene 50 aggiunte e 22 rimozioni per il solo HTML. Verificati l’input, l’impronta della modifica, l’anteprima e l’inversione byte per byte. Nessuna modifica al monolite, ai file pubblici o alle prove vincolate. La copia locale non può essere identificata come 343 ai fini del rilascio.
- **Dati.** Il punto è un campo facoltativo nel documento originale del profilo. La 337 lo elimina quando scrive. Nessuna pulizia estesa degli archivi o dei dati del sito. La preferenza di esclusione sopravvive. Il ripristino riguarda soltanto il profilo che esegue la 337 e riesce a salvare. Non assumere che una scheda vecchia o un dispositivo spento abbia ricevuto il cambio.
- **Errori.** La prova include quota esaurita, record danneggiato, punto precedente o di tipo errato, dati non ancora confermati e profilo sospeso. Se tutte le scritture falliscono non è possibile garantire la cancellazione. Una nuova posizione richiede una riscrittura del documento salvato. Misurare su apparati reali prima del rilascio.
- **Rete e GPS.** Nessun nuovo punto di accesso al sensore, nessun trasferimento di posizione aggiunto e nessuna ripartenza implicita della registrazione. Nessun GPS in background promesso. La 337 continua a tentare accessi esterni. Il ritorno alla 337 rimane sospeso come procedura ordinaria qualificata.
- **Esito.** PASS limitato alla preparazione e alla lettura dei dati verificati nei profili di prova. Le prove non trasferiscono un’autorizzazione di esercizio. Nessuna modifica amministrativa e nessuna GitHub Actions. [Evidenze](REPORT.md).
