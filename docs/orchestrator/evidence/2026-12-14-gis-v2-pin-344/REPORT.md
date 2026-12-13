# Regola di prima pubblicazione · 337 → 344

14 dicembre 2026, Amman · GIS-GPS-ROLLBACK-A · DELICATO · PASS_SCOPED · [Revisione](REVIEW.md) · [Esiti Mac](QA-MAC.json)

## TASK DELTA

L’operatore autorizza la sostituzione della 343 con la 344 verificata quale unico prossimo aggiornamento e l’adeguamento dei controlli. [File e prove](../2026-12-14-gis-gps-rollback-344/REPORT.md) · [Integrazione, recupero e trasferimento](../2026-12-14-gis-v2-main-344/REPORT.md). Nessun intervento su server, servizi, credenziali o configurazioni esistenti. L’installazione e il rilascio rimangono esclusi. R2 STOP. Nessuna GitHub Actions.

## Identità e vincoli

- [Build344](https://github.com/mrhz1973/cursor-coordinate-converter/commit/ba8d6ae2d8647e31d8f8a391e054ba630921cce1) · GIS-GPS-ROLLBACK-A · blob a61e0d019d15b1db91a0f50e4e5981937e691a8d · 11576573 byte · SHA-256 83322445e21d1862f2363458da85683c080705cc7bd5890d8026fa1b8144ab5a. [Integrazione](https://github.com/mrhz1973/cursor-coordinate-converter/commit/ced45ee71b58bb18e53f60d1453e392821214bab) del solo HTML.
- Una decisione per il primo passaggio deve vincolare [il commit delle prove](https://github.com/mrhz1973/cursor-coordinate-converter/commit/9955ce8b30618d13b24e8b33992219cb54cc0e40) e tutte le 58 impronte, 43 ereditate e 15 nuove. [Verificatore](../../../hosting/gis-runtime-artifact/verify_build344_evidence.py) e [regola](../../../hosting/gis-runtime-artifact/release_authority.py). Il controllo storico della 343 conserva la provenienza e le verifiche. La 340 di sviluppo è esclusa dalla linea di integrazione.
- [Procedura](../../../hosting/gis-runtime-artifact/production-candidate/PROCEDURE.md) e [passaggio a un solo indirizzo](../../../hosting/gis-runtime-artifact/v2/SINGLE.md). 19 moduli, sei unità, sei risorse pubbliche inclusa la nota IGM. La 337 statica resta in esercizio. Migrazione della sola 337 e passaggio alla 344 sono operazioni distinte.
- La verifica della 344 esige che le prove di riapertura conservino il rilievo di rete della 337. Un cambiamento del risultato richiederà prove esplicite e aggiornamento dei vincoli. L’osservazione locale non assegna alcun permesso.

## QA locale su Mac

Checkout pulito all’identità delle prove, profilo ordinario, moduli modificati verificati in una directory temporanea, eliminata al termine. Otto controlli superati in 14,363 s e 15 configurazioni incompatibili rifiutate a parte.

1. Prima decisione simulata di 9 149 byte, confronto dei documenti con Git e ricostruzione esatta 344 → 343 → 342 → 341 → 339 → 338 → 337. Rifiutati 338–343 sia come obiettivi sia come basi alternative, 116 prove mancanti o modificate, 15 nuove ricevute alterate e otto variazioni dei risultati di ripristino. Rifiuti anche per identità del file, origine non allineata, scadenza, autorità non valida e migrazione assente. La risposta positiva usa firma e migrazione simulate in memoria.
2. Transizione locale con 25 impronte, 12 richieste GET e HEAD, nove percorsi privati respinti, POST respinto, scambio e ripristino, conservazione della nota. Cinque verifiche di inventario. Prova indipendente del percorso successivo con firma temporanea locale, sincronizzazione e revoca. Nessun uso delle chiavi dell’operatore.
3. Il laboratorio riproducibile usa `TMAR_FIXTURE_SOURCE` e `TMAR_FIXTURE_MAIN` del checkout pulito. Dalla directory del pacchetto, esclusivamente quando cambia un input, su Mac non privilegiato.

```sh
python3 -E -s -S -B v2/check_layout.py
python3 -E -s -S -B -m unittest -v test_build344_first_release test_phase2_transition test_production_candidate.ManifestTests test_release_authority
```

## Limiti e decisione

La 344 riapre la mappa sul punto salvato localmente dopo una richiesta esplicita. Su un profilo riaperto con la 337 il primo salvataggio riuscito elimina il punto. Nessuna cancellazione remota sui dispositivi chiusi. Il ripristino resta in HOLD per le connessioni automatiche della 337 e le verifiche sui dispositivi. La registrazione web si sospende quando la pagina è nascosta. Restano da gestire le vecchie schede e da completare revisione, qualifica amministrativa, migrazione, pubblicazione ordinaria, backup e ripristino effettivi, firma indipendente e QA con l’operatore. Nessun esito di produzione.
