# GIS-ARTIFACT-RELEASE-A — autorità e ingresso autenticato, candidato

Data 11/12/2026, ultimo risultato 15:33:51 UTC (18:33 Amman).
HEAD ingresso 6399f7c64951e67d6cd5d5cedd0af64c60fa906f, git ls-remote verificata via RDC Windows. Nessun VPS accesso nuovo. Runtime 337 ultima LIVE attestata, 338 candidata invariata. Nessuna nuova readiness LIVE, QA browser, review integrale, installazione o autorizzazione.

## Delta

[Contratto candidato](../../../hosting/gis-runtime-artifact/AUTHORITY-ENTRYPOINT-CANDIDATE.md). Nuovi componenti: release_config, approval_issuer, release_entrypoint, relative suite; verifica evidenze estesa al checkout fidato esplicito. L'autorità richiede un permit separato e gate di migrazione reale prima di emettere record Build338. Relay Unix con SO_PEERCRED, limiti assoluti e frame fisso; interblocco persistente impedisce riattivazione automatica dopo STOP. Scelta tecnica autonoma: Git HOME locale root-controlled per checkout root-owned, senza configurazione condivisa. Nessun permit o ricevuta produzione creati. Nessuna modifica publisher preesistente, parser frame, runtime HTML o componenti estranei.

## Qualifica Linux

Branch isolato qualification/gis-artifact-entrypoint-20261211. Run iniziale [48814073825](https://github.com/mrhz1973/cursor-coordinate-converter/actions/runs/48814073825): 26 issuer/config e 19 ingress PASS, harness FAIL per conteggio atteso 18 anziché 19. Corretto il conteggio, aggiunto controllo Git HOME. Run [48814446897](https://github.com/mrhz1973/cursor-coordinate-converter/actions/runs/48814446897), job 150086211841, commit 2def0aa8f21f909b11896155403d35b7a86f8a2e: issuer/config 27/27, entrypoint/relay 19/19 **PASS scoped**, job globale FAIL perché checkout shallow non conteneva l'evidence commit richiesto dalla suite invariata. Run [48814763208](https://github.com/mrhz1973/cursor-coordinate-converter/actions/runs/48814763208): fetch diretto SHA evidenza non supportato; step UID non eseguito. Adeguata soltanto acquisizione della history e indipendenza step.

Run finale [48814909729](https://github.com/mrhz1973/cursor-coordinate-converter/actions/runs/48814909729), job 150087871969, commit babea4886b648820fc59650a548b673f4e5e7a00: **SUCCESS**, regressione evidenze 4/4 e multi-UID PASS. Nessun delta ai sei file candidati fra run 48814446897 e 48814909729; i 50 test non sono presentati come un singolo run interamente verde. Test Linux non privilegiati, fixture multi-UID in runner GitHub-hosted effimero, nessuna connessione VPS.

| Suite | Esito |
| --- | --- |
| Issuer/config | 27/27 PASS scoped |
| Entrypoint/relay | 19/19 PASS scoped |
| Regressione evidenza immutabile | 4/4 PASS scoped |
| Totale delta + regressione | **50/50 PASS scoped, su due run** |

Prova separata con identità Linux effettive: daemon emittente non-root, www-data publisher, nobody proponente. Root ha predisposto soltanto fixture temporanee del runner, senza modificare utenti/gruppi, ACL, mount, servizi o config condivisa. Git safe.directory root-controlled su checkout sintetico: usato con UID issuer e publisher; pair emesso e letto con ProtectedApprovalReader, publisher non scrive authority; peer issuer respinto via SO_PEERCRED; proponente con accessi privati negati, relay e transazione filesystem reali su HTML sintetico; hash dei due record invariati. Socket fixture deliberatamente accessibile ai peer per testare verifica kernel, non socket production DAC né systemd activation. Nessun nuovo TLS/HTTP readiness reale, osservatore e readiness sintetici, nessun record di approvazione reale. Precedente fixture static UID e 104/104 delta restano evidenze separate.

## Limiti e NEXT

ARTIFACT_AUTHORITY_ENTRYPOINT_PASS_SCOPED / PRODUCTION_CHANNEL_BLOCKED / INFRA_MIGRATION_NOT_QUALIFIED / DEPLOY HOLD. Implementazione candidata, non review intero bundle. Manifest amministrativo esatto, unit/socket/backend statico effettivi, backup/rollback, qualifica reale trust (Git sorgente, ambiente e TLS), emitter/permit, gruppi/ACL/mount, socket/SSH, verifica path relay, watchdog, revoca/rearm e review rimangono aperti. Il digest nel permit non sostituisce la verifica amministrativa dell'installato. Nessuna operazione di produzione rifiutata ripetuta o aggirata. Prima migrazione Build337 identica, parità/rollback e confronto servizi estranei; poi soltanto Build338. Cartografie/cache HOLD separate, P0 non applicato, DTM HOLD.
