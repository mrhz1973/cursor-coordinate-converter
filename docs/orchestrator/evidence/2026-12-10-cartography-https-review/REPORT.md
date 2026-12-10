# Cartografie HTTPS — review scoped e composizione cache

10/12/2026. HEAD pre-pass 66af66a6aaa8a460e4921a09b7d7edbd32792499 verificata via git ls-remote da Windows. Build337 LIVE invariata; QA GPS-REC-HUD-A operatore PENDING. Nessuna mutazione produzione, privilegi, rete o monolite.

## Review GPT scoped (Regola B, DELICATO rete/tile/proxy/OPSEC)

Input fissati a FULL SHA Git e hash verificati. Reviewer esterno non eseguito. Esito sul candidato diagnostico, non su un futuro bundle release.
- Nuovo namespace sul solo Origin HTTPS canonico, destinazione fissa al proxy tile tailnet esistente; nessun nuovo provider. Legacy HTTP/file e overlay personali invariati; nessun fallback HTTP sul nuovo Origin.
- ForceOffline, consensi distinti, tileFetchAllowed, cache key e fetch/render invariati; inversione delta frontend ricostruisce Build337 esatta. Allowlist route/metodo/coordinate, Host/Origin, no credenziali/redirect, MIME/signatura/limite e no-store; common Nginx invariato, watchdog R2 riusato.
- Edge Windows isolato: 8/8 PASS, documento candidato e due JPEG sintetici soddisfatti via CDP, 55 richieste bloccate, zero tile inattese/eccezioni/errori intercettazione. Verificati readiness, Google/Bing, forceOffline e consensi distinti, placeholder cache miss, decoding tile, assenza GPS/compass impliciti. Nessun provider contattato. [Ricevuta](BROWSER-RESULTS.json).
- Nginx VPS isolato precedente 25/25 PASS. Non prova LIVE o provider reali Nav/Sonar. Review scoped senza nuovo finding bloccante nel perimetro verificato; non sostituisce review finale del bundle release.

## Composizione cache

6/6 verifiche statiche PASS, watchdog identico e delta cache reversibile, validazioni tile invariate, If-None-Match limitato a /gis. [Manifest](COMPOSITION.json). File combinati non collaudati dinamicamente e non da installare ora. Cache separata, review OPSEC persistenza documento ancora pendente.

## DEPLOY HOLD

Cartografie prima, no-store invariato; solo file cartografia originali del [candidato](../2026-12-10-cartography-https-candidate/REPORT.md), hash proxy 9b5043243988ba8dfe53921cd13c9929ad6682072d877ef926dbbee4381dc430 e locations 4d6ea66262160fdee8b49fe05e19c86916d1c88eb0253e8895d9a73e663b499b. Non usare file combinati. Account SSH runtime non scrivibile sui target infra, helper runtime non applicabile. Serve canale amministrativo autorizzato; baseline hash, backup per-file, rollback, nginx -t e attivazione esclusiva proxy/Nginx, senza modifiche ACL/TLS/firewall/credenziali/privilegi. Prima nuove route HTTPS con fixture pubbliche, poi bundle runtime versione canonica e gate review. QA operatore GPS non acquisita. Nessun ripristino produzione attestato.
