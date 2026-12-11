# R2 — secondo errore di trasporto SSH

12/12/2026. HEAD ingresso 57799597b5e762e6d535a4fe61003c3ac11d908e verificata dal Mac. Il secondo launcher R2, con TTY e payload letterale, e' terminato con "Connection closed by 31.70.139.73 port 22", SSH_EXIT=255. Nessuna ricevuta di esecuzione, nessun SHA OK. L'operatore ha comunicato "fatto"; non si presume esecuzione del payload.

Verifica indipendente via SSH ordinaria, 11/12 23:34:08 UTC: sudo -n -l exit 0, stessa unica concessione GIS ancora efficace; goi-gis-app.service active PID87178, WorkingDirectory /opt/tmar-gis-static-phase1, drop-in fase1; proxy HTTPS active PID971044. Log auth non leggibile dall'account ordinario. Config client SSH effettiva: destinazione numerica corretta, port22, PasswordAuthentication yes, BatchMode no, RequestTTY auto; nessun ControlMaster/ControlPersist. Non dimostra causa del guasto lato server. Nessuna nuova modifica amministrativa attestata.

STOP dei tentativi mutanti: diagnosi SSH interattiva nativa senza payload remoto, autenticazione esclusivamente operatore e log client locale. Nessuna modifica a SSH/sudo, nessuna richiesta di password in chat. Non rilanciare il ritiro finche la connessione e lo stato amministrativo non sono chiariti. Build337 ultima attestata, fase2 HOLD; 339 e 340 invariate. Zero Actions.
