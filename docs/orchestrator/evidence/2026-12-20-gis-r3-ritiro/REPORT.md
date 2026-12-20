# GIS · R3 · Ritiro della delega di pubblicazione precedente

20 dicembre 2026, Amman · [Prenotazione con avvio manuale](../../inbox/2026-12-20_1128_gis-r3-invio-mac.md) · [Passaggio precedente](../2026-12-20-gis-r3/REPORT.md)

**Completato il ritiro della delega GIS.** La nuova autorizzazione è consumata. Il Mac ha aperto una finestra in attesa locale. L’avvio di OpenSSH richiedeva Invio sul Mac. Verificato l’ordine dei marcatori di apertura, Invio ed esito per la prenotazione `7e8645c11c865063b2aaf51257972e3694e79a34`. Autenticazione direttamente in OpenSSH. Un solo invio amministrativo.

## Ricevuta

Script R3 di 15.067 byte con SHA-256 `cbc1494c2cef58be7328dbfc7255015ed4a51dc65b062801584508be5a82a16b`, identico al file qualificato nel [collaudo precedente](../2026-12-20-gis-r3/REPORT.md). Verificata la ricevuta locale completa, SHA-256 `972f65b4329c8887b50a9e26ceed3e9031170790f98be9095b6fc8a433beef7f`. Il controllo amministrativo ha confrontato regola, copie e permessi effettivi. Il ramo di ripristino automatico era predisposto e non è intervenuto.

```text
RECEIPT_MATCH
SSH_EXIT=0
R2_BACKUP_PRESERVED=YES
R3_SEPARATE_BACKUP_VERIFIED=YES
LEGACY_GIS_GRANT_RETIRED
SUDOERS_VALID=YES
PROPOSER_EFFECTIVE_SUDO_DENIED=YES
GIS_AND_HTTPS_SERVICE_STATE_UNCHANGED=YES
BACKUP=/var/backups/tmar-gis-legacy-retirement-20261220-r3
RETIRED_GRANT_SHA256=8206596d8c057c698f2eba5998cced90e0867619b169ae2fae5162a776629068
NO_NEW_GRANTS_NO_SERVICE_RESTART_NO_RELEASE
```

## Verifica indipendente

- La directory R2 è presente con lo stesso inode osservato dopo il precedente ripristino. La directory R3 è distinta. Entrambe risultano root:root con modalità 0700. Il controllo amministrativo ha verificato il contenuto. L’account ordinario ha verificato i metadati delle directory.
- Prima della revoca, l’account ordinario poteva elencare la regola e verificare il permesso sul vecchio comando senza password. Dopo il ritiro entrambe le interrogazioni in modalità elenco terminano con stato 1, richiedono autenticazione e non mostrano quel permesso. La conferma della revoca effettiva proviene dal doppio controllo amministrativo.
- Servizio GIS e proxy attivi. Helper precedente, drop-in e pagina statica hanno i digest previsti. HTTPS /gis ha restituito 200 con 11.557.899 byte e SHA-256 `40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960`, corrispondente alla 337.
- Revisione interna in lettura delle evidenze. Restano distinti i controlli del gateway e della [transizione alla fase 2](../../../hosting/gis-runtime-artifact/production-candidate/PHASE2-TRANSITION.md), inclusi firma, installazione, migrazione e recupero. Restano da pubblicare la 345 e la 346 e da configurare e verificare Voyager sul profilo autorizzato.
