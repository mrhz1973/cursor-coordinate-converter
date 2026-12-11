# GIS — distribuzione del solo artefatto runtime

**ID:** GIS-ARTIFACT-RELEASE-A · **Categoria:** DELICATO / INFRA separata dal prodotto.
**Decisione operatore:** 11/12/2026 — «vai con la seconda soluzione e scriviamo tutto su github».
**Stato:** ARCHITETTURA AUTORIZZATA; candidato applicativo integrato e qualificato localmente scoped, portabilità Linux sandbox 64/64 scoped; produzione non qualificata, non installata, non LIVE. FRONTIER resta unica LIVE STATE.

## 1. Mandato e precedenza

Rendere indipendente il rilascio del monolite dalle rinomine, cancellazioni e modifiche documentali di GitHub, senza perdere la verifica di provenienza e identità del runtime. Riprendere i rilasci ordinari tramite il canale dedicato già autorizzato soltanto dopo la qualificazione dell'architettura e della delega.

Questa è l'attuazione della direzione già proposta il [04/12/2026](../../orchestrator/evidence/2026-12-04-gis-deploy-least-privilege/DESIGN.md), non un nuovo Dev Method. Restano vigenti [AI-BOOT](../../../README.md), [OM §4](../../OPERATING_MEMORY.md), [FRONTIER](../../FRONTIER.md), review tiered, F3, D2bis/D2, AUTO-VIA scope-bound e fail-closed.

L'autorizzazione ordinaria runtime-only non viene estesa a privilegi, firewall, ACL, servizi estranei o installazioni amministrative senza i rispettivi gate. Il precedente stop [PREFLIGHT_SCOPE_FAIL](../../orchestrator/evidence/2026-12-11-build338-preflight-scope/REPORT.md) e [ADMIN_INSTALLER_TEST_BLOCKED](../../orchestrator/evidence/2026-12-11-helper-migration-candidate/REPORT.md) restano evidenza: questa decisione strategica non li converte in PASS, non autorizza aggiramenti e non rende operativo un canale alternativo. Il candidato v3 una tantum resta non installato e non è più il percorso prioritario. Nessun rollback della bonifica documentale.

## 2. Architettura target

| Componente | Responsabilità |
| --- | --- |
| GitHub origin/main | Sorgente canonica, commit e blob runtime, approvazioni/evidenze e memoria operativa. Nessuna modifica al repo o alla sua storia per sbloccare il deploy. |
| Preparatore locale non privilegiato | Leggere il blob HTML del commit qualificato, verificare la sua identità rispetto alla HEAD main attestata, generare un pacchetto con il solo HTML e metadati candidati. Nessun deploy e nessuna credenziale. |
| Autorità di rilascio | Verificare indipendentemente il repository canonico, HEAD remota e source ancestry, evidenza di QA/review appropriata, build, blob, SHA256 e byte. Il chiamante o il manifest auto-dichiarato non possono autorizzare se stessi. |
| Processo di pubblicazione dedicato | Accettare solo il runtime canonico approvato, con destinazione fissa e comportamento confinato; nessun checkout o merge di file di repository nel webroot, nessuna esecuzione di codice fornito nel pacchetto, nessuna shell generica o sudo aggiuntivo per l'account ordinario. Configurazione e codice non scrivibili da chi propone un artefatto. |
| Directory di pubblicazione | Contiene solo l'HTML corrente e le risorse di compatibilità esplicitamente qualificate. Non espone .git, docs, staging, segreti, manifest amministrativi, backup o listing. Backup e journal separati, fuori dalla superficie HTTP. |
| Servizio statico GIS | Identità non privilegiata e separata da chi pubblica. Accesso in sola lettura al webroot. Conserva bind Tailscale, porta e percorsi canonici. Nessun cambiamento implicito a Nginx, TLS, Tailscale o gateway. |

I percorsi fisici, l'unità systemd e la forma di delega sono da qualificare in un contratto amministrativo separato dopo inventario completo; i nomi qui sono ruoli logici, non configurazione installata. La soluzione non presuppone che una modifica della piattaforma o un login root risolvano il gate. Nessun processo remoto nuovo è stato installato.

