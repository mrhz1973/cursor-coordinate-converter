# LAST_EXECUTION_REPORT

## A · Stato al 13 dicembre 2026, ora di Amman

| Campo | Valore |
| --- | --- |
| BLOCK | GIS-HTTPS-DELIVERY-A · GPS-REC-HUD-A · DELICATO |
| GATE | RELEASE_AUTHORITY_REPIN_342_PASS_SCOPED · LIVE_337_PARTIAL_RESPONSE_REPRODUCED · GIS_DELIVERY_CANDIDATE_LOCAL_ROLLBACK_PASS_SCOPED · LEGACY_TAB_OVERWRITE_REMAINS · FINDING_RECOVERY_337_NETWORK_INDICATOR · PHASE2_HOLD · LEGACY_RETIREMENT_EXECUTION_POLICY_BLOCKED |
| NEXT | Applicazione distinta da valutare per il solo proxy GIS, con controllo di capacità, ripristino e verifica HTTPS. Fase 2 sospesa e R2 ferma. |
| LIVE | 337 fase 1 · 02b5a7b80305057300b66047eaa940a59127281e · GET HTTPS verificato dal Mac e da Windows, SHA-256 40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960 |
| RUNTIME_CANDIDATE_SHA | fdf93c76bbeaf5985129b2d7b700e3cc34a910e4 |
| Build / ID / blob | 342 · GIS-V2-PROFILE-WRITER-A · 93ab862450a13121e45a95a78fe1b1e0a8985092 · candidate/gis-v2-writer-342 · in main |
| Runtime main | 342 · merge fda5c765e6bd262914053a903eb5afb276404697 · SHA-256 1b32bba39dad5ab5a1b25bda4076c0a14c845d417edaca6dbc71128f065f2be9 · 11570852 byte |
| Esito | WAIT · candidato preparato e ripristino locale verificato, applicazione al VPS non autorizzata |
| Working tree | Windows e Mac su main puliti al commit tecnico prima di F3 |
| real_task_commit | b5f3dc032004685d9bdc415447e6b7c071479263 |
| REMOTE_HEAD_AT_EVIDENCE_TIME | b5f3dc032004685d9bdc415447e6b7c071479263 |
| previous_report_container | c2fa665f71a8b91f60046e8e09a345e011d625e1 |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

## B · Riepilogo completo

