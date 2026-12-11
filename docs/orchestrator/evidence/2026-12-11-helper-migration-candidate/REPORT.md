# Helper GIS — candidato per transizione documentale Build337 → Build338

Data UTC: 2026-12-11T07:23:44+00:00. Autorizzazione amministrativa circoscritta ricevuta dall'operatore nella sessione corrente dopo la richiesta esplicita di adeguamento controllato. Nessuna modifica amministrativa in produzione eseguita.

## Contratto e identità

Candidato helper v3 limitato alla transizione documentale già approvata, senza ampliamento dei privilegi dell'account dedicato. Sono ammessi esclusivamente i 14 cambiamenti eccezionali con stato, path, tipo e hash blob esatti, base VPS Build337, hash runtime 337/338 e ancestry del commit metodologico e29f129da6df75a83831d747b83d7d310da49c46. Per le transizioni ordinarie resta il controllo originario. Il conteggio delle eccezioni deve essere zero o 14. Errori di acquisizione ls-tree comportano rifiuto. Il codice originario è stato verificato byte-identico a meno delle tre inserzioni nel controllo scope: origine, lock, fast-forward, backup runtime, restart, integrità HTTP/HTTPS, readiness e rollback non modificati.

- Helper installato v2: 0944d2e356a08862c22822d130f4679045fc199355a816812fcfb5f3180944cd.
- Candidato helper v3: 2a5f6772a545e5ba3244a36003712c44f6fc41375864930ac55cfaeebb093ee8.
- Installatore amministrativo candidato: 6e2688984c844ee46fa786ea64f59f9aa1f46bb82db03e95f9bb11b82c0ace90.
- Pacchetto locale privato: /tmp/tmar-gis-helper-v3.2UXipQ.
- Staging VPS privato: /tmp/tmar-gis-helper-v3.kdbluHxY; helper-v3 e install-helper.sh, directory 0700 e file 0600, SHA verificati da remoto. Questi path temporanei non costituiscono memoria persistente né attestazione di installazione.

## Verifiche acquisite

1. SHA helper v2 coincidente con riferimento autorizzato; metadata VPS root:root 0755.
2. Bash syntax candidato helper e installatore PASS su Mac e su Linux VPS.
3. Policy scope estratta: 25/25 PASS sul diff Git reale e fixture negative; include rifiuto v2 del delta reale, accettazione v3 del delta reale, rifiuti di modifiche/hash/tipo/ancestry/base non ammessi, errori ls-tree e migrazione incompleta. [Risultati](scope-results.json), [manifest transizione](migration.json). Non rappresenta test end-to-end del helper o preflight sul VPS.
4. Verifica statica GPT circoscritta al delta scope, nessun reviewer esterno indipendente attestato.
5. Staging verificato. Status successivo: Build337 attiva, HEAD 02b5a7b80305057300b66047eaa940a59127281e, SHA256 40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960.
6. Test dell'installatore amministrativo su fixture Linux non privilegiata: richiesta bloccata dai controlli di sicurezza della piattaforma, nessuna ricevuta di esecuzione, nessun PASS attribuito. Non ritentato con altri strumenti/canali. Le verifiche di sostituzione, ripristino e rifiuti dell'installatore non risultano qualificate.

## Gate e NEXT

HELPER_SCOPE_CANDIDATE_PASS_SCOPED / ADMIN_INSTALLER_TEST_BLOCKED / DEPLOY HOLD. Non installato helper v3, non avviato installer amministrativo sul sistema reale, nessun nuovo preflight o deploy Build338. Nessuna modifica ai privilegi, al servizio o al checkout VPS, salvo staging ordinario dei file candidati. Non aggirare il blocco della piattaforma; non eseguire il pacchetto con il gate aperto. Prima di qualsiasi installazione occorrono qualificazione e review di sicurezza dell'installatore e disponibilità del canale amministrativo separato già autorizzato. Poi verificare helper installato, status e preflight su HEAD esatta; deploy, ABQA LIVE e QA operatore D2 soltanto dopo i gate PASS. QA candidata Build338 non ripetuta. Cartografie e cache HOLD separate, P0 non applicato, DTM HOLD.

Fonte del problema: [preflight scope](../2026-12-11-build338-preflight-scope/REPORT.md). Fonte di accesso: [runbook](../../../hosting/gis-deploy-access.md).
