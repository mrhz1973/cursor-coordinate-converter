# GIS V2 · Build342 e protezione dei salvataggi

12 dicembre 2026 · GIS-V2-PROFILE-WRITER-A · DELICATO · PASS scoped per la preparazione · WAIT integrazione · Fase 2 HOLD

[Ingresso e difetto riprodotto](../2026-12-12-gis-v2-handover/REPORT.md) · [Review](REVIEW.md) · [Procedura unica](../../../hosting/gis-runtime-artifact/v2/SINGLE.md) · [FRONTIER](../../../FRONTIER.md)

## TASK DELTA

L’operatore autorizza a preparare la sola 342 per la verifica. Stesso programma e indirizzo privato. Rimangono separate l’integrazione su main, la regola della prima pubblicazione e le autorizzazioni di esercizio. L’ultima installazione attestata resta la 337 della fase 1. Nessuna connessione al VPS, modifica a DNS, Tailscale, certificati dei dispositivi, firme o GitHub Actions.

**Quando due schede usano la 342, la prima che ottiene il controllo può salvare.** L’altra mostra «GIS è già aperto». L’utente continua nella prima oppure termina il lavoro, la chiude e preme «Riprova» nella seconda. Tornare da un’altra app non trasferisce il controllo. La seconda pagina rilegge i dati correnti solo al riavvio richiesto. Il browser deve consentire Web Locks. Se manca l’API o il browser rifiuta la richiesta, compare una spiegazione e la mappa rimane chiusa.

**Una vecchia pagina può ancora sovrascrivere i dati.** Nella prova mista è rimasto un punto salvato e due punti visibili nella 342. L’avviso ha sospeso le ulteriori scritture locali protette e permesso di esportare i due punti in un file GeoJSON. Prima del passaggio evitare di mescolare versioni. Se le copie differiscono, sospendere le modifiche ed esportare da ciascuna pagina prima di chiuderla. Conservare separatamente tracce e altre raccolte. Il file dei punti non contiene la mappa completa. Nessuna riconciliazione automatica.

## Identità e isolamento

