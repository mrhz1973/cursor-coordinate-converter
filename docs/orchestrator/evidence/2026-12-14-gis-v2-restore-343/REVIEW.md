# Revisione del passaggio tra 337 e 343

14 dicembre 2026, Amman · DELICATO · GPT sostitutiva limitata al delta · revisione indipendente successiva ancora aperta

| Area | Riscontro | Decisione |
| --- | --- | --- |
| Dati e ciclo di vita | Le due versioni riaprono gli oggetti GIS provati e il giornale REC. Una cancellazione nella vecchia versione può lasciare una posizione leggibile in seguito. | HOLD per il ripristino. Una copia statica dei file non copre gli archivi di un profilo. |
| Consenso e riservatezza | La 343 richiede una conferma esplicita, rispetta la restrizione OPSEC e non riavvia GPS e REC. Nella 337 riemergono richieste implicite. | PASS limitato alla rete della 343, HOLD per il ritorno alla 337. |
| Variante sperimentale | Risposta generata solo nel laboratorio. Il punto scompare al passaggio alla 337 anche senza azzeramento. Il test non misura l’impatto della riscrittura del documento ad alta frequenza. | Esclusa dalle prove di rilascio. I byte ammessi restano quelli della 343 integrata. |
| Distribuzione | Stessa lista di file consentiti, stessi limiti, blocchi di 32 KiB senza copia del corpo e dimensione totale dichiarata. Il controllo negativo interrompe la trasmissione e recupera lo slot. | PASS locale sul Mac. Separare la verifica del collegamento diretto da HTTPS e da una verifica Linux reale. |
| Identità e permessi | Configurazione locale riallineata al manifest. Blocco della fase 2, autorizzazioni false, nessun aumento di privilegi, nessun workflow. Le 43 evidenze firmabili sono immutate. | Nessun permesso di installazione o rilascio. |
| Pulizia | Profili delle prove definitive rimossi. Chiusi i processi della prova Windows iniziale rimasta in attesa. Il controllo automatico ha vietato la pulizia separata della cartella temporanea iniziale. Nessun dato utente utilizzato. | Residuo temporaneo fuori dal repository dichiarato. |

Le prove riguardano una scheda alla volta, dati sintetici ed Edge su due computer. La conferma storica dell’operatore riguarda l’apertura della 337. La 343 richiede ancora QA sugli apparati e una decisione sul comportamento al ripristino. La revisione non chiude il blocco amministrativo.
