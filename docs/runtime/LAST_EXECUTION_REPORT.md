# LAST_EXECUTION_REPORT

## A · Stato al 14 dicembre 2026, ora di Amman

| Campo | Valore |
| --- | --- |
| BLOCK | GIS-LAST-GPS-A · DELICATO |
| GATE | BUILD343_MAIN_INTEGRATION_PASS_SCOPED · ROLLBACK_337_ERASURE_HOLD · GPS_ROLLBACK_PREPARATION_PASS_SCOPED · NETWORK_337_HOLD · STATIC_TRANSFER_LOCAL_PASS_SCOPED · REVIEW_GPT_SOSTITUTIVA_PASS_SCOPED · EXTERNAL_REVIEW_POST_HOC_PENDING · PHASE2_HOLD · LEGACY_RETIREMENT_EXECUTION_POLICY_BLOCKED |
| NEXT | Anteprima esclusa dalla 343 integrata. Decisione di identità prima di ogni integrazione. Restano rete al ripristino, migrazione, autorizzazione e QA effettive. R2 STOP. |
| LIVE | 337 fase 1 · 02b5a7b80305057300b66047eaa940a59127281e · SHA-256 40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960 · ultimo riscontro mobile positivo |
| RUNTIME_CANDIDATE_SHA | 42002ad5b2779d4d4b58e612a2033bd4336141d8 |
| Build / ID / blob | 343 · GIS-LAST-GPS-A · f607854efd37748f09f7d8ff4c3150ae08d6342b · candidate/gis-last-gps-343 · in main |
| Runtime main | 343 · merge 6a441bb860cbe7ab13ea4360b4eaeaca444eb3c7 · SHA-256 320215580a64b9d91b768331a9243ee83b2e7785c9bbcce5b403e8c36f2867a2 · 11575068 byte |
| Commit prove vincolate | d797fa2370ae21ecb2af98b53bac7dcbc77b86b8 · 43 prove esatte |
| Esito | Correzione GPS preparata e provata su copie temporanee. 337 LIVE confermata in sola lettura da Windows e Mac. Nessun permesso di rilascio. |
| Working tree | Windows e Mac puliti su main al commit tecnico prima di F3 |
| real_task_commit | 7a1269714eba2074cd3fb291ae15fc54bae4ad4e |
| REMOTE_HEAD_AT_EVIDENCE_TIME | 7a1269714eba2074cd3fb291ae15fc54bae4ad4e |
| previous_report_container | ad1dc261133e14af970ce57710a69efd4c178dcc |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

## B · Riepilogo completo

**Ho preparato e provato la correzione.** Nelle prove, riaprendo normalmente GIS la mappa è tornata sull’ultimo punto GPS. Tornando alla 337 è stato dimenticato solo quel punto. Waypoint, tracce, poligoni, mappe offline e registrazione in pausa sono rimasti disponibili.

Il punto viene dimenticato quando il dispositivo apre la 337 e riesce a salvare. Se il telefono è spento, il solo ripristino del server non può cancellarlo. Ho verificato il comportamento su Edge in Windows e macOS e su WebKit sul Mac, con dati simulati. Manca la prova su iPhone fisico.

