# GIS V2 · 341 su main e qualifica locale del pacchetto

12 dicembre 2026 · [Procedura a indirizzo unico](../../../hosting/gis-runtime-artifact/v2/SINGLE.md) · [Evidenza originale](publisher-mac.json) · [FRONTIER](../../../FRONTIER.md)

## TASK DELTA

GIS-V2-NET-CONSENT-A · GIS-ARTIFACT-RELEASE-A · DELICATO. L’operatore ha risposto «ok prossimo step?» alla richiesta mirata di integrazione della 341 in main e qualifica locale. Interpretato come assenso a quel solo passaggio. Nessuna estensione a firme, criteri di rilascio o modifiche al VPS. La 337 resta LIVE. Una sola versione accessibile.

Ingresso [7f37db2](https://github.com/mrhz1973/cursor-coordinate-converter/commit/7f37db2b80ec24defbfa9c471ae4fea35d3800e9). Nessuna WU attiva. Accettazione limitata ai byte già valutati, un solo HTML, cinque file di compatibilità invariati, nessuna Actions. Verificare il preparatore canonico e il publisher in un’unica sede locale non privilegiata, con verifica HTTP e HTTPS, fallimento TLS controllato, backup e ritorno automatico, poi passaggio con catena valida. STOP su deriva Git, pacchetto diverso, approvazione reale, scrittura esterna o recupero incompleto. CLOSURE solo tecnica e F3.

## Integrazione e controllo del delta

- [Merge 1944cb2](https://github.com/mrhz1973/cursor-coordinate-converter/commit/1944cb28520ed9621d4c1b1fba468d2259cdd626) con primo genitore 7f37db2b80ec24defbfa9c471ae4fea35d3800e9 e secondo genitore [834dd3f4a20f3c63f3a6ba1434c7b9b30854f640](https://github.com/mrhz1973/cursor-coordinate-converter/commit/834dd3f4a20f3c63f3a6ba1434c7b9b30854f640). Origine comune 1bb37c5520874126e9f01e4ea7b1231e7c9fe845. Sul ramo una sola modifica al monolite. Confronto rispetto al primo genitore, un file, 41 righe aggiunte e 24 rimosse. Nessuna riscrittura o promozione della 340.
- Blob af89071bb5dcd35b7c2016a49b9f118c73432c16, 11563702 byte, SHA-256 d4c3692e985c2f7248d32e9817048249a7c68979715ae29fbf04b0cfb545118b. Git e file Windows coincidono. Sul Mac il checkout sparse omette il file di lavoro. Il primo controllo del percorso ha segnalato l’assenza. Verificati quindi il tipo 100644, l’oggetto Git e il contenuto estratto dal preparatore. Nessuna modifica al checkout per forzare la presenza del monolite.
- [Review della 341](../2026-12-12-gis-v2-consent/REVIEW.md), [consenso e rete](../2026-12-12-gis-v2-consent/REPORT.md), [WebKit visibile](../2026-12-12-gis-v2-single/WEBKIT.md) e [dati sintetici al ritorno](../2026-12-12-gis-v2-single/REPORT.md) restano riferiti agli stessi byte. Nessuna ripetizione delle suite invariate. Nessuna nuova chiave i18n oltre al delta originario della candidata.

## Transazioni Mac · PASS circoscritto

Il [controllo](../../../hosting/gis-runtime-artifact/v2/qualify_main341.py) è stato eseguito il 12 dicembre fra le 15:55:11 e le 15:55:31 UTC su Mac arm64 da utente ordinario, sorgente nella directory temporanea privata verificato con SHA-256 fea948fc5853be429613a99483348f1fa56cf2cb69d1ee159678605f135198a6. [Ricevuta](publisher-mac.json) trasferita e verificata con SHA-256 2ba222e5eac07b11f43f7be8fd2d7b95982044ea80b4db9418b20d8a9d1413ae. Per eventuali delta si esegue dalla cartella v2 con `python3 -E -s -S -B qualify_main341.py` e main pulito e allineato.

[prepare_artifact.py](../../../hosting/gis-runtime-artifact/prepare_artifact.py) legge il blob originale e genera solo il monolite e candidate.json in directory 0700. Scope CANDIDATE_PREPARATION_ONLY e release_authorized=false. I cinque file fissi sono confrontati su 337, sorgente 341 e main. L’identità del pacchetto è riletta dal publisher con [GitAuthority](../../../hosting/gis-runtime-artifact/git_authority.py) contro GitHub. Una singola directory temporanea con HTTP e HTTPS su loopback. Fiducia TLS effimera nel processo, nessuna chiave operativa.

| Sequenza | Osservazione HTTP / HTTPS | Risultato locale |
| --- | --- | --- |
| 337 → 341 con client privo della CA → 337 | 200/200 → 200/0 → 200/200 | ROLLED_BACK_VERIFIED. Zero indica mancata risposta HTTP su TLS. Lo stesso endpoint della 341 ha dato 200 con il client fidato di controllo. |
| 337 → 341 con fiducia valida | 200/200 → 200/200 | TECHNICAL_RELEASE_VERIFIED. Sono stati riutilizzati lo stesso pacchetto, il sito locale e il backup già verificato. |

In entrambi i casi il [publisher](../../../hosting/gis-runtime-artifact/artifact_publisher.py) ha verificato lo stato previsto. Inventario pubblico e byte dei sei file confermati dal lettore. Backup privato dell’HTML 337 corrispondente byte per byte, 0600, proprietario atteso, file regolare con un solo link. Registro di transazione chiuso. I cinque asset restano fissi. La directory del sito temporaneo e il pacchetto di prova sono stati rimossi. I dati personali non partecipano al test.

## Confine di autorizzazione

La [regola di prima pubblicazione](../../../hosting/gis-runtime-artifact/verify_build339_evidence.py) ha rifiutato l’identità 341 nella verifica mirata perché all’ingresso era fissata sulla 339. Il risultato positivo del publisher impiega il [lettore di approvazione sintetico](../../../hosting/gis-runtime-artifact/fixture_approval.py) esclusivamente sul sito temporaneo, con un solo utente. Nessuna firma, credenziale, approvazione o ricevuta di migrazione reale. I pin di produzione non sono stati cambiati nel passaggio su main.

Il pacchetto di prova descrive la HEAD del merge. Ogni avanzamento di main richiede un manifest aggiornato anche se l’HTML è identico. Non riutilizzare ricevute storiche come permessi. Servono la decisione separata sull’identità di prima release, review e qualifica completa, risoluzione autorizzata dei gate amministrativi, installazione, prova di rollback effettiva, QA dispositivi e operatore. Il [problema di rete durante il recupero della 337](../2026-12-12-gis-v2-single/FALLBACK.md) resta aperto. [R2](../2026-12-12-legacy-retirement-admin-block/REPORT.md) resta in STOP senza nuovi tentativi, canali alternativi o incarichi all’operatore.
