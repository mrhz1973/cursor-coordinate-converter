# GIS-IOS-INTERVALS · Revisione interna indipendente

Ambito DELICATO. Analisi statica di GPT-6.3 Astra in sola lettura, seguita da verifica delle correzioni. La revisione esterna e la prova operatore restano distinte. [Esiti delle prove locali](REPORT.md).

1. La prima vista visualizzava estremi al secondo e durate al millisecondo. Due orari entro uno stesso secondo potevano sembrare identici. La vista ora usa tre cifre frazionarie. Il coordinatore ha verificato la distinzione fra estremi a 500 ms di distanza.
2. Un conteggio sottostimato nell’archivio al limite esatto di pagina poteva produrre un risultato parziale. Il controllo finale legge una riga aggiuntiva se presente e rifiuta un conteggio incoerente. La prova altera solo una base dati sintetica.
3. Una prova dedicata annulla il calcolo prima dell’avvio e verifica che la lettura successiva riesca. La verifica di traccia eliminata è stata separata da quella con conteggio errato per escludere falsi positivi.

Nessun rilievo bloccante residuo nella revisione statica. Il registro usa la chiave primaria per leggere solo orari e numeri di segmento a pagine, in memoria costante. L’accesso al database rimane sul MainActor. Lo statement SQLite viene chiuso prima di cedere l’esecuzione. Verificare la fluidità su iPhone, specialmente su archivi estesi. Nessuna migrazione o nuova scrittura nel database. Il calcolo parte all’apertura della sezione ed è annullabile. Il riepilogo non identifica la causa di un intervallo.

Per ritirare la modifica prima dell’installazione basta mantenere la 0.10 sul telefono. Conservare le tracce e non disinstallare l’app. Il sito web e le regole di ripristino del VPS sono separati.
