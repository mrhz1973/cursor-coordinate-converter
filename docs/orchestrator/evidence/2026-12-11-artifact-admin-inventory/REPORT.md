# GIS-ARTIFACT-RELEASE-A — inventario amministrativo e vincolo GIS-only

Registrazione UTC 2026-12-11T13:48:04+00:00; origin/main pre-pass 50e8054bbb02b91282fd0e147105e3fc149144df verificata. Fonte: output console SSH amministrativa fornito dall'operatore (banner 11/12/2026 13:43:52 UTC). [Dati strutturati](INVENTORY.json).

- Login amministrativo riuscito, Ubuntu 24.04.4 LTS, uid/gid 0. Nessuna password registrata.
- goi-gis-app: User/Group non esplicitati, WorkingDirectory checkout GIS sotto /root, unit /etc/systemd/system/goi-gis-app.service, nessun drop-in riportato.
- /root root:root 0700; antenati checkout root:root 0755; helper /usr/local/sbin/tmar-gis-release root:root 0755. Non modificare attraversabilità /root.
- /var/lib e /var/backups sul mount / ext4, 193G disponibili, utilizzo 17%. Fattibilità preliminare, non prova di durabilità o isolamento del layout futuro.
- Listener GIS 100.99.54.93:8000 e proxy 127.0.0.1:18080 confermati. Nessuna modifica.
- Banner aggiornamenti/reboot: manutenzione sistema esplicitamente fuori scope.

Decisione operatore 11/12: non toccare tutto il resto del VPS. Il [piano amministrativo](../../../hosting/gis-runtime-artifact/MIGRATION-PLAN.md) rende vincolante una allowlist GIS-only, preservazione servizi estranei e confronto pre/post. Nessun cambiamento infrastrutturale effettuato. L'accesso amministrativo manuale è attestato; non costituisce autorizzazione per aggirare precedenti blocchi di sicurezza né qualifica di un installatore. Non ripetere le operazioni bloccate su altri canali.

NEXT: preflight amministrativo read-only delle identità e degli oggetti GIS effettivi, definizione e review della configurazione minima del nuovo servizio/canale, verifiche di separazione e rollback. Se un requisito richiede modifiche fuori GIS, STOP e decisione separata. Nessun deploy, nuova attestazione HTTP/HTTPS LIVE o PASS operatore inferiti. Build338 invariata; P0 non applicato, DTM HOLD, cartografie/cache HOLD separate.
