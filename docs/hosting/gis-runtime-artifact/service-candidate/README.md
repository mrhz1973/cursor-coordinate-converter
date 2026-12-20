# GIS web · custodia e firma dei rilasci

21 dicembre 2026, Amman. Ramo di lavoro per la [decisione del titolare](../../../orchestrator/inbox/2026-12-20_1818_gis-consegna-condivisa.md). Rimane in esercizio la 337. Il canale comune ha fornito lo stesso esito da Mac e Windows, senza decisione. Nessuna autorizzazione di rilascio deriva da questo ramo.

Il titolare ha confermato il buon esito della verifica locale della sua chiave personale. Il nuovo incarico mantiene una firma verificata per ciascun rilascio GIS web. L'identità personale resta sul Mac. Nessun aggiornamento dell'iPhone 0.19 e nessuna GitHub Action.

## Componenti in revisione

- `service_enrollment.py` verifica il possesso della chiave dedicata e il mandato separato del titolare. I due contesti sono distinti da quello di pubblicazione. Il mandato comprende repository, ambito, configurazione, policy, impronte, finestra di registrazione e riferimento alla prova.
- `enroll_admin.py` contiene la sola preparazione inattiva. Il titolare si autentica su un host già riconosciuto. La parte riservata della nuova identità resta sul server con protezione di systemd. Il processo di registrazione non installa unità e non modifica il canale attivo. Un esito incerto richiede di riconciliare prima la ricevuta locale e quella protetta.
- `service_policy.py` e le due unità sono candidate per un account di sistema isolato. Si devono installare solo dopo la qualifica amministrativa. Il programma consulta l'origine canonica e l'archivio in sola lettura. Produce esclusivamente decisioni relative alla versione verificata. La prima richiede le 86 evidenze della 345. La 346 richiede osservazione della 345 effettivamente servita, integrazione successiva, riscontro di prova desktop e controllo separato. Per le versioni successive è richiesta una revisione indipendente protetta, la cui produzione automatica resta da qualificare.
- `transition_plan.py` confronta il mandato, le impronte del client e della configurazione. `rotation.py` modella le fasi del passaggio e del ritorno. L'adattatore amministrativo per il passaggio reale resta da qualificare. I risultati simulati non attestano l'installazione.
- L'avvio sul Mac è locale. Nessun dato di connessione, credenziale, profilo, file di chiave o decisione reale è incluso in questo ramo.

## Ripresa

La verifica presentata al titolare è vincolata al commit `ee6f470c10c777b9d7a824c6488edaaa3b579950`. Lasciare main immutata mentre la finestra è in attesa. La sola presenza del pacchetto sul Mac non attesta la registrazione. Richiedere riscontro della ricevuta e verifica del mandato, della sfida e della firma. In caso di interruzione dopo l'invio della firma riconciliare le due copie prima di qualunque nuovo tentativo.

Per il passaggio verificare sotto la vera unità il possesso della chiave installata, l'isolamento dei ruoli, l'assenza di transazioni pendenti, un backup verificato e il ripristino. Riconciliare la configurazione e gli identificativi della chiave con la ricevuta e i client mantenendo lo storico. Se un esito rimane incerto conservare le copie e interrompere gli invii. La transizione non modifica la pagina GIS, i proxy, l'accesso remoto o la rete.

Dopo la verifica di pubblicazione 345 mantenere l'osservazione della versione attiva prima di archiviare la coppia firmata. Integrare solo allora il ramo CARTO della 346, conservando entrambe le note nell'orchestratore. Verificare su dati sintetici e richiedere la nuova decisione per la sola 346. Configurare il servizio mappe solo nel profilo e nell'origine GIS del titolare sul Mac. Nessuna chiave nei log o in Git.

## Prove ripetibili

Dalla radice del checkout completo, su macOS o Linux con OpenSSH e Python 3.9 o successivo, eseguire le prove locali in un account ordinario. La suite crea solo chiavi temporanee sintetiche e non contatta il VPS.

```sh
d=docs/hosting/gis-runtime-artifact
PYTHONPATH="$d:$d/service-candidate" python3 -B -m unittest test_check_signer_possession test_service_enrollment test_service_policy test_transition_plan test_rotation
```

[Esiti e limiti della verifica](../../../orchestrator/evidence/2026-12-21-gis-web-firma/REPORT.md)
