# Build339 — GPS-REC-HUD-A, consolidamento consenso bussola

11/12/2026, ultimo esito browser 19:12:38 UTC (22:12 Amman). HEAD ingresso fc0e7d8456812494073a2e16db1e8e1bc33ebd0d verificata via RDC Windows, workstream GPS-REC-HUD-A, WU N/A. Mandato operatore: proseguire sviluppo, un'unica prova integrata del nuovo delta.

## Identità e composizione

Source runtime c6294bad03619dbd0a669bbea17b5aae48a583ab, branch candidate/gis-rec-consent-339, blob 1fb4fb96af8e3dc706c98a273129e1773e2a22b5, SHA256 305d1e9939aec320413a36f03baefdacff308d0793db15f89adf20a426ba0608, 11.562.742 byte, Build339. Clone sparse nuovo con stato pulito, branch dedicato, diff solo monolite. Commit autore tecnico locale TMAR GIS ChatGPT (config per-command, nessuna modifica globale), push ordinario nativo riuscito, SHA remoto e blob pinned verificati. La Build338 immutabile 233ac011228d39ec6dfe1bf68bc461d5920d8ce8 rimane storica, superseded e non distribuita. Base LIVE attestata 337 invariata.

Delta: [fix consenso già qualificato](../2026-12-11-rec-compass-pause-qualification/REPORT.md) esatto (-31 byte) + marker Build339 e descrizione italiana. [Composizione](COMPOSITION.json) dimostra reverse 339→fix sperimentale→338→337 esatto e forward 337→338 identico. Primo comando builder ometteva argomento file inputs, si è arrestato prima di scrivere; corretto solo invocazione, nessuna prova browser ripetuta. Due script inline compilati, conteggi API/waypoint invariati. Nessuna patch routine a11y inclusa.

## Unica verifica browser sul candidato finale

[QA-RESULTS.json](QA-RESULTS.json), [runner](run-integrated.cjs): Edge Windows headless 158 isolato, 1440×900 e mobile 390×844 emulato, CSP/loopback, sensori sintetici. **15/15 PASS scoped, exit 0**, zero eccezioni, console errors, errori di intercettazione e richieste secondarie osservate. Avvio, apertura/configura/riapri passive, comando bussola esplicito, GIS nonmodale e non-GIS modale/cancel, X mobile standard, Start, Pausa con GPS arrestato e compass già consentita nel REC visibile, minimizzazione e riapertura passive, draft riprendibile. Non collaudo fisico iPhone/GNSS; non nuova esecuzione suite zoom, finalizzazione completa, altri viewport o QA LIVE. Le 34 verifiche REC e quattro suite zoom 338 rimangono storiche sul loro SHA, non sommate ai 15.

[Review GPT-SOSTITUTIVA](REVIEW.md) cumulativa scoped del diff intero, con evidenze invariate riusate e nuovo delta verificato sul blob remoto. Reviewer esterno post-hoc PENDING.

## Gate e decisione

Promuovere esclusivamente la **candidata di sviluppo** 339 su main con commit codice e documentazione separati, preservando 338 storica. **Nessuna promozione LIVE, nessun accesso VPS.** Scelta autonoma: incremento monotono anziché alterare identità 338. Il candidato infrastrutturale continua a richiedere esattamente Build338 come prima release dopo 337; prima di qualunque deploy della 339 è obbligatoria nuova riconciliazione e qualifica dei pin/evidence dell'autorità (RELEASE_AUTHORITY_REPIN_REQUIRED), non loro eliminazione. PRODUCTION_CHANNEL_BLOCKED / INFRA_MIGRATION_NOT_QUALIFIED / DEPLOY HOLD restano aperti. Non distribuire la 338 superseded. Prima cutover 337 invariata, parità/rollback e confronto altri servizi; poi solo release candidata corrente dopo gate. A11y routine resta separata, cartografie/cache/P0/DTM invariati. Nessun PASS operatore, nessuna chiusura H.

Riproduzione: checkout pulito del parent fc0e7d8456812494073a2e16db1e8e1bc33ebd0d, branch candidate/gis-rec-consent-339, costruire inputs JSON con chiavi compass (precedente COMPASS-DELTA.json) e prior (FINAL-DELTA.json 338), eseguire compose.cjs con repo/output/inputs; run-integrated.cjs con repo/output. Output e hash devono coincidere. [Inventario](FILES.json).
