# GIS-ARTIFACT-RELEASE-A — hardening dell'autorità e handoff

Registrazione UTC 2026-12-11T14:46:59+00:00. HEAD pre-pass b4c0a09a4a45c6e6dfa1314a75cf1f67c7a2acf7 verificata. Decisione operatore: completare definitivamente la migrazione, evitare workaround/debito tecnico, mantenere GIS-only; terminare il pass e passare a una nuova chat.

## Delta e review circoscritta

- Finding: l'approvazione precedente legava soltanto la candidata; i record erano letti dalla directory privata di proprietà del publisher. Correzione: Approval include ora l'identità completa della baseline; modello e publisher esigono corrispondenza esatta con baseline attiva, oltre a candidata, provenienza e digest evidenze.
- Il publisher richiede un reader esplicito e non ha più fallback alla propria directory privata. ProtectedApprovalReader è un adattatore non privilegiato di sola lettura, con UID emittente diverso, path assoluto non ambiguo e attraversamento per dirfd/O_NOFOLLOW; verifica proprietari, mode, tipo, link count, lunghezza e stabilità dei record. La directory emittente e gli antenati devono essere protetti; la qualifica reale ACL/mount/UID e configurazione del servizio resta necessaria. Non è un emittente, un trasporto autenticato o un installatore.
- FixtureApprovalReader esplicitamente test-only, stesso UID e record sintetici, isolato nei runner/test. Non includerlo nel futuro pacchetto di produzione. Il digest dell'evidenza non dimostra autenticità o autorizzazione; l'autorità reale deve emettere il record secondo policy verificata. Nessuna approvazione di produzione generata.
- Review GPT in-pass circoscritta al delta. Non è review indipendente o REVIEW GPT-SOSTITUTIVA completa da raw@FULL_SHA; gate review finale resta aperto.

## Evidenza

- Mac unprivileged: modello 38/38, publisher 35/35, confine autorità 14/14, parser intake 17/17 PASS scoped (104 esecuzioni di casi, compresi casi di regressione). I test del confine autorità simulano metadata foreign-UID; non attestano separazione reale di utenti. I precedenti 64/64 Linux sandbox restano riferiti al codice precedente, non alla nuova revisione.
- Integrazione aggiornata su GitHub reale e filesystem/HTTP loopback locale: publish Build338 e rollback Build337 con SHA/byte esatti, quattro asset verificati e sei path privati negati per scenario. Approvazione e readiness HTTPS sintetiche. [Risultati e hash](RESULTS.json).
- Runtime immutato SHA256 ed5878f9d37eecc4aa4309bc7fed51609904e5636558a3da838ba0c9f39cb9d0; nessun deploy, nessun nuovo test o mutazione del VPS. Preflight manuale e prova SSH ordinaria già acquisiti non ripetuti.
- Il primo tentativo di pubblicazione del dossier si è fermato prima di scrivere evidenze: il parser della guardia git status rimuoveva lo spazio iniziale del primo record porcelain. Corretto il parser, poi verificato l'insieme esatto degli otto file di codice/test; nessun commit parziale.

## NEXT / handoff

AUTHORITY_BASELINE_BINDING_PASS_SCOPED / PROTECTED_APPROVAL_READER_MAC_FIXTURE_PASS_SCOPED / PRODUCTION_CHANNEL_BLOCKED / INFRA_MIGRATION_NOT_QUALIFIED / DEPLOY HOLD. Qualificare separazione UID/ACL/mount e autorità emittente reali, trasporto autenticato/entrypoint e review dell'intero candidato, qualifica Linux del delta e configurazione effettiva GIS-only. Non reiterare operazioni rifiutate o usare l'operatore come bypass. Conservare preflight, layout proposto e backup/rollback; migrazione inizialmente Build337 invariata solo dopo gate PASS, poi release 338 e ABQA LIVE/D2. Cartografie/cache restano HOLD separate; P0 non applicato, DTM HOLD. GitHub unica memoria; nuova chat dopo questo pass, CORE BOOT minimo.
