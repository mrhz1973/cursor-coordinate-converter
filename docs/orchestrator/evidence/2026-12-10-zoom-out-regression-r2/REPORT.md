# Zoom-out R2 — regressioni pan, pinch, resize e gesture

10/12/2026. HEAD pre-pass 18827a63c21fe438af4d9e8248743f859bf7cdad verificata tramite git ls-remote Windows. Runtime LIVE Build337 SHA256 40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960. Candidato diagnostico R2 d19a17dcb74acddfa50cc7c3ecfcc262e8b65914f97bf99acbb2c194edc7257c invariato rispetto al pass precedente. Nessun deploy o modifica runtime canonico, VPS, rete, dati operativi.

## Prove nuove

Edge Windows headless, profili isolati, documento candidato CDP, getter cache fixture sintetiche, richieste esterne bloccate e GPS simulato. Campionamento discreto rettangoli immagini visibili, non frame-by-frame o pixel screenshot.

- Pan con Input.dispatchMouseEvent: delta atteso 90/40 px, osservato 90/40 px, zoom15 invariato, copertura 100%.
- Pinch con Input.dispatchTouchEvent, rapporto finale 0.5: zoom15 ->14, copertura stabilizzata 100%.
- Resize 1574 ->1280 px durante preparazione pending: annullamento, zoom15 invariato, nessun commit tardivo, scena 1280x614 e copertura 100%. Zoom frazionario successivo 15 ->14.5 PASS.
- Gesti wheel successivi durante attesa: nuovo gesto accettato sostituisce il target non ancora canonico (non cumulativo), vecchia scena 100% fino al commit, ultimo target 14.5, nessun commit tardivo.
- Input mouse reale cancella pending, zoom15 invariato dopo 1600 ms.
- Emulazione mobile 390x844: mappa 390x749, copertura campionata 100%, prima misura con scena precedente ancora 1574x654 e manager assente dopo resize; pinch 15 ->14 termina con scena e viewport concordi 390x749, copertura 100%. Non dichiarare aggiornamento geometria immediato alla prima misura.

Entrambi i pass PASS, 6 osservazioni ciascuno, zero eccezioni/intercettazioni errate/GPS. 64 e 65 richieste bloccate dai runner. [Regressioni](ZOOM-R2-REGRESSION-RESULTS.json) e [gesti](ZOOM-R2-GESTURE-RESULTS.json). Primo tentativo runner regressione fermato da conflitto identificatore JS prima del browser; corretto soltanto il runner, non il candidato.

## Review GPT circoscritta

Identita base/candidato verificata. Delta di nove sostituzioni, reversibilita attestata nel pass precedente. Riutilizzo manager esistente, cache-only; nessuna nuova destinazione o chiamata esterna. Fallback usa normale render e guardie esistenti. Nessun nuovo campo persistito, storage, sanitizer o archivio; saveStore resta nello stesso commit camera, ora differito quando la preparazione e possibile. Verificati annullamento esplicito, nuovo gesto, resize, cache miss, pan e pinch. Non equivale a review DELICATO finale di bundle release.

## Limiti e gate

CANDIDATE_R2_REGRESSION_SCOPED_PASS. Non LIVE; copertura non garantita se le immagini mancano realmente. Nuove richieste wheel mentre una preparazione e pendente sostituiscono la precedente; comportamento non cumulativo da considerare nella valutazione ergonomica. Test su Edge emulato, non dispositivo touch fisico. Priorita cartografie HTTPS e cache separata invariate; cartografie installazione admin non attestata, recente verifica browser same-origin 404 per Google/Bing, esito SSH admin ignoto. QA operatore GPS ancora pendente. NEXT: decidere/qualificare bundle release canonico con marker incrementato e review integrale, rispettando gate; non distribuire il candidato diagnostico con marker337.
