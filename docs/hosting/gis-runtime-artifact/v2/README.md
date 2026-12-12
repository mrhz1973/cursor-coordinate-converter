# GIS V2 sul VPS esistente · qualifica dell'origine TEST

## TASK DELTA · 12 dicembre 2026

**Obiettivo dell'operatore.** Rendere GIS V2 utilizzabile sul VPS esistente, mantenendo la 337, tutti i servizi estranei e i dati browser. Prima candidata 339, sviluppo 340 su origine TEST indipendente. Aggiornamenti ordinari non privilegiati, ripristino verificato, HTTPS e QA su dispositivi autorizzati. Nessun acquisto, GitHub Actions o runner.

**Perimetro di questo passaggio DELICATO.** Confronto della proposta con il manifest esistente. Disponibilità iniziale delle sole risorse GIS in lettura. Laboratorio su Mac per TLS, stati del browser e transazioni. Riutilizzo delle [copie preparate](../V2-LOCAL.md). Nessun cambiamento della politica di rilascio o del monolite.

**Accettazione locale.** Distinzione degli indirizzi e degli archivi browser, lettura dei sei file esatti, rifiuto degli altri, transazione e rollback con TLS verificato su loopback, rilevazione di traffico e sensori. Ogni errore di rete resta un finding. Gli esiti di HTML derivati non valgono per i pin originali.

**Stop.** Qualunque conflitto con la 337, apertura non autorizzata di un servizio, certificati reali, credenziali, privilegi, fonte o ricevuta non verificati. Resta lo [STOP amministrativo R2](../../../orchestrator/evidence/2026-12-12-legacy-retirement-admin-block/REPORT.md). Nessun altro canale, nessun trasferimento, nessuna installazione. Nessun override.

## Decisioni di progetto e limiti

1. Mantenere l'origine HTTPS LIVE e la compatibilità HTTP. Il precedente static_service.py usa lo stesso indirizzo e la stessa porta 8000 della fase 1. La configurazione di fase 2 sostituirebbe il drop-in del servizio esistente. Non è utilizzabile per un avvio parallelo. Nessuna modifica alle unità o al publisher candidato.
2. [LAYOUT.json](LAYOUT.json) descrive la proposta TEST. La versione 340 serve come unico riferimento dei byte TEST. Lo spazio pubblico contiene solo il monolite, quattro risorse e il NOTICE. La route HTML esterna proposta è /gis. Nessun aggiornamento tramite richieste web. Il lettore apre i file in sola lettura e verifica gli hash prima di offrire uno snapshot in memoria. Il laboratorio accetta solo connessioni su loopback e porte effimere. Non è un servizio installabile.
3. Una diversa porta HTTPS separa [Web Storage e IndexedDB](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Same-origin_policy#cross-origin_data_storage_access). Un semplice cambio di percorso non li separa. Un cambio di porta da solo non isola i [cookie](https://www.rfc-editor.org/rfc/rfc6265#section-8.5). Preferire un nome TEST dedicato con identità TLS propria e accesso privato qualificato. La porta 9443 è solo una proposta. Evitare 8443, già riconosciuta dal runtime per il routing. Nessun nuovo proxy, certificato, nome DNS, accesso remoto o configurazione del firewall in questo passaggio.
4. L'attivazione richiede ancora origine e TLS autorizzati, prova Linux di identità e directory protette, amministrazione qualificata, gate di rilascio indipendente e risoluzione dell'anomalia di rete. Il nuovo percorso proposto non risolve lo STOP del canale precedente. Il test sulle transazioni non attribuisce ad alcuna build un permesso di pubblicazione.
5. La protezione del laboratorio impone uso offline. Non dedurre la compatibilità di routing, provider o funzioni di rete dopo consenso. I dati di prova esistono solo in profili temporanei. Non importare dati di produzione.

## Riproduzione mirata su Mac

Dalla radice del checkout canonico main sincronizzato. Servono le tre directory già preparate, Python 3.13, OpenSSL 3, Node 25 e Microsoft Edge. GIS_V2_LOCAL_PACK indica la radice privata con reference-337, candidate-339 e test-340. Non puntare a un webroot. Eseguire solo le prove necessarie a un nuovo delta.

```sh
V=docs/hosting/gis-runtime-artifact/v2
python3 -E -s -S -B "$V/check_layout.py"
python3 -E -s -S -B "$V/test_origin.py"
python3 -E -s -S -B "$V/test_transaction.py"
node "$V/browser_origin.cjs"
node "$V/browser_origin.cjs" --probe-offline
```

La prova di transazione consulta GitHub per verificare origine e identità. Usa record di approvazione fittizi in una directory temporanea. TLS usa certificati effimeri indipendenti e unicamente la fiducia locale del processo. Nessun certificato viene installato. Il browser usa HTTP locale su porte distinte, profilo usa e getta e intercettazione delle richieste. Le porte non rimangono attive. Lo script segnala 2 in presenza di finding di rete, 1 se incompleto. Il flag --probe-offline modifica solo copie in memoria, con marcatore, hash separati, controllo di reversibilità e nessuna possibilità di promozione.

[Esiti e limiti del passaggio](../../../orchestrator/evidence/2026-12-12-gis-v2-origin/REPORT.md) · [Stato vivo](../../../FRONTIER.md)
