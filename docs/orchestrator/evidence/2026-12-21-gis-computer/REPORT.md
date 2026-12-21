# GIS web 348 su più computer

Prova del 21 dicembre 2026. La 348 già pubblicata consente a più persone di lavorare nello stesso momento. Ciascuna apre il percorso abituale `/gis` da un computer con Tailscale connesso e autorizzato a raggiungere il VPS. Nessun invito, account o accesso pubblico aggiunto.

## Dove restano i dati

- I waypoint, le preferenze e le tessere salvate restano nel profilo del browser sul singolo computer. Usare lo stesso profilo sullo stesso computer comporta l’uso dello stesso archivio.
- Con un’altra scheda già aperta nello stesso profilo, chiudere la prima dopo aver salvato e scegliere **Riprova** nella seconda. Gli altri computer continuano a funzionare.
- L’elenco dei dispositivi e le regole di accesso restano quelli del proprietario. Per un nuovo tester verificare che il dispositivo possa raggiungere il servizio. Questa prova riguarda due dispositivi già ammessi dello stesso account.

## Prove sul VPS

Sul PC Windows e sul Mac sono stati confrontati nome e indirizzo di rete locali con l’elenco del proprietario, verificando anche la visibilità reciproca dei dispositivi e del server. Il PC attuale risultava collegato con autorizzazione valida. La voce Windows scaduta appartiene a un altro dispositivo. Sul PC NordVPN era disconnessa. Nessuna modifica alla rete.

Edge su Windows e WebKit sul Mac hanno ricevuto HTTP 200 in HTTPS e caricato la 348 con la mappa inizializzata. Entrambi i profili temporanei, inizialmente vuoti, hanno potuto scrivere sul proprio archivio per oltre 20 secondi in contemporanea. Su ciascuno è stato aggiunto un waypoint sintetico diverso e sono state verificate ogni due secondi la presenza del solo waypoint atteso nella pagina e nella memoria locale e la possibilità di continuare a scrivere.

Le prove hanno escluso il GPS reale, i profili abituali e le richieste ai fornitori delle mappe. Il controllo copre l’accesso privato e l’uso simultaneo. Non verifica il diniego a un dispositivo esterno, altre identità, il traffico dei fornitori o la convivenza con NordVPN.

## Prova locale ripetibile

Con Node, Playwright e Microsoft Edge, dalla radice del progetto eseguire

```sh
node docs/hosting/gis-runtime-artifact/v2/parallel_profiles348.cjs
```

Il [test](../../../hosting/gis-runtime-artifact/v2/parallel_profiles348.cjs) controlla l’impronta del file 348 e usa profili temporanei isolati senza rete. Su Edge 159.0.4402.55 sono riusciti il salvataggio contemporaneo, la riapertura dei waypoint, la separazione degli archivi IndexedDB delle tessere e il recupero della seconda scheda. Durante il blocco della seconda scheda del primo profilo, il secondo profilo ha salvato un altro waypoint.

HTML 348 invariato. SHA-256 `2fe8df8da38722fbb6cc5d10fc08c00b6d5c8a894c3c7da339580dd110f04fe3`. Nessun rilascio né esecuzione di GitHub Actions.
