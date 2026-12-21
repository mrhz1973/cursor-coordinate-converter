# GIS web 352 · Distanza per segmento e fascia oraria

21 dicembre 2026. In **Traccia → Registrazioni GPS e tracce estese → Orari GPS** si legge la distanza complessiva. In **Segmenti GPS** ogni riga comprende la distanza per quel segmento. **Verifica fascia** limita il conteggio alle coppie di punti consecutive dello stesso segmento comprese nei minuti selezionati. Il singolo punto vale zero. Un cambio di segmento esclude il tratto tra le due registrazioni, anche durante una pausa breve. I tratti sono orizzontali, senza correzioni di quota, interpolazione agli estremi o arrotondamenti intermedi. L’eventuale deriva GPS e le attese lunghe nello stesso segmento non vengono corrette. La distanza è una stima.

## Identità e perimetro

- [351 in esercizio](../../../hosting/gis-runtime-artifact/production/history/351/VERIFIED.json), SHA-256 `10bce0322995484477c59d2bb11da9e34fba6eff2f40a85b0f256a4c2a3189a3`, osservazione protetta confermata sul VPS. [Riscontri per il servizio](../gis-web-automatic/352.json).
- 352, sorgente `8767fd5c22ad856995e009b83a334965c00f23a1`, blocco `GIS-TRACK-DISTANCE-A`, 11616214 byte. Blob Git `13b58855cf56bf1bf27e6adbf02e62306df19527`. SHA-256 `cefe9ebfa8ee72443f6a288bb820c4b91cdf6a3e24b68c67dbecc0a421751fd3`.
- Archivio invariato e consultazione in sola lettura. Nessun comando nuovo sulla mappa. Il testo di **Copia orari** resta invariato. Interfaccia in italiano, inglese e francese.
- Revisione interna indipendente del codice definitivo con verifica dell’impronta, esito `GPT_SUBSTITUTE_PASS_SCOPED`. Ambito limitato al delta rispetto alla 351. Prove del coordinatore separate dal riesame statico e dalla prova dell’utente.

## Verifiche prima della pubblicazione

Dati sintetici e profili temporanei. Edge 159.0.4402.55 e WebKit. Nessuna GitHub Action.

1. [Distanze GPS](../../../hosting/gis-runtime-artifact/v2/distances352.cjs), cinque gruppi superati. Antimeridiano, tratti obliqui, pause tra segmenti distanti, quota variabile a posizione fissa, campione singolo, filtro su entrambi gli estremi, paginazione e riapertura a 390 px. Verificati metri, chilometri e dati di precisione prima della formattazione. Controllati GPX e JSON, ordine e completezza degli orari, testo copiato e assenza di scritture nel registro durante la consultazione.
2. Prova incrociata con [codice Swift 0.21](https://github.com/mrhz1973/cursor-coordinate-converter/commit/2e9801c27fbe7d35b4865dbd77eac1b1454611eb) in una copia temporanea con esportazione di un GPX sintetico attraverso il metodo dell’app. SHA-256 `0f3d88d1a7693b0fd3b3e586261cf578029335d8c9e37fb3488cca8039647acd`. Otto punti su due segmenti, 444,78 m e 222,39 m. L’importazione in Edge ha dato lo stesso totale dei dati nativi di 667,17 m e 222,39 m nel secondo minuto. Ricerca con accento e nome contenente simboli XML. Il confronto usa i valori in metri prima dell’arrotondamento per lo schermo.
3. Superati [segmenti](../../../hosting/gis-runtime-artifact/v2/segments351.cjs) in cinque gruppi, [orari](../../../hosting/gis-runtime-artifact/v2/timing350.cjs) in sette, [archivio](../../../hosting/gis-runtime-artifact/v2/archive349.cjs) in quattordici, [profili separati](../../../hosting/gis-runtime-artifact/v2/parallel_profiles348.cjs) in quattro, [mappa e registratore](../../../hosting/gis-runtime-artifact/v2/recorder_map348.cjs) in trentacinque. Copie di prova temporanee con riferimenti a versione, percorso e impronte aggiornati. Nessun errore JavaScript nei gruppi della mappa. Ritorno alla 351 con integrità dei documenti salvati.
4. Passaggio 351 → 352 → 351 → 352 con traccia, waypoint, posizione e chiave fittizia. [WebKit sul Mac](../../../hosting/gis-runtime-artifact/v2/RecorderMap348.swift) in memoria effimera restituisce `CARTO_WEB_QUALIFICATION_PASS 351 352 351 352`.
5. Windows e Mac hanno ricevuto la 351 e i cinque file con dimensioni e impronte attese. Sul Mac ripetuto il controllo dopo una scadenza del collegamento remoto. Risposte positive su entrambe le postazioni per GraphHopper e la richiesta sintetica di 653 m.

Il telefono rimane alla 0.19 fino alla prova. Questo rapporto precede registrazione, firma e riscontro della consegna sul VPS.
