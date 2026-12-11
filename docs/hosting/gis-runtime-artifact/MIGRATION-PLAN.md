# GIS-ARTIFACT-RELEASE-A — piano amministrativo GIS-only

**Decisione operatore 11/12/2026:** «l'imporatnte che non venga toccato tutto il resto sul vps».
**Stato:** vincolo operativo approvato; piano candidato da qualificare, non installazione. FRONTIER unica LIVE STATE.
[Contratto](CONTRACT.md) · [Candidato integrato](INTEGRATION-CANDIDATE.md) · [Inventario operatore](../../orchestrator/evidence/2026-12-11-artifact-admin-inventory/REPORT.md).

## 1. Perimetro vincolante

La migrazione riguarda esclusivamente il GIS e il relativo rilascio. Il futuro delta amministrativo deve contenere un elenco esatto e revisionato di oggetti GIS autorizzati, non una generica autorizzazione root.

| Oggetto | Vincolo |
| --- | --- |
| goi-gis-app.service | Unico servizio esistente eventualmente modificabile/riavviabile per il cutover qualificato. Preservare porta 8000, bind Tailscale e URL legacy. |
| Nuovo webroot, stato, staging e backup GIS | Directory dedicate; nomi, ownership, modalità, mount e confini da approvare nella qualifica. Nessuna modifica a directory condivise o a /root. |
| Nuovi componenti/identità di pubblicazione GIS | Solo quelli necessari, non privilegiati e qualificati. Nessuna shell amministrativa generica o ampliamento dei privilegi esistenti. |
| Helper di rilascio attuale | Conservare intatto fino a una decisione di transizione specifica e qualificata; non installare v3 precedente. |
| Checkout Git attuale e baseline | Conservare intatti e utilizzabili per ripristino; non merge/reset per forzare il rilascio. |

## 2. Oggetti esclusi

Nessun aggiornamento Ubuntu o pacchetti, upgrade distribuzione, reboot, modifica kernel o manutenzione generale. Non intervenire su Nginx, proxy HTTPS, Tailscale, certificati, DNS, firewall, ACL condivise, credenziali, SSH/sudo generali, n8n/Docker, altri repository o applicazioni, GraphHopper, ORS, D-Flight, Navionics, cartografie, cache o servizi estranei. Nessuna modifica a dati browser, GPS, OPSEC, P0 o DTM.

Il proxy HTTPS e le dipendenze esistenti devono rimanere inalterati. Se la parità del nuovo backend richiede un intervento su un componente escluso, fermarsi; non estendere automaticamente lo scope. Le verifiche di salute consentite non implicano nuove richieste a provider esterni o accesso a dati operativi.

## 3. Guard di qualifica e cutover

1. Inventario amministrativo preliminare acquisito; completare in sola lettura identità del checkout/runtime/asset/unit/helper, layout, permessi, mount e dipendenze. Acquisire baseline dello stato e dei PID dei servizi attivi e dei listener esistenti, senza estrarre segreti o configurazioni estranee.
2. Definire il manifest esatto delle sole modifiche GIS, i backup e la procedura conservativa di rollback. Qualificare la separazione tra proponente, autorità emittente, publisher e server statico, e il trasporto autenticato. Nessun nuovo permesso generale.
3. Review di sicurezza e prove nell'ambiente consentito. Conservare le evidenze dei blocchi precedenti; non aggirarle con accessi amministrativi o strumenti alternativi. L'inventario riuscito non attesta qualifica del canale o dell'installatore.
4. Solo dopo i gate PASS, migrare inizialmente la Build337 con gli stessi byte e quattro asset; preservare origini HTTP/HTTPS e storage browser. Non unire cartografie/cache né rilasciare 338 nello stesso cutover.
5. Confronto pre/post: per ogni servizio estraneo inventariato verificare stato, PID/tempo di avvio e listener pertinenti, e attestare l'assenza di interventi fuori allowlist. Eventuali variazioni autonome sono finding da investigare, non automaticamente imputabili alla migrazione. Nessun restart/reload di altri servizi. Su regressione o conflitto STOP; ripristinare soltanto gli oggetti GIS riconosciuti secondo piano qualificato.
6. Dopo migrazione/parità/rollback qualificati, rilascio ordinario del solo artefatto 338, ABQA LIVE e QA operatore D2. Nessuna promozione anticipata.

## 4. Modalità operativa

L'operatore è amministratore del proprio VPS; riceve soltanto i passaggi manuali necessari e circoscritti, senza password in chat e senza delega a terzi. Le attività automatizzate rimangono limitate ai percorsi consentiti. Il piano non contiene comandi di installazione e non superano i gate i soli risultati di fixture locali.

**STOP obbligatorio:** componente o servizio fuori perimetro, richiesta bloccata dalla piattaforma, baseline non conforme, dipendenza non qualificata, mancata prova di rollback o variazione di stato non spiegata. Mantenere il servizio esistente, registrare evidenza e NEXT in FRONTIER.
