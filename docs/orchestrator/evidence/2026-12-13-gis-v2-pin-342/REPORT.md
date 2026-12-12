# GIS V2 · Prima pubblicazione 342 dopo la migrazione della 337

13 dicembre 2026, Amman · GIS-ARTIFACT-RELEASE-A · DELICATO · RELEASE_AUTHORITY_REPIN_342_PASS_SCOPED

[FRONTIER](../../../FRONTIER.md) · [Flusso unico](../../../hosting/gis-runtime-artifact/v2/SINGLE.md) · [Review](REVIEW.md) · [Risultati Mac](QA-MAC.json) · [Controllo web e lentezza](STARTUP.md)

## TASK DELTA

L’operatore ha dato il via all’aggiornamento della regola per la 342 dopo l’integrazione. Ha chiesto anche quando provare il programma dal VPS e segnalato tempi di apertura elevati. Perimetro limitato al criterio della prima pubblicazione, alle verifiche locali e alla misura in sola lettura del servizio privato. [Ingresso](https://github.com/mrhz1973/cursor-coordinate-converter/commit/6c9c9f1d7e8d3f788d4d0e95ab18936e119cd3ad) confermato da GitHub, Windows e Mac. Nessuna WU attiva. La 337 resta LIVE. Nessuna modifica all’app, al VPS, ai servizi, alla rete privata, al trust o ai certificati. Nessuna GitHub Actions.

| Vincolo | Identità |
| --- | --- |
| Base della prima pubblicazione | 337 migrata e verificata · 02b5a7b80305057300b66047eaa940a59127281e |
| Unica candidata | 342 · GIS-V2-PROFILE-WRITER-A · [sorgente](https://github.com/mrhz1973/cursor-coordinate-converter/commit/fdf93c76bbeaf5985129b2d7b700e3cc34a910e4) · [merge](https://github.com/mrhz1973/cursor-coordinate-converter/commit/fda5c765e6bd262914053a903eb5afb276404697) |
| File | 93ab862450a13121e45a95a78fe1b1e0a8985092 · 11570852 byte · SHA-256 1b32bba39dad5ab5a1b25bda4076c0a14c845d417edaca6dbc71128f065f2be9 |
| Riferimento delle prove | [32be66e55a1412718081e9b5a6b1f991491e5351](https://github.com/mrhz1973/cursor-coordinate-converter/commit/32be66e55a1412718081e9b5a6b1f991491e5351) |
| Prove richieste | 32 percorsi con hash vincolati, 21 precedenti e 11 della 342. Limite di 32 invariato. |
| Inventario | [17 moduli e sei unità](../../../hosting/gis-runtime-artifact/production-candidate/SHA256.json). Autorizzazioni disattivate e fase 2 sospesa. |

## Controlli della regola

[release_authority.py](../../../hosting/gis-runtime-artifact/release_authority.py) verifica come prima firma indipendente, tempo, configurazione, migrazione e prova di disponibilità della base esatta. Il [verificatore 342](../../../hosting/gis-runtime-artifact/verify_build342_evidence.py) esegue il confronto delle identità e delle prove registrate prima della decisione, controlla riferimenti Git, genitori, contenuto e merge. Verifica il file HTML della 342 e inverte le 39 porzioni del diff fino ai byte della 341, poi richiama la [catena storica](../../../hosting/gis-runtime-artifact/verify_build341_evidence.py) fino alla 337. Per una pubblicazione successiva la versione di partenza deve essere almeno la 342.

La verifica semantica distingue [prove di origine](../2026-12-12-gis-v2-writer-342/REPORT.md), tentativi incompleti, diagnosi di sovrascrittura e [integrazione su main](../2026-12-13-gis-v2-main-342/REPORT.md). La ricevuta del publisher descrive correttamente il rifiuto della 342 sotto la regola precedente. Le prove storiche rimangono immutate. Il [driver di qualifica](../../../hosting/gis-runtime-artifact/v2/qualify_main341.py) con l’opzione --profile-342 richiede adesso l’identità 342, le sue prove e il rifiuto della 341. La 342 resta esclusa dal rilascio effettivo in assenza dei gate indipendenti.

## Verifica Mac in ambiente privato

Sono stati confrontati dieci file di codice, prova e inventario fra Windows e la directory privata sul Mac. Esecuzione con utente ordinario. Il primo controllo ha rifiutato le variabili Git aggiunte dal laboratorio per il test. Rimosse quelle opzioni dall’invocazione e usato il normale ambiente Git senza cambiare la protezione. L’esito positivo non costituisce approvazione.

- [Regola iniziale](../../../hosting/gis-runtime-artifact/test_build342_first_release.py) · un test integrato con Git reale in lettura. Rifiutati 338, 339, 340 e 341, base diversa, identità alterate, vecchio insieme di prove, file aggiuntivo, scadenza, variazione di HEAD, firma non valida e migrazione assente. Tutte le 32 omissioni e le 32 alterazioni delle impronte rifiutate. Ulteriori 11 alterazioni dei contenuti delle ricevute rifiutate. Decisione sintetica da 5.515 byte. Firma e migrazione simulate solo per il percorso positivo in memoria.
- Cinque test di manifest e una prova di [transizione](../../../hosting/gis-runtime-artifact/test_phase2_transition.py) su loopback. Tutti i 23 hash e i sei percorsi, 12 GET e HEAD complessivi, nove percorsi rifiutati, POST negato, cambio locale 337 → 342 → 337 e nota IGM conservata. Nessuna esecuzione systemd.
- Un test di [pubblicazione successiva](../../../hosting/gis-runtime-artifact/test_release_authority.py) con dati inventati, repository locali, chiave effimera di prova e revoca. Nessuna firma sui byte reali della 342, nessun uso delle chiavi dell’operatore.
- [Risultati di apertura](STARTUP.md) distinti dai test di autorità. GET HTTPS completi della 337 da Mac e Windows dopo tentativi incompleti. La riduzione sperimentale delle dimensioni di trasferimento non è installata.

## Limiti

La 337 resta sul VPS. Nessun nuovo indirizzo. Le pagine vecchie possono sovrascrivere le modifiche. Salvare separatamente i dati divergenti. Persistono il [limite di rete della 337 durante il ripristino](../2026-12-12-gis-v2-single/FALLBACK.md), la pausa del GPS web in background e la necessità di QA operatore e dispositivi. La fase 2 richiede verifica effettiva della migrazione 337, autorizzazioni, installazione, isolamento, HTTPS, backup e ritorno alla versione precedente.

WAIT per [LEGACY_RETIREMENT_EXECUTION_POLICY_BLOCKED](../2026-12-12-legacy-retirement-admin-block/REPORT.md). R2 in STOP senza nuovi tentativi, aggiramenti o deleghe. Nessuna firma di produzione, abilitazione o rilascio.
