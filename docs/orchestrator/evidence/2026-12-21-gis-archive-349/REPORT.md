# GIS web 349 · Trova e inquadra le registrazioni

21 dicembre 2026, Amman. Prossimo intervento scelto nel lavoro sul computer. Il nuovo comando è nel pannello **Traccia → Registrazioni GPS e tracce estese**. La barra sulla mappa resta quella della 348. La ricerca per nome ignora maiuscole, accenti e ordine delle parole. Mostra e Nascondi agiscono solo sulle selezioni nei risultati e il contatore rende visibili le selezioni escluse. Il backup rimane completo.

**Inquadra** propone **Intera traccia**, **Partenza** e **Arrivo**. L’intero percorso usa lo spazio libero sulla mappa. Gli estremi conservano il livello di zoom. Una traccia nascosta diventa visibile. L’inquadratura manuale sospende l’inseguimento GPS e orienta la mappa a nord. Su una finestra che non lascia abbastanza spazio può ridurre la scheda Traccia. La bozza attiva va salvata o annullata prima di cambiare la visibilità della traccia in modifica. Le tracce brevi dello storico classico mantengono i comandi precedenti.

## Identità

- [348 già distribuita](../../../hosting/gis-runtime-artifact/production/history/348/VERIFIED.json) con SHA-256 `2fe8df8da38722fbb6cc5d10fc08c00b6d5c8a894c3c7da339580dd110f04fe3`.
- 349, sorgente `94e72e41797ead618828902ac40e9de8c0aa33bc`, blocco `GIS-TRACK-ARCHIVE-A`, 11592830 byte. Blob Git `3f63b1fba6206913bedf536b5b900751f13f4566`. SHA-256 `c2e4227e6e2ff7ec58452ea017919d9cb1fd692caed616ad9dcd0260bbd55a57`.
- La decisione e la registrazione protetta della 348 sono ricostruibili dalle impronte del verbale precedente. Entrambe coincidono. [Riscontro necessario al servizio](../gis-web-automatic/349.json).
- Il telefono rimane alla 0.19. Il [lavoro iPhone 0.21](https://github.com/mrhz1973/cursor-coordinate-converter/commit/ca189044179ed65db5942cbf2a0f04aa86213b8e) procede su un ramo separato.

## Prove sulla pagina indicata

Dati di prova sintetici su profili temporanei. Nessuna prova con il GPS fisico o l’archivio dell’operatore. Nessuna Action di GitHub.

1. [Archivio](../../../hosting/gis-runtime-artifact/v2/archive349.cjs) in Edge 159.0.4402.55, 14 gruppi superati passando entrambe le pagine come argomenti. Import GPX e JSON, ricerca nelle tre lingue, selezioni, cancellazione, input da tastiera e controlli a 1440 e 390 px. Verificati il meridiano 180°, due segmenti, una traccia a longitudine costante, partenza e arrivo nello spazio libero e arrivo di una registrazione su schermo stretto. Con pennello attivo la vista e la visibilità rimangono invariate. In modifica si può ancora salvare dopo un tentativo di mostrare una traccia nascosta. Ritorno effettivo alla 348 e riapertura della 349 nello stesso profilo, con cinque documenti e relativa visibilità identici. Nessun errore, accesso di rete o richiesta GPS durante la prova.
2. [Regressione della pagina](../../../hosting/gis-runtime-artifact/v2/recorder_map348.cjs) con la coppia aggiornata a 348 e 349 e l’impronta di partenza 348 in una copia temporanea. 35 controlli superati, inclusi comandi REC, disegno poligoni, zoom, ultima posizione, avvio online, cache, ripristino e chiave CARTO sintetica. Rimane lo scorrimento laterale già previsto sui telefoni bassi in orizzontale. [Due profili](../../../hosting/gis-runtime-artifact/v2/parallel_profiles348.cjs) sulla 349, quattro controlli superati su scritture indipendenti, waypoint, archivio delle tessere, blocco e riapertura della seconda scheda.
3. [WebKit](../../../hosting/gis-runtime-artifact/v2/RecorderMap348.swift) su Mac in memoria effimera, stessa coppia di versioni. Pagina ricostruita dalla 348 con impronta identica a Edge. Esito `CARTO_WEB_QUALIFICATION_PASS 348 349 348 349`. Riapertura di traccia, waypoint, ultima posizione e chiave fittizia.
4. Revisione indipendente circoscritta al codice della pagina e alla sua impronta. Corrette la protezione delle modifiche non salvate, la precisione numerica per tracce nord-sud e la protezione degli strumenti attivi. Registro GPS e profilo del browser immutati. Prove ripetute sulla pagina corretta.
5. Sulla 348 in esercizio, verifica HTTPS da Windows e Mac della pagina completa e delle cinque risorse, impronte e dimensioni corrette. GraphHopper risponde a info e alla richiesta POST di GIS per un percorso sintetico a piedi senza traghetti di 653 m da entrambi i computer. Le richieste preliminari semplificate erano state respinte. Nessuna modifica alla rete.

Queste prove precedono la pubblicazione. Il rilascio richiede registrazione protetta, firma automatica, controllo del backup e conferma della pagina effettivamente servita.
