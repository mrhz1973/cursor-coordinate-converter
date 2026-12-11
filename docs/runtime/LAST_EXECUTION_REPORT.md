# LAST_EXECUTION_REPORT

> EVIDENCE/HANDOFF — FRONTIER unica LIVE STATE. [Rapporto precedente](https://github.com/mrhz1973/cursor-coordinate-converter/blob/50e8054bbb02b91282fd0e147105e3fc149144df/docs/runtime/LAST_EXECUTION_REPORT.md).

## A. Header sintetico

| Campo | Valore |
| --- | --- |
| BLOCK | GPS-REC-HUD-A; GIS-ARTIFACT-RELEASE-A |
| GATE | ADMIN_INVENTORY_ATTESTED / GIS_ONLY_SCOPE_REQUIRED / PRODUCTION_CHANNEL_BLOCKED / INFRA_MIGRATION_NOT_QUALIFIED / DEPLOY HOLD |
| NEXT | Preflight read-only, manifest esatto GIS-only, review e qualifica configurazione/canale/rollback |
| Runtime LIVE | Build337 secondo ultima attestazione precedente; nessun nuovo deploy |
| Candidate FULL SHA | 233ac011228d39ec6dfe1bf68bc461d5920d8ce8 |
| Build / ID / blob | 338 / GPS-REC-HUD-A / a67f7f688f66fb585745c20ed01c4b02ac9acbe4 |
| Deployed state | Build338 non LIVE |
| Result esecuzione | Inventario operatore e vincolo GIS-only registrati; solo documentazione |
| Working tree | Pulito prima del container |

| Identità SHA | Valore |
| --- | --- |
| RUNTIME_CANDIDATE_SHA | 233ac011228d39ec6dfe1bf68bc461d5920d8ce8 |
| REMOTE_HEAD_AT_EVIDENCE_TIME | b2d85ff527f2240b469261194f506ca36abc507c |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| real_task_commit | b2d85ff527f2240b469261194f506ca36abc507c |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

Evidence: [Piano](../hosting/gis-runtime-artifact/MIGRATION-PLAN.md) · [Rapporto](../orchestrator/evidence/2026-12-11-artifact-admin-inventory/REPORT.md) · [Inbox](../orchestrator/inbox/2026-12-11_1349_riepilogo_gis-artifact-admin-inventory.md).

## B. RIEPILOGO COMPLETO

# GIS-ARTIFACT-RELEASE-A — inventario amministrativo e perimetro

Data UTC: 2026-12-11T13:49:06+00:00. [Evidenza](../orchestrator/evidence/2026-12-11-artifact-admin-inventory/REPORT.md) · [Piano GIS-only](../hosting/gis-runtime-artifact/MIGRATION-PLAN.md).

1. Operatore ha fornito output console SSH amministrativa (banner 11/12 13:43:52 UTC). Ubuntu 24.04.4 LTS, uid/gid 0, checkout root e helper root:root, mount ext4 comune per /var/lib e /var/backups, 193G disponibili. Porte GIS 8000 su Tailscale e 18080 su loopback; nessun drop-in GIS riportato. Nessuna modifica VPS effettuata.
2. Vincolo esplicito operatore: non toccare tutto il resto del VPS. Piano candidato GIS-only: esclusivamente servizio GIS e oggetti dedicati revisionati; esclusi aggiornamenti/reboot, Nginx, proxy, Tailscale, credenziali, firewall, ACL, altri servizi e repo, cartografie/cache, dati operativi. Conservare checkout e helper attuale. Confronto pre/post servizi estranei; STOP per qualsiasi necessità fuori scope.
3. Login amministrativo attestato, non qualifica installatore o autorizzazione a superare blocchi precedenti. Nessun nuovo preflight HTTP/HTTPS o hash LIVE attestato da questo output, nessun deploy.
4. NEXT completare preflight read-only, manifest e review della configurazione/canale, qualifica di autorità e trasporto, backup/rollback e parità. Solo dopo gate PASS migrare Build337 e poi distribuire 338. PRODUCTION_CHANNEL_BLOCKED precedente preservato; DEPLOY HOLD. Build338 hash ed5878f9d37eecc4aa4309bc7fed51609904e5636558a3da838ba0c9f39cb9d0 invariato. Non ripetere prove locali senza delta. P0 non applicato, DTM HOLD.
5. Task commit b2d85ff527f2240b469261194f506ca36abc507c pubblicato e verificato. Autosync F3 container PENDING_SELF_REFERENCE, verifica finale EXTERNAL_ONLY.

## C. OUTPUT GIT PRE-CONTAINER

```text
git log -5 --oneline
b2d85ff docs(gis): record operator inventory and strict VPS isolation scope
50e8054 docs: autosync integrated artifact candidate and production gate
985a97b feat(gis): integrate artifact intake, static backend and pinned evidence verification
0c61f8e docs: autosync artifact publisher candidate qualification and Linux gate
3fe72c7 feat(gis): qualify nonprivileged artifact publisher candidate on macOS
git rev-parse HEAD
b2d85ff527f2240b469261194f506ca36abc507c
git rev-parse origin/main
b2d85ff527f2240b469261194f506ca36abc507c
git ls-remote origin refs/heads/main
b2d85ff527f2240b469261194f506ca36abc507c	refs/heads/main
git branch --show-current
main
git status --short
(empty)
```
