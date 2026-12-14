# LAST_EXECUTION_REPORT

## A · Stato al 14 dicembre 2026, ora di Amman

| Campo | Valore |
| --- | --- |
| BLOCK | GIS-GPS-RECOVERY-A · DELICATO |
| GATE | BUILD345_MAIN_INTEGRATION_PASS_SCOPED · RELEASE_AUTHORITY_REPIN_345_PASS_SCOPED · RECOVERY_337E_LOCAL_PASS_SCOPED · REVIEW_GPT_SOSTITUTIVA_PASS_SCOPED · EXTERNAL_REVIEW_POST_HOC_PENDING · PHYSICAL_DEVICE_QA_PENDING · ROLLBACK_337_NETWORK_AND_DEVICE_HOLD · PHASE2_HOLD · LEGACY_RETIREMENT_EXECUTION_POLICY_BLOCKED |
| NEXT | Verificare la 345 su dispositivo fisico solo con consenso specifico, separatamente dalla fase 2. Nessun rilascio o intervento amministrativo. R2 STOP. |
| LIVE | 337 fase 1 · 02b5a7b80305057300b66047eaa940a59127281e · SHA-256 40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960 · ultimo riscontro mobile positivo, nessun nuovo intervento sul VPS |
| RUNTIME_CANDIDATE_SHA | 1ed89672d82b1e6c1fa552da537775c89cc4349f |
| Build / ID / blob | 345 · GIS-GPS-RECOVERY-A · e46960b9cbf67061494da8f61af2447f26ad560d · candidate/gis-compact-recovery-345 · in main |
| Runtime main | 345 · merge 866c128345cae5becf736db41571ce7156ef1491 · SHA-256 96170c2bb917d9d2eec1028618760a971fe2fcbeb6a6193c3c5272b71783d6ee · 11576980 byte |
| Sola emergenza | 337E · GIS-EMERGENCY-337E · 3a2e866072057d498ca21e8138790c40ab681f44 · SHA-256 67a7f733c83b4641afba0f6d7b39e321df82b52e4c249ce209474f52d8ae9a6b · 11558891 byte · ramo recovery/gis-337e-offline separato, escluso come pubblicazione ordinaria |
| Commit prove vincolate | 749b14d3c4578e4ace9ef9c5da1c204ffbfad4c7 · 86 prove esatte |
| Esito | 345 integrata, passaggio diretto e ritorno a 337E superati in locale. Ripresa da 337E solo con un nuovo permesso. GPS web fermo in secondo piano. |
| Working tree | Windows e Mac puliti su main al commit tecnico prima di F3 |
| real_task_commit | d055206c25dd7478f96001dc053360f7676379ca |
| REMOTE_HEAD_AT_EVIDENCE_TIME | d055206c25dd7478f96001dc053360f7676379ca |
| previous_report_container | 93581415a5bfcd1bfea84803875ce653a9c64161 |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

## B · Riepilogo completo

