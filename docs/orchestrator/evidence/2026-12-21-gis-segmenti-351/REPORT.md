# GIS web 351 · Segmenti GPS

21 dicembre 2026. In **Traccia → Registrazioni GPS e tracce estese → Orari GPS** apri **Segmenti GPS** sulla traccia salvata. Per limitare il dettaglio a una parte dell’uscita scegli i minuti iniziale e finale e premi **Verifica fascia**. I numeri originali restano visibili anche se una ripresa senza punti ha lasciato un segmento vuoto. La prima riga della selezione esclude eventuali intervalli precedenti. Le altre mostrano il distacco dall’ultimo punto del segmento precedente anche dopo un cambio di pagina. Un intervallo da solo non dimostra una perdita di segnale né lo stato dello schermo.

## Identità e perimetro

- [350 in esercizio](../../../hosting/gis-runtime-artifact/production/history/350/VERIFIED.json), SHA-256 `70901d247838ac86f573916ce6d84d9768a037720cb99fdcd5ca2c24a23547f1`, osservazione verificata sul VPS. [Prove per il servizio](../gis-web-automatic/351.json).
- 351, sorgente `fe82eec76733697030401b7d783db49113586584`, blocco `GIS-TRACK-SEGMENTS-A`, 11614678 byte, blob Git `a78341579bbccb7eef7030e19f91bf2917627b7d`, SHA-256 `10bce0322995484477c59d2bb11da9e34fba6eff2f40a85b0f256a4c2a3189a3`.
- Cinque righe per pagina, calcolate alla prima apertura. Archivio in sola lettura. Nessun nuovo comando sulla mappa, nessun cambiamento allo schema, al registratore o al contenuto della copia degli orari.

## Prove della candidata

Dati sintetici e profili temporanei. Edge 159.0.4402.55 su Windows e WebKit sul Mac. Nessuna GitHub Action.

1. [Segmenti GPS](../../../hosting/gis-runtime-artifact/v2/segments351.cjs), cinque gruppi superati su 11 segmenti GPX in tre pagine, orari inclusivi al millisecondo, fascia che taglia il primo e l’ultimo segmento, ora locale e UTC. Confermati numeri 1 e 3 del JSON con il secondo segmento vuoto, anche filtrando solo il terzo. File incompleti o fuori ordine esclusi dal dettaglio. Controlli anche a 390 px, nessuna scrittura del registro durante la consultazione, nessuna richiesta di rete o posizione.
2. [Orari](../../../hosting/gis-runtime-artifact/v2/timing350.cjs) sette gruppi, [archivio](../../../hosting/gis-runtime-artifact/v2/archive349.cjs) quattordici, [mappa e registratore](../../../hosting/gis-runtime-artifact/v2/recorder_map348.cjs) trentacinque e [due profili](../../../hosting/gis-runtime-artifact/v2/parallel_profiles348.cjs) quattro. Tutti superati. Copie temporanee dei controlli precedenti con versioni, percorsi e impronte aggiornati. Passaggio 350 → 351 → 350 → 351 con traccia, waypoint, posizione e chiave fittizia. Verificata anche la visibilità dei documenti dopo il ritorno alla 350.
3. [Prova WebKit](../../../hosting/gis-runtime-artifact/v2/RecorderMap348.swift) in memoria effimera sul Mac, esito `CARTO_WEB_QUALIFICATION_PASS 350 351 350 351`.
4. Revisione interna indipendente del codice definitivo `GPT_SUBSTITUTE_PASS_SCOPED`. Corretti i numeri dei segmenti dopo riprese senza campioni e la freccia nello stato chiuso. Prove ripetute sull’impronta finale.
5. Il Mac e il PC hanno ricevuto su HTTPS la 350 e i cinque file attesi. Risposte GraphHopper a info e al percorso a piedi sintetico di 653 m su entrambe le postazioni. Riscontro della 350 e servizi di pubblicazione attivi sul VPS.

6. Importato in Edge un GPX generato dal codice Swift 0.21 in una copia di prova. SHA-256 `4a0524b7107aacf014b8eee5d3418a9f76c0d13209d9268a14f98093a7872590`. La ricerca ha trovato il nome con accento e simboli XML. Verificati sette punti in quattro segmenti e i soli segmenti 3 e 4 con il filtro di un minuto.

Il [ramo iPhone 0.21](https://github.com/mrhz1973/cursor-coordinate-converter/commit/729ec62fd655632685c70813018ceeefba3be8c9) resta separato. Telefono alla 0.19 fino alla prova. L’esito riguarda la candidata web e precede la verifica della consegna sul VPS.
