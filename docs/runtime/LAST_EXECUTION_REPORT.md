# LAST_EXECUTION_REPORT

## A · Stato al 12 dicembre 2026

| Campo | Valore |
| --- | --- |
| BLOCK | GIS-ARTIFACT-RELEASE-A · GIS-V2-NET-CONSENT-A · DELICATO |
| GATE | FINDING_RECOVERY_337_NETWORK_INDICATOR · WEBKIT_VISIBLE_PASS_SCOPED · MAIN_341_LOCAL_PACKET_PASS_SCOPED · RELEASE_AUTHORITY_REPIN_341_PASS_SCOPED · PHASE2_HOLD · LEGACY_RETIREMENT_EXECUTION_POLICY_BLOCKED |
| NEXT | Riprendere la qualifica della fase 2 con la 337 solo dopo un cambiamento effettivo del vincolo amministrativo. R2 resta ferma. |
| LIVE | 337 fase 1 · 02b5a7b80305057300b66047eaa940a59127281e · invariata |
| RUNTIME_CANDIDATE_SHA | 834dd3f4a20f3c63f3a6ba1434c7b9b30854f640 |
| Build / ID / blob | 341 · GIS-V2-NET-CONSENT-A · af89071bb5dcd35b7c2016a49b9f118c73432c16 · candidate/gis-v2-offline-341 · non installata |
| Runtime main | 341 · merge 1944cb28520ed9621d4c1b1fba468d2259cdd626 · af89071bb5dcd35b7c2016a49b9f118c73432c16 |
| Esito | WAIT · regola della prima pubblicazione 341 verificata in locale. Nessun rilascio. |
| Working tree | Windows e Mac main puliti e sincronizzati al commit tecnico prima di F3. |
| real_task_commit | 2cf6d2cb3a5c5a94e68ec6d979e017f9908a853d |
| REMOTE_HEAD_AT_EVIDENCE_TIME | 2cf6d2cb3a5c5a94e68ec6d979e017f9908a853d |
| previous_report_container | 9df962eb306f12c32024e916873858543b47e2a9 |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

## B · Riepilogo completo

