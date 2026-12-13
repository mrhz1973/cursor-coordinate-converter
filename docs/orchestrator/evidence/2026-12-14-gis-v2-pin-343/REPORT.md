# GIS V2 · La 343 è l’unico prossimo aggiornamento

14 dicembre 2026, Amman · GIS-LAST-GPS-A · RELEASE_AUTHORITY_REPIN_343_PASS_SCOPED · DELICATO

L’operatore ha autorizzato l’integrazione della 343 e l’adeguamento dei controlli di pubblicazione. La [343 integrata](https://github.com/mrhz1973/cursor-coordinate-converter/commit/6a441bb860cbe7ab13ea4360b4eaeaca444eb3c7) include la protezione tra schede della 342 e la riapertura sull’ultimo punto GPS. La 337 continua a essere la versione in servizio. Il risultato riguarda il codice e le prove locali. Il VPS e il suo indirizzo privato sono invariati.

[Funzione e prove browser](../2026-12-14-gis-last-gps-343/REPORT.md) · [Pacchetto e ripristino](../2026-12-14-gis-v2-main-343/REPORT.md) · [Controlli](QA-MAC.json) · [Download lento](slow-343-mac.json) · [Review](REVIEW.md) · [Procedura unica](../../../hosting/gis-runtime-artifact/v2/SINGLE.md)

## Regola verificata

- Dopo la migrazione qualificata della 337, la prima pubblicazione richiede l’identità completa della [343](https://github.com/mrhz1973/cursor-coordinate-converter/commit/42002ad5b2779d4d4b58e612a2033bd4336141d8). Commit sorgente `42002ad5b2779d4d4b58e612a2033bd4336141d8`, blob `f607854efd37748f09f7d8ff4c3150ae08d6342b`, 11.575.068 byte e SHA-256 `320215580a64b9d91b768331a9243ee83b2e7785c9bbcce5b403e8c36f2867a2`.
- Il [verificatore](../../../hosting/gis-runtime-artifact/verify_build343_evidence.py) richiede esattamente 43 impronte nel documento da firmare al [commit delle evidenze](https://github.com/mrhz1973/cursor-coordinate-converter/commit/d797fa2370ae21ecb2af98b53bac7dcbc77b86b8). Rimangono le 32 precedenti e si aggiungono 8 della funzione GPS e 3 del passaggio su main. La catena ricostruita segue 343 → 342 → 341 → 339 → 338 → 337. La 340 di sviluppo è esclusa.
- Verifiche dei genitori, unicità del file applicativo modificato, versioni intermedie, contenuto del pacchetto, esattezza della copia della 337, ritorno automatico alla 337 e successivo esito positivo in laboratorio. La [ricevuta del primo passaggio](../2026-12-14-gis-v2-main-343/publisher-mac.json) conserva il controllo precedente che respingeva la 343.
- Il [manifesto](../../../hosting/gis-runtime-artifact/production-candidate/MANIFEST.json) e l’[inventario](../../../hosting/gis-runtime-artifact/production-candidate/SHA256.json) includono il nuovo verificatore. Diciotto moduli, sei unità di configurazione, sei percorsi pubblici invariati. Nessuna risorsa di prova tra i file di produzione. Il limite ordinario per gli aggiornamenti successivi rimane a 32 elementi. Per la sola prima decisione l’insieme richiesto coincide interamente con le 43 prove vincolate. Nessuna modifica ai limiti di dimensione o ai requisiti di firma.

## Risultati sul Mac

Otto test superati con gli oggetti Git effettivi e i file candidati in una directory privata temporanea, senza interventi su servizi. I digest dei file di prova e di controllo sono nella ricevuta. L’esito positivo della prima decisione usa soltanto in memoria una firma e un’attestazione di migrazione simulate, insieme a risposte sintetiche di disponibilità della 337.

| Prova | Riscontro |
| --- | --- |
| Prima decisione | Rifiutate come obiettivo o base le versioni dalla 338 alla 342. Respinti alterazione del programma, firma non valida, migrazione assente, scadenza e riferimento Git obsoleto. |
| Vincoli documentali | 86 rifiuti per prove mancanti o digest cambiati, 11 rifiuti per contenuto alterato. Controllata anche l’aggiunta di una prova estranea. Decisione sintetica di 7.020 byte. |
| Manifesto | 5 test su divieti di installazione implicita, file, unità, percorsi esposti e perimetro dei soli componenti GIS. |
| Transizione | 24 hash, 12 verifiche GET e HEAD, 9 percorsi negati, sostituzione locale e ripristino. La prima ricevuta stampava un numero fisso di 23 pur verificandone 24. Ripetendo la prova con il conteggio calcolato, anche la ricevuta riporta 24. |
| Aggiornamento successivo | Chiave effimera di prova e dati sintetici isolati. Verificati firma, sincronizzazione, transazione e revoca. Nessuna versione ulteriore proposta. |

**Consegna lenta.** Un controllo separato ha servito la 343 dal merge attraverso una copia verificata del codice di invio GIS. TLS 1.3 in locale, risposta HTTP 200, 8,891 secondi a velocità limitata. Fine gzip, byte e impronta esatti, nessuna seconda risposta 504. Il tempo appartiene alla simulazione e non stima la velocità dell’iPhone.

## Stato operativo

La procedura di prima pubblicazione rifiuta un rilascio senza firma valida, migrazione verificata della 337 e contenuti esatti. Nessun assenso amministrativo, attestazione di migrazione, firma reale, installazione o rilascio emesso. La fase 2 resta sospesa. LEGACY_RETIREMENT_EXECUTION_POLICY_BLOCKED, R2 ferma senza ripetizione, aggiramento o delega. Restano da qualificare l’ambiente di esercizio e il ritorno alla versione precedente sul server. Restano da acquisire anche la review esterna successiva, la verifica browser dopo il rilascio e la prova dell’operatore su iPhone.
