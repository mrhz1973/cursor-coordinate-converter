# GIS-ARTIFACT-RELEASE-A — richiesta di cutover diretto e verifica unica

Data 11/12/2026, ore 19:03 Amman, richiesta operatore: «cerchiamo di andare al dunque con massimo un test. non fermarti fino a che hai fatto la migrazione». HEAD di ingresso ccaf0bd8d47381754bd21a2b9dabfae0b8fa0e6d, git ls-remote verificata via RDC Windows (exit 0). Mandato: ridurre iterazioni, usare prove già acquisite, al massimo una verifica integrata residua per questo pass, nessuna richiesta di nuovi vai, STOP soltanto per gate reale. Il mandato non annulla GIS-only, review, rollback, limiti della piattaforma o separazione delle autorità.

## Unica verifica VPS

Tramite RDC Windows e OpenSSH nativo, account ordinario dedicato già autorizzato, chiave esistente, strict host verification, BatchMode, nessun PTY. Un'unica sessione read-only con tre interrogazioni circoscritte all'identità e alla delega GIS. Output:

```
uid=1002(tmar-gis-deploy) gid=1002(tmar-gis-deploy) groups=1002(tmar-gis-deploy),100(users)
tmar-gis-deploy:x:1002:
/usr/local/sbin/tmar-gis-release
SSH_EXIT=0
```

La query sudo era limitata a verificare la disponibilità del comando legacy, non ha eseguito l'helper e non rappresenta un nuovo inventario di tutti i privilegi. Conferma UID/GID e gruppo primario effettivi e persistenza della delega specifica già documentata. Non qualifica privilegi amministrativi ulteriori, nuova autorità o capacità di installazione. Nessun file scritto, nessuna unità mutata o riavviata, nessuna chiamata ai provider o nuova verifica LIVE. Nessun tentativo di aggirare rifiuti precedenti.

## Gate effettivo

La migrazione non è stata eseguita. Restano LEGACY_CHANNEL_TRANSITION_REQUIRED, TRUSTED_SOURCE_LIFECYCLE_REQUIRED, review integrale/configurazione effettiva e PRODUCTION_CHANNEL_BLOCKED / INFRA_MIGRATION_NOT_QUALIFIED / DEPLOY HOLD. Il gruppo ordinario richiesto nel manifest candidato esiste; la corrispondenza ACL/mount e le altre identità rimangono da qualificare. Il solo helper legacy non è un canale autorizzato per installare il nuovo layout o modificare privilegi. Nessun tentativo di root/sudo generale, elevazione, modifica helper o aggiramento di gate/piattaforma. Gli esiti amministrativi bloccati precedenti non sono stati ripetuti.

NEXT: completare i requisiti di transizione/lifecycle e ottenere un percorso amministrativo effettivamente qualificato e consentito; riusare tutte le evidenze valide, raggruppare il controllo finale di accettazione in un unico pass con backup, parità e rollback Build337. Nessun ulteriore test locale di routine senza delta. Non chiedere all'operatore di eseguire a mano un'operazione bloccata. Nessuna promozione Build338 prima del cutover verificato. Ultima LIVE attestata Build337, candidata338 invariata; nessuna nuova misura LIVE in questo pass. Cartografie/cache separate, P0 non applicato, DTM HOLD.
