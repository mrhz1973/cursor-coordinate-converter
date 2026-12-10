# Build337 — Automated Browser QA LIVE su Windows

10/12/2026 UTC. HEAD pre-pass 73dae3caac35888d44842eb0d4c96458b820718f verificata con git ls-remote; Build337 LIVE invariata, SHA256 40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960, 11.557.899 byte. Esecutore GPT, Dell Rugged Windows, Edge headless 158, Node v22.23.5. Nessun deploy, modifica runtime, proxy, firewall, rete, privilegi o dati operativi.

## Metodo e integrita

Runner Edge R2 canonici acquisiti come blob Git allo SHA remoto. Adattamento limitato a path Windows, etichetta OS, raccolta errori intercettazione e gate fail-closed se tali errori presenti. Sorgenti test byte-identici a Git: HUD 698eb1b74749b0deced83133892b89dc31861933b7618d5035603ca2e304b115; finalizzazione 2c0ec8e5d80cc25899504c8409bf49f9ba7986a86603fb106ef7da4abae3aca6. Riferimento runtime estratto da Git e verificato, non servito al browser. Navigazione HTTPS diretta con TLS ordinario, profili isolati, GPS/compass sintetici, cache bypass solo runner QA, risoluzione host limitata, Fetch CDP blocca secondarie non data/blob. Nessuna acquisizione sensori fisici. [Input](WIN-INPUTS.json), [adattamento](prepare-win.cjs).

## Risultati

- HUD: 18/18 PASS, 1 documento completo con SHA/byte esatti, zero eccezioni JS, zero errori console e intercettazione, 76 tentativi secondari bloccati secondo runner.
- Finalizzazione: 8/8 PASS, 2 documenti completi con SHA/byte esatti (apertura e reload), zero eccezioni JS, zero errori console e intercettazione, 172 tentativi secondari bloccati secondo runner.
- Totale 26/26 scoped PASS, tre trasferimenti HTTPS verificati, 248 tentativi secondari bloccati. Ricevute: [HUD](LIVE337-HUD-R2-RESULTS.json), [finalizzazione](LIVE337-FINISH-R2-RESULTS.json).

## Gate

AUTOMATED BROWSER QA GPS-REC-HUD-A PASS scoped su Windows. QA FINALE CHATGPT — PENDING (D2); QA operatore non ancora acquisita. Le precedenti interruzioni di trasporto Mac restano evidenza storica e la causa non e accertata; il PASS Windows non prova stabilita di ogni client. Sensori fisici PENDING, review esterna post-hoc PENDING, P0 non applicato, DTM HOLD. La cache privata R2 resta candidata non installata: nessuna escalation o cambio infrastrutturale. NEXT: QA operatore D2, eventuale chiusura H soltanto dopo attestazione; continuare separatamente i gate della cache.
