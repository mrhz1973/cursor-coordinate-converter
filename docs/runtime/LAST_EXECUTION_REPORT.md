# LAST_EXECUTION_REPORT

## A · Stato al 12 dicembre 2026

| Campo | Valore |
| --- | --- |
| BLOCK | GIS-ARTIFACT-RELEASE-A · GIS-V2-PROFILE-WRITER-A · DELICATO |
| GATE | BUILD342_PROFILE_WRITER_QA_PASS_SCOPED · BUILD342_WEBKIT_VISIBLE_PASS_SCOPED · LEGACY_TAB_OVERWRITE_REMAINS · BUILD342_MERGE_DECISION_PENDING · FINDING_RECOVERY_337_NETWORK_INDICATOR · PHASE2_HOLD · LEGACY_RETIREMENT_EXECUTION_POLICY_BLOCKED |
| NEXT | Decisione operatore per l’integrazione della sola 342 in main. Regola della prima pubblicazione e VPS invariati. R2 resta ferma. |
| LIVE | 337 fase 1 · 02b5a7b80305057300b66047eaa940a59127281e · ultima attestazione, nessuna operazione sul VPS |
| RUNTIME_CANDIDATE_SHA | fdf93c76bbeaf5985129b2d7b700e3cc34a910e4 |
| Build / ID / blob | 342 · GIS-V2-PROFILE-WRITER-A · 93ab862450a13121e45a95a78fe1b1e0a8985092 · candidate/gis-v2-writer-342 · non installata |
| Runtime main | 341 · merge 1944cb28520ed9621d4c1b1fba468d2259cdd626 · af89071bb5dcd35b7c2016a49b9f118c73432c16 |
| Esito | WAIT · candidata isolata verificata, precedente pagina in grado di sovrascrivere, nessun rilascio |
| Working tree | Windows e Mac su main puliti al commit tecnico prima di F3 |
| real_task_commit | 3d47d652e9e97644d7926f4ae85858964572d1cb |
| REMOTE_HEAD_AT_EVIDENCE_TIME | 3d47d652e9e97644d7926f4ae85858964572d1cb |
| previous_report_container | 35ba7f6e4f005e27b10d45d9fbd2a3d451bfcc65 |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

## B · Riepilogo completo

