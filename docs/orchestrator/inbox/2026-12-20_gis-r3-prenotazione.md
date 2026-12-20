# GIS · R3 · Prenotazione esclusiva del 20 dicembre 2026

Il proprietario, presente al Mac, autorizza un solo tentativo R3 dopo la verifica della correzione, con secondo backup e ripristino automatico. Decisione successiva al [ripristino R2](../evidence/2026-12-20-gis-r2-rollback/REPORT.md). La prenotazione R2 resta chiusa. Si applicano i limiti del [§9](../../hosting/gis-runtime-artifact/production-candidate/PHASE2-TRANSITION.md#mandato-9) con questa autorizzazione distinta per R3.

R3 riservata alla sola sessione che pubblica questa registrazione. A partire dal primo invio della richiesta il tentativo è consumato. Ogni sessione successiva può solo verificarne l’esito in lettura. Nessuna delega a terzi. L’amministratore si autentica nel Terminale del Mac. In caso di rifiuto, disconnessione o esito incerto, verificare lo stato senza ripetere l’operazione.

- Copia privata sul Mac, 15067 byte, SHA-256 `cbc1494c2cef58be7328dbfc7255015ed4a51dc65b062801584508be5a82a16b`. Confronto con il sorgente di R2 e con la variante di verifica provata. Controllo dell’host anche nel ramo con delega attiva. Conferma del diniego sul singolo comando in modalità elenco.
- Controllo del backup R2, seconda destinazione esclusiva `/var/backups/tmar-gis-legacy-retirement-20261220-r3`. Verifica di entrambe le copie prima del ritiro e nei controlli conclusivi. Ripristino automatico in caso di esito contraddittorio. Verifica conclusiva tramite l’account ordinario e il riscontro HTTPS indipendente.
- Sul Mac prove non privilegiate, quattro combinazioni attese accettate e 20 incongruenze respinte. Sei prove integrate su file temporanei con risposte simulate, inclusi ripristino per permessi discordanti, variazione del servizio e interruzione, arresto per collisione o backup precedente alterato.
- Preflight ordinario sul VPS. 337 e proxy attivi, digest della pagina e dei file protetti esatti, primo backup presente, seconda destinazione assente al controllo. Controlli amministrativi sul contenuto del backup affidati a R3.

Esito da registrare nel [registro operativo](../latest.md). La migrazione, il gateway e i successivi rilasci hanno controlli separati.
