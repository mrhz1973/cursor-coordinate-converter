# LAST_EXECUTION_REPORT

## A · Stato al 12 dicembre 2026

| Campo | Valore |
| --- | --- |
| BLOCK | GIS-ARTIFACT-RELEASE-A · GIS-V2-NET-CONSENT-A · DIAGNOSTIC routing |
| GATE | GIS_V2_TEST_ORIGIN_HOLD · LEGACY_RETIREMENT_EXECUTION_POLICY_BLOCKED |
| NEXT | Decisione sul confine TEST dopo le verifiche sui cookie e sul routing. WebKit visivo da completare quando disponibile. |
| LIVE | 337 fase 1 verificata nel pass precedente, nessun nuovo deploy |
| RUNTIME_CANDIDATE_SHA | 834dd3f4a20f3c63f3a6ba1434c7b9b30854f640 |
| Build / ID / blob | 341 · GIS-V2-NET-CONSENT-A · af89071bb5dcd35b7c2016a49b9f118c73432c16 · candidate/gis-v2-offline-341 · non installata |
| Runtime main | 339 · c6294bad03619dbd0a669bbea17b5aae48a583ab · 1fb4fb96af8e3dc706c98a273129e1773e2a22b5 · nessuna promozione |
| Esito | WAIT · routing remoto non ammesso su 9443, cookie condivisi, manca TLS TEST. |
| Working tree | main pulito prima dell’autosync |
| real_task_commit | b9b3de55de8919ed7a256092ae5363093c711ec2 |
| REMOTE_HEAD_AT_EVIDENCE_TIME | b9b3de55de8919ed7a256092ae5363093c711ec2 |
| previous_report_container | 9d9459ecfefaf383c56d28a02a4ec05b5916382c |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

## B · Riepilogo completo

1. [Decisione aperta](../orchestrator/inbox/2026-12-12_1116_gis-v2-routing.md) · [TASK DELTA e finding](../orchestrator/evidence/2026-12-12-gis-v2-routing/REPORT.md) · [Ricevuta](../orchestrator/evidence/2026-12-12-gis-v2-routing/routes.json) · [Handoff precedente](https://github.com/mrhz1973/cursor-coordinate-converter/blob/9d9459ecfefaf383c56d28a02a4ec05b5916382c/docs/runtime/LAST_EXECUTION_REPORT.md). Ingresso riconciliato su 9d9459ecfefaf383c56d28a02a4ec05b5916382c per Windows e Mac, checkout puliti, ramo 341 immutato. Nessuna WU attiva. Nuova verifica locale circoscritta al nome privato esistente sulla porta indicata dall’operatore.
2. [Script di controllo](../hosting/gis-runtime-artifact/v2/check_routes341.cjs) su Windows con Node 24.24.0. Verificati ref, blob e SHA-256 del monolite 341. Sono eseguite in memoria le funzioni originali di scelta dell’origine, costruzione URL e ammissione alla rete. Primo tentativo incompleto per dipendenze del controllo loopback, poi verifica finale 12/12 su tre porte e quattro modalità. Nessun servizio contattato dalla prova, nessuna ripetizione delle suite invariate.
3. Su 9443 routingEndpointForProvider e routingOrsEndpoint restituiscono destinazioni vuote. routingNetworkGateGraphhopper e routingNetworkGateOrs negano il servizio remoto anche dopo consenso. Nessun ripiego automatico su 443 nei percorsi verificati. Destinazioni D-Flight e tile legate al nome host con porte proprie. Nessuna attestazione di servizio operativo. Restano il limite dei cookie condivisi e l’assenza di un endpoint TLS TEST alla verifica precedente.
4. Restano validi il [rapporto della candidata](../orchestrator/evidence/2026-12-12-gis-v2-consent/REPORT.md) e la [review GPT sostitutiva scoped](../orchestrator/evidence/2026-12-12-gis-v2-consent/REVIEW.md). Edge Windows e Mac 12/12 per piattaforma sul laboratorio, WebKit visivo INCOMPLETE. Alle 11:12 UTC il Mac era ancora bloccato con pacchetto presente. Nessuna nuova ABQA richiesta da questo delta diagnostico senza variazioni al runtime. Nessuna QA operatore o LIVE, review esterna pendente.
5. Su main modifica della sola riga NEXT di FRONTIER, script, relazione e ricevuta JSON. Nessuna modifica al runtime, i18n, pin, dati personali, VPS o servizi. Nessuna Actions, R2 in STOP. Sintassi Node, JSON, link e git diff --check superati. Autosync limitato a latest, singolo inbox e questo rapporto. Riscontro finale del contenitore EXTERNAL_ONLY. Nessun finito.
6. Il prossimo passo richiede la decisione sul confine di TEST. Preferibile nome privato dedicato sullo stesso VPS, con verifica dei cookie di dominio, TLS proprio e controllo delle funzionalità attese per TEST. Restano distinti l’autorizzazione all’installazione, le prove effettive di pubblicazione, backup e rollback, i controlli sui dispositivi e la decisione di rilascio. Non trasferire la qualifica dei vecchi pacchetti alla 341.

### STATO FRESCO DA ORIGIN prima di F3

origin/main b9b3de55de8919ed7a256092ae5363093c711ec2 coincide con HEAD locale e tracking. Branch main, git status --short e git diff --stat vuoti. Build336 ultima CLOSED, 337 LIVE, 341 isolata per TEST. [FRONTIER](../FRONTIER.md) prevale.

## C · Output Git prima dell’autosync

```text
b9b3de5 GIS V2: verify 341 routing gates for the proposed TEST port without network [skip ci]
9d9459e GIS V2: sync 341 candidate evidence and TEST origin decision gate [skip ci]
ab55d1f GIS V2: qualify isolated 341 offline consent and TLS lab, hold shared-cookie TEST origin [skip ci]
1bb37c5 GIS V2: sync browser finding, TLS evidence and scope for continuation [skip ci]
dbcf503 GIS V2: qualify local HTTPS, origin isolation and rollback; record boot network finding [skip ci]
b9b3de55de8919ed7a256092ae5363093c711ec2
b9b3de55de8919ed7a256092ae5363093c711ec2
main
b9b3de55de8919ed7a256092ae5363093c711ec2 GIS V2: verify 341 routing gates for the proposed TEST port without network [skip ci]

 docs/FRONTIER.md                                   |   2 +-
 .../gis-runtime-artifact/v2/check_routes341.cjs    |  94 +++++++++++++++++
 .../evidence/2026-12-12-gis-v2-routing/REPORT.md   |  32 ++++++
 .../evidence/2026-12-12-gis-v2-routing/routes.json | 112 +++++++++++++++++++++
 4 files changed, 239 insertions(+), 1 deletion(-)
b9b3de55de8919ed7a256092ae5363093c711ec2	refs/heads/main
```
