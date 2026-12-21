# LAST_EXECUTION_REPORT

## A · GIS web e iPhone · 21 dicembre 2026, Amman

| Campo | Valore |
| --- | --- |
| BLOCK | GIS web 348 su più computer e riapertura della mappa su iPhone 0.21 |
| GATE | Accesso simultaneo e dati separati verificati. Prova sul telefono ancora aperta |
| NEXT | Riscontro sulla 348 e orari della prova sul campo con la 0.19. Conservare tracce e waypoint nel passaggio diretto alla 0.21 |
| Runtime LIVE | [Web 348](../hosting/gis-runtime-artifact/production/history/348/VERIFIED.json) · sorgente 80be181dd11a5035c7ea1670229a91b729496bc6 |
| Build / blob | 348 · 11582001 byte · 1d464d398ab38cbaf86adee5f81e452981d3a36b |
| SHA-256 HTML | 2fe8df8da38722fbb6cc5d10fc08c00b6d5c8a894c3c7da339580dd110f04fe3 |
| RUNTIME_CANDIDATE_SHA | Invariata la pagina web. iPhone 0.21 build 21 su ramo dedicato · b4d35b5671a5f3c52acd3247fc6c9ea34735bb61 |
| Riscontri | [Due computer](../orchestrator/evidence/2026-12-21-gis-computer/REPORT.md) · [Ripresa](../orchestrator/inbox/2026-12-21_gis-computer-iphone.md) |
| Working tree | Copie di lavoro Windows e Mac pulite prima delle modifiche |
| real_task_commit | 3b3b220239680f6b5affeb5f6435dc8b358c1877 |
| REMOTE_HEAD_AT_EVIDENCE_TIME | 3b3b220239680f6b5affeb5f6435dc8b358c1877 |
| previous_report_container | [Stato prima di questa attività](https://github.com/mrhz1973/cursor-coordinate-converter/blob/c51c77c689e8f9221f80e92807c5ffcac1a03e19/docs/runtime/LAST_EXECUTION_REPORT.md) |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

## B · Riepilogo

1. Web 348 sul VPS invariata. Windows e Mac hanno aperto lo stesso indirizzo privato e conservato ognuno il proprio waypoint sintetico. Edge ha verificato anche la riapertura e il blocco della seconda scheda nello stesso profilo. Nessun invito né modifica a utenti, regole di accesso o servizi. Tailscale attivo, NordVPN disconnessa sul PC.
2. [Sviluppo iPhone 0.21](https://github.com/mrhz1973/cursor-coordinate-converter/commit/b4d35b5671a5f3c52acd3247fc6c9ea34735bb61) separato da main. La mappa conserva l’ultima posizione valida ricevuta in diretta quando la cronologia e la preferenza lo permettono. Il livello mostra un decimale. I comandi Ricentra, Nuovo punto e R/B sono ora nella scheda Traccia e la barra laterale conserva Waypoint. Il documento HTML 345 incorporato e il registratore nativo restano invariati.
3. Mac con Xcode 27.3, compilazione Release senza firma, controlli dell’archivio e scambio GPX 337 e 345 superati. Le prove WebKit con dati sintetici coprono i waypoint della 0.19, il salvataggio in pausa, la riapertura sull’ultimo punto, la disattivazione, la cancellazione e lo zoom. Nel simulatore iPhone 12 Pro Max con iOS 27.2, riapertura della pagina incorporata, zoom, trascinamento, pausa, ripresa e ritorno alla mappa riusciti. Con un’altra app in primo piano e schermo spento, 20 campioni sintetici registrati in 20 secondi. Nessuna risorsa esterna osservata. Simulatore temporaneo rimosso.
4. Nessuna prova sul telefono fisico, installazione o modifica della firma. GitHub Actions inutilizzate. Sul campo restano da verificare le registrazioni mentre l’app è in secondo piano e con schermo bloccato, il waypoint in pausa e il bersaglio R/B della 0.19.

## C · Output Git prima del checkpoint

Copia Windows con cronologia parziale, ramo principale e riferimento remoto verificati dopo l’invio delle prove.

```text
3b3b220 GIS web 348 · verifica accesso simultaneo e archivi separati su due computer [skip ci]
c51c77c GIS web 348 · archivia il rilascio verificato e aggiorna lo stato operativo
3b3b220239680f6b5affeb5f6435dc8b358c1877
3b3b220239680f6b5affeb5f6435dc8b358c1877
main
3b3b220239680f6b5affeb5f6435dc8b358c1877	refs/heads/main
```
