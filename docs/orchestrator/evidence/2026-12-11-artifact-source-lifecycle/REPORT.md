# GIS-ARTIFACT-RELEASE-A — candidato lifecycle sorgente e decisioni cutover

11/12/2026, ultimo risultato 16:14:20 UTC (19:14 Amman). HEAD di ingresso b718e6c527b9b3e00ad49c3e1c37555a72ebad68, verificata via RDC Windows con git ls-remote. Ripresa su richiesta operatore; una sola prova integrata del delta, nessuna ripetizione delle suite precedenti, nessun accesso VPS.

## Delta

Candidato source_lifecycle.py: cache Git no-checkout, owner emittente non-root distinto, ref di ingresso, verifica HEAD remota, rifiuto divergenze e aggiornamento atomico dei ref main/origin/main; separazione del codice root-controlled dal contenuto Git. Nessuna modifica ai componenti già qualificati, manifest di produzione o runtime. Scelta autonoma: riusare UID/lock dell'emittente come owner della futura cache, non aggiungere un ruolo o privilegi al proponente. Richiede integrazione esplicita (il candidato precedente attende source root-owned).

[Decisioni cutover proposte](../../../hosting/gis-runtime-artifact/production-candidate/CUTOVER-DECISIONS.md) documenta soluzione condizionata per ritiro della sola delega legacy dedicata e policy generica con permit indipendente o decisione firmata. Nessuna credenziale o trust anchor nuova creata, nessuna autorizzazione attribuita. Il percorso di consegna delle decisioni non risulta qualificato.

## Unica verifica nuova

[Run 48822631027](https://github.com/mrhz1973/cursor-coordinate-converter/actions/runs/48822631027), job 150115331246, branch qualification/gis-source-lifecycle-20261211, snapshot e3b847fcc2ba1042063e17dbe3406786a2502af6. GitHub-hosted Ubuntu, processo non-root, **1/1 PASS**. Una fixture Git reale su repository sintetici verifica source corrente, fast-forward documentale con runtime invariato, nuovo runtime, rifiuto rewrite e ref accettati conservati. Solo fixture: trasporto Git locale esplicitamente sostituito; wrapper sync() di produzione, HTTPS reale, ownership, lock effettivo, unit, integrazione issuer/publisher non provati. Nessuna prova VPS o installazione. 

SHA256:
- source_lifecycle.py: 325fc9e255d67b0d0458d8de445cce565cfbf7b7cc463ea6e43e6495c97e5676
- test_source_lifecycle.py: 5bfa2b056f5a1f26493f30a59449894538b8952afa6c0059cd2dc9e001638a3f

## Stato

SOURCE_REF_LIFECYCLE_FIXTURE_PASS_SCOPED / TRUSTED_SOURCE_LIFECYCLE_REQUIRED / LEGACY_CHANNEL_TRANSITION_REQUIRED / PRODUCTION_CHANNEL_BLOCKED / INFRA_MIGRATION_NOT_QUALIFIED / DEPLOY HOLD. Restano integrazione della cache e policy generica, trust indipendente e transizione legacy effettiva, review intero bundle e qualifica amministrativa. Nessun nuovo test locale di routine. Il prossimo intervento di produzione richiede canale consentito, senza usare operatore, account ordinario o altro connettore come bypass. Build337 ultima LIVE attestata; 338 invariata. Migrazione NON eseguita. Cartografie/cache/P0/DTM e altri servizi intatti.
