# GIS-ARTIFACT-RELEASE-A — inventario amministrativo e perimetro

Data UTC: 2026-12-11T13:49:06+00:00. [Evidenza](../evidence/2026-12-11-artifact-admin-inventory/REPORT.md) · [Piano GIS-only](../../hosting/gis-runtime-artifact/MIGRATION-PLAN.md).

1. Operatore ha fornito output console SSH amministrativa (banner 11/12 13:43:52 UTC). Ubuntu 24.04.4 LTS, uid/gid 0, checkout root e helper root:root, mount ext4 comune per /var/lib e /var/backups, 193G disponibili. Porte GIS 8000 su Tailscale e 18080 su loopback; nessun drop-in GIS riportato. Nessuna modifica VPS effettuata.
2. Vincolo esplicito operatore: non toccare tutto il resto del VPS. Piano candidato GIS-only: esclusivamente servizio GIS e oggetti dedicati revisionati; esclusi aggiornamenti/reboot, Nginx, proxy, Tailscale, credenziali, firewall, ACL, altri servizi e repo, cartografie/cache, dati operativi. Conservare checkout e helper attuale. Confronto pre/post servizi estranei; STOP per qualsiasi necessità fuori scope.
3. Login amministrativo attestato, non qualifica installatore o autorizzazione a superare blocchi precedenti. Nessun nuovo preflight HTTP/HTTPS o hash LIVE attestato da questo output, nessun deploy.
4. NEXT completare preflight read-only, manifest e review della configurazione/canale, qualifica di autorità e trasporto, backup/rollback e parità. Solo dopo gate PASS migrare Build337 e poi distribuire 338. PRODUCTION_CHANNEL_BLOCKED precedente preservato; DEPLOY HOLD. Build338 hash ed5878f9d37eecc4aa4309bc7fed51609904e5636558a3da838ba0c9f39cb9d0 invariato. Non ripetere prove locali senza delta. P0 non applicato, DTM HOLD.
5. Task commit b2d85ff527f2240b469261194f506ca36abc507c pubblicato e verificato. Autosync F3 container PENDING_SELF_REFERENCE, verifica finale EXTERNAL_ONLY.
