# GIS V2 · Compatibilità del routing su TEST

12 dicembre 2026 · [Stato vivo](../../../FRONTIER.md) · [Candidata e controlli precedenti](../2026-12-12-gis-v2-consent/REPORT.md) · [Risultati](routes.json)

## TASK DELTA

GIS-V2-NET-CONSENT-A, DIAGNOSTIC. Sulla Build341 già isolata controllare le destinazioni che il runtime sceglierebbe per il nome privato esistente su 9443. Confrontare con le origini HTTPS note. Verificare che il consenso non apra una via implicita verso il routing LIVE e identificare le funzioni che non si possono collaudare sul TEST proposto. Stop se cambia l’identità del candidato o se la prova richiede una connessione ai servizi. Chiusura solo evidenza e F3, nessuna modifica a runtime, dispositivi o infrastruttura.

## Risultato

**GIS_V2_TEST_ORIGIN_HOLD.** I controlli locali delle funzioni hanno completato 12 combinazioni su 12. La proposta 9443 non permette il collaudo del routing remoto con il contratto attuale. Cambiare la sola porta o abilitare la rete non risolve la parità. Non estendere automaticamente l’elenco delle origini autorizzate e non riutilizzare 8443 per TEST.

| Origine HTTPS sul nome esistente | GraphHopper remoto dopo consenso | ORS dopo consenso | Destinazione 443 imposta a GraphHopper |
| --- | --- | --- | --- |
| 443 | /_routing/gh | /ors | Ammessa quando la pagina è già sulla 443 |
| 8443 | /_routing/gh | /_routing/ors | Rifiutata |
| 9443 | Endpoint vuoto, routing.errorNetwork | Endpoint vuoto, routing.errorNetwork | Rifiutata |

- I controlli negano entrambe le destinazioni in modalità offline e con OPSEC strict per tutte e tre le origini. Con browser disconnesso le negano ancora. Su 9443 ORS segnala prima l’origine non ammessa, GraphHopper prima l’assenza di rete.
- La decisione deriva dal confronto esatto delle origini alle righe 91880–91912, da routingEndpointForProvider (91955), routingNetworkGateGraphhopper (94781), routingOrsEndpoint (97334) e routingNetworkGateOrs (97363). Il controllo riguarda il provider VPS. Non misura prestazioni né autorizza il routing locale.
- Portare TEST sulla 9443 non sposta automaticamente le altre dipendenze. dflightHelperBaseUrl (41851) continua a costruire un indirizzo HTTPS sul medesimo nome, porta 8010. Sei costruttori di tile (55625–55692) usano HTTP sullo stesso nome, porta 5000. L’ammissibilità di tali richieste dal browser e la risposta dei servizi restano da qualificare. Il controllo EOX per il nome DNS restituisce false come sulle altre due porte. Nessuna chiamata o modifica a questi servizi.
- L’isolamento dei cookie e TLS restano gate distinti. Un’eventuale nuova origine richiederà anche la verifica delle funzionalità ammesse per TEST. La futura prova della rete dei provider dovrà tenere separati i controlli su risposte simulate e l’eventuale uso esplicitamente autorizzato dei servizi.

## Riproduzione e limiti

[Script Node](../../../hosting/gis-runtime-artifact/v2/check_routes341.cjs), eseguito con Node 24.24.0 su Windows, checkout main 9d9459ecfefaf383c56d28a02a4ec05b5916382c. Legge l’oggetto Git completo 834dd3f4a20f3c63f3a6ba1434c7b9b30854f640 dal ramo candidate/gis-v2-offline-341 già acquisito, blob af89071bb5dcd35b7c2016a49b9f118c73432c16 e SHA-256 d4c3692e985c2f7248d32e9817048249a7c68979715ae29fbf04b0cfb545118b. Le funzioni originali sono valutate con URL, stato e disponibilità di rete in memoria, senza avviare la pagina o un listener. Primo avvio incompleto per la mancata inclusione di una dipendenza locale del controllo loopback. Inclusi entrambi i controlli originali di loopback. La ricevuta riguarda la sola esecuzione finale. Non sostituisce una prova browser sul sito reale.

```sh
node docs/hosting/gis-runtime-artifact/v2/check_routes341.cjs
```

Nessuna ripetizione dell’ABQA Edge o del TLS locale. Sessione Mac rilevata bloccata alle 11:12 UTC, pacchetto presente. WebKit visivo ancora incompleto. Nessun deploy, nessuna Actions, nessun accesso al VPS in questo passaggio. R2 ferma, 337 invariata all’ultima verifica. Nessuna nuova attestazione umana.
