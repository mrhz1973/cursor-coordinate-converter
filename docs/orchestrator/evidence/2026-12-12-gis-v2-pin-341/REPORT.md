# GIS V2 · Prima pubblicazione 341 dopo la migrazione della 337

12 dicembre 2026 · GIS-ARTIFACT-RELEASE-A · DELICATO · RELEASE_AUTHORITY_REPIN_341_PASS_SCOPED

[FRONTIER](../../../FRONTIER.md) · [Flusso unico](../../../hosting/gis-runtime-artifact/v2/SINGLE.md) · [Review del delta](REVIEW.md) · [Risultati Mac](QA-MAC.json) · [Pacchetto già qualificato](../2026-12-12-gis-v2-main-341/REPORT.md)

## TASK DELTA

L’operatore ha autorizzato l’aggiornamento e la prova del solo criterio di prima pubblicazione. All’ingresso GitHub origin/main, Mac e Windows su 9df962eb306f12c32024e916873858543b47e2a9, branch main puliti. La Build337 statica resta l’ultima LIVE attestata. La 341 è già integrata su main con [merge 1944cb2](https://github.com/mrhz1973/cursor-coordinate-converter/commit/1944cb28520ed9621d4c1b1fba468d2259cdd626). Nessun cambiamento al monolite, ad altri servizi, alle chiavi dell’operatore, al server, alle unità o ai permessi. Nessuna GitHub Actions o nuova origine.

| Vincolo | Riferimento |
| --- | --- |
| Base obbligatoria per il primo aggiornamento | 337 migrata, snapshot 02b5a7b80305057300b66047eaa940a59127281e |
| Candidata unica | 341 · GIS-V2-NET-CONSENT-A · [sorgente](https://github.com/mrhz1973/cursor-coordinate-converter/commit/834dd3f4a20f3c63f3a6ba1434c7b9b30854f640) |
| Oggetto Git | af89071bb5dcd35b7c2016a49b9f118c73432c16 |
| SHA-256 e dimensione | d4c3692e985c2f7248d32e9817048249a7c68979715ae29fbf04b0cfb545118b · 11.563.702 byte |
| Commit delle prove da includere nella decisione | [bcd4df0d09ccbd4011506d0181fc71c1db57224c](https://github.com/mrhz1973/cursor-coordinate-converter/commit/bcd4df0d09ccbd4011506d0181fc71c1db57224c) |
| Percorsi obbligatori con SHA-256 | 15 per la 341 e i sei già richiesti per la 339. Le prove storiche 338 restano verificate a parte. |
| Inventario del servizio candidato | [16 moduli e sei unità](../../../hosting/gis-runtime-artifact/production-candidate/SHA256.json). Variazioni locali rispetto alla base Linux documentate nel file. |

[Il controllo](../../../hosting/gis-runtime-artifact/release_authority.py) richiede identità complete. Il [verificatore 341](../../../hosting/gis-runtime-artifact/verify_build341_evidence.py) lega genitori, modifiche del solo HTML, merge, main corrente, hash e dimensione. Inverte sui byte Git le 18 modifiche della 341 e riusa [la verifica storica della 339](../../../hosting/gis-runtime-artifact/verify_build339_evidence.py) fino alla 337. I risultati Edge, WebKit, TLS e del publisher già registrati vengono riletti. Il rifiuto della 341 nella precedente prova del publisher appartiene alla vecchia regola. Nessuna alterazione delle ricevute originali.

## Prove eseguite sul Mac

Apple Silicon, Python 3.13.0, utente ordinario, copia privata esterna al checkout. Confrontati i dieci file modificati di codice, test e inventari via SHA-256 tra i due computer prima dell’esecuzione. Dati Git nel checkout canonico pulito. La [ricevuta](QA-MAC.json) riporta le impronte dei file provati e i risultati. Quattro casi eseguiti, quattro superati.

1. [Prima pubblicazione](../../../hosting/gis-runtime-artifact/test_build341_first_release.py). Rifiutati fiducia non valida e ricevuta di migrazione assente, riferimento obsoleto, decisione scaduta, consenso mancante, 338/339/340 come destinazioni o basi, identità inesatte anche a parità di contenuto, HTML alterato, riferimento delle prove errato e 42 varianti con una delle 21 impronte mancante o alterata. Rifiutata anche l’alterazione della ricevuta in memoria. Caso positivo con firma e migrazione simulate e risposta del servizio sintetica. Nessun record emesso. Prova circoscritta alla regola e alla catena delle evidenze.
2. [Elenco dei moduli](../../../hosting/gis-runtime-artifact/test_production_candidate.py). Solo il caso modificato del manifest. Sedici moduli senza duplicati, esclusi test e strumenti di simulazione.
3. [Passaggio locale](../../../hosting/gis-runtime-artifact/test_phase2_transition.py). La variabile REPO del test punta al checkout canonico. Verificati 22 hash, sei percorsi con 12 richieste GET e HEAD, nove percorsi negati, POST rifiutato, scambio atomico 337 → 341 → 337 e nota IGM invariata. Collegamento simbolico respinto. Solo HTTP di loopback. Il [precedente collaudo HTTPS](../2026-12-12-gis-v2-main-341/publisher-mac.json) rimane distinto.
4. [Aggiornamento successivo sintetico](../../../hosting/gis-runtime-artifact/test_release_authority.py). Verificati firma di prova con chiave effimera, aggiornamento della copia Git, scadenza, rifiuto della configurazione diversa, cambio di HEAD, pubblicazione temporanea e revoca. Solo Git su file, dati inventati, directory personale e temporanea isolate, chiave rimossa. Nessuna firma della 341 o chiave reale usata. L’avvio diretto del modulo non ha eseguito test. Una chiamata al connettore è scaduta prima dell’avvio, verificato sul Mac. Il caso è stato eseguito una volta con unittest.

Per riprodurre la verifica del criterio quando cambiano gli oggetti, usare un checkout canonico pulito e sincronizzato, prima di eventuali record reali. Impostare TMAR_FIXTURE_SOURCE alla radice del checkout e TMAR_FIXTURE_MAIN alla HEAD completa appena verificata su GitHub. Dalla directory docs/hosting/gis-runtime-artifact eseguire `python3 -E -s -S -B test_build341_first_release.py`. Gli script del laboratorio a doppia origine, il vecchio layout e il test vincolato all’ingresso della 339 restano documentazione eseguibile solo nel rispettivo contesto storico.

## Limiti e ripresa

Nessun permesso di installazione o pubblicazione. Il [limite del ritorno alla 337](../2026-12-12-gis-v2-single/FALLBACK.md) resta aperto e incluso nelle prove richieste. La [pagina nascosta sospende il GPS](../2026-12-12-gis-v2-single/FIELD.md). I test sintetici non attestano dispositivi fisici, continuità in background o conservazione dei dati reali.

WAIT per [blocco amministrativo](../2026-12-12-legacy-retirement-admin-block/REPORT.md). LEGACY_RETIREMENT_EXECUTION_POLICY_BLOCKED. R2 resta ferma, senza tentativi, percorsi alternativi o delega all’operatore. La [fase 2](../../../hosting/gis-runtime-artifact/production-candidate/PHASE2-TRANSITION.md) richiede ancora un cambiamento effettivo del vincolo, revisione del servizio completo, qualifica dell’installazione sul VPS con la 337, isolamento, parità HTTPS, backup e rollback reali. Solo dopo i gate applicabili si potrà valutare una decisione firmata indipendente sulla 341 e la QA successiva. Nessuna chiusura del progetto.
