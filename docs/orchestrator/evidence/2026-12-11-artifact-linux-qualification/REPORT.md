# GIS-ARTIFACT-RELEASE-A — qualifica Linux delta e separazione UID

Data: 11/12/2026; ultimo risultato acquisito 15:12:35 UTC (18:12:35 Amman).
Stato: **ARTIFACT_LINUX_DELTA_PASS_SCOPED / ARTIFACT_UID_FIXTURE_PASS_SCOPED / PRODUCTION_CHANNEL_BLOCKED / INFRA_MIGRATION_NOT_QUALIFIED / DEPLOY HOLD**.
FRONTIER è l'unica LIVE STATE. Questo rapporto non autorizza installazione, approvazione di produzione o deploy.

## Ingresso e perimetro

- HEAD di ingresso `6e1e620b7eef22552ddb07945ac8375e3f71c2f1` verificata con git ls-remote via RDC Windows; WU N/A. Fallback connettore iniziale dopo DNS indisponibile nel container, poi verifica nativa riuscita. README fetch oltre AI-BOOT e FRONTIER lungo: consumare solo header e tabella operativa (finding di budget, nessun conflitto di stato).
- Build337 ultima LIVE attestata nel preflight precedente, non rimisurata in questo pass. Build338 candidata invariata; nessuna nuova QA browser, release o deploy.
- Decisione tecnica autonoma: ambiente GitHub-hosted Ubuntu 24.04, branch isolato `qualification/gis-artifact-linux-20261211`, poiché sul PC Windows WSL non installato e Docker assente. Checkout immutabile di `6e1e620b7eef22552ddb07945ac8375e3f71c2f1`, action checkout pinned, sparse path GIS, permissions contents read, persist-credentials false; nessun secret custom e nessuna connessione VPS. Main non contiene workflow di qualifica. Il branch conserva gli harness e i tentativi verificabili; non è sorgente di LIVE STATE.
- Repo GitHub verificato public, main default, non archiviato; ciò non dimostra raggiungibilità o qualificazione del futuro checkout fidato dal VPS.

## 1. Qualifica nuova revisione Linux

Run iniziale [48809873310](https://github.com/mrhz1973/cursor-coordinate-converter/actions/runs/48809873310), commit `4c2e7855f8c24094d8e6209c01ec5bfc71d6ff99`: hash sorgenti esatti, modello 38/38; publisher 7 FAIL + 1 ERROR perché unittest avviato da stdin e multiprocessing spawn cercava <stdin>. Errore di harness, non attribuito al candidato; run intero FAIL. Corretto solo invocazione con python3 -m unittest, conteggio esatto e controllo OK.

Run [48810091866](https://github.com/mrhz1973/cursor-coordinate-converter/actions/runs/48810091866), job 150070845686, harness commit `cef26e8b45d648400b481e2bf6794e899b0f65d4`: **SUCCESS**, Linux 7.0.0-1018-aws x86_64, Python 3.12.3, processo non privilegiato. SHA dei sei file di delta verificati; checkout intero sorgente test pinned. Log 15:08:34 UTC.

| Suite | Esito |
| --- | --- |
| publication model | 38/38 PASS |
| artifact publisher | 35/35 PASS |
| approval boundary (metadata UID simulati) | 14/14 PASS |
| release intake | 17/17 PASS |
| Totale | **104/104 PASS, nessuno skip** |

Questi sono i test del delta di hardening, distinti dai precedenti 64/64 Linux sandbox; non si sommano come copertura unica. Nessuna ripetizione delle suite invariate non richiesta.

## 2. Isolamento effettivo UID nella fixture Linux

Run iniziale [48810669220](https://github.com/mrhz1973/cursor-coordinate-converter/actions/runs/48810669220), job 150072872181, commit `ce49828e016f1e69a5cc4719851be26d70d09c55`: FAIL_CLOSED al controllo antenato dell'autorità, `authority directory is not protected`. Il run successivo ha attestato /opt 0777 root:root, / e /var e /var/lib 0755 root:root. Spostata esclusivamente la fixture temporanea da /opt a /var/lib; nessuna modifica di /opt, dei controlli del reader, delle ACL o delle identità sistema.

Run [48810874772](https://github.com/mrhz1973/cursor-coordinate-converter/actions/runs/48810874772), job 150073590948, harness commit `455769b16517f9f646435cd2434ebdf9b1220d64`: **SUCCESS**.
Identità kernel già esistenti del runner effimero: root emittente sintetico, www-data publisher, daemon static, nobody proponente. Installati solo file di fixture temporanei con ownership/mode espliciti; nessuna modifica utenti/gruppi del sistema, servizi o mount. Record sintetici, nessuna approvazione reale, osservatore e readiness stub.

| Controllo | Esito |
| --- | --- |
| Publisher UID distinto: reader read-only e pubblicazione sintetica | PASS_SCOPED |
| Server statico UID distinto: lettura pubblica e rifiuto accesso privato | PASS_SCOPED |
| Proponente: rifiuto mutazione public e accesso autorità privata | PASS_SCOPED |
| Record autorità sintetici invariati | PASS_SCOPED |

Il risultato dimostra separazione reale kernel DAC nella fixture, **non** configurazione, privilegi, ACL/mount, credenziali, autorità emittente o trasporto effettivi del VPS. Non è review dell'intero candidato.

## 3. NEXT / limiti

- Mantenere GIS-only e RDC-first; nessun accesso VPS nuovo in questo pass. Non ripetere gli interventi amministrativi o probe rifiutati mediante percorsi alternativi. PRODUCTION_CHANNEL_BLOCKED e ADMIN_INSTALLER_TEST_BLOCKED precedenti rimangono aperti.
- Completare il candidato autorità emittente separata e trasporto/entrypoint autenticato. Opzione tecnica da qualificare, non configurazione approvata: sessione SSH ordinaria già autorizzata verso relay GIS-only con operazione fissa e socket Unix protetto, verifica peer UID kernel, frame e limiti già definiti, deadline e concorrenza limitate, nessun ampliamento privilegi SSH/sudo generale. Confermare percorso e trust dell'osservatore Git canonico, emissione approvazione separata e inaccessibile al proponente; non usare record sintetici in produzione.
- Qualificare identità/ACL/mount effettivi, manifest esatto GIS-only, backup/rollback e baseline servizi estranei; review intero candidato e gate reali. Nessuna installazione finché i gate sono aperti. Prima migrazione 337 invariata, verifiche parità HTTP/HTTPS e rollback, quindi 338 solo dopo autorizzazione, ABQA LIVE e QA operatore.
- Cartografie HTTPS/cache separati; P0 non applicato; DTM HOLD.

Nessun codice del runtime o componente candidato modificato in main da questo pass. Nessun deploy o nuova attestazione LIVE. 
