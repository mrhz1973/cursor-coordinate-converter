# GIS-ARTIFACT-RELEASE-A — manifest produzione candidato e qualifica Linux

11/12/2026, ultimo risultato CI 15:54:39 UTC (18:54 Amman). HEAD ingresso 9c71675568495aa08221de038e5ad340faabca2c, verificata tramite git ls-remote RDC Windows. Build337 ultima LIVE attestata precedente; Build338 e monolite invariati. Nessun nuovo accesso VPS, nessuna installazione, autorizzazione, permit, modifica di configurazione o deploy.

## Delta

[Manifest](../../../hosting/gis-runtime-artifact/production-candidate/MANIFEST.json), [inventario SHA256](../../../hosting/gis-runtime-artifact/production-candidate/SHA256.json) e [procedura](../../../hosting/gis-runtime-artifact/production-candidate/PROCEDURE.md). Candidato di 12 moduli produzione, cinque unit/config, 13 directory e cinque file pubblici esatti, con identità/permessi proposti e risoluzione effettiva ancora obbligatoria. Nessuna fixture nella allowlist di installazione. Scelta tecnica: drop-in del solo goi-gis-app anziché sostituzione della unit originale; preservare helper e checkout legacy, bind e gateway. Static service con quattro slot prima della creazione dei thread, backlog otto e deadline di rete 45 s. Relay verifica endpoint root-owned e peer root SO_PEERCRED; recovery aggiunge guard fail-closed di quiescenza systemd in sola lettura. Modello puro revoca/rearm, non esecutore amministrativo.

## Test acquisiti

Branch isolato qualification/gis-artifact-manifest-20261211, nessuna connessione VPS.

| Esecuzione | Risultato |
| --- | --- |
| [48818012735](https://github.com/mrhz1973/cursor-coordinate-converter/actions/runs/48818012735), job 150098895984, snapshot 9a0a0e929d038464dee24f3d7cbc7dce2beb3296 | 22/22 nuovo candidato + 19/19 ingress; 5 unit/config syntax su fixture; SUCCESS |
| [48818210386](https://github.com/mrhz1973/cursor-coordinate-converter/actions/runs/48818210386), job 150099584876, stesso snapshot | root listener FD3 ereditato dal publisher non-root, proponente distinto, autenticazione listener root e rifiuto socket 0666, SUCCESS; fixture senza systemd reale |
| [48818876401](https://github.com/mrhz1973/cursor-coordinate-converter/actions/runs/48818876401), job 150101948367, snapshot d03e25487ff2152e6d9c732eb7efb0fd94adccec | 26/26 nuovo candidato + 19/19 ingress; 5 unit/config syntax; inventario SHA256; SUCCESS |

**45/45 PASS scoped sul delta finale.** Il run precedente 41/41 non si somma al finale. La prova FD3 riguarda release_entrypoint precedente al solo nuovo guard recovery: relay e funzioni di attivazione invariati nel delta finale. Verifica systemd 255 (Ubuntu 24.04), base unit sintetica, nessuna installazione/attivazione unit reali. Guard recovery testato con stati simulati, non contro systemd VPS. L'inventario attesta i 17 file candidati di produzione nel checkout pinned. Dopo CI, MANIFEST aggiornato esclusivamente nei puntatori snapshot e inventory, identiche voci operative verificate. Nessuna nuova qualifica unit effettive, systemd sandbox, TLS o gateway.

## Finding di review in-pass (non review integrale)

- Il vecchio helper e la delega di release potrebbero restare un secondo percorso di mutazione/restart GIS. LEGACY_CHANNEL_TRANSITION_REQUIRED: definire dismissione strettamente GIS e ripristinabilità, decisione specifica, nessuna modifica autorizzata a helper/sudo condiviso.
- TRUSTED_SOURCE_LIFECYCLE_REQUIRED: checkout fidato root-controlled e emittente specifico Build338 non qualificano un lifecycle sostenibile oltre questa build; definire sync indipendente e policy durevole senza privilegi aggiuntivi al proponente o workaround per release.
- Restano ownership numerica e gruppo proponente effettivo, collisioni, trust/ACL/mount, unit originale/effective config, systemd activation/SSH/TLS, parità e licenze, procedura revoca/rearm effettiva, review integrale e gate amministrativo. I template non costituiscono manifest risolto installabile.

## Stato

ARTIFACT_PRODUCTION_MANIFEST_PASS_SCOPED / LEGACY_CHANNEL_TRANSITION_REQUIRED / TRUSTED_SOURCE_LIFECYCLE_REQUIRED / PRODUCTION_CHANNEL_BLOCKED / INFRA_MIGRATION_NOT_QUALIFIED / DEPLOY HOLD. Conservare precedenti blocchi della piattaforma; non ritentarli tramite percorso alternativo. Prima migrazione Build337 immutata, parità/rollback e verifica servizi estranei; solo dopo Build338. Cartografie/cache separate, P0 non applicato, DTM HOLD.
