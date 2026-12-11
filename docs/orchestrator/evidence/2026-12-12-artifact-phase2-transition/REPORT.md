# GIS — transizione fase 2 adattata alla fase 1 LIVE

12/12/2026. HEAD ingresso 913ebd23356a961b74c462893a22f8d2684a210a verificata sul Mac. Mandato operatore: proseguire la migrazione senza Actions. Nessuna nuova chiamata VPS, nessuna modifica runtime o release.

## Delta reale
Due componenti di produzione candidati modificati: static_runtime.py conserva la nota legale IGM attraverso la route esatta, con basename interno assets/igm-notice.md non esposto come URL; il drop-in GIS azzera ExecStartPre ed esplicita DynamicUser=no. Manifest a sei risorse, inventario dei 21 file aggiornato con distinzione della qualifica storica dei 19 invariati. Fase 1 statica resta target di rollback, non il checkout legacy. Non sovrapporre drop-in. Adeguati i due test esistenti alle nuove risorse; non rieseguite le loro suite complete.

[Contratto di transizione](../../../hosting/gis-runtime-artifact/production-candidate/PHASE2-TRANSITION.md).

## Unico test integrato
Mac non-root, loopback, 1/1 PASS in 7,366 s, [log](TEST-RESULTS.txt), [receipt](RESULTS.json). Verificati 21 digest manifest, sei file reali da Git baseline337, 12 GET/HEAD, nove path negati e POST 405; sostituzione atomica locale con HTML339 esatto, ripristino337, nota IGM invariata e symlink nota rifiutato. Controllo dichiarativo del nuovo drop-in, non systemd reale. Lettura Git canonica dal Mac senza helper credenziali o HOME/config utente, TLS verificato: PASS scoped sulla HEAD di ingresso. Non dimostra connettività/trust store del futuro issuer sul VPS. Nessuna produzione, firma o installazione simulata come vera.

## Stato e NEXT
PHASE2_TRANSITION_LOCAL_PASS_SCOPED. Rimane PHASE2_SIGNER_DECISION_REQUIRED: proposta di chiave distinta di firma sotto esclusivo controllo operatore, solo chiave pubblica sul VPS, non creare materiale privato senza decisione. Poi qualifica amministrativa, dismissione/rollback delega GIS, configurazione e cutover effettivi su baseline337 con rollback fase1 e gate indipendenti. Nessun permesso o gate produzione superato. Fase1 resta LIVE, 339 candidata, 340 separata. Nessuna GitHub Actions; nessun nuovo intervento su VPS o altri servizi.
