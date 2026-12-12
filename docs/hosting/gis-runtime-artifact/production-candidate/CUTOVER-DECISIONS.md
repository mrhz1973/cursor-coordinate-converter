# GIS-ARTIFACT-RELEASE-A — decisioni di cutover da risolvere

**Stato: proposta tecnica circoscritta, non installabile.** Richiesta operatore 11/12/2026: massimo una verifica integrata per delta, niente ripetizioni e niente pause di rito; nessun bypass di gate o piattaforma. [Manifest candidato](MANIFEST.json), [procedura](PROCEDURE.md), FRONTIER governano lo stato. Questo documento non cambia il manifest già provato e non contiene autorizzazioni.

## 1. Transizione legacy: eliminare la doppia autorità

La verifica ordinaria già acquisita attesta UID/GID 1002, gruppo tmar-gis-deploy e disponibilità dello specifico comando legacy. Non identifica il file della regola sudo, non prova l'assenza di altre concessioni e non autorizza il nuovo layout.

Soluzione raccomandata, condizionata all'inventario amministrativo consentito: conservare helper v2 e checkout storico byte-identici; ritirare esclusivamente la concessione GIS-specifica dopo averne identificato origine, contenuto, dipendenze e ripristinabilità, con backup e review. Se la concessione appartiene a una configurazione condivisa, oppure il canale non è consentito, STOP; non alterare sudo/SSH condivisi, non sostituire il vecchio helper e non utilizzare la vecchia delega per installare il nuovo sistema. Prima del cutover attestare che non esistano due percorsi concorrenti in grado di pubblicare o riavviare il GIS. Ripristino della sola concessione qualificata ammesso esclusivamente come parte del rollback autorizzato.

## 2. Lifecycle della sorgente: candidato non privilegiato

[source_lifecycle.py](../source_lifecycle.py) propone una cache sorgente separata, di proprietà dell'UID emittente fidato e priva di checkout di lavoro; il codice di servizio resta root-controlled e separato. La sorgente è leggibile dal publisher ma non modificabile da publisher, proponente o static server. L'aggiornamento usa Git canonico HTTPS, osservazione remota fresca, fetch verso ref di ingresso e update-ref con aspettative esplicite e transazione atomica sui due ref accettati. Nessun merge/reset/checkout del codice o del runtime. Non accetta rewrite/divergenze, storia shallow, origine diversa o oggetti alternati; serializza con il lock issuer. Un nuovo HEAD documentale non cambia i byte runtime. Una sorgente stale o una mutazione concorrente resta condizione STOP nel publisher esistente.

La fixture del solo algoritmo usa Git locale sintetico; non qualifica il wrapper di produzione, TLS, ambiente Git effettivo o la topologia reale. Il manifest precedente continua a prevedere source root-owned: prima dell'integrazione vanno aggiornati coerentemente i guard di issuer/publisher, la gestione dei permessi/metadata Git, la responsabilità di aggiornamento e il relativo servizio non privilegiato. Non installare il nuovo modulo isolatamente; non creare una seconda cache concorrente. Il ciclo autonomo può essere un servizio dedicato issuer, con schedulazione fissa e senza comandi dal proponente; intervallo, activation e recupero da STOP vanno qualificati una volta sola nel bundle.

## 3. Autorità generica: trust e decisione indipendente

L'emittente Build338-specifico già provato non va scambiato per una policy permanente. Il contratto di una futura policy generica deve vincolare: identità completa candidate e baseline, ancestry e blob canonici, digest dei file di evidence in commit immutabile e invariati in main, esito QA/review indipendente, ricevuta della migrazione 337 e configurazione qualificata, permesso esplicito dell'autorità. Il publisher continua a verificare baseline e byte e non può approvarsi da solo.

Preferenza tecnica per evitare privilegi amministrativi a ogni build: una decisione indipendente verificabile, separata dal manifest del proponente, consumata da un emittente non-root. Se esiste un canale già qualificato e separatamente controllato per consegnare permit protetti all'emittente, riusarlo. Altrimenti proposta da approvare: decisione firmata per release, con chiave di verifica pubblica provisionata una volta e identità firmataria distinta dal proponente; record e firma possono essere conservati nella sorgente Git, non materiale privato. Vincolare l'approvazione emessa alla HEAD/decisione verificata, prevenire replay su baseline diversa e rifiutare record revocati, mancanti, modificati o non coerenti. Un commit Git, un JSON con allowed=true o un test sintetico non sono da soli una decisione indipendente.

