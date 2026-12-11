# GIS — fase 2: transizione dalla baseline statica LIVE

**Candidata, non installatore.** Il passaggio precedente è attestato in
[rapporto LIVE fase 1](../../../orchestrator/evidence/2026-12-12-artifact-static-phase1-live/REPORT.md).
Il nuovo contratto di transizione integra il manifest; non costituisce un
PASS di installazione, una ricevuta di migrazione completa o una firma.

## Delta necessario

La baseline è il servizio statico non-root Build337 già operativo in
/opt/tmar-gis-static-phase1, non il checkout legacy. Conservare esattamente
la sua unit di base, il suo drop-in, i file, il backup e i sei path serviti
(compresa la nota IGM). I byte della nota sono gli stessi della Build337.
Nella fase 2 si conserva l'URL /data/carto/igm/NOTICE.md mediante il solo
basename interno assets/igm-notice.md, che non è un secondo URL pubblico.
Il publisher continua a sostituire soltanto l'HTML. Non esporre ulteriori
asset o documentazione.

Il drop-in candidato deve esplicitare DynamicUser=no e azzerare
ExecStartPre prima di usare l'UID statico permanente previsto dal manifest.
Durante il cutover sostituire esclusivamente il drop-in phase1 riconosciuto,
non sovrapporlo a quello nuovo. Verificare la configurazione effettiva,
incluse le dipendenze ereditate dalla unit base, i mount, i permessi e
l'assenza del vecchio comando di avvio; non modificare la unit base.
Rollback della fase 2: ripristinare il solo drop-in esatto della fase 1,
la quale deve rimanere intatta, con parità HTTP/HTTPS, TLS, asset e nota.
Il rollback non deve riesporre il repository. Restano le procedure
originali per transazioni e recupero del publisher, non attivo in questa
fase di preparazione.

## Gate prima della fase 2

- Inventario amministrativo fresco, revisione effettiva del manifest,
  canale consentito e qualifica Linux di permessi, systemd, isolamento,
  backup, rollback, fonte Git e readiness; mantenere congelati i rilasci.
- Approvazione esplicita dell'identità firmataria indipendente. Proposta:
  l'operatore mantiene una chiave dedicata, protetta e distinta dalla
  chiave SSH del proponente. Il VPS riceverà soltanto la chiave pubblica.
  Nessuna chiave privata, passphrase, firma o record di produzione è
  stato creato. Non generare o installare il trust senza questa decisione.
- Dismissione e ripristinabilità della sola delega GIS legacy, secondo
  procedura amministrativa qualificata e separata; il grant non è
  modificato in questo pass. Nessun helper alternativo o sudo generico.
- Cutover sulla Build337 esatta con publisher/timer non autorizzati
  finché non sono verificati tutti i gate di produzione. Ricevuta della
  migrazione completa e digest della configurazione solo dopo il pass
  reale, mai ricavati dal fixture. Prima release 339 secondo le
  verifiche esistenti e la decisione firmata indipendente.

Il delta static_runtime/unit è qualificato in ambiente Mac locale
mediante test_phase2_transition.py. Le prove precedenti dei moduli
invariati restano storiche e valide nel loro scope; non estenderle alla
nuova configurazione. La fase 1 resta LIVE. Nessun nuovo workflow Actions,
nessuna mutazione VPS, nessun rilascio 339/340.

## Preflight e decisioni aggiornati — 12/12/2026

Identità firmataria approvata, chiave pubblica verificata e passphrase non vuota confermata dall'operatore. Nessuna firma o trust installato. [Enrollment](SIGNER-ENROLLMENT.md). Inventario degli oggetti esistenti tramite canale ordinario Mac: dieci percorsi nuovi assenti, tre nomi identità liberi, dieci antenati root:root 0755 senza symlink o attributi ACL POSIX visibili, filesystem ext4 per i dati e tmpfs per /run; `getfacl` assente, nessun pacchetto aggiunto. [Rapporto](../../../orchestrator/evidence/2026-12-12-phase2-preflight/REPORT.md). Non è qualifica dei nuovi oggetti. Serve la specifica decisione di dismettere la sola delega GIS già censita con backup e rollback qualificati; non è autorizzata una modifica generale di sudo o SSH. Fase1 resta LIVE e tutti i rilasci congelati.
