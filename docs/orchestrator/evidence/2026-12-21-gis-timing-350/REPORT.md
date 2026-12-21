# GIS web 350 · Orari GPS nelle tracce salvate

21 dicembre 2026, Amman. Per verificare un’uscita, aprire **Traccia → Registrazioni GPS e tracce estese → Orari GPS** sulla riga di una registrazione o di un GPX importato. Scegliere data e ora di inizio e fine e premere **Verifica fascia**. Entrambi i minuti indicati sono inclusi, anche oltre mezzanotte. Se l’ora locale è ambigua usare UTC. **Copia orari** esclude nome, identificativo e coordinate. La schermata separa gli intervalli nello stesso segmento da quelli fra segmenti. Un intervallo può contenere una pausa. Gli orari da soli non dimostrano se lo schermo fosse bloccato o quale applicazione fosse aperta.

## Identità e perimetro

- [349 in esercizio](../../../hosting/gis-runtime-artifact/production/history/349/VERIFIED.json), SHA-256 `c2e4227e6e2ff7ec58452ea017919d9cb1fd692caed616ad9dcd0260bbd55a57`, osservazione verificata sul VPS. [Controlli per il servizio](../gis-web-automatic/350.json).
- 350, sorgente `30a894625ab638bf4c5ad0e6e9e8b53a1b257a9c`, blocco `GIS-TRACK-TIMING-A`, 11610279 byte. Blob Git `58d5f901344f65c6ed31e9472c877cbf5b4ecb9f`. SHA-256 `70901d247838ac86f573916ce6d84d9768a037720cb99fdcd5ca2c24a23547f1`.
- Pannello a richiesta, sola lettura. Restano invariati struttura e contenuti dell’archivio, comandi sulla mappa e acquisizione GPS. Il [ramo iPhone 0.21](https://github.com/mrhz1973/cursor-coordinate-converter/commit/84d05f557232af215f71c61c1422fa8f3868299b) rimane separato. Telefono lasciato alla 0.19.

## Prove precedenti alla consegna

Dati sintetici, profili isolati e nessuna GitHub Action. Prove Edge 159.0.4402.55 e WebKit sulla pagina con l’impronta indicata.

1. [Orari GPS](../../../hosting/gis-runtime-artifact/v2/timing350.cjs) in Edge, sette gruppi superati. Tre GPX e un JSON con segmenti, orari coincidenti, file incompleti, tempi decrescenti, mezzanotte, estremi al millisecondo, fascia vuota, un punto e limiti invertiti. Verificati cambio dell’ora, conversione UTC di una fascia anche prima della conferma, ritorno alla finestra, Invio, Esc, appunti simulati e ricerca. Controlli a 1440 e 390 px, archivio invariato dopo la riapertura, nessuna richiesta GPS o esterna.
2. Una copia temporanea del test Swift sulla 0.21 ha prodotto un GPX rinominato con accento, simboli XML ed emoji, impronta `4a0524b7107aacf014b8eee5d3418a9f76c0d13209d9268a14f98093a7872590`. Importazione in Edge, nome conservato, sette punti in quattro segmenti, primo e ultimo orario esatti. La copia degli orari esclude il nome.
3. [Archivio](../../../hosting/gis-runtime-artifact/v2/archive349.cjs) con versioni attese aggiornate alla coppia 349 e 350, 14 gruppi superati. Ripristino della 349 nello stesso profilo con documenti e visibilità integri. [Controlli sulla mappa](../../../hosting/gis-runtime-artifact/v2/recorder_map348.cjs), 35 gruppi superati sulla stessa coppia. [Due profili](../../../hosting/gis-runtime-artifact/v2/parallel_profiles348.cjs) sulla 350, quattro controlli superati su scritture separate, waypoint, archivio delle tessere e seconda scheda. Prove effettuate con copie temporanee dei programmi di verifica precedenti, aggiornando solo riferimenti a versioni, file e impronte attesi.
4. [WebKit](../../../hosting/gis-runtime-artifact/v2/RecorderMap348.swift) sul Mac, memoria effimera e stessa impronta della pagina. Esito `CARTO_WEB_QUALIFICATION_PASS 349 350 349 350` con traccia, waypoint, posizione e chiave fittizia.
5. Revisione indipendente interna del codice e delle impronte, esito finale `GPT_SUBSTITUTE_PASS_SCOPED`. Corretto il ritorno alla finestra durante la modifica di una fascia. Con metadati, orari e segmenti invariati la bozza rimane disponibile. Prove ripetute sulla pagina finale.
6. Prima del rilascio il PC e il Mac hanno ricevuto in HTTPS la 349 e le cinque risorse con dimensioni e impronte attese. Primo trasferimento sul Mac interrotto, seconda lettura integrale riuscita. GraphHopper ha risposto su entrambi a info e a una richiesta sintetica di percorso a piedi senza traghetti di 653 m. Verificati anche l’osservazione della 349 e i servizi di pubblicazione attivi.

L’esito riguarda la candidata. Per dichiarare la consegna occorrono la registrazione della revisione, la firma del servizio, il controllo del backup e la verifica della versione servita.
