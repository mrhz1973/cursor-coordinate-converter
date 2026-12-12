# GIS V2 · Build342 integrata su main

13 dicembre 2026, ora di Amman · GIS-V2-PROFILE-WRITER-A · GIS-ARTIFACT-RELEASE-A · DELICATO

[FRONTIER](../../../FRONTIER.md) · [Procedura a indirizzo unico](../../../hosting/gis-runtime-artifact/v2/SINGLE.md) · [Prove della candidata](../2026-12-12-gis-v2-writer-342/REPORT.md) · [Ricevuta Mac](publisher-mac.json)

## TASK DELTA

L’operatore autorizza l’integrazione della sola 342 su main. Accettazione limitata al file già collaudato e al controllo locale del pacchetto ottenuto dal nuovo main. Controllo del grafo Git, dei riferimenti remoti, dei cinque file ausiliari, della preparazione senza privilegi e del ripristino. Interruzione su divergenza delle sorgenti, modifiche ulteriori al merge o ripristino incompleto. Nessuna WU attiva. Chiusura tecnica con evidenze e F3. La 337 resta l’ultima versione attestata sul VPS. Nessuna connessione al VPS, firma o modifica alla regola di prima pubblicazione.

## Identità della 342

| Verifica | Esito |
| --- | --- |
| Ingresso | GitHub, Windows e Mac sul primo genitore [43f5b907d161b7e73f5e0a97bb1b991ce452c619](https://github.com/mrhz1973/cursor-coordinate-converter/commit/43f5b907d161b7e73f5e0a97bb1b991ce452c619). Nessun workflow GitHub Actions su main o sul ramo della candidata. |
| Secondo genitore | [fdf93c76bbeaf5985129b2d7b700e3cc34a910e4](https://github.com/mrhz1973/cursor-coordinate-converter/commit/fdf93c76bbeaf5985129b2d7b700e3cc34a910e4), ramo `candidate/gis-v2-writer-342`. Un solo genitore e base comune 35ba7f6e4f005e27b10d45d9fbd2a3d451bfcc65. |
| Unione | [fda5c765e6bd262914053a903eb5afb276404697](https://github.com/mrhz1973/cursor-coordinate-converter/commit/fda5c765e6bd262914053a903eb5afb276404697) a due genitori. Delta rispetto al primo limitato a `coordinate_converter Claude.html`, 169 righe aggiunte e 39 rimosse. Conservati tutti i 21 file modificati su main dopo la diramazione. Nessun conflitto. |
| Identità | Build342 · GIS-V2-PROFILE-WRITER-A · file 100644 · blob 93ab862450a13121e45a95a78fe1b1e0a8985092 · 11570852 byte · SHA-256 `1b32bba39dad5ab5a1b25bda4076c0a14c845d417edaca6dbc71128f065f2be9` |
| Provenienza | Il [file di GitHub al commit di merge](https://raw.githubusercontent.com/mrhz1973/cursor-coordinate-converter/fda5c765e6bd262914053a903eb5afb276404697/coordinate_converter%20Claude.html) restituisce HTTP 200 e coincide byte per byte con il ramo collaudato, la copia Windows e l’oggetto Git del Mac. Il checkout sparse del Mac non richiede di materializzare il monolite. |
| Controlli | [Registro di integrazione](integration.json). Verificate le ricevute di entrambe le piattaforme, la provenienza degli undici file di prova e le cinque risorse statiche. Nessuna ripetizione dei test browser già superati sui medesimi byte. |

## Prova locale del sistema di pubblicazione

Il [driver](../../../hosting/gis-runtime-artifact/v2/qualify_main341.py) ora accetta `--profile-342` per il controllo del nuovo merge. L’esecuzione usa sul Mac lo stesso sorgente che accompagna questo rapporto, con SHA-256 c0dec444ba1667c720ecd7f27c9c0a9caabadf6e933c99b8495b2d3e1432424a. La prova è avvenuta dalle 22:27:50 alle 22:27:58 UTC del 12 dicembre, già 13 dicembre ad Amman. SHA-256 della [ricevuta](publisher-mac.json) 97257054c20aaaa6b733af4a0702e28c566fedae70b9b69b553892a7f5a546a7. L’opzione predefinita rimane il caso storico 341, vincolato al corrispondente main. Il caso 342 registra anche il rifiuto previsto dalla regola 341 vigente alla data della prova.

Il [preparatore](../../../hosting/gis-runtime-artifact/prepare_artifact.py) ha creato in una directory privata 0700 il file HTML e candidate.json. Sorgente esatta, main osservato pari al merge, ambito CANDIDATE_PREPARATION_ONLY e release_authorized=false. Il [publisher](../../../hosting/gis-runtime-artifact/artifact_publisher.py) ha controllato l’identità contro GitHub e usato un solo sito temporaneo, HTTP e HTTPS su loopback. L’approvazione sintetica è confinata alla prova. Fiducia TLS temporanea nel processo.

| Sequenza locale | Stato HTTP e HTTPS | Riscontro |
| --- | --- | --- |
| 337 → 342 → 337 | 200/200 → 200/0 → 200/200 | ROLLED_BACK_VERIFIED. Il client senza fiducia non riceve una risposta HTTPS. Il controllo con fiducia sullo stesso endpoint conferma 200 e byte della 342. |
| 337 → 342 | 200/200 → 200/200 | TECHNICAL_RELEASE_VERIFIED sul solo sito temporaneo, con lo stesso pacchetto e controllo TLS valido. |

In entrambe le transazioni i sei file corrispondono all’inventario previsto. La copia privata della 337 è identica, con un solo collegamento, proprietario atteso e permessi 0600. Stato riconciliato, nessuna transazione pendente. Rimossi il sito e il pacchetto temporanei del test. La ricevuta identifica il merge storico. Per ogni nuova HEAD il preparatore deve produrre un nuovo manifest, anche a HTML invariato.

## Review GPT sostitutiva e limiti

PASS scoped per l’integrazione e la prova locale. Review esterna post-hoc pending. Conservati il precedente [esame dei salvataggi](../2026-12-12-gis-v2-writer-342/REVIEW.md), i controlli su Edge e WebKit, le chiavi di localizzazione, i formati e tutti i vincoli della candidata. Nessun nuovo intervento funzionale nel merge. Il controllo della [regola 341](../../../hosting/gis-runtime-artifact/verify_build341_evidence.py) respinge la 342 per identità anche quando riceve i riferimenti delle prove della 341. Nessun trasferimento di autorizzazioni.

Una 337 ancora aperta può sovrascrivere i dati. Prima del passaggio gestire le vecchie schede e salvare separatamente eventuali copie divergenti. Il backup dell’HTML sul server non conserva gli archivi personali. La 342 richiede Web Locks e la pagina nascosta mette in pausa la registrazione GPS web. Restano separati la QA sui dispositivi, il [limite di rete della 337 in recupero](../2026-12-12-gis-v2-single/FALLBACK.md) e la verifica sul VPS.

**WAIT** per la decisione sulla regola di prima pubblicazione dopo migrazione verificata della 337. Adeguarla alla sola 342 richiede prove proprie, controlli negativi e conservazione dei vincoli attuali. Fase 2 sospesa. [LEGACY_RETIREMENT_EXECUTION_POLICY_BLOCKED](../2026-12-12-legacy-retirement-admin-block/REPORT.md) resta in STOP senza nuovi tentativi, percorsi alternativi o delega. Nessun rilascio autorizzato.
