# GIS V2 · Passaggio e ripristino sullo stesso indirizzo

12 dicembre 2026 · [Flusso a versione unica](../../../hosting/gis-runtime-artifact/v2/SINGLE.md) · [GPS e mappe](FIELD.md) · [Stato vivo](../../../FRONTIER.md)

## TASK DELTA

- BLOCK GIS-ARTIFACT-RELEASE-A · GIS-V2-NET-CONSENT-A · DELICATO. Ingresso [be62d8f](https://github.com/mrhz1973/cursor-coordinate-converter/commit/be62d8ff157845ad3e2ea2324695a6895405691e) verificato su GitHub e checkout Windows e Mac allineati al controllo iniziale. Nessuna WU attiva.
- Mandato aggiornato. Un solo indirizzo privato e una sola versione in esercizio. Prove su copie temporanee prima del passaggio, correzione o ripristino in caso di errore. Abbandonata la [precedente valutazione di una seconda origine](../2026-12-12-gis-v2-private-name/REPORT.md). Nessuna seconda installazione. Nessuna deroga a OPSEC o ai gate di produzione.
- Accettazione locale. Stessi sei percorsi, 337 → 341 → 337 su /gis nello stesso profilo temporaneo. Rifiuto di un pacchetto alterato, ripristino dei file dopo errore simulato e verifica dei dati prodotti prima e dopo il cambio. STOP su drift, risposta esterna, errore inatteso, perdita dati, lettura privata o autorizzazione mancante.
- CLOSURE limitata alla prova locale, decisione di perimetro e autosync F3. Nessuna integrazione del ramo candidato, modifica del runtime, delle autorità, dei dati personali o del VPS. Nessuna Actions, firma, autorizzazione al deploy o chiusura LIVE.

## Identità

| Oggetto | Commit | SHA-256 HTML |
| --- | --- | --- |
| 337 di fase 1 | 02b5a7b80305057300b66047eaa940a59127281e | 40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960 |
| [341 candidata](../2026-12-12-gis-v2-consent/REVIEW.md) | 834dd3f4a20f3c63f3a6ba1434c7b9b30854f640 | d4c3692e985c2f7248d32e9817048249a7c68979715ae29fbf04b0cfb545118b |

I cinque file secondari coincidono byte per byte. Il driver verifica anche la ref locale origin/candidate/gis-v2-offline-341. [Codice della prova](../../../hosting/gis-runtime-artifact/v2/rehearse341.cjs). Il 12/12 alle 14:16 UTC un HEAD HTTPS verificato dell’indirizzo esistente ha restituito 200, no-store, nosniff, senza Permissions-Policy, Content-Security-Policy, Clear-Site-Data o Set-Cookie in quella risposta. Un HEAD non dimostra il comportamento dei sensori o di un GET, né la disponibilità futura.

## Prova integrata su Windows

[9/9 PASS nel perimetro locale](single-win.json) alle 14:18 UTC. Edge 159.0.4402.55, rete del GIS intercettata, DNS esterno inibito, un profilo temporaneo rimosso a fine prova. Tre documenti HTML da Git nello stesso contesto browser, URL HTTPS virtuale identico, nessun parametro aggiunto. Un primo tentativo si è fermato durante la fase REC in una finestra con dimensioni implicite. Con finestra desktop esplicita 1360 × 900, esito completo. Nessuna modifica al prodotto.

1. Preparazione del pacchetto, verifica dei digest e creazione sotto la 337 di un waypoint, traccia, poligono, area offline e due immagini sintetiche. Lettura delle preferenze di rete, OPSEC e lingua.
2. Backup separato dei sei file. Alterazione in memoria del primo byte di una copia, rifiuto prima della sostituzione, verifica 337 ancora integra.
3. Sostituzione locale del solo HTML. Avvio 341 offline e lettura dei dati. Aggiunti un secondo waypoint e una bozza GPS di due campioni sintetici messa in pausa.
4. Errore finale indotto deliberatamente nel driver dopo le verifiche della 341. Ripristino automatico locale dal backup, sei confronti binari positivi. La 337 riapre entrambi i waypoint, geometrie, impostazioni controllate, area completa e stesse due immagini decodificate con hash invariati. Bozza riletta dal journal con stesso identificativo, stato e istanti campione. Nessun avvio GPS automatico.

I tentativi di rete impliciti della 337 verso font, meteo e cartografia sono riapparsi nel percorso comprendente il ritorno. Le risposte sono state generate localmente. La 341 non può usare queste risposte simulate. Nessun errore o richiesta inattesa registrata nella prova conclusiva. La prova dimostra compatibilità dei campioni verificati. Non misura tutti i formati, la durabilità dopo crash o la copertura di una mappa reale. Il ritorno alla 337 ripristinerebbe anche il suo comportamento di rete noto.

## Limiti e NEXT

Il driver esegue una sostituzione e un recupero in directory temporanee. Non esegue il publisher di produzione, il server reale, il certificato del VPS o un cambio di privilegi. Il [precedente collaudo del publisher](../2026-12-12-artifact-phase2-transition/REPORT.md) sulla 339 ha un perimetro diverso. Restano validi gli esiti circoscritti della [341](../2026-12-12-gis-v2-consent/REPORT.md). WebKit visibile resta incompleto. Il collegamento Mac è caduto dopo la prova TLS del nome, quindi lo stato Mac successivo richiede verifica prima dell’uso.

Riprendere il controllo visivo WebKit su Mac raggiungibile in sessione visibile. Riesaminare solo il delta. Per la produzione restano obbligatori la qualifica amministrativa indipendente, revisione delle identità, passaggio autorizzato, prova del publisher senza privilegi, backup e rollback effettivi e verifiche tecniche e operatore. [R2](../2026-12-12-legacy-retirement-admin-block/REPORT.md) resta in STOP senza retry, aggiramento o incarico all’operatore.
