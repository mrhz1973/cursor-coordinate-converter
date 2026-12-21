# LAST_EXECUTION_REPORT

## A · Segmenti GPS per computer e iPhone, revisione automatizzata · 21 dicembre 2026, Amman

| Campo | Valore |
| --- | --- |
| BLOCK | GIS-TRACK-SEGMENTS-A · Web 351 in esercizio e sviluppo iPhone 0.21 |
| GATE | Pubblicazione, osservazione del VPS e controlli Windows e Mac riusciti. Prova fisica iPhone aperta |
| NEXT | Riscontro su Segmenti GPS e orari della prova sul campo con la 0.19. Verificare i dati e passare direttamente alla 0.21 senza disinstallare |
| Runtime LIVE | [Web 351](../hosting/gis-runtime-artifact/production/history/351/VERIFIED.json) · sorgente fe82eec76733697030401b7d783db49113586584 |
| Build / blob | 351 · 11614678 byte · a78341579bbccb7eef7030e19f91bf2917627b7d |
| SHA-256 HTML | 10bce0322995484477c59d2bb11da9e34fba6eff2f40a85b0f256a4c2a3189a3 |
| RUNTIME_CANDIDATE_SHA | Nessuna nuova candidata web. iPhone 0.21 build 21 sul ramo dedicato · 729ec62fd655632685c70813018ceeefba3be8c9 |
| Riscontri | [Segmenti GPS 351](../orchestrator/evidence/2026-12-21-gis-segmenti-351/REPORT.md) · [Ripresa](../orchestrator/inbox/2026-12-21_gis-351-iphone021.md) |
| Working tree | Pulita al rilevamento seguente. Il ramo iPhone è separato da main |
| real_task_commit | ed9c5c693fdd3a6bf495728be4dc2b714c5609d0 |
| REMOTE_HEAD_AT_EVIDENCE_TIME | ed9c5c693fdd3a6bf495728be4dc2b714c5609d0 |
| previous_report_container | [Stato prima di questa attività](https://github.com/mrhz1973/cursor-coordinate-converter/blob/a623db4f2388f621483bac67dc2f7460ca0a88d2/docs/runtime/LAST_EXECUTION_REPORT.md) |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

## B · Risultati

1. **Traccia → Registrazioni GPS e tracce estese → Orari GPS → Segmenti GPS**. Pagine da cinque righe. Numeri originali, estremi della fascia, distacchi dal precedente, rettifica della numerazione dopo una ripresa senza campioni. Nessun nuovo comando sulla mappa. In Edge superati 5 gruppi per i segmenti, 7 per gli orari, 14 per l’archivio, 4 per i profili e 35 per pagina e mappa. Ritorno alla 350 e nuova apertura della 351 anche in WebKit.
2. Verificata la revisione indipendente interna GPT_SUBSTITUTE_PASS_SCOPED. Controlli Windows e Mac concordi e una registrazione da Windows col profilo ordinario. Firma automatica verificata da entrambe le postazioni. Un invio con backup della 350 e riscontro sul VPS. Osservazione edb554245ed782b86bee01cc5d2e99cefca55e039690d1e69ad2e062a0930649. Riletti pagina e cinque file e calcolato percorso sintetico di 653 m da entrambe le postazioni. Il primo trasferimento della pagina sul Mac si è interrotto (curl 18). Tre letture consecutive complete hanno restituito l’impronta prevista in 4,29 s, 3,11 s e 3,22 s. Causa del primo trasferimento incompleto da approfondire se si ripete. In Edge sul VPS, importazione del GPX sintetico della 0.21 e controllo dei segmenti prima e dopo il filtro. Nessuna GitHub Action.
3. iPhone 0.21 sul ramo dedicato, pagine da 25 segmenti. Compilazione Release senza firma, prove del registro, lettori 337 e 345, mappa WebKit e waypoint in pausa. Dati di prova, nessun intervento sul telefono.
4. Lasciare la 0.19 per la prova con schermo bloccato e altra app. Confrontare gli orari forniti dal titolare con i punti registrati. Verificare anche il waypoint in pausa e R/B. Gli intervalli da soli non provano lo stato dello schermo. Prima di aggiornare direttamente alla 0.21 verificare copia e inventario dei dati e ripetere il controllo dopo l’aggiornamento. Non disinstallare.

## C · Output Git prima del checkpoint

```text
ed9c5c6 GIS web 351 · conferma del VPS e ripresa iPhone 0.21 [skip ci]
fcb7edb GIS web 351 · decisione verificata del servizio di firma [skip ci]
65d9ea5 GIS web 351 · richiesta singola di rilascio controllato [skip ci]
faa23ee GIS web 351 · prove, ripristino e revisione indipendente [skip ci]
fe82eec GIS web 351 · segmenti GPS per traccia e fascia oraria [skip ci]
ed9c5c693fdd3a6bf495728be4dc2b714c5609d0
ed9c5c693fdd3a6bf495728be4dc2b714c5609d0
main
ed9c5c693fdd3a6bf495728be4dc2b714c5609d0	refs/heads/main
```
