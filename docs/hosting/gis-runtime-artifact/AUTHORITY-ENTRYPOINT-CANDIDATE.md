# GIS-ARTIFACT-RELEASE-A — autorità e ingresso autenticato candidati

**Stato:** codice candidato e prove Linux scoped; non installato e non autorizzato LIVE. FRONTIER unica LIVE STATE. [Contratto](CONTRACT.md) · [Piano GIS-only](MIGRATION-PLAN.md) · [Rapporto](../../orchestrator/evidence/2026-12-11-artifact-authority-entrypoint/REPORT.md).

## 1. Scelte tecniche

- Quattro UID non-root distinti: emittente, publisher, static server, proponente (account GIS ordinario esistente). Nessun nuovo shell account generico o sudo per il proponente. [release_config.py](release_config.py) verifica config root-owned e path assoluti protetti, senza valori di UID inventati.
- Checkout sorgente fidato e separato dal webroot. Entrambi i consumatori Git usano HOME dedicata, root-owned, con la sola configurazione safe.directory per il checkout fissato; nessuna modifica Git condivisa. L'aggiornamento del checkout resta un'attività separata di autorità e deve essere qualificato.
- [approval_issuer.py](approval_issuer.py) è un candidato **specifico per Build338**, non un generatore universale di approvazioni. Non accetta manifest o permessi dal relay; richiede un permit indipendente, privato dell'emittente, e una ricevuta di migrazione immutabile in GitHub. Verifica le evidenze runtime storiche, identità candidate e baseline, gate di migrazione/parità/rollback/isolamento/scope/review, readiness dei due origin della baseline e HEAD fresca. `configuration_sha256` identifica la configurazione attestata nel futuro dossier: la corrispondenza con gli oggetti effettivi va verificata nel manifest e nel gate reale, non è provata dalla sola validazione del digest.
- Scrittura di evidence.json e approved.json per dirfd, lock, owner/mode/nlink, fsync e replace. Evidenza prima, approvazione ultima; un'interruzione fra le due sostituzioni non autorizza una coppia con digest diverso. I record esistenti non sono revocati automaticamente da un nuovo tentativo fallito: revoca e rearm devono essere governati separatamente dall'autorità, con publisher fermo e verifica journal/baseline. Nessuna emissione di produzione in questo pass.
- [release_entrypoint.py](release_entrypoint.py) propone Unix stream socket attivato da systemd, peer UID verificato via SO_PEERCRED kernel, un consumer sincrono e frame esistente a destinazione fissa. Il relay non interpreta operazioni, non usa shell e non emette approvazioni. Ingresso 120 s assoluti, transazione main-thread 240 s con deadline (non garanzia contro I/O kernel non interrompibile), risposta 5 s, risposta relay max 64 byte. Limite frame derivato dai limiti già esistenti; half-close obbligatoria. Trasporto SSH ordinario previsto senza TTY, ma non qualificato end-to-end nel VPS.
- Interblocco persistente `entrypoint-inflight` prima della transazione, fsync; su errore, rollback, scadenza o esito non consegnato resta aperto. Un nuovo avvio non accetta richieste se latch/journal pendente. Recupero esplicito locale con UID publisher, non comandabile via frame, lascia il latch. La procedura amministrativa di rearm e revoca resta da qualificare: niente cancellazione automatica del latch o retry automatico. La risposta tecnica non sostituisce ABQA/QA operatore.
- Verificatore evidenze accetta ora il checkout fidato esplicito, mantenendo default per test locali e limiti temporali Git. Nessuna modifica alle identità runtime o al contenuto monolite.

## 2. Layout candidato (non installato)

| Oggetto | Proposta, da qualificare |
| --- | --- |
| /opt/tmar-gis-artifact | Codice e config root-owned, non scrivibili dagli utenti servizio. |
| /opt/tmar-gis-artifact/git-home | Root-owned, unica .gitconfig esatta con safe.directory dedicata. |
| /var/lib/tmar-gis-artifact | Antenato root-owned, protetto; figli separati. |
| .../source | Checkout canonico fidato root-owned, aggiornato separatamente; publisher/issuer read-only. |
| .../state | Publisher-owned; public e private, stesso filesystem; private 0700, static read-only per public. |
| .../authority | Issuer-owned 02750 con gruppo lettura publisher, approvazioni 0640; proponente e static esclusi. |
| .../decisions | Issuer-owned 0700; permit 0600; nessun accesso proponente. |
| /run/tmar-gis-artifact/submit.sock | Antenato protetto root-owned, socket root-owned 0660, gruppo autorizzato; attivazione e backlog ancora da qualificare. |
| /var/backups/tmar-gis-artifact | Backup amministrativo separato, invariato piano approvato. |

Il codice non crea layout, utenti, gruppi, ACL, socket unit, unità statiche, mount o configurazioni di sistema. La fixture usa path/UID temporanei, non questi oggetti.

## 3. Permit e qualifica futura

Il permit indipendente Build338 richiede schema, identità completa candidata e baseline, commit esatto delle evidenze runtime, commit e digest della ricevuta di migrazione, operator_authorized/allowed veri. La ricevuta futura ha path fisso `docs/hosting/gis-runtime-artifact/production/MIGRATION-337-RECEIPT.json`; è richiesto che sia antenata della HEAD e invariata in main. **Non esistono permit o ricevuta PASS reali in questo pass.** La baseline nel record usa il commit di snapshot distribuito 02b5a7b... già utilizzato nelle fixture pipeline precedenti, non confondere col source del runtime Build337 f9aa4e6...; manifest cutover deve riconciliare esplicitamente le due identità.

Prima di installazione: review dell'intero bundle e del modello di fiducia, inventario esatto e manifest/backup/rollback GIS-only; verificare sorgente (ownership ricorsiva, config Git/refs/oggetti, TLS e ambiente), emittente e decisione indipendente, effettive UID/gid/ACL/mount, socket activation e verifica protetta del path anche lato relay, limiti/backlog e watchdog, avvio del server statico non-root con quattro asset. Qualificare revoca del permit/record, rearm dopo latch e perdita del canale, senza nuovi privilegi generici. Non dedurre compatibilità gateway da test Unix locali. Le prove del nuovo delta non attestano effettiva configurazione o autorità del VPS.

Sequenza invariata: qualifica amministrativa e cutover con Build337 identica, parità/rollback/servizi estranei; solo dopo gate PASS e autorizzazione indipendente emissione record Build338 e rilascio ordinario; ABQA LIVE e QA operatore. PRODUCTION_CHANNEL_BLOCKED / ADMIN_INSTALLER_TEST_BLOCKED precedenti non superati. Nessun bypass o installazione.
