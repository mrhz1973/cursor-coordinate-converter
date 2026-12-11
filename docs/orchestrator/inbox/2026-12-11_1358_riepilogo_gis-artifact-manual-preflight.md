# GIS-ARTIFACT-RELEASE-A — preflight manuale read-only

Data UTC: 2026-12-11T13:58:24+00:00. [Piano, §5](../../hosting/gis-runtime-artifact/MIGRATION-PLAN.md).

1. Repo main e origin/main verificati; Build338 hash ed5878f9d37eecc4aa4309bc7fed51609904e5636558a3da838ba0c9f39cb9d0 invariato. Nessuna nuova QA o ripetizione operazioni remote bloccate.
2. Preparato il blocco manuale di sola lettura per l'operatore: identità checkout e hash runtime/asset/unit/helper; metadati e collisioni del layout proposto; stato/PID/tempo di attivazione servizi e listener TCP. Sintassi Bash PASS locale; NON eseguito sul VPS. Non è installatore, probe HTTP/HTTPS remoto rifiutato o modifica privilegi. Proposta layout /opt/tmar-gis-artifact, /var/lib/tmar-gis-artifact, /var/backups/tmar-gis-artifact e identità tmar-gis-publisher/tmar-gis-static non ancora create o qualificate.
3. FRONTIER NEXT aggiornato: attendere ricevuta operatore del §5 e analizzarla. Restano qualifica autorità/trasporto, review, manifest esatto GIS-only e rollback. PRODUCTION_CHANNEL_BLOCKED precedente preservato, INFRA_MIGRATION_NOT_QUALIFIED / DEPLOY HOLD. Nessuna modifica VPS o runtime, nessun intervento sugli altri servizi. Build337 ultima LIVE attestata; 338 non distribuita. P0 non applicato, DTM HOLD.
4. Task commit 5d73d911be4d6733dc233fd047ac4d8b3a0be854 pubblicato e verificato, working tree pulito pre-container. F3: container PENDING_SELF_REFERENCE; esito push/HEAD finale EXTERNAL_ONLY.