1. [Ingresso](https://github.com/mrhz1973/cursor-coordinate-converter/blob/35ba7f6e4f005e27b10d45d9fbd2a3d451bfcc65/docs/runtime/LAST_EXECUTION_REPORT.md) · [TASK DELTA](../orchestrator/evidence/2026-12-12-gis-v2-writer-342/REPORT.md) · [Handoff](../orchestrator/inbox/2026-12-12_1737_gis-v2-writer-342.md). Ripristinato il collegamento al Mac, avanzamento lineare alla versione GitHub 35ba7f6e4f005e27b10d45d9fbd2a3d451bfcc65. Nessuna WU attiva. Confermata la preparazione della sola 342. Un solo programma e URL. La ricevuta WebKit precedente era incompleta in una vista nascosta.
2. [Ramo 342](https://github.com/mrhz1973/cursor-coordinate-converter/commit/fdf93c76bbeaf5985129b2d7b700e3cc34a910e4) · [commit tecnico main](https://github.com/mrhz1973/cursor-coordinate-converter/commit/3d47d652e9e97644d7926f4ae85858964572d1cb). L’unico file applicativo modificato sul ramo è l’HTML, 11570852 byte e SHA-256 1b32bba39dad5ab5a1b25bda4076c0a14c845d417edaca6dbc71128f065f2be9. Confronto inverso esatto con la 341, due script validi, contenuto GitHub corrispondente. Scritture locali protette in 47 punti. Nessuna modifica all’autorità di rilascio, alla 341 di main o alla 337 in uso.
3. [Windows](../orchestrator/evidence/2026-12-12-gis-v2-writer-342/edge-win.json) e [Mac](../orchestrator/evidence/2026-12-12-gis-v2-writer-342/edge-mac.json) · cinque sequenze per piattaforma, 23 documenti ciascuna. Controllo esclusivo, contemporaneità, Indietro, ricarica, consenso esplicito, salvataggi e recupero locale sulla 337. Dopo il riavvio restano due punti con ID originali, traccia, poligono, impostazioni, due PNG e bozza GPS in pausa. Dati sintetici, zero trasferimenti reali ai fornitori.
4. [WebKit Mac](../orchestrator/evidence/2026-12-12-gis-v2-writer-342/webkit-mac.json) · sei controlli fuori schermo e nove visibili, inclusi avviso e riapertura su 390 pixel. [TLS locale](../orchestrator/evidence/2026-12-12-gis-v2-writer-342/tls-mac.json) · sei GET e sei HEAD su sei file, rifiuti e incompatibilità del preparatore di produzione verificati. Nel controllo successivo del pacchetto il primo confronto ha cercato NOTICE in base all’URL. Usata poi la corrispondenza canonica verso assets/igm-notice.md, sei digest confermati. Mac allineato ai driver e alle evidenze.
5. [Review GPT sostitutiva](../orchestrator/evidence/2026-12-12-gis-v2-writer-342/REVIEW.md) circoscritta, esterna post-hoc pending. La 337 ancora aperta ha sovrascritto il secondo punto. La 342 ha sospeso le scritture locali protette ed esportato entrambi i punti da memoria. Chiudere eventuali copie divergenti solo dopo aver conservato i dati delle singole pagine. Web Locks necessario. Nessuna sincronizzazione tra dispositivi o garanzia di GPS continuo in background. Prove fisiche e operatore aperte.
6. WAIT integrazione su main a byte invariati, [regola 341](../orchestrator/evidence/2026-12-12-gis-v2-pin-341/REPORT.md) separata. Rimangono il [limite di ripristino 337](../orchestrator/evidence/2026-12-12-gis-v2-single/FALLBACK.md) e il [blocco amministrativo](../orchestrator/evidence/2026-12-12-legacy-retirement-admin-block/REPORT.md). Nessun nuovo tentativo, aggiramento o delega di R2. Nessun accesso VPS, modifica a Tailscale o certificati reali, firma o Actions. Goal aperto.

### STATO FRESCO DA ORIGIN prima di F3

origin/main 3d47d652e9e97644d7926f4ae85858964572d1cb coincide con HEAD e tracking puliti su entrambi i computer. Ramo 342 verificato anche da remoto. 336 ultima CLOSED, 337 LIVE, 338 e 339 storiche, 340 sviluppo separato, 341 in main, 342 unica candidata alla verifica. [FRONTIER](../FRONTIER.md) prevale. Autosync limitato a latest, inbox e rapporto. Verifica del contenitore esterna.

## C · Output Git prima dell’autosync

```text
3d47d65 GIS V2: qualify isolated Build342 on Windows and Mac and document the legacy tab risk [skip ci]
35ba7f6 GIS V2: sync the stale-tab finding and recovery checks [skip ci]
f418ba1 GIS V2: reproduce stale-tab waypoint loss and qualify local recovery and a single-writer trial [skip ci]
f6890dd GIS V2: sync the local 341 first-release evidence and phase 2 hold [skip ci]
2cf6d2c GIS V2: require the exact 341 after migrated 337 and verify the release rule on Mac [skip ci]
3d47d652e9e97644d7926f4ae85858964572d1cb
3d47d652e9e97644d7926f4ae85858964572d1cb
main
3d47d652e9e97644d7926f4ae85858964572d1cb GIS V2: qualify isolated Build342 on Windows and Mac and document the legacy tab risk [skip ci]

 docs/FRONTIER.md                                   |  10 +-
 docs/hosting/gis-runtime-artifact/v2/SINGLE.md     |  12 +-
 .../gis-runtime-artifact/v2/browser_consent.cjs    |  13 +-
 .../gis-runtime-artifact/v2/browser_qa341.cjs      |  12 +-
 .../hosting/gis-runtime-artifact/v2/profile342.cjs | 283 +++++++++++++++++++++
 .../gis-runtime-artifact/v2/rehearse341.cjs        |  10 +-
 .../hosting/gis-runtime-artifact/v2/test341_lab.py |  92 ++++---
 .../gis-runtime-artifact/v2/webkit_writers341.py   |  47 ++--
 .../v2/webkit_writers341.swift                     | 120 +++++++--
 .../hosting/gis-runtime-artifact/v2/writers341.cjs |   2 +
 .../2026-12-12-gis-v2-writer-342/REPORT.md         |  65 +++++
 .../2026-12-12-gis-v2-writer-342/REVIEW.md         |  20 ++
 .../2026-12-12-gis-v2-writer-342/attempts.json     |  83 ++++++
 .../2026-12-12-gis-v2-writer-342/edge-mac.json     | 175 +++++++++++++
 .../2026-12-12-gis-v2-writer-342/edge-win.json     | 175 +++++++++++++
 .../2026-12-12-gis-v2-writer-342/provenance.json   |  59 +++++
 .../2026-12-12-gis-v2-writer-342/tls-mac.json      |  33 +++
 .../2026-12-12-gis-v2-writer-342/webkit-mac.json   |  41 +++
 18 files changed, 1156 insertions(+), 96 deletions(-)
3d47d652e9e97644d7926f4ae85858964572d1cb	refs/heads/main
```
