# R2 — interruzione trasporto SSH e verifica residua

12/12/2026. HEAD ingresso 17749c73c0ed04ffd54c3550f775771cb4d20313 verificata nativamente. Operatore segnala autenticazione conclusa. Receipt locale: "Connection closed by 31.70.139.73 port 22", SSH_EXIT=255; nessun SHA OK o risultato dello script, launcher terminato. Causa specifica non determinata.

Verifica ordinaria Mac SSH read-only riuscita: sudo -n -l exit 0 riporta esattamente la vecchia concessione GIS; il file sudoers e la directory backup sono non visibili o assenti per l'account ordinario, non prova amministrativa di assenza. GIS active PID87178, backend /opt/tmar-gis-static-phase1 DynamicUser=yes, drop-in esatto; proxy HTTPS active PID971044, runtime337 su disco SHA256 40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960. La dismissione non e' avvenuta con esito verificato; nessun nuovo PASS di produzione o parita client.

A seguito della verifica residua, un solo tentativo controllato con terminale SSH interattivo e payload R2 letterale nello stesso comando remoto, evitando la redirezione stdin della sessione precedente. Stesso script, SHA e guard; nessun riuso della delega privilegiata, nessuna modifica a SSH/credenziali. Autenticazione dell'operatore necessaria. Non attribuire esecuzione o successo senza receipt. Nessuna Actions. Fase1 LIVE 337, fase2 HOLD, 339/340 immutate.
