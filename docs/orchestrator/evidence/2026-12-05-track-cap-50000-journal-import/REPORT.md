# GPS-TRACK-RECORDING-A — import 50.000 punti e journal esteso

05/12/2026. Approvazione operatore: limite obiettivo 50.000 punti/traccia, import/edit/export, conservazione punti originali. Sottopasso dello stesso blocco DELICATO, non nuovo bundle. Build331 LIVE/CLOSED invariata; nessuna nuova candidata, review runtime o deploy. HEAD di base 29c96998b43ca3993c8e853f654117466510e914; runtime 0ca945090eb3d8b546584473910e3ae44c6c91ac, SHA256 f9e7d3c150769f91cbaf98ad78de8d101d85e63bcb2a32a3fda0a3f404a0e84d.

## File originali (solo aggregati)
GPX 496131 byte e KMZ 130981 byte. Due tracce 166 + 3930 = 4096 punti, quote e timestamp presenti. Coordinate e tempi coincidono GPX/gx:Track; scarto quote KMZ rispetto GPX inferiore a 0,5 m. KMZ contiene 4096 punti ridondanti LineString/gx:Track (due coppie XYZ univoche). Percorso 5 volte la traccia maggiore: 19650 punti a pari campionamento. [Test aggregati](ACTUAL-FILES-RESULTS.json) 7/7, Python ElementTree + codec JS/adapter DOM; non prova native DOMParser su file reali. Browser container bloccato da policy, nessun bypass. Nessun file, nome, coordinata o timestamp operativo trasferito a VPS o repository.

## NO-GO cambio sola costante
[Preparazione](prepare-experiment.cjs): copia esatta Build331, unico cambio 2000→50000, SHA256 esperimento c6fa3033e5b453d10795996bdfa42b52cdb3bc201d6847c1c5cb438e2b3b11d1. [Probe](cap-probe.cjs) e [test](cap-probe.browser.js), Edge isolato loopback/CSP, dati sintetici.
- 4096 punti: import, draft, archive save, export PASS.
- 19650: draft persist 3045819 caratteri, archive save FAIL, draft preservato.
- 50000: import RAM, draft JSON 7770762 caratteri, saveStore false; valore persistito vuoto, archive save false.
- 50001: rifiuto, draft zero.
[Risultati](CAP-PROBE-RESULTS.json). La duplicazione draft/archive e quota localStorage impediscono un aumento sicuro della costante. Audit 38 riferimenti al cap; merge corrente ignora esito saveStore e può mutare waypoint prima del cap; timestamp GPX non preservati dal parser legacy. Non rilasciare cap-only.

## Implementazione isolata
[gps-journal.js](gps-journal.js) estende il journal R3 esistente, stesso DB e stores, nuovo record kind spatial-track con schema portabile 1, sample importedPoint e metadata segmento. [Codec](spatial-track-codec.js) incorporato nel modulo testato. GPX/KML e KML estratto da KMZ, segmenti separati, coordinate numeriche, quote e stringhe timestamp originali, null per assenze, style. Dedup LineString/gx:Track solo coppia esatta univoca in entrambe le direzioni, conservando alias/metadati rappresentazione; ambiguità conservata. Geometrie non gestite segnalate; dispatcher integrato deve rifiutare/gestire esplicitamente file misti, mai omettere. Non garantisce ogni extension XML. KMZ unzip del runtime non integrato.
- Cap import 50.000 per traccia, 50.001 rifiuto integrale. Limiti sperimentali aggiuntivi decisi per protezione risorse: batch 250.000 punti, XML 64 Mi caratteri, max 10.000 documenti; da qualificare UI e risorse. Nessuna modifica cap legacy 2.000/50, registratore 250.000 sperimentale.
- Import atomico, nessun overwrite/eviction, replace con revision guard, delete con conferma ID, snapshot validato, visibilità indipendente dai pannelli. JSON portabile conserva schema, GPX punti/quote/tempi/segmenti (non alias/altitudeMode), GeoJSON 2D con dati in proprietà. Modifica API 50k non equivale a editor UI.
- R1 INCOMPLETE per refuso return {tests,...}; [ricevuta R1](R1-RESULTS.json) con stack locale omesso e hash originale. R2 solo fix test, stesso sorgente journal. [Risultati R2](R2-RESULTS.json) 36/36 PASS: 22 regressioni GPS + 14 nuovi casi, zero eccezioni/richieste inattese rilevate. Due tracce 50k ciascuna, due piccole 3930+166, 104096 punti al reload, checksum documento e visibilità verificati, archivio GPS precedente conservato. Nessun sensore fisico o dato personale. Test isolati, non QA UI/mappa/rilascio. [Test](gps-journal.browser-tests.js) · [Runner](run-qa.cjs).

SHA256 sorgenti effettivamente testati e verificati sul computer Windows prima della pubblicazione:
- gps-journal.js: 71d0550f647cd6e5b60dc43ccf21fae4826d3a74cd8f3446be37d54d4b5a4c13
- spatial-track-codec.js: caf8b915bc326ac0296ec9c743f53a9f8069c6586c0399b7ebe320e78d178cda
- gps-journal.browser-tests.js: d220e089cafa28572cabfd68d0bc57182e3e38774c41ef454059acf0734f0bb6
- run-qa.cjs: e9b3bc5e66b549adab230c8a16037a015c2dffa9e93073cc003f286e5044044d
- prepare-experiment.cjs: 77d80eed6b098d04a42a9f8871dfd9fe66c025cedb82cc6bb38b4e52ef43e92d
- cap-probe.browser.js: 25adfc86f08bf87e05231c03ab082d20d7fff8c00bba1a045a094a19e5d27413
- cap-probe.cjs: 2e9737b97989bc1bc5b5548a426372fade795c6a3062f97bff0a719d79c9f7a4

## NEXT
ARCHIVE_EXTENDED_IMPORT_QA_PASS_ISOLATED. Integrare journal condiviso/dispatcher GPX/KML/KMZ, lista e overlay indipendenti da modale, editor/persistenza, export e semplificazione solo grafica nel monolite con REC. Qualificare reset/backup/restore generale, file misti, schema/migrazione/rollback, concorrenza, camera, regressioni Tracce/poligoni, review DELICATO e ABQA runtime prima del deploy. Cap LIVE resta 2.000; cap-only NO-GO. Non alterare state.mapWaypoints[], OPSEC, rete, WMM HOLD, barometro non qualificato; HTTPS cartografie e prestazioni differiti; P0 e DTM invariati.