1. [Ingresso](https://github.com/mrhz1973/cursor-coordinate-converter/blob/9df962eb306f12c32024e916873858543b47e2a9/docs/runtime/LAST_EXECUTION_REPORT.md) · [TASK DELTA](../orchestrator/evidence/2026-12-12-gis-v2-pin-341/REPORT.md) · [Handoff](../orchestrator/inbox/2026-12-12_1617_gis-v2-pin-341.md). Nessuna WU attiva. All’ingresso GitHub, Mac e Windows allineati su 9df962eb306f12c32024e916873858543b47e2a9. L’operatore ha autorizzato l’aggiornamento della regola per la sola 341 e la verifica locale. Una versione accessibile sul VPS e un solo indirizzo. Nessuna pubblicazione o installazione autorizzata.
2. [Commit tecnico](https://github.com/mrhz1973/cursor-coordinate-converter/commit/2cf6d2cb3a5c5a94e68ec6d979e017f9908a853d). [Autorità candidata](../hosting/gis-runtime-artifact/release_authority.py) e [verifica 341](../hosting/gis-runtime-artifact/verify_build341_evidence.py). Identità esatta della base 337 e della sorgente 341. Esclusione di 338/339/340 come alternative o basi intermedie. Conservati i sei digest precedenti, aggiunte 15 prove della 341. Verifica degli oggetti Git in entrambe le revisioni, 18 modifiche inverse e catena storica 339 → 338 → 337. Nessuna modifica a byte della 341, requisiti di firma, migrazione, disponibilità, backup o protezione dei dati. [Manifest](../hosting/gis-runtime-artifact/production-candidate/MANIFEST.json) e [inventario](../hosting/gis-runtime-artifact/production-candidate/SHA256.json) aggiornati con le variazioni locali separate dalla base Linux storica.
3. [Prove Mac](../orchestrator/evidence/2026-12-12-gis-v2-pin-341/QA-MAC.json) 4/4 PASS scoped. Controllo della regola con Git reale, rifiuto di fiducia invalida e migrazione assente, 42 rifiuti su file obbligatori mancanti o alterati, controllo di versioni e identità, scadenza, HEAD e byte. Esito positivo in memoria con firma, migrazione e disponibilità simulate. Verifica dell’elenco dei moduli e scambio locale 337 → 341 → 337 con sei risorse, 22 hash, 12 richieste GET/HEAD e nove percorsi negati. Prova distinta del flusso successivo con dati inventati e chiave effimera rimossa, nessuna firma della candidata. Avvio del modulo generico senza casi e timeout precedente all’esecuzione documentati, una sola esecuzione effettiva con unittest. Nessuna ripetizione delle suite browser.
4. [Review interna](../orchestrator/evidence/2026-12-12-gis-v2-pin-341/REVIEW.md), review esterna pendente. Verificati su Windows file in indice contro i dieci hash Mac, 22 hash inventario, ambito del diff, sintassi, JSON, 121 collegamenti e git diff --check. Dopo il push verificati gli stessi byte sul Mac, il controllo iniziale di [qualify_main341.py](../hosting/gis-runtime-artifact/v2/qualify_main341.py) sul nuovo manifest e i cinque file secondari. Rimossa la directory temporanea. Il pacchetto privato deve avere observed_local_main coerente con GitHub anche dopo F3. Nessuna Actions, modifica al VPS o utilizzo della chiave dell’operatore.
5. La [fase 2](../hosting/gis-runtime-artifact/production-candidate/PHASE2-TRANSITION.md) resta in attesa del superamento effettivo del [blocco amministrativo](../orchestrator/evidence/2026-12-12-legacy-retirement-admin-block/REPORT.md). R2 in STOP senza ulteriori tentativi, aggiramento o delega. Restano review completa, trust e migrazione effettivi sulla 337, HTTPS, pubblicazione ordinaria, backup e rollback verificati sul server, valutazione del [limite di rete al recupero](../orchestrator/evidence/2026-12-12-gis-v2-single/FALLBACK.md), decisione indipendente e QA sul campo. Il [GPS in pagina nascosta](../orchestrator/evidence/2026-12-12-gis-v2-single/FIELD.md) è ancora sospeso. Nessuna dichiarazione di completamento del Goal.

### STATO FRESCO DA ORIGIN prima di F3

origin/main 2cf6d2cb3a5c5a94e68ec6d979e017f9908a853d coincide con HEAD e tracking su Windows e Mac al termine del passaggio tecnico. Branch main puliti. 336 ultima CLOSED, 337 LIVE, 338 e 339 storiche, 340 sviluppo separato, 341 unica candidata in main e primo riferimento di rilascio. [FRONTIER](../FRONTIER.md) prevale. Autosync limitato a latest, inbox e rapporto. Verifica del contenitore esterna.

## C · Output Git prima dell’autosync

```text
2cf6d2c GIS V2: require the exact 341 after migrated 337 and verify the release rule on Mac [skip ci]
9df962e GIS V2: sync merged 341 candidate and local publisher evidence [skip ci]
bcd4df0 GIS V2: qualify the merged 341 packet, publisher and TLS rollback on Mac [skip ci]
1944cb2 GIS V2: integrate the exact tested Build341 candidate for local qualification [skip ci]
7f37db2 GIS V2: sync visible WebKit receipt and integration boundary [skip ci]
2cf6d2cb3a5c5a94e68ec6d979e017f9908a853d
2cf6d2cb3a5c5a94e68ec6d979e017f9908a853d
main
2cf6d2cb3a5c5a94e68ec6d979e017f9908a853d GIS V2: require the exact 341 after migrated 337 and verify the release rule on Mac [skip ci]

 docs/FRONTIER.md                                   |  10 +-
 .../gis-runtime-artifact/INTEGRATION-CANDIDATE.md  |   6 +-
 .../production-candidate/CUTOVER-DECISIONS.md      |   4 +
 .../production-candidate/MANIFEST.json             |  20 +--
 .../production-candidate/PHASE2-TRANSITION.md      |  14 +-
 .../production-candidate/PROCEDURE.md              |  18 ++-
 .../production-candidate/SHA256.json               |  16 +-
 .../gis-runtime-artifact/release_authority.py      |  15 +-
 .../test_build341_first_release.py                 | 128 +++++++++++++++
 .../gis-runtime-artifact/test_phase2_transition.py |  22 ++-
 .../test_production_candidate.py                   |   4 +-
 .../gis-runtime-artifact/test_release_authority.py |   5 +-
 docs/hosting/gis-runtime-artifact/v2/SINGLE.md     |   2 +-
 .../gis-runtime-artifact/v2/qualify_main341.py     |  27 ++--
 .../verify_build339_evidence.py                    |  27 ++--
 .../verify_build341_evidence.py                    | 179 +++++++++++++++++++++
 .../evidence/2026-12-12-gis-v2-pin-341/QA-MAC.json |  74 +++++++++
 .../evidence/2026-12-12-gis-v2-pin-341/REPORT.md   |  38 +++++
 .../evidence/2026-12-12-gis-v2-pin-341/REVIEW.md   |  18 +++
 19 files changed, 553 insertions(+), 74 deletions(-)
2cf6d2cb3a5c5a94e68ec6d979e017f9908a853d	refs/heads/main
```