1. [Ingresso](https://github.com/mrhz1973/cursor-coordinate-converter/blob/c2fa665f71a8b91f60046e8e09a345e011d625e1/docs/runtime/LAST_EXECUTION_REPORT.md) · [TASK DELTA](../orchestrator/evidence/2026-12-13-gis-v2-delivery/REPORT.md) · [Handoff](../orchestrator/inbox/2026-12-13_0951_gis-v2-delivery.md). Operatore favorevole a preparazione e prove isolate del solo invio GIS, incluso il ripristino. Nessuna WU attiva. Accesso ordinario di sola lettura al VPS. [Impronte](../orchestrator/evidence/2026-12-13-gis-v2-delivery/IDENTITY.json) di proxy e Nginx confrontate con Git e ricontrollate al termine. Nessun servizio modificato o riavviato.
2. [Commit tecnico](https://github.com/mrhz1973/cursor-coordinate-converter/commit/b5f3dc032004685d9bdc415447e6b7c071479263) · [Review GPT sostitutiva](../orchestrator/evidence/2026-12-13-gis-v2-delivery/REVIEW.md) scoped, esterna post-hoc pending. Il [pacchetto](../hosting/gis-runtime-artifact/v2/gis_delivery/README.md) prepara la modifica sulla copia esatta in uso. Controlli su metodo, nome canonico, servizio, stato 200, tipo HTML e completezza del corpo. Invio progressivo con limite d’inattività preesistente, tetto complessivo di 60 secondi e chiusura senza secondo messaggio HTTP. Verificate impronte in entrambe le direzioni. Quattro file del pacchetto locale identici sui due computer.
3. [Mac](../orchestrator/evidence/2026-12-13-gis-v2-delivery/QA-MAC.json). Con il codice originale, interruzione a 7.202.664 byte e risposta 504 aggiunta in coda. Correzione con 337 integra in 8,861 s e 342 integra in 8,876 s alla velocità imposta. Seconda richiesta completata durante il primo trasferimento. Connessione ferma chiusa a circa cinque secondi, poi disconnessione e recupero. Controllo negativo indotto, sostituzione atomica dal backup, nuovo processo, 337 integra a velocità normale e riproduzione del difetto precedente nella prova lenta. TLS locale verificato con ponte che simula Nginx.
4. [Windows](../orchestrator/evidence/2026-12-13-gis-v2-delivery/QA-WINDOWS.json). Primo confronto non conclusivo perché la coda locale permette di completare il trasferimento originale. Compatibilità, due trasferimenti lenti integri, arresto, disconnessione e ripristino verificati separatamente. Su ciascun computer 15 casi di instradamento, 5 di scrittura e 5 di integrità. Su Windows 21 controlli storici superati, uno escluso per il file esterno della 277 assente. Indirizzi e limiti confrontati direttamente.
5. Monolite, traduzioni, dati browser, cartografia, GPS, regola di pubblicazione 342 e fiducia di sistema invariati. Nessuna nuova build applicativa. Nessuna QA fisica o operatore richiesta per il solo confronto di byte. Difetto ancora possibile in produzione. Prima di applicare occorrono autorizzazione separata, procedura verificata sul sistema previsto, capacità e controlli HTTPS. Fase 2 sospesa. [Blocco amministrativo](../orchestrator/evidence/2026-12-12-legacy-retirement-admin-block/REPORT.md) invariato. R2 in STOP senza nuovo tentativo, aggiramento o delega. Nessuna Actions. Goal aperto.

### STATO FRESCO DA ORIGIN prima di F3

origin/main b5f3dc032004685d9bdc415447e6b7c071479263 coincide con HEAD e tracking locali su entrambi i computer, alberi di lavoro puliti. Verificati undici file e le impronte degli strumenti usati in laboratorio. 336 ultima CLOSED, 337 LIVE, 338 e 339 storiche, 340 sviluppo separato, 341 precedente, 342 unica candidata applicativa in main. [FRONTIER](../FRONTIER.md) prevale. Autosync limitato a latest, inbox e rapporto. Verifica successiva esterna.

## C · Output Git prima dell’autosync

```text
b5f3dc0 GIS: isolate progressive page delivery and verify rollback on the pinned proxy [skip ci]
c2fa665 GIS V2: sync partial response diagnosis and isolated delivery evidence [skip ci]
bd6dec0 GIS V2: trace incomplete 337 transfers and reproduce blue startup in Edge [skip ci]
0e7efa8 GIS V2: sync the Build342 release rule and live 337 startup observations [skip ci]
d7849f4 GIS V2: bind the first release to Build342 and document private web startup timings [skip ci]
b5f3dc032004685d9bdc415447e6b7c071479263
b5f3dc032004685d9bdc415447e6b7c071479263
main
b5f3dc032004685d9bdc415447e6b7c071479263 GIS: isolate progressive page delivery and verify rollback on the pinned proxy [skip ci]

 docs/FRONTIER.md                                   |   6 +-
 .../gis-runtime-artifact/v2/gis_delivery/README.md |  27 ++
 .../v2/gis_delivery/delivery.patch                 |  86 +++++
 .../v2/gis_delivery/prepare.py                     | 101 ++++++
 .../v2/gis_delivery/rehearse.py                    | 354 +++++++++++++++++++++
 .../gis-runtime-artifact/v2/gis_delivery/verify.py | 213 +++++++++++++
 .../2026-12-13-gis-v2-delivery/IDENTITY.json       |  37 +++
 .../2026-12-13-gis-v2-delivery/QA-MAC.json         | 157 +++++++++
 .../2026-12-13-gis-v2-delivery/QA-WINDOWS.json     | 124 ++++++++
 .../evidence/2026-12-13-gis-v2-delivery/REPORT.md  |  49 +++
 .../evidence/2026-12-13-gis-v2-delivery/REVIEW.md  |  18 ++
 11 files changed, 1169 insertions(+), 3 deletions(-)
b5f3dc032004685d9bdc415447e6b7c071479263	refs/heads/main
```
