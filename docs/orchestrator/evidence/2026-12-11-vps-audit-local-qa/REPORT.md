# GIS — audit reale VPS e contenimento GitHub Actions

11/12/2026. Richieste operatore: verifica generale dello stato, migrazione, prosecuzione sviluppo; dopo avviso Actions, ridurre consumo. HEAD ingresso 55a2a2a229f7b3a3cd8266795b37a23d892343ec, verificata via git ls-remote. Nessuna nuova build, nessun nuovo workflow o run Actions, nessun intervento VPS mutante.

## Audit effettivo, 20:46:11 UTC (23:46:11 Amman)

Sessione ordinaria dedicata RDC Windows, SSH BatchMode/host key strict; comandi di sola lettura con exit 0.
- Helper: TMAR_GIS_RELEASE_HELPER_READY, active, HEAD 02b5a7b80305057300b66047eaa940a59127281e, SHA256 40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960. Coincide con ultima Build337 attestata. 
- goi-gis-app.service: loaded, active/running, PID 2192953, WorkingDirectory=/root/local-files/handoff-runtime/cursor-coordinate-converter; User/Group non esplicitati; FragmentPath=/etc/systemd/system/goi-gis-app.service, DropInPaths vuoto.
- goi-gis-https443-proxy.service: loaded, active, PID 971044. I due PID coincidono con l'inventario precedente; non prova dello stato di tutti gli altri servizi.
- tmar-gis-artifact-publisher.socket, tmar-gis-artifact-publisher.service, tmar-gis-artifact-issuer.service e tmar-gis-artifact-issuer.timer: not-found / inactive.
- Tre controlli delle directory candidate /opt/tmar-gis-artifact, /var/lib/tmar-gis-artifact, /var/backups/tmar-gis-artifact: tre marker NON_PRESENTE concatenati nell'output; nessuna attestazione di metadata effettivi.
- La migrazione non risulta installata. La candidata 339 resta non distribuita. Audit di stato, non nuova ABQA LIVE o prova di parità HTTP/HTTPS; non dichiarare tutte le modifiche operative. Grant legacy identificato nel [censimento precedente](../2026-12-11-artifact-legacy-grant-inventory/REPORT.md), invariato.

## Contenimento Actions

L'email fornita dall'operatore mostra 1860/2000 minuti inclusi per l'intero account: 93% dai valori numerici, 140 residui, rinnovo indicato 01/01/2027. È una fotografia del consumo account, non attribuzione dei 1860 minuti al solo GIS. Le qualifiche GitHub-hosted eseguite nel lavoro GIS hanno contribuito al consumo; importo effettivo imputabile non misurato. Verifica nativa Git sul tree di main: nessun file sotto .github/workflows. Sei branch isolati qualification/gis-artifact-linux-20261211, qualification/gis-artifact-entrypoint-20261211, qualification/gis-artifact-manifest-20261211, qualification/gis-source-lifecycle-20261211, qualification/gis-authority-lifecycle-20261211, qualification/gis-first-release-339-20261211 conservati per evidenza, non riattivati.

Regola operativa per questo progetto fino a nuova decisione: LOCAL_QA_FIRST / NEW_HOSTED_CI_HOLD. Usare Mac/Windows e sandbox locale consentita per QA e verifica, rispettando il requisito di piattaforma effettivamente necessaria, un pass integrato per delta; riusare evidenze già acquisite su byte identici e non ripetere test senza nuova causa. GitHub-hosted solo eccezione motivata e concordata con operatore; nessun abbassamento dei gate, nessun self-hosted runner installato sul VPS di produzione, nessuna modifica alla fatturazione o ad altri repo. Non attribuire a questa regola un arresto globale delle Actions dell'account.

## NEXT

PRODUCTION_CHANNEL_BLOCKED / INFRA_MIGRATION_NOT_QUALIFIED / DEPLOY HOLD. Priorità migrazione; nessuna Build340 aperta. Serve procedura amministrativa qualificata e consentita, trust indipendente e transizione della sola delega GIS già identificata. Non aggirare i rifiuti precedenti con altro canale o sessione amministrativa manuale. Non ripetere verifiche di routine. Prima cutover con Build337 invariata e parità/rollback effettivi, poi release 339 secondo gate. Nessuna nuova installazione, QA operatore o PASS produzione.
