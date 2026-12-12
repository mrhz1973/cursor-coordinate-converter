# LAST_EXECUTION_REPORT

## A · Stato al 12 dicembre 2026

| Campo | Valore |
| --- | --- |
| BLOCK | GIS-ARTIFACT-RELEASE-A · GIS V2 locale |
| GATE | GIS_V2_LOCAL_REHEARSAL_PASS_SCOPED · LEGACY_RETIREMENT_EXECUTION_POLICY_BLOCKED |
| NEXT | Qualifica installazione iniziale e separazione origine TEST. R2 ferma. |
| LIVE | Build337 fase 1 ultima attestata. Nessun deploy. |
| RUNTIME_CANDIDATE_SHA | c6294bad03619dbd0a669bbea17b5aae48a583ab |
| Build / ID / blob | 339 · GPS-REC-HUD-A · 1fb4fb96af8e3dc706c98a273129e1773e2a22b5 |
| Esito | Localmente 6/6, 18 file verificati. Produzione HOLD. |
| Working tree | main pulito prima di autosync |
| real_task_commit | dbf9321028fb01b8f828e8e22737d2237064e1bf |
| REMOTE_HEAD_AT_EVIDENCE_TIME | dbf9321028fb01b8f828e8e22737d2237064e1bf |
| previous_report_container | 21e31ea08398582b98cc5c1789f85da7fd049e85 |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

[Inbox](../orchestrator/inbox/2026-12-12_0143_gis-v2-local.md) · [Stato operativo](../FRONTIER.md)

## B · Riepilogo completo

1. Mandato operatore del 12 dicembre 2026. Nuovi file per lo stesso VPS senza acquisto o reinstallazione, separazione dalla Build337. Avviata la qualifica locale. Rilascio e fase 2 restano sospesi.
2. Commit dbf9321028fb01b8f828e8e22737d2237064e1bf. Due script Python in docs/hosting/gis-runtime-artifact per preparare le copie a SHA esatto e provare due siti su porte loopback temporanee. Aggiunti V2-LOCAL.md e rapporto con prove. In FRONTIER aggiornato soltanto NEXT con rinvio alla versione storica per preservare le istruzioni antecedenti.
3. Inventario della base di ingresso 21e31ea08398582b98cc5c1789f85da7fd049e85 su GitHub. 3.411 file e 70 rami remoti rilevati. Lettura selettiva di metodo e infrastruttura. Nessuna attestazione di revisione integrale di ogni file o ramo. Nessun workflow presente nell'albero di main verificato prima del push. Nessuna Actions avviata. Runtime HTML, i18n, impostazioni e dati browser invariati.
4. Mac, Python 3.13.0. Parsing dei due script riuscito. Suite finale 6/6, HTTP su loopback, 337 → 339 e ripristino 337 dopo errore simulato, 340 su origine locale separata. Inventario e digest dei 18 file in tre copie verificati indipendentemente. Git reale, permessi di prova a singolo utente, approvazione e TLS simulati. Nessuna autorizzazione di rilascio prodotta. ABQA del prodotto non applicabile a questo passaggio infrastrutturale, nessuna QA operatore dedotta. Review di produzione ancora aperta.
5. SSH ordinaria in lettura. Servizio attivo, /opt non scrivibile dal proponente, percorso V2 non visibile. Nessun trasferimento, esecuzione R2, cambio di servizio o accesso amministrativo. La Build337 resta l'ultima versione attestata in produzione. Build339 prima candidata, Build340 sul ramo separato e3d9d0ff97edd1f163ba61712880ead7d09acc67. Nessuna promozione.
6. Prossimo passo. Qualificare il perimetro GIS della configurazione iniziale e l'origine separata TEST prima di qualsiasi installazione. Nessun aggiramento dello STOP R2 e nessun intervento sui servizi condivisi. Limiti e dettagli nella [ricevuta](../orchestrator/evidence/2026-12-12-gis-v2-local/REPORT.md).
7. Autosync limitato a latest, inbox e al presente rapporto. Git status pulito dopo il commit operativo, HEAD locale e remoto concordi prima del contenitore. Il commit di autosync e la verifica di pubblicazione finale sono esterni.

## C · Output Git prima del commit di autosync (latest già aggiornato nel worktree)


```text
dbf9321 GIS: rehearse independent sites and verified local rollback on pinned builds [skip ci]
21e31ea GIS docs: record project settings and direct execution checks [skip ci]
dcd9938 GIS docs: align project instructions and archives with direct execution [skip ci]
da4ce77 GIS: record successful SSH authentication and blocked administrative execution
29fb2a3 GIS: stop legacy retirement retries pending SSH diagnosis
 M docs/orchestrator/latest.md
dbf9321028fb01b8f828e8e22737d2237064e1bf
dbf9321028fb01b8f828e8e22737d2237064e1bf
main
dbf9321028fb01b8f828e8e22737d2237064e1bf GIS: rehearse independent sites and verified local rollback on pinned builds [skip ci]

 docs/FRONTIER.md                                   |   2 +-
 docs/hosting/gis-runtime-artifact/V2-LOCAL.md      |  31 ++++
 .../gis-runtime-artifact/prepare_v2_local.py       | 129 +++++++++++++++++
 docs/hosting/gis-runtime-artifact/test_v2_local.py | 161 +++++++++++++++++++++
 .../evidence/2026-12-12-gis-v2-local/REPORT.md     |  35 +++++
 5 files changed, 357 insertions(+), 1 deletion(-)
dbf9321028fb01b8f828e8e22737d2237064e1bf	refs/heads/main
```