**Ho integrato la 345 su GitHub come unico prossimo aggiornamento.** Sul VPS resta la **337 originale**. Puoi continuare a [usare GIS sull’iPhone](https://ionos-n8n-new.tailc01234.ts.net/gis) con Tailscale attivo. Il link è sempre lo stesso.

Nella 345 la mappa si riapre sull’ultimo punto GPS salvato sul dispositivo. Se il salvataggio della traccia si interrompe, «Riprova» e «Recupera» restano visibili anche sullo schermo piccolo. Il GPS della pagina web **si ferma in secondo piano**.

Ho provato in locale sia l’aggiornamento diretto sia un errore durante il passaggio. È intervenuta la **337E**, riservata alle emergenze, che si è aperta offline. Nelle prove, dopo il primo salvataggio riuscito, è stato dimenticato solo il punto di riapertura. Waypoint, tracce e mappe salvate sono rimasti disponibili.

Ho sincronizzato [codice, controlli e risultati](https://github.com/mrhz1973/cursor-coordinate-converter/blob/d055206c25dd7478f96001dc053360f7676379ca/docs/orchestrator/evidence/2026-12-14-gis-v2-pin-345/REPORT.md) su Windows, Mac e GitHub senza usare GitHub Actions. Nessuna modifica al VPS.

**WAIT per la prova sull’iPhone reale.** Il Mac rileva un iPhone. Mi serve solo la tua conferma che sia il tuo e che autorizzi la prova temporanea isolata. Ripartirò dal cambio app, dal blocco schermo e dal recupero della traccia. Finora ho usato simulatori per iPhone e iPad. Il rilascio resta separato e richiede ancora lo sblocco amministrativo, la prova di ripristino sul VPS e la firma indipendente. R2 resta ferma.

### Esecuzione e autosync

1. [Ultimo rapporto](https://github.com/mrhz1973/cursor-coordinate-converter/blob/93581415a5bfcd1bfea84803875ce653a9c64161/docs/runtime/LAST_EXECUTION_REPORT.md) e stato di GitHub riconciliati. Nessuna WU attiva. Il [problema di recupero sullo schermo compatto](../orchestrator/evidence/2026-12-14-gis-v2-ios-interruption-344/REPORT.md) ha motivato la scelta dell’operatore per la sola 345 e la copia di emergenza. Il [merge](https://github.com/mrhz1973/cursor-coordinate-converter/commit/866c128345cae5becf736db41571ce7156ef1491) ha modificato il solo HTML, con 11 aggiunte e quattro rimozioni. Confronto dei byte Git e RAW superato. Nessuna modifica successiva al programma.
2. [Prove di ramo](../orchestrator/evidence/2026-12-14-gis-compact-recovery-345/REPORT.md) e [revisione](../orchestrator/evidence/2026-12-14-gis-compact-recovery-345/REVIEW.md). Per ciascuno dei due computer su Edge sono stati verificati 16 casi GPS, 11 sul campo, otto sul pannello compatto, 11 sul consenso e 17 sul ritorno alla 337 originale. Quest’ultima tenta connessioni automatiche, intercettate nel laboratorio. Su Mac due tentativi interrotti dalla risposta simulata prima della prova completata, conservati nelle evidenze. La 337E ha superato cinque avvii offline, 11 casi di consenso e quattro cicli con dati per sistema. WebKit sul Mac ha superato nove verifiche con la 337 e 12 con la 337E.
3. Su simulatori temporanei iPhone 16 e iPad Air M4 con WebKit 27.2, due cicli per modello con cambio app e riaperture a processo nuovo, salvataggio ordinario e interruzione forzata. Annullamento, conferma, recupero e nuovo tentativo sul telefono. Sensori e mappe simulati, dispositivi temporanei rimossi. Nessuna registrazione continua in background. Il precedente timeout della pausa non ha una causa dimostrata. Un iPhone fisico risulta disponibile al Mac. Nessuna identificazione personale nel rapporto, firma o installazione sul dispositivo.
4. [Prova del pacchetto](../orchestrator/evidence/2026-12-14-gis-v2-main-345/REPORT.md) su Mac, sei percorsi invariati. Download rallentato completo via TLS senza seconda risposta. Verificati due file privati di backup distinti e rifiuto del vecchio permesso dopo il recupero. Otto casi di interruzione o alterazione e 35 del pubblicatore. Prima del cambio resta attiva la 337, dopo il cambio fallito subentra la 337E. La copia 337E è ricostruibile senza rete e coincide con il suo ramo Git.
5. [Controlli aggiornati](https://github.com/mrhz1973/cursor-coordinate-converter/commit/d055206c25dd7478f96001dc053360f7676379ca) su 23 file, 1 447 aggiunte e 97 rimozioni. [Risultati](../orchestrator/evidence/2026-12-14-gis-v2-pin-345/QA-MAC.json) e [revisione](../orchestrator/evidence/2026-12-14-gis-v2-pin-345/REVIEW.md). Firma e migrazione simulate per la prima decisione. Prova distinta di firma e revoca con materiale temporaneo. Windows ha verificato i tre pacchetti di prova, l’identità della copia di emergenza, 27 impronte e 35 collegamenti nel delta. Il Mac ha riprovato il pacchetto dopo la modifica della regola. La prova tecnica sul nuovo riferimento è riportata in D.
6. Resta un solo indirizzo per decisione dell’operatore. Collaudo locale temporaneo al posto di un sito TEST permanente. Ultima chiusa 336, LIVE 337. Resta aperta la verifica esterna. Prima di qualsiasi rilascio occorrono la qualifica amministrativa, la migrazione della 337, la prova delle operazioni senza privilegi e del backup e ripristino reali sul VPS, la firma indipendente e la verifica operatore. R2 è ferma senza tentativi, aggiramenti o deleghe. Nessun intervento sul VPS e nessuna GitHub Action.
7. Verificati identità, ramo, contenuto, percorsi e assenza di workflow prima degli aggiornamenti. L’ultimo passaggio comprende solo questo rapporto, la [nota](../orchestrator/inbox/2026-12-14_0411_gis-v2-pin-345.md) e [latest](../orchestrator/latest.md).

### Stato fresco da origin prima di F3

- origin/main HEAD `d055206c25dd7478f96001dc053360f7676379ca`
- Windows e Mac su main con stato breve vuoto. La regola per la prima pubblicazione esclude la 344 e richiede 86 ricevute. Nessun rilascio.
- WAIT per la verifica fisica e il vincolo della fase 2. Controllo esterno del riferimento dopo il push del rapporto, con preparazione locale temporanea.

## C · Output Git al commit tecnico

Ordine di esecuzione `git log --oneline -5`, `git status --short`, `git rev-parse HEAD`, `git rev-parse origin/main`, `git branch --show-current`, `git show --stat --format='%H %s' HEAD`, `git ls-remote origin refs/heads/main`.

```text
d055206 GIS: require exact 345 after migration and bind offline 337E to recovery only [skip ci]
749b14d GIS: verify merged 345 packet, offline recovery and slow delivery locally [skip ci]
866c128 GIS: integrate only verified 345 with compact journal recovery [skip ci]
bd3b4e9 GIS: verify 345 and the emergency-only 337E with real compact controls and isolated recovery [skip ci]
1ed8967 GIS 345: expose retry and recovery in the compact GPS panel [skip ci]
d055206c25dd7478f96001dc053360f7676379ca
d055206c25dd7478f96001dc053360f7676379ca
main
d055206c25dd7478f96001dc053360f7676379ca GIS: require exact 345 after migration and bind offline 337E to recovery only [skip ci]

 docs/FRONTIER.md                                   |  10 +-
 .../gis-runtime-artifact/artifact_publisher.py     |  66 ++++-
 docs/hosting/gis-runtime-artifact/emergency_337.py | 137 +++++++++
 .../production-candidate/MANIFEST.json             |  54 +++-
 .../production-candidate/PHASE2-TRANSITION.md      |   8 +-
 .../production-candidate/PROCEDURE.md              |  12 +-
 .../production-candidate/SHA256.json               |  19 +-
 .../gis-runtime-artifact/release_authority.py      |  29 +-
 .../test_build345_first_release.py                 | 215 ++++++++++++++
 .../test_offline_recovery345.py                    | 167 +++++++++++
 .../gis-runtime-artifact/test_phase2_transition.py |  21 +-
 .../test_production_candidate.py                   |   3 +-
 .../gis-runtime-artifact/test_release_authority.py |   6 +-
 docs/hosting/gis-runtime-artifact/v2/LAYOUT.json   |  61 +++-
 docs/hosting/gis-runtime-artifact/v2/SINGLE.md     |  24 +-
 .../gis-runtime-artifact/v2/check_layout.py        |  18 +-
 .../v2/gis_delivery/test_download345.py            |  38 +++
 .../gis-runtime-artifact/v2/qualify_main341.py     |  64 +++-
 .../verify_build344_evidence.py                    |  10 +-
 .../verify_build345_evidence.py                    | 327 +++++++++++++++++++++
 .../evidence/2026-12-14-gis-v2-pin-345/QA-MAC.json | 195 ++++++++++++
 .../evidence/2026-12-14-gis-v2-pin-345/REPORT.md   |  28 ++
 .../evidence/2026-12-14-gis-v2-pin-345/REVIEW.md   |  32 ++
 23 files changed, 1447 insertions(+), 97 deletions(-)
d055206c25dd7478f96001dc053360f7676379ca	refs/heads/main
```

## D · Prova locale del pacchetto dopo il cambio della regola

Mac, utente ordinario. Autorizzazioni simulate. Nessun contatto con il VPS.

```json
{
  "scope": "LOCAL DISPOSABLE SITE / fixture approval / no production authority",
  "status": "PASS_SCOPED",
  "start": "2026-12-14T01:09:36.798581+00:00",
  "end": "2026-12-14T01:09:48.026872+00:00",
  "merge": "866c128345cae5becf736db41571ce7156ef1491",
  "prior_341_excluded": true,
  "candidate_excluded_by_342_pin": false,
  "prior_342_excluded": true,
  "prior_343_excluded": true,
  "prior_344_excluded": true,
  "candidate_excluded_by_344_pin": false,
  "candidate_excluded_by_343_pin": false,
  "packet": {
    "schema": "TMAR_GIS_RUNTIME_CANDIDATE_V1",
    "filename": "coordinate_converter Claude.html",
    "source_commit": "1ed89672d82b1e6c1fa552da537775c89cc4349f",
    "observed_local_main": "d055206c25dd7478f96001dc053360f7676379ca",
    "git_blob_oid": "e46960b9cbf67061494da8f61af2447f26ad560d",
    "sha256": "96170c2bb917d9d2eec1028618760a971fe2fcbeb6a6193c3c5272b71783d6ee",
    "size_bytes": 11576980,
    "build": 345,
    "block_id": "GIS-GPS-RECOVERY-A",
    "release_authorized": false,
    "scope": "CANDIDATE_PREPARATION_ONLY"
  },
  "production_first_release_pin": 345,
  "missing_evidence_refused": true,
  "install_authorized": false,
  "release_authorized": false,
  "tls_negative_with_positive_control": true,
  "temporary_site_removed": true,
  "direct": [
    {
      "local_result": "TECHNICAL_RELEASE_VERIFIED",
      "build_http_https": [
        [
          337,
          200,
          200
        ],
        [
          345,
          200,
          200
        ]
      ],
      "verified_files": 6,
      "backup_337_exact_mode_0600": true,
      "active_build": 345,
      "journal_pending": false,
      "active": {
        "source_commit": "1ed89672d82b1e6c1fa552da537775c89cc4349f",
        "git_blob_oid": "e46960b9cbf67061494da8f61af2447f26ad560d",
        "sha256": "96170c2bb917d9d2eec1028618760a971fe2fcbeb6a6193c3c5272b71783d6ee",
        "size_bytes": 11576980,
        "build": 345,
        "block_id": "GIS-GPS-RECOVERY-A"
      },
      "private_rescue_verified": true
    }
  ],
  "transactions": [
    {
      "local_result": "ROLLED_BACK_VERIFIED",
      "build_http_https": [
        [
          337,
          200,
          200
        ],
        [
          345,
          200,
          0
        ],
        [
          337,
          200,
          200
        ]
      ],
      "verified_files": 6,
      "backup_337_exact_mode_0600": true,
      "active_build": 337,
      "journal_pending": false,
      "active": {
        "source_commit": "3a2e866072057d498ca21e8138790c40ab681f44",
        "git_blob_oid": "9ba1ebdebe7acbee0062547c72b2ad00ee711e2b",
        "sha256": "67a7f733c83b4641afba0f6d7b39e321df82b52e4c249ce209474f52d8ae9a6b",
        "size_bytes": 11558891,
        "build": 337,
        "block_id": "GIS-EMERGENCY-337E"
      },
      "private_rescue_verified": true,
      "stale_approval_refused": true
    },
    {
      "local_result": "TECHNICAL_RELEASE_VERIFIED",
      "build_http_https": [
        [
          337,
          200,
          200
        ],
        [
          345,
          200,
          200
        ]
      ],
      "verified_files": 6,
      "backup_337_exact_mode_0600": true,
      "active_build": 345,
      "journal_pending": false,
      "active": {
        "source_commit": "1ed89672d82b1e6c1fa552da537775c89cc4349f",
        "git_blob_oid": "e46960b9cbf67061494da8f61af2447f26ad560d",
        "sha256": "96170c2bb917d9d2eec1028618760a971fe2fcbeb6a6193c3c5272b71783d6ee",
        "size_bytes": 11576980,
        "build": 345,
        "block_id": "GIS-GPS-RECOVERY-A"
      },
      "private_rescue_verified": true
    }
  ]
}
```
