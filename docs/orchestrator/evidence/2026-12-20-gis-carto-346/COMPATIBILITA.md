# CARTO Voyager desktop · compatibilità con la 345

20 dicembre 2026. La [prova WebKit](https://github.com/mrhz1973/cursor-coordinate-converter/blob/093cf10752cc738aa81c29a0350f2609734c4b30/docs/hosting/gis-runtime-artifact/v2/CartoReleaseCheck.swift) usa dati sintetici, una stessa origine temporanea e nessuna connessione a CARTO. La [prova storica](../../inbox/2026-12-20_0351_gis-r2-mandato.md) con la variante per la 345 ha conservato una traccia e un waypoint attraverso l'aggiornamento, il ritorno e il nuovo aggiornamento. La chiave fittizia è rimasta separata dall'esportazione. Esito riusato CARTO_WEB_QUALIFICATION_PASS 345 346 345 346.

## Confronti ripetuti su Git

| Build | Commit del programma | Byte | SHA-256 |
| --- | --- | --- | --- |
| 345 | 1ed89672d82b1e6c1fa552da537775c89cc4349f | 11 576 980 | 96170c2bb917d9d2eec1028618760a971fe2fcbeb6a6193c3c5272b71783d6ee |
| 346 | 1ff5465fcbea80647a17ccb2374a24a9e6f45ea9 | 11 581 237 | ea31cb68d3ef6a0b9d40027ef0af78a94df651f902c73fd143b3150765738d77 |

Il ramo codex/web-carto-voyager alla revisione 093cf10752cc738aa81c29a0350f2609734c4b30 conserva esattamente il blob 1c6b8d4957f3efa40e80b989158d4cc25c9f47b9 della 346. Il confronto con main a fe5187c39bc1575a756ec77b57487c2e613fea10 ha rilevato modifiche da entrambi i lati soltanto in docs/orchestrator/latest.md. Conservare entrambe le note quando sarà il momento di integrare.

Restano da verificare la 345 effettivamente online, l'integrazione successiva, la nuova decisione indipendente per la 346 e la risposta delle immagini Voyager nel profilo del titolare. Nessuna chiave reale in questa prova. Questa compatibilità locale non è un'autorizzazione di rilascio.