## 3. Contratto del candidato

Il tool [prepare_artifact.py](prepare_artifact.py) è esclusivamente locale, non privilegiato, offline dopo acquisizione Git e non esegue il runtime. Non effettua fetch, SSH, deploy, installazione, modifiche del checkout o approvazioni. Il chiamante verifica separatamente origin/main con ls-remote, repo/session guard e gate di QA/review.

Input espliciti: checkout canonico main, source FULL SHA, HEAD main attestata dal chiamante, blob OID, SHA256, dimensione, build e BLOCK-ID. Il tool esige la stessa entry regolare non eseguibile del monolite sia nel source sia nella main locale, verifica l'ancestry e legge i byte Git, non i file di lavoro. Il limite difensivo locale di 100 MB è una scelta tecnica del preparatore, non un nuovo requisito di prodotto o policy di produzione.

Output in nuova directory privata temporanea, senza sovrascritture: **coordinate_converter Claude.html** e **candidate.json**. Il manifest è deterministico, con identità, filename e scope CANDIDATE_PREPARATION_ONLY, release_authorized=false. Il manifest non costituisce titolo di autorizzazione, anche se coincide con il contenuto. La verifica locale rifiuta manomissioni, symlink, file extra e metadata diversi. Non riutilizzare il verificatore locale come validatore privilegiato di input ostile: la futura componente amministrativa necessita di proprio modello di trust, controlli atomici e review.

Non duplicare l'HTML da oltre 11 MB nel repository delle evidenze; il riferimento immutabile e il manifest permettono ricostruzione. Il pacchetto temporaneo non è memoria persistente né distribuzione.

## 4. Compatibilità e finding inventario

Restano invariati origine HTTPS GIS e URL HTTP tailnet, storage per origine, OPSEC/offline/opt-in GPS/rete, runtime vanilla single-file, provider e dati. Il servizio attuale serve il checkout Git: la sua sostituzione non deve togliere funzioni effettivamente utilizzate.

Finding 11/12 aggiornato: l'analisi di markup e riferimenti JS ha identificato quattro risorse grafiche già presenti: assets/coverage-tiles.svg, assets/measure-distance.svg, assets/measure-polygon.png e assets/waypoint-map.png. Blob, SHA256 e byte identici fra Build337, source338 e main; GET HTTP 200 con corpo esatto per tutte, GET HTTPS 404 per tutte prima della migrazione. [Inventario e hash](../../orchestrator/evidence/2026-12-11-artifact-publication-model/INVENTORY.json). La nota IGM è riferita nel testo di attribuzione; verificare accessibilità e licenza prima del cutover.

Decisione tecnica conservativa: preservare le quattro risorse esistenti come asset fissi di compatibilità, separatamente verificati al cutover, non nel normale payload HTML. Non ampliare automaticamente l'allowlist, non modificare il candidato 338 o il gateway per risolvere i 404 in questo intervento. Il censimento statico e lessicale non dimostra assenza di riferimenti dinamici, altri accessi legittimi o dipendenze del gateway: chiudere inventario effettivo e QA di parità prima del cutover. Vedi [protocollo e limiti](PUBLICATION-PROTOCOL.md).

## 5. Sequenza e gate

