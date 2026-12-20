# GIS — transizione circoscritta della delega legacy

12/12/2026. Autorizzazione specifica dell'operatore acquisita per ritirare esclusivamente la delega GIS /etc/sudoers.d/tmar-gis-deploy, previa verifica e backup. Nessuna autorizzazione a cambiare altri grant, SSH, credenziali o servizi. Operazione distinta dagli installer precedentemente non qualificati/rifiutati.

## Decisione del 20 dicembre 2026

Si applica il [§9 aggiornato](../PHASE2-TRANSITION.md#mandato-9). Verificare l’ultimo esito nel [registro operativo](../../../../orchestrator/latest.md) prima di iniziare. L’unico tentativo autorizzato si esaurisce al primo invio della richiesta amministrativa. Il test locale con dati sintetici e le letture di stato sono distinti dall’invio.

## Identità e precondizioni
- Verificare lo script [R2](retire-legacy-grant.py) di 11.722 byte, SHA-256 `53bd28f6f754a4ed7e822a4c0c64d9032014e14b67272bc9c44ddcb6ac66b237`. La vecchia copia R1 di 11.634 byte rilevata in Download è esclusa.
- Eseguire esclusivamente nel terminale amministrativo Linux dell'operatore. Nessuna sessione root o password consegnata all'assistente.
- Esclusione operativa di amministrazioni concorrenti e rilasci durante il pass. Il file deve contenere esattamente la regola R2 di 80 byte con spazio dopo `NOSETENV:` e newline finale, essere regolare root:root, 0440/0400, senza symlink/hardlink/ACL POSIX; verificare gli antenati, visudo e la lista effettiva delle concessioni. Qualsiasi scostamento comporta STOP prima della mutazione.
- Baseline statica Build337, helper e drop-in con hash noti, GIS e proxy attivi. Nessuna modifica dei loro file o riavvio.

## Transazione
Backup esclusivo root-only /var/backups/tmar-gis-legacy-retirement-20261212; copia verificata, metadata e originale conservato mediante rename sullo stesso filesystem fuori dalle directory incluse da sudo. Verificare visudo, rifiuto effettivo di sudo per il proponente, invarianti GIS/HTTPS. In caso di errore successivo al ritiro, tentare il ripristino esclusivo del medesimo inode, senza sovrascrivere un oggetto imprevisto, e verificare nuovamente le condizioni iniziali. Conservare i backup anche in caso di STOP. Nessun retry automatico. Ripristino successivo volontario richiede decisione qualificata distinta.

## Qualifica locale e residui
Un'unica fixture non-root Mac ha verificato ritiro di file sintetico, copia esatta, ripristino dell'inode dopo errore iniettato, rifiuto di contenuto aggiuntivo e concessioni extra. Non ha invocato sudo/visudo/systemd sul Mac, non ha eseguito operazioni amministrative Linux, non prova crash durability, sicurezza contro altri root concorrenti o semantica sudo effettiva. Nessuna Actions. L'operazione reale sul VPS è ancora da eseguire.

Ricevuta attesa: LEGACY_GIS_GRANT_RETIRED, SUDOERS_VALID=YES, PROPOSER_EFFECTIVE_SUDO_DENIED=YES, GIS_AND_HTTPS_SERVICE_STATE_UNCHANGED=YES, percorso backup, digest. Un rifiuto o una ricevuta incompleta impongono lo stop. Se il collegamento cade dopo lo spostamento del file, l’esito può essere incerto anche con backup presente. Verificare lo stato in sola lettura. Dopo la ricevuta verificare con l’account ordinario il ritiro effettivo della delega, la disponibilità dei servizi e il digest HTTPS della 337.

## R2 — risoluzione STOP contenuto

Ricevuta amministrativa read-only dell'operatore: root:root 0440, 80 byte, SHA256 8206596d8c057c698f2eba5998cced90e0867619b169ae2fae5162a776629068. Il contenuto esatto è la singola regola con uno spazio dopo NOSETENV: e newline finale. Ricostruzione locale riproduce hash e dimensione della ricevuta; nessuna modifica della semantica. R2 richiede esattamente questi byte, dimensione e hash, conserva tutti gli altri controlli e il rollback. Test fixture R2 PASS scoped. Script corrente 11722 byte SHA256 53bd28f6f754a4ed7e822a4c0c64d9032014e14b67272bc9c44ddcb6ac66b237. R1 non utilizzabile. Nessuna rimozione ancora eseguita. Accesso root non interattivo negato per assenza di autenticazione; usare esclusivamente sessione SSH autenticata dall'operatore, mai leggere o memorizzare password.