**[Apri GIS sull’iPhone](https://ionos-n8n-new.tailc01234.ts.net/gis)** con Tailscale attivo. Sul VPS resta la 337. La 343 è ancora l’unico aggiornamento previsto. I controlli accettano il suo file originale e rifiutano la copia modificata. La [correzione e le prove](https://github.com/mrhz1973/cursor-coordinate-converter/blob/7a1269714eba2074cd3fb291ae15fc54bae4ad4e/docs/orchestrator/evidence/2026-12-14-gis-gps-rollback-prep/REPORT.md) sono su GitHub, Windows e Mac. Ho corretto e provato in locale anche l’interruzione dei download lenti sul collegamento interno. Nessuna GitHub Actions.

**Il rilascio resta sospeso.** Per integrare la correzione serve decidere se il file corretto debba sostituire la 343 come unico prossimo aggiornamento. Restano da risolvere le richieste di rete della 337 al ripristino e da completare la verifica amministrativa del VPS, il ripristino reale e la firma indipendente.

Il controllo automatico ha bloccato per policy la cancellazione di una cartella temporanea della prima prova su Windows. I processi sono chiusi e nella cartella sono rimasti solo dati di prova.

### Esecuzione e autosync

1. [Ingresso](https://github.com/mrhz1973/cursor-coordinate-converter/blob/ad1dc261133e14af970ce57710a69efd4c178dcc/docs/runtime/LAST_EXECUTION_REPORT.md) e [prima qualifica](https://github.com/mrhz1973/cursor-coordinate-converter/commit/c1e42273899de062d3e3aabf4ebe600721b75236), 24 file, 1 087 aggiunte e 34 rimozioni. [Risultati](../orchestrator/evidence/2026-12-14-gis-v2-restore-343/REPORT.md) e [revisione](../orchestrator/evidence/2026-12-14-gis-v2-restore-343/REVIEW.md). Credenziali ordinarie GIS, nessuna scrittura sul VPS. 337 HTTPS completa su Windows e Mac. Interruzione sul percorso HTTP diretto. Candidato statico della fase 2 con scritture da 32 KiB, limiti immutati, 337 e 343 integre a 512 KiB/s. Tredici configurazioni rifiutate. Undici casi per il consenso alla rete della 343 su ciascun sistema.
2. Ripristino 337 dopo la 343 esatta. Dati GIS recuperati, rischio confermato di riapertura sul punto dopo azzeramento nella 337. L’operatore ha approvato la preparazione della correzione che dimentica soltanto l’ultimo punto GPS al ripristino. Nessun cambio della candidata, nessun rilascio. [Delta tecnico](https://github.com/mrhz1973/cursor-coordinate-converter/commit/7a1269714eba2074cd3fb291ae15fc54bae4ad4e) con 16 file, 643 aggiunte e 22 rimozioni. [Prove](../orchestrator/evidence/2026-12-14-gis-gps-rollback-prep/REPORT.md) e [revisione](../orchestrator/evidence/2026-12-14-gis-gps-rollback-prep/REVIEW.md). Diciassette controlli Edge per piattaforma e nove su WebKit Mac. Resta il rilievo sulla rete implicita della 337. Prove esclusivamente sintetiche. Rimozione separata di una cartella temporanea Windows negata dalla verifica automatica, prove finali con pulizia confermata.
3. Il Mac sincronizzato ha riconfermato 12 impronte, l’identità accettata e il rifiuto dell’anteprima con l’identità della 343. Inversione del delta esatta. Il file firmabile resta quello integrato in precedenza. Nessun uso della variante per le prove di produzione. Installazione, pubblicazione ordinaria, parità, backup e recupero reali, QA operatore e firma restano da qualificare.
4. Solo questo rapporto, l’inbox e [latest](../orchestrator/latest.md) nell’autosync finale. Verifica dei percorsi, identità del runtime, diff pulito e assenza di workflow prima dei push. Nessuna GitHub Actions. R2 ferma senza tentativi, aggiramenti o delega. Nessun avanzamento amministrativo.

### Stato fresco da origin prima di F3

- origin/main HEAD `7a1269714eba2074cd3fb291ae15fc54bae4ad4e`
- Main sincronizzato e pulito su entrambi i computer. Stato breve e statistiche del diff vuoti. Ultima chiusa 336, LIVE 337, prossima autorizzata per la sola preparazione 343.
- WAIT per la decisione sulla modifica dei byte. Restano anche i vincoli della fase 2. Il commit finale del rapporto viene verificato esternamente dopo il push.

## C · Output Git al commit tecnico

Ordine di esecuzione `git log --oneline -5`, `git status --short`, `git rev-parse HEAD`, `git rev-parse origin/main`, `git branch --show-current`, `git show --stat --format='%H %s' HEAD`, `git ls-remote origin refs/heads/main`.

```text
7a12697 GIS: prepare reversible GPS rollback change separately from 343 and check Edge and WebKit [skip ci]
c1e4227 GIS: qualify 343 rollback data, hold erasure and bound static response writes [skip ci]
ad1dc26 GIS: sync 343 as the only next release and record final local rollback [GPS] [skip ci]
61b06c4 GIS: require exact 343 over migrated 337 and verify 43 evidence digests, rollback and delivery [skip ci]
d797fa2 GIS: confirm integrated 343 package, backup and automatic recovery over 337 on Mac [skip ci]
7a1269714eba2074cd3fb291ae15fc54bae4ad4e
7a1269714eba2074cd3fb291ae15fc54bae4ad4e
main
7a1269714eba2074cd3fb291ae15fc54bae4ad4e GIS: prepare reversible GPS rollback change separately from 343 and check Edge and WebKit [skip ci]

 docs/FRONTIER.md                                   |   6 +-
 .../production-candidate/PROCEDURE.md              |   2 +-
 docs/hosting/gis-runtime-artifact/v2/SINGLE.md     |   2 +
 .../gis-runtime-artifact/v2/browser_qa341.cjs      |   2 +-
 .../gis-runtime-artifact/v2/check_reopen343.cjs    | 145 +++++++++++++++++++++
 .../gis-runtime-artifact/v2/rehearse341.cjs        |   9 +-
 .../v2/reopen_after_rollback.patch                 | 125 ++++++++++++++++++
 .../hosting/gis-runtime-artifact/v2/restore343.cjs |  24 +++-
 .../gis-runtime-artifact/v2/webkit_writers341.py   |  48 ++++++-
 .../v2/webkit_writers341.swift                     |  35 ++++-
 .../2026-12-14-gis-gps-rollback-prep/REPORT.md     |  46 +++++++
 .../2026-12-14-gis-gps-rollback-prep/REVIEW.md     |   9 ++
 .../2026-12-14-gis-gps-rollback-prep/edge-mac.json |  65 +++++++++
 .../2026-12-14-gis-gps-rollback-prep/edge-win.json |  65 +++++++++
 .../integrity.json                                 |  49 +++++++
 .../webkit-mac.json                                |  33 +++++
 16 files changed, 643 insertions(+), 22 deletions(-)
7a1269714eba2074cd3fb291ae15fc54bae4ad4e	refs/heads/main
```