| Oggetto | Verifica |
| --- | --- |
| Ingresso | [main 35ba7f6](https://github.com/mrhz1973/cursor-coordinate-converter/commit/35ba7f6e4f005e27b10d45d9fbd2a3d451bfcc65) verificato su GitHub e Windows. Mac riallineato per avanzamento lineare dopo la precedente interruzione. |
| Candidata | [candidate/gis-v2-writer-342](https://github.com/mrhz1973/cursor-coordinate-converter/commit/fdf93c76bbeaf5985129b2d7b700e3cc34a910e4) · fdf93c76bbeaf5985129b2d7b700e3cc34a910e4 · unico genitore 35ba7f6e4f005e27b10d45d9fbd2a3d451bfcc65 |
| File | `coordinate_converter Claude.html` · blob 93ab862450a13121e45a95a78fe1b1e0a8985092 · 11570852 byte · SHA-256 `1b32bba39dad5ab5a1b25bda4076c0a14c845d417edaca6dbc71128f065f2be9` |
| Confronto | [Provenienza](provenance.json) · solo HTML sul ramo. GET del file GitHub per SHA completo, 200 e contenuto identico al blob. I cinque file statici sono invariati. |
| Ritorno | Rimozione inversa delle 14 modifiche mirate e dei 47 accessi protetti restituisce byte per byte la 341. Controllo sintattico dei due script interni superato. |
| Confine | Versione applicativa su main e controllo della prima pubblicazione ancora 341. Il controllo respinge la 342 isolata. Il laboratorio non emette permessi di installazione. |

## Prove sui byte effettivi

Dati sintetici, profili dedicati rimossi, geolocalizzazione simulata e risposte dei fornitori intercettate. [Edge Windows](edge-win.json) e [Edge macOS](edge-mac.json) versione 159.0.4402.55, 23 caricamenti per piattaforma. I conteggi sono quelli dei controlli registrati, inclusi i controlli degli input e l’osservazione del limite con la 337.

| Scenario | Per piattaforma | Risultato |
| --- | --- | --- |
| Due schede 342 | 10 | Primo salvataggio, focus ed Escape, avviso a 320, 390 e 1360 pixel CSS, cambio tema, tentativi diretti, ritorno alla prima, chiusura e riapertura esplicita. Zero chiamate di scrittura osservate nella pagina esclusa. API assente e richiesta respinta simulate. |
| Registratore e ripristino, inclusi nei 10 | 8 documenti totali nel primo scenario | Due rilevamenti simulati. Al cambio scheda il GPS si ferma e la bozza va in pausa. Dopo riavvio completo di Edge e ritorno locale alla 337, due punti con gli ID originali, traccia, poligono, preferenze, due PNG decodificati e bozza verificati. Nessuna riattivazione automatica del GPS. |
| Aperture concorrenti | 3 | Due navigazioni sovrapposte, una sola scheda abilitata. Un evento pageshow con persisted simulato sospende le scritture. |
| Indietro e ricarica | 3 | Navigazione reale nella cronologia mentre un’altra scheda ha acquisito il controllo. Entrambi i browser hanno ricreato la pagina, con salvataggi negati. Alla ricarica della scheda proprietaria entrambi i punti conservano l’ID. Nessuna attestazione di un vero ripristino da BFCache. |
| 337 rimasta aperta | 3 | Il cambio tema nella 337 ha perso il secondo punto nell’archivio. La 342 rileva il cambio e il pulsante dedicato scarica davvero i due punti in memoria. Coordinate, nomi e metadati controllati nel file. |
| Consenso | 11 | Avvio offline, precedente preferenza online, annullamento, conferma, revoca, ricarica, OPSEC strict, REC passivo, scambio GeoJSON e dati persistenti. Zero trasferimenti reali ai fornitori. La prova dei cookie su porte diverse non riguarda questo delta. |

[WebKit macOS](webkit-mac.json) · WKWebView non persistenti con archivio condiviso e CSP offline. Sei controlli fuori schermo e nove in finestra visibile non interattiva. A 1024 pixel apertura della mappa, a 390 avviso e pulsante «Riprova» accessibile nel riquadro. Dopo distruzione della prima vista e rilascio del blocco, il pulsante apre la mappa con entrambi i punti. Nessuna prova Safari su iPhone o iPad, Android o schermo bloccato.

[TLS Mac](tls-mac.json) · copia privata 0700 sul Mac con ricevuta separata. Server temporaneo solo loopback con certificato effimero e verifica TLS. Sei GET con digest e sei HEAD con lunghezze corrette. Rifiuti su sei richieste con credenziali fittizie, cinque percorsi esclusi, Host errato, POST e client senza fiducia. Lettori storici e preparatore di produzione respingono gli input non compatibili. Nessun endpoint permanente.

## Tracciabilità delle prove

[Tentativi incompleti](attempts.json). Ricevuta recuperata del prototipo 341 e diagnosi separata. La prima vista WebKit fuori schermo aveva già acquisito il controllo ma attendeva la visualizzazione. Sulla 342 la prima prova mista Windows si è interrotta sul nome locale di una funzione di test. Corretto il nome. La prima prova WebKit ha atteso invano il rilascio della vista. Ora il driver svuota l’autorelease pool e verifica separatamente la distruzione dell’oggetto e il rilascio del blocco. Il primo tentativo visibile non ha completato la visualizzazione. Il ciclo nativo di AppKit gestisce ora gli eventi della finestra. Nessun cambio al runtime durante queste correzioni.

[Driver Edge](../../../hosting/gis-runtime-artifact/v2/profile342.cjs), [consenso](../../../hosting/gis-runtime-artifact/v2/browser_consent.cjs), [WebKit](../../../hosting/gis-runtime-artifact/v2/webkit_writers341.swift), [TLS](../../../hosting/gis-runtime-artifact/v2/test341_lab.py). Il Mac ha verificato i digest dei driver prima delle prove. Le prime tre sequenze Edge precedono l’aggiunta del solo caso cronologia. La prova WebKit fuori schermo precede quella visibile. Digest separati in provenienza. Comandi dalla radice con oggetti già disponibili, solo se cambia l’oggetto da verificare. Le prove del preparatore isolato richiedono main ancora sulla 341.

```sh
lab=docs/hosting/gis-runtime-artifact/v2
for case_name in profile race legacy history
do
  node "$lab/browser_qa341.cjs" "--$case_name-342" || exit 1
done
node "$lab/browser_consent.cjs" fdf93c76bbeaf5985129b2d7b700e3cc34a910e4
# Solo macOS, checkout sincronizzato, utente ordinario
cd "$lab"
python3 -E -s -S -B webkit_writers341.py --profile-342
python3 -E -s -S -B webkit_writers341.py --visible-342
python3 -E -s -S -B test341_lab.py --profile-342
```

## Decisione aperta

Valutare l’integrazione degli stessi byte della 342 in main. Nessun passaggio automatico alla pubblicazione. Il [rischio del ripristino 337](../2026-12-12-gis-v2-single/FALLBACK.md), il passaggio dalle pagine precedenti, le prove sui dispositivi e la qualifica effettiva restano distinti. LEGACY_RETIREMENT_EXECUTION_POLICY_BLOCKED resta in STOP senza ripetizione, aggiramento o delega.
