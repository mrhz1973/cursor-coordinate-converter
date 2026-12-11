# Build340 — GPS-REC-A11Y-A, candidata di sviluppo isolata

12/12/2026 ore 00:05:33 Amman (11/12/2026 21:05:33 UTC, fine test). HEAD ingresso 7ba78f392407faa5af4f3cc0134382d055c8a28c, git ls-remote verificata dal Mac. Operatore richiede prosecuzione dello sviluppo e contenimento Actions. Scelta tecnica: branch ROUTINE isolato, senza promuovere runtime su main né aprire un secondo iter di rilascio; la 339 DELICATO e i suoi pin restano congelati. La migrazione VPS resta HOLD e prioritaria per il rilascio.

## Implementazione e identità

- Branch `candidate/gis-rec-a11y-340`, source e3d9d0ff97edd1f163ba61712880ead7d09acc67, blob 9b44aeadaef63967559613ef72900b91fbdb4bfd, SHA256 18fd5da01b97cba0366c5a7c6697b9004c64563e3e3f55ea79a1430da36240c5, 11.564.297 byte. Commit codice nativo via TMAR Desktop Commander Mac, checkout sparse isolato e pulito; push e ls-remote confermati, working tree pulita.
- Base esatta Build339: SHA256 305d1e9939aec320413a36f03baefdacff308d0793db15f89adf20a426ba0608, 11.562.742 byte. Riusato [delta precedente](../2026-12-11-rec-consent-a11y-resumption/a11y/REC-METRICS-A11Y.patch), applicabile senza conflitti.
- 16 metriche REC associate alle etichette esistenti (8 desktop, 6 HUD e 2 dettagli mobile); aria-live off sulle metriche aggiornate frequentemente, incluso fix HUD, mantenendo lo stato polite gpsHudHint. Tre campi numerici associati alla sola etichetta del campo, sei pulsanti incremento/decremento con descrizione del campo. Nessuna nuova traduzione EN/FR; riuso delle etichette localizzate esistenti. Restano i nomi dei pulsanti Increase/Decrease preesistenti.
- 20 modifiche markup e 3 marker build; diff del solo HTML 22 inserzioni/22 cancellazioni, reverse esatto al byte della 339. Due script inline compilati, JS funzionale invariato, nessun nuovo endpoint, dipendenza, CSS di layout, stato persistito o handler. Nessuna modifica a GPS, bussola, zoom, storage, cartografie o OPSEC. 

## Unico test integrato — PASS scoped

[Runner](run-integrated.cjs) · [Risultati](RESULTS.json) · [Patch](REC-METRICS-A11Y.patch). Edge headless sul Mac, profilo temporaneo, loopback e CSP connect-src none, richieste secondarie bloccate, sensori sintetici. Confronto di due scenari baseline IT (desktop e mobile) e nove combinazioni candidate: desktop 1440×900, mobile 390×844, mobile stretto 320×640, ciascuna IT/EN/FR. Baseline: 0/8 statistiche desktop e 0/8 mobile (6+2) con nome AX coincidente con la propria etichetta; campi intervallo/proiezione con nomi contaminati dai pulsanti. Candidata: 8/8 in ogni variante, tutte le etichette e le descrizioni dei tre campi/sei pulsanti coincidono, link e quiet metadata presenti, controllo unicità degli id. Identità build 340 confermata nel browser. Zero chiamate GPS/bussola implicite, eccezioni, errori console/intercettazione e richieste secondarie osservate. Esito PASS, una sola esecuzione.

Test circoscritto all'albero accessibilità e all'apertura/configurazione REC. Non prova screen reader fisico, lettura vocale, Safari/iPhone reale, incremento/decremento e persistenza dei valori, QA integrale del prodotto, ABQA LIVE o PASS operatore. Non attribuire nuovi PASS alle funzionalità non esercitate.

## Gate

BUILD340_ISOLATED_DEV_QA_PASS_SCOPED. Nessuna promozione main o nuova release, nessun deploy; main conserva Build339 come prima release candidata e il VPS rimane ultima Build337 verificata. Nessuna modifica dell'autorità di rilascio. LOCAL_QA_FIRST / NEW_HOSTED_CI_HOLD: nessun workflow in main/branch, nessun run Actions avviato. Due transienti CONFLICT del connettore Mac in operazioni di lettura/trasferimento, recuperati senza rieseguire il test. Evidenze [inventario](FILES.json). Prosecuzione locale possibile senza aggirare il blocco amministrativo; non dichiarare migrazione conclusa.
