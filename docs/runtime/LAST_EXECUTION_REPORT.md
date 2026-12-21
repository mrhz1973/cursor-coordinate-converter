# LAST_EXECUTION_REPORT

## A · Distanza GPS per computer e iPhone · 21 dicembre 2026, Amman

| Campo | Valore |
| --- | --- |
| BLOCK | GIS-TRACK-DISTANCE-A · Web 352 in esercizio e sviluppo iPhone 0.21 |
| GATE | Pubblicazione, osservazione del VPS e controlli Windows e Mac riusciti. Prova fisica iPhone aperta |
| NEXT | Riscontro utente sulle distanze e orari della prova con la 0.19. Confrontare i dati prima di passare alla 0.21 senza disinstallare |
| Runtime LIVE | [Web 352](../hosting/gis-runtime-artifact/production/history/352/VERIFIED.json) · sorgente 8767fd5c22ad856995e009b83a334965c00f23a1 |
| Build / blob | 352 · 11616214 byte · 13b58855cf56bf1bf27e6adbf02e62306df19527 |
| SHA-256 HTML | cefe9ebfa8ee72443f6a288bb820c4b91cdf6a3e24b68c67dbecc0a421751fd3 |
| RUNTIME_CANDIDATE_SHA | Nessuna nuova candidata web. iPhone 0.21 build 21 sul ramo dedicato · 2e9801c27fbe7d35b4865dbd77eac1b1454611eb |
| Riscontri | [Distanze GPS 352](../orchestrator/evidence/2026-12-21-gis-distanze-352/REPORT.md) · [Ripresa](../orchestrator/inbox/2026-12-21_gis-352-iphone021.md) |
| Working tree | Pulita al controllo seguente. Ramo iPhone separato da main |
| real_task_commit | 68041db81ea9b483c31532dd5190e602f435be8e |
| REMOTE_HEAD_AT_EVIDENCE_TIME | 68041db81ea9b483c31532dd5190e602f435be8e |
| previous_report_container | [Rapporto precedente](https://github.com/mrhz1973/cursor-coordinate-converter/blob/47c47cda8e0267be30c19ef446d24f6fb22d7450/docs/runtime/LAST_EXECUTION_REPORT.md) |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

## B · Risultati

1. **Traccia → Registrazioni GPS e tracce estese → Orari GPS → Segmenti GPS**. Distanza della traccia, della fascia e dei singoli segmenti. Nessun collegamento fra segmenti. Il riepilogo temporale copiato resta invariato. In Edge superati 5 gruppi per la distanza, 5 per i segmenti, 7 per gli orari, 14 per l’archivio, 4 per i profili e 35 per pagina e mappa. Passaggio 351 → 352 → 351 → 352 anche in WebKit.
2. Revisione indipendente interna GPT_SUBSTITUTE_PASS_SCOPED. Conferme del canale di revisione da Mac e Windows e una registrazione da Windows. Una consegna con backup dopo il riscontro della firma del servizio da entrambe le postazioni. Osservazione del VPS 8ef0fa4f091d59c0123790453458f0b64ecd2dda3bed895e1448b66adf3dc3dc. Riletti pagina e cinque file, ricalcolato il percorso sintetico di 653 m su entrambi i computer. In Edge sulla pagina del VPS verificati GPX, filtro e distanze. Il primo trasferimento HTTPS completo ha richiesto 24,85 s sul Mac e 2,36 s sul PC. Dopo una scadenza del collegamento remoto, la nuova lettura sul Mac ha ricevuto il primo byte in 0,41 s e 2.854.357 byte compressi in 22,82 s, con impronta finale corretta. Il rallentamento osservato è durante il trasferimento, con causa da accertare. Questi tempi non misurano la visualizzazione della mappa.
3. iPhone 0.21 in sviluppo. Compilazione Release senza firma e prove sintetiche del registro, lettori 337 e 345 e mappa WebKit. Nel confronto tra piattaforme il GPX di otto punti ha dato 667,17 m e il filtro sul secondo minuto 222,39 m su entrambe. Nessuna GitHub Action. Nessun accesso al dispositivo. Per il primo accesso al README è stato restituito anche contenuto oltre AI BOOT, escluso dall’analisi.
4. Mantenere la 0.19 fino alla prova con schermo bloccato e durante l’uso di un’altra app. Confrontare gli orari forniti dall’utente con i punti salvati e verificare waypoint in pausa e R/B. Prima di aggiornare direttamente alla 0.21 verificare copia e inventario dei dati e ripetere il controllo dopo. Non disinstallare.

## C · Output Git prima del checkpoint

```text
68041db GIS web 352 · esito sul VPS e stato del ramo iPhone 0.21 [skip ci]
b5ec7e9 GIS web 352 · decisione del servizio di firma verificata [skip ci]
76908c5 GIS web 352 · richiesta di rilascio verificato [skip ci]
f9ea658 GIS web 352 · verifiche della distanza, prova GPX e riesame indipendente [skip ci]
8767fd5 GIS web 352 · distanza GPS dei segmenti e della fascia [skip ci]
68041db81ea9b483c31532dd5190e602f435be8e
68041db81ea9b483c31532dd5190e602f435be8e
main
68041db81ea9b483c31532dd5190e602f435be8e	refs/heads/main
```
