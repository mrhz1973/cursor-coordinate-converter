# TMAR GIS V2 sul VPS IONOS · Audit dei 12 criteri

17 dicembre 2026, Amman. Mandato del 12 dicembre, con la successiva [decisione per un solo indirizzo privato e un laboratorio isolato](../../../hosting/gis-runtime-artifact/v2/SINGLE.md). La qualifica del VPS rimane aperta. Revisione osservata e verificata su GitHub, Windows e Mac `522557c48d057e0cede38ef35244ca22e66052d9`.

| Criterio | Esito | Evidenza e passaggio ancora necessario |
| --- | --- | --- |
| 1. GIS V2 installato e qualificato sul VPS esistente | Aperto | La fase 1 statica 337 è operativa. La [transizione alla fase 2](../../../hosting/gis-runtime-artifact/production-candidate/PHASE2-TRANSITION.md) è in attesa di un canale amministrativo ammissibile e della ricevuta di migrazione effettiva. |
| 2. Build337 originale preservata durante la transizione | Verificato fino al punto attuale | [HTML 337 identico via HTTPS](../2026-12-17-gis-v2-live-check/REPORT.md). Confermare la preservazione anche durante la transizione reale, che è ancora da eseguire. |
| 3. Candidata LIVE qualificata e disponibile secondo i gate | Parziale | [345 integrata e vincolata](../2026-12-14-gis-v2-pin-345/REPORT.md), con identità e prove controllate sulla revisione corrente. Restano migrazione, QA sul gateway reale, revisione esterna e decisione firmata di pubblicazione. |
| 4. Ambiente di collaudo isolato secondo la decisione successiva | Verificato nel perimetro concordato | [Nginx su loopback e profilo Edge temporaneo](../2026-12-17-gis-v2-assets-tls/REPORT.md), con gli stessi byte della candidata. La decisione operatore ritira il secondo sito permanente sul VPS. |
| 5. Connessioni HTTPS verificate | Parziale | TLS e HTML 337 verificati all’indirizzo privato. Le [cinque risorse restano 404](../2026-12-17-gis-v2-live-assets/REPORT.md) sulla stessa origine. Manca una prova HTTPS della 345 su VPS. |
| 6. Pubblicazioni ordinarie ripetibili senza privilegi amministrativi | Aperto | [Publisher e rifiuti verificati in laboratorio](../2026-12-14-gis-v2-main-345/REPORT.md). Restano installazione del canale definitivo, credenziali di rilascio già previste e prova ripetibile in esercizio. |
| 7. Backup e rollback verificati nell’ambiente effettivo | Parziale | [Rientro locale con 337E](../2026-12-14-gis-v2-main-345/REPORT.md) e [ripristino locale della configurazione del gateway](../2026-12-17-gis-v2-assets-tls/REPORT.md). Restano copia privata a metadati verificati e ripristino effettivo sul VPS. Il ripristino del gateway e quello della pagina sono due operazioni distinte. |
| 8. Dati utente preservati | Parziale | [Round trip locale](../2026-12-14-gis-compact-recovery-345/REPORT.md) con dati sintetici e regola approvata per dimenticare il solo punto di riapertura dopo recupero. Resta il riscontro prima e dopo sullo stesso profilo autorizzato, con schede vecchie chiuse in sicurezza. |
| 9. QA tecnica e browser prevista completata | Parziale | QA locale vincolata e [Edge sulla 345 via Nginx HTTPS di laboratorio](../2026-12-17-gis-v2-assets-tls/REPORT.md#browser-edge). Restano ambiente reale, browser sui dispositivi previsti e verifica integrata a valle dell’autorizzazione. |
| 10. Verifiche operatore obbligatorie acquisite | Aperto | Il [rapporto della prima pubblicazione](../2026-12-14-gis-v2-pin-345/REPORT.md#verifica-ancora-necessaria) documenta i punti operatore. Manca l’attestazione sul passaggio reale. Le prove dell’app iOS sono rinviate e non valgono come QA web della 345. |
| 11. GitHub sincronizzato e working tree pulito | Verificato su questa revisione | Stesso identificatore di main su GitHub, Windows e Mac, senza modifiche locali. Nessun file di GitHub Actions nel tree osservato. |
| 12. Sviluppo ordinario delle build sul VPS pronto | Aperto | Lavoro applicativo locale già possibile. La prontezza del processo VPS dipende dalle prove operative dei criteri 1, 3, 5–10. |

## Controllo aggiornato dei file di prova

Sul Mac, `verify_build345_evidence.verify(".", "522557c48d057e0cede38ef35244ca22e66052d9")` ha terminato con exit 0. Identità Git di 337, 345 e 337E confermate. Il verificatore controlla i 28 file specifici della 345 e richiama la verifica delle prove precedenti nella catena delle 86 richieste. Restituisce inversione cumulativa esatta, rollback locale verificato, round trip dei dati valido nel suo perimetro, QA fisica falsa, revisione esterna pendente e `release_authorized=false`. È una verifica delle evidenze registrate, senza rieseguire le prove operatori.

## Passaggio in attesa

Per il solo gateway, [preflight e riscontro HTTPS](../2026-12-17-gis-v2-gateway-baseline/REPORT.md) sono pronti e verificati in sola lettura. L’attivazione delle cinque regole attende l’autorizzazione circoscritta già richiesta. Il passaggio della 345 richiede i gate separati della fase 2. [R2 resta in STOP](../2026-12-12-legacy-retirement-admin-block/REPORT.md). Nessuna mutazione sul VPS o GitHub Action durante l’audit.
