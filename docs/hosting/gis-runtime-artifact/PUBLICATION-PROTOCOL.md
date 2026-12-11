# GIS-ARTIFACT-RELEASE-A — protocollo di pubblicazione e modello di riferimento

**Stato:** candidato integrato e qualificato localmente scoped; portabilità Linux sandbox scoped, produzione non qualificata e nessuna installazione. La [casa canonica del contratto](CONTRACT.md) e FRONTIER governano il gate. Non è un helper amministrativo, un programma di deploy o un nuovo Dev Method.

## Separazione delle autorità

1. Il preparatore locale produce HTML + candidate.json, con release_authorized=false. Il payload non costituisce autorizzazione.
2. L'autorità futura deve acquisire autonomamente origin/main e il commit sorgente, verificare ancestry, tree entry 100644, blob, SHA256, byte e le evidenze canoniche della candidata. Deve inoltre verificare un record di approvazione riferito esattamente alla stessa identità e non scrivibile o auto-emettibile dal chiamante non fidato.
3. Il modello in memoria accetta tre input distinti: manifest/payload non fidati, osservazione di provenienza, approvazione separata. Le ultime due sono **input fidati sintetici del modello**; il modello non le autentica, non verifica firme né le ottiene da GitHub. La futura integrazione deve attestare indipendentemente entrambe. L'identità candidata non viene cambiata da modifiche docs/root; a ogni rilascio occorre comunque osservare HEAD fresca e verificare i byte canonici.
4. Il [publisher candidato](PUBLISHER-CANDIDATE.md) implementa transazione filesystem, lock, journal, osservazione Git e readiness; resta non installato. L’autorità emittente, l’intake e il servizio di produzione non sono ancora qualificati. Restano destinazione fissa, codice/configurazione e record indipendenti dal chiamante; niente checkout/merge nel webroot, esecuzione payload, shell generica, privilegi aggiuntivi o accessi non autorizzati.

## Stati della transazione

| Stato | Vincolo |
| --- | --- |
| IDLE | Baseline verificata su percorsi canonici, nessuna transazione in corso. |
| BACKUP_VERIFIED | Candidato e approvazione conformi, build crescente, backup baseline integro. |
| SWITCHED | HEAD fresca coerente, baseline invariata; sostituzione del solo runtime. |
| READY_VERIFIED | HTTP/HTTPS, byte, SHA, origini canoniche e servizio pronti. |
| READINESS_FAILED | Nessun PASS tecnico; ripristino conservativo richiesto. |
| ROLLBACK_SWITCHED | Ripristino solo se il contenuto attivo coincide con il candidato e il backup è integro; nessuna sovrascrittura di stato inatteso. |
| ROLLBACK_VERIFIED | Baseline verificata sui due percorsi, release fallita non promossa. |

La chiusura tecnica del modello non è ABQA o PASS operatore. Dopo un futuro rilascio reale: D2bis, D2, H/F3 come da OM. Un conflitto prima dello switch mantiene la baseline; un conflitto dopo lo switch non autorizza sovrascrittura cieca. Il modello usa lock logico in-process e snapshot immutabili; **non** implementa lock interprocesso, journal durevole, gestione crash, filesystem ostile o privilegi reali.

## Superficie statica

[Inventario](../../orchestrator/evidence/2026-12-11-artifact-publication-model/INVENTORY.json): oltre al monolite esistono quattro asset statici già referenziati, tutti identici fra baseline e candidato. Tutti e quattro funzionano via HTTP con hash esatto, ma rispondono 404 su HTTPS prima della migrazione. Conservare gli asset fissi nella superficie statica qualificata; mantenere le origini browser e l'URL canonico. La fixture prova GET/HEAD su path espliciti e non espone listing, Git, docs, backup, staging o manifest. Il path logico /gis nella fixture è un alias HTTP locale, non un'attestazione TLS o configurazione Nginx. Il query cache-buster è separato dal path. Non applicare questa allowlist alla totalità del gateway condiviso (routing, cartografie e servizi esistenti restano fuori scope).

La nota IGM è riferita nel testo di attribuzione del monolite; conservare attribuzioni e condizioni di licenza, verificare l'accessibilità del riferimento nella review prima del cutover. Non esporre tutto il repo per renderla accessibile; un eventuale asset legale aggiuntivo necessita di perimetro esplicito.

## Qualificazione acquisita e residua

- publication_model.py + test_publication_model.py: 37/37 casi PASS, modello offline in memoria, input fidati simulati.
- test_http_fixture.py: 11/11 casi PASS, test non privilegiato su Mac in directory temporanea e server HTTP loopback effimero. Usa i veri blob Git 337/338 e quattro asset, controlla hash e byte, verifica ripristino 337, rifiuti statici e indipendenza dalla documentazione. Nessun HTML/JS eseguito, nessuna connessione di produzione da questa fixture.
- Le prove del modello non dimostrano la sicurezza della futura autorità. La prova locale di os.replace e fsync del file non dimostra durabilità dopo crash, permessi Linux, isolamento tra utenti, TOCTOU con attori ostili, hardlink, symlink, lock interprocesso, journal o recupero di produzione. Non riutilizzare la fixture come server o publisher reale.
- [Publisher candidato e prove 11/12](PUBLISHER-CANDIDATE.md): 33/33 filesystem, 12/12 Git, 14/14 readiness scoped Mac e integrazione reale GitHub con blob 337/338 su filesystem locale. Lock tra processi, journal e recovery dopo exit processo provati; non equivalgono a durabilità da power loss o qualifica Linux. Readiness baseline reale Mac HTTP esatta, HTTPS non verificata; staging test Linux bloccato, nessuna suite eseguita.
- Prima di C/D completi: inventario effettivo completo unit/drop-in, utenti, permessi, mount, listener, dipendenze dinamiche/gateway; trust emittente/intake/entrypoint, review sicurezza e qualifica Linux consentita, fault recovery e readiness effettive. Qualificare il canale amministrativo separato. Non ripetere o aggirare il test amministrativo già bloccato.
- Prima di migrare: mantenere Build337 esatta, verifica parità degli origin e asset, assenza regressioni e ripristino provato; solo successivamente rilascio 338 tramite nuovo canale qualificato. Nessuna modifica a VPS, runtime, proxy, ACL, credenziali o servizi nel presente pass.

Evidenza: [report](../../orchestrator/evidence/2026-12-11-artifact-publication-model/REPORT.md), [risultati](../../orchestrator/evidence/2026-12-11-artifact-publication-model/RESULTS.json). Il precedente candidato v3 una tantum resta non prioritario e non installato; ADMIN_INSTALLER_TEST_BLOCKED rimane aperto.

Aggiornamento 11/12: [integrazione candidato](INTEGRATION-CANDIDATE.md), con parser frame, static backend, verifica evidenze, pipeline locale reale e 64/64 test Linux sandbox scoped. Il precedente staging VPS e installatore amministrativo restano bloccati, nessun bypass.