Nessuna chiave, credenziale, autorizzazione o firma di produzione è stata creata. Non presumere l'esistenza di un firmatario o attivare un nuovo trust anchor senza decisione specifica. Definizione della policy, consegna autenticata e qualifica effettiva restano necessarie.

## 4. Unico pass finale, dopo risoluzione dei prerequisiti

Riusare suite, evidenze 337/338 e inventari già validi. Raggruppare in un solo pass integrato la review del delta residuo, verifica del manifest risolto, baseline fresca, backup, prova di isolamento, transizione legacy qualificata, cutover della 337 esatta, parità HTTP/HTTPS, prova rollback e nuovo confronto servizi estranei. Il pass è condizionato al canale amministrativo effettivamente qualificato e consentito; non eseguire installazioni con gate aperti. Solo dopo migrazione verificata: rilascio ordinario 338 e D2bis/D2. Nessuna nuova prova locale di routine senza delta. Nessun intervento su cartografie/cache/P0/DTM o altri servizi.

**Impedimento attuale:** PRODUCTION_CHANNEL_BLOCKED / ADMIN_INSTALLER_TEST_BLOCKED precedenti non superati. Il gruppo SSH ordinario verificato non conferisce installazione amministrativa. TRUSTED_SOURCE_LIFECYCLE_REQUIRED e LEGACY_CHANNEL_TRANSITION_REQUIRED non chiusi.


## Aggiornamento 16:24 UTC — candidato lifecycle integrato

L'opzione firma indipendente è implementata come candidato in `release_authority.py`: Ed25519 detached OpenSSH, principal e namespace fissi, trust anchor pubblico root-controlled non provisionato. Decisione valida al massimo sette giorni, binding candidate/baseline/evidenze/migrazione/configurazione, verifica Git e readiness, emissione record legata a HEAD e scadenza, prima release 338 vincolata. Cache issuer-owned no-checkout e timer candidato integrati; inventory aggiornato. Il precedente testo descrive la proposta all'epoca, non il perimetro corrente. La prova unica integrata ha usato una chiave esclusivamente sintetica e un repo Git locale, pubblicazione locale e readiness sintetica. **Non autorizza l'installazione.** L'identità firmataria reale e il trust anchor richiedono decisione distinta e percorso consentito; non usare la chiave SSH del proponente. Nessun materiale privato da trasferire. Il digest di configurazione qualificata può essere attestato soltanto dopo inventario e cutover effettivi. Il ritiro del vecchio grant, la qualifica del wrapper/servizi/permessi/trasporto e il canale amministrativo restano impedimenti reali, non altri test locali da ripetere.


## Aggiornamento 19:28 UTC — pin prima release riallineato

La Build339 corretta sostituisce la 338 non pubblicata. L'autorità candidata rifiuta 338, impone identità completa 339/337 e set minimo di sei file evidence 339 nella decisione indipendente firmata, e rilegge i receipt storici 338 con controllo reverse esatto dei byte fino alla 337. Nessuna nuova firma/credenziale o gate reale attribuito. Non invocare l'issuer storico Build338: il candidato di produzione usa il solo entrypoint generico e reader bound. [Rapporto e limiti](../../../orchestrator/evidence/2026-12-11-artifact-first-release-339/REPORT.md). La decisione tecnica di repin non equivale a qualifica dell'amministrazione, della chiave firmataria reale o del ritiro della delega legacy.

## 12/12/2026 — fase 1 statica LIVE

Il rollback ordinario della fase 2 deve ritornare al servizio statico già verificato, non alla pubblicazione diretta del checkout. La delega legacy identificata resta congelata, non revocata. Il manifest e il drop-in sono riallineati alla baseline reale, senza doppia autorità. [Transizione fase 2](PHASE2-TRANSITION.md). Rimangono la decisione esplicita sull'identità firmataria, la qualifica effettiva dell'installazione e la dismissione della delega; nessuna chiave reale o configurazione di produzione è stata creata.

## 13 dicembre 2026 · Prima pubblicazione dopo la migrazione

La [regola aggiornata e la prova locale](../../../orchestrator/evidence/2026-12-13-gis-v2-pin-342/REPORT.md) sostituiscono il riferimento alla 341. Dopo la migrazione qualificata della 337 è ammessa soltanto la 342 esatta con le 32 prove richieste. I controlli della firma indipendente e della configurazione restano obbligatori. La 337 statica rimane in esercizio. Nessuna decisione firmata, migrazione o pubblicazione di produzione. Fase 2 in attesa, R2 ferma.