| Fase | Acceptance / STOP |
| --- | --- |
| A — inventario e contratto | Identità servizio/checkout, URL, asset, dipendenze, perimetro e baseline; inventario completo ancora richiesto. Nessuna mutazione. |
| B — preparazione candidato | Artifact identity su source/main reali, esattamente HTML e metadati, suite offline positive/negative; PASS scoped 11/12. Non è review indipendente, approvazione, installazione o preflight produzione. |
| C — qualifica della futura componente di pubblicazione | Contratto dettagliato e review sicurezza indipendente o sostitutiva secondo metodo quando applicabile; autorità di approvazione separata, verifica fonte/candidato/metadata, fixed target, least privilege, assenza esecuzione payload, controllo concorrenza, backup e ripristino. Modello 37/37 PASS scoped; [publisher candidato](PUBLISHER-CANDIDATE.md) e adattatori implementati (33/12/14 test PASS scoped macOS), [candidato integrato](INTEGRATION-CANDIDATE.md) con parser, static backend e verifica evidenze; autorità emittente reale, trasporto autenticato/entrypoint, integrazione produzione e review sicurezza ancora da qualificare. Se il canale amministrativo o i test non sono consentiti: BLOCKED, nessun bypass. |
| D — ambiente isolato | Prove di pubblicazione, rollback e fault injection, test negativi di path/symlink/hardlink, file estranei o manomessi, race/TOCTOU e pacchetti non approvati, rifiuto di origin/source/HEAD/hash non conformi; verifica che modifiche docs/root non influiscano sui byte pubblicati. Fixture HTTP locale 11/11 PASS scoped; publisher con lock interprocesso, journal e recovery da exit processo provati su Mac, pubblicazione/ripristino locale blob reali 338/337 esatti. Sandbox Linux locale 64/64 PASS scoped (publisher/intake/static), integrazione locale su blob reali e HTTP PASS; staging/test VPS NON eseguiti (blocco piattaforma), crash durability/isolamento/TOCTOU produzione non qualificati; parità dei due origin non verificata nel pass corrente. Nessuna porta o servizio di produzione modificato. |
| E — migrazione amministrativa autorizzata | C/D PASS, inventario completo, backup unit/config/webroot e baseline; cutover controllato **inizialmente con Build337 esatta**, parità HTTP/HTTPS e URL, verifica origine browser, risorsa compatibilità, protezioni, identità servizio e accessi, ripristino comprovato. Nessun riavvio degli altri servizi, nessun cambio credenziali/firewall/ACL. Su FAIL mantenere o ripristinare baseline; non promuovere 338. |
| F — rilascio ordinario Build338 | Nuova attestazione HEAD remota, source/blob/hash/size e gate candidati già acquisiti se immutati; backup runtime e verifica readiness, deploy ristretto al solo artefatto HTML, ABQA LIVE D2bis e QA residua operatore D2, poi Regola H/F3. Non ripetere inutilmente QA candidata. |

NEXT effettivo vive solo in FRONTIER. Ogni nuova transizione infrastrutturale si qualifica separatamente; la procedura ristretta attuale rimane quella documentata in [gis-deploy-access.md](../gis-deploy-access.md) finché il canale nuovo non è effettivamente approvato e verificato. Non aggiornare l'hash dell'helper installato prima di evidenza.

## 6. Matrice minima di qualifica futura

- Provenienza: rifiuto repo/ref falso, candidate non ancestor, HEAD drift, blob diverso, build/hash/size non approvati, metadata auto-attestato, release record assente/stale.
- Scope: root/docs rename/delete indipendenti dall'HTML, nessun trasferimento o esecuzione di altri file, destinazione fissa, path traversal/symlink/hardlink/race rifiutati, staging e backup non servibili; webroot senza listing.
- Accesso: servizio non privilegiato e read-only, publisher distinto e non modificabile dall'identità ordinaria, nessuna nuova autorizzazione generica; revoca del canale documentata.
- Resilienza: transazione atomica, release concorrente rifiutata, baseline e backup verificati, errore a ogni fase rilevante, rollback condizionato all'identità del candidato e verifica HTTP/HTTPS della baseline; nessuna perdita dati.
- Compatibilità: stessi origin e URL, GET/HEAD e hash corpo, readiness; verifica esplicita asset, cache e percorsi previsti, assenza esposizione repo, altri servizi e binding invariati; browser con profili isolati, nessun dato reale/GPS implicito/provider non autorizzato.
- Prodotto: Build338 mantiene hash e risultati candidati; ABQA LIVE nuova e QA operatore residua dopo deploy. Non confondere test del preparatore con QA browser o test del publisher.

Cartografie HTTPS e cache privata mantengono gate autonomi; P0 non applicato, DTM HOLD. Nessuna nuova build, modifica runtime o distribuzione è implicita nella presente decisione.
