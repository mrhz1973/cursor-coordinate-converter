# 341 · WebKit in sessione visibile su Mac

12 dicembre 2026 · [Ricevuta originale](webkit-visible.json) · [Precedente prova nascosta](../2026-12-12-gis-v2-consent/webkit-mac.json) · [Un solo indirizzo](../../../hosting/gis-runtime-artifact/v2/SINGLE.md)

## TASK DELTA

GIS-V2-NET-CONSENT-A · DIAGNOSTIC. Riprendere il solo controllo di visualizzazione precedentemente incompleto. Verificare i byte 341 già qualificati, visibilità del documento, rimozione del velo di avvio e disponibilità di REC a entrambe le larghezze. Stop a deriva dei riferimenti, errori, violazioni della politica, sensori attivati o dati non recuperati. CLOSURE limitata alla prova WebKit e memoria F3.

Al rientro dell’operatore sul Mac, GitHub e Windows su [8d66d1d](https://github.com/mrhz1973/cursor-coordinate-converter/commit/8d66d1d0d5b24e48113c5d82fc60fbb72bb62a7e). Checkout Mac sparse main pulito, avanzato con fast-forward da be62d8ff157845ad3e2ea2324695a6895405691e alla medesima HEAD. Monolite di main, ramo candidato, runner di prova e lettore invariati. Nessuna modifica o azione richiesta sulla rete dell’operatore.

Pacchetto privato esistente con permessi 0700, lettura con [read341](../../../hosting/gis-runtime-artifact/v2/test341_lab.py) sui sei file. Commit 834dd3f4a20f3c63f3a6ba1434c7b9b30854f640, blob af89071bb5dcd35b7c2016a49b9f118c73432c16, SHA-256 HTML d4c3692e985c2f7248d32e9817048249a7c68979715ae29fbf04b0cfb545118b. [Launcher locale](../../../hosting/gis-runtime-artifact/v2/webkit341.py) e [driver Swift](../../../hosting/gis-runtime-artifact/v2/webkit341.swift) su Mac arm64, macOS 27.2.1, Python 3.13.0 e Swift 6.4.2. Avvio alle 15:41:33 UTC, conclusione alle 15:41:44 UTC. SHA-256 della ricevuta verificato dopo il trasferimento, 5e1ed414db082f686bb4fc6807b92489c013221dac730fbdbcf1f4658bed9d13.

## PASS circoscritto · 2/2

| Apertura | Larghezza CSS | Visibilità e REC | Offline | OPSEC strict | Errori JS registrati / violazioni CSP / chiamate GPS / richieste bussola |
| --- | ---: | --- | --- | --- | --- |
| Prima | 1024 | Documento visibile, avvio concluso, REC aperto | Sì | No | 0 / 0 / 0 / 0 |
| Ricarica | 390 | Documento visibile, avvio concluso, REC aperto | Sì | Sì | 0 / 0 / 0 / 0 |

Il test ha letto il waypoint salvato e mantenuto la preferenza sintetica forceOffline=false senza riattivare la rete alla riapertura. Il comando attivato via script non ha sostituito il consenso esplicito. Nessun evento di visibilità o rendering forzato. Il dato REC riguarda l’apertura del comando e del pannello, senza registrazione reale.

La prova usa WKWebView non persistente, HTTP su loopback, contenuti offline e sensori simulati. Riguarda lo stato della finestra, del documento e dei controlli. Restano distinte la percezione grafica dell’utente, la prova su iPhone e iPad, Safari, i sensori reali, HTTPS sul VPS e il [limite nel ritorno alla 337](FALLBACK.md). Nessuna modifica a 337, servizi, profili personali, criteri di accesso o autorità di pubblicazione. R2 in STOP.
