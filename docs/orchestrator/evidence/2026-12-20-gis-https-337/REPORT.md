# GIS V2 · Cinque risorse su HTTPS · Verifica in esercizio

20 dicembre 2026, Amman. Revisione di ingresso `2f0fb6a989573caf4430ad28a652b92d976932dc`. [Preparazione e prove](../2026-12-20-gis-consegna-mac/REPORT.md) e [stato precedente](../../inbox/2026-12-20_1229_gis-https-invio-c.md).

## Intervento concluso

Il titolare ha avviato la finestra C con Invio locale e si è autenticato in OpenSSH. Ricevuta completa con stato zero, `GIS_GATEWAY_APPLIED_337` e `PRIVATE_BACKUP_MATCH`. Impronta SHA256 della ricevuta privata `86e75559797559071cc92de12aa5fd675eec185f30f49273796285d2cc2dd318`. Il percorso della copia è conservato sul Mac. Directory separata root 0700 e file 0600. Verifiche della configurazione Nginx prima dell’intervento e prima della ricarica. Il ripristino automatico era predisposto e non è intervenuto. Le copie R2 e R3 restano distinte e protette.

La verifica tramite utente ordinario ha confrontato il sito attivo, il frammento dei cinque indirizzi, i tre file accessori e il collegamento al sito. Le impronte coincidono con [la proposta verificata](../../../hosting/gis-runtime-artifact/v2/gis_delivery/preflight_assets.py). Il sito ha SHA256 `21230c6d00dc1ad9b256e1acf826b46531d283c29bc1c8a8f87a49d0fe7bb163`, il frammento `20d2ea215763d5fd8fc55b50d9ed30b8a4cfb6a4d8c0a6a2f5ce676672db04e9`. PID principali Nginx, servizio GIS e proxy invariati, tutti attivi. Revisione interna favorevole limitata a questo intervento.

## Riscontro dal Mac

| Percorso | HTTPS | Riscontro |
| --- | --- | --- |
| `/gis` | 200 | 337, 11 557 899 byte |
| `/assets/coverage-tiles.svg` | 200 | 1 276 byte |
| `/assets/measure-distance.svg` | 200 | 827 byte |
| `/assets/measure-polygon.png` | 200 | 57 884 byte |
| `/assets/waypoint-map.png` | 200 | 57 892 byte |
| `/data/carto/igm/NOTICE.md` | 200 | 1 246 byte |
| `/_routing/gh/info` | 200 | oggetto JSON |

TLS valido per ogni risposta. Tipo, dimensioni e impronta dei sei file confrontati con i valori del [programma verificato](../../../hosting/gis-runtime-artifact/v2/gis_delivery/apply_assets.py). Le cinque risorse sono state verificate anche direttamente sul servizio privato.

## Prossimo passaggio

Conservare questa configurazione HTTPS anche durante il ritorno al servizio statico della fase 1. Non ripetere la modifica Nginx o il ritiro R3. La [transizione](../../../hosting/gis-runtime-artifact/production-candidate/PHASE2-TRANSITION.md) richiede ancora qualifica amministrativa, prova del ritorno e verifica del canale con ruoli distinti. La 337 resta attiva. Le decisioni firmate per 345 e 346 e la verifica reale di Voyager sono successive. iPhone 0.19 invariato.
