# Prima pubblicazione della 345 e copia 337E

14 dicembre 2026, Amman · GIS-GPS-RECOVERY-A · DELICATO · PASS circoscritto al laboratorio. [Revisione](REVIEW.md) e [risultati Mac](QA-MAC.json).

## TASK DELTA

L’operatore ha scelto la 345 come unico prossimo aggiornamento e ha autorizzato una copia di sola emergenza. Il [merge](https://github.com/mrhz1973/cursor-coordinate-converter/commit/866c128345cae5becf736db41571ce7156ef1491) ha integrato esclusivamente l’HTML [verificato](../2026-12-14-gis-compact-recovery-345/REPORT.md). La [prova del pacchetto](../2026-12-14-gis-v2-main-345/REPORT.md) precede il cambio di regola. Le versioni dalla 338 alla 344, incluse le precedenti candidate, sono escluse dalla prima pubblicazione. La 337 LIVE rimane invariata. Un solo indirizzo, collaudo locale temporaneo, nessun altro sito o certificato permanente.

| Ruolo | Versione | SHA-256 |
| --- | --- | --- |
| Base della migrazione e copia esatta | 337 | `40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960` |
| Unico primo aggiornamento | 345 | `96170c2bb917d9d2eec1028618760a971fe2fcbeb6a6193c3c5272b71783d6ee` |
| Solo rientro dopo aggiornamento fallito | 337E | `67a7f733c83b4641afba0f6d7b39e321df82b52e4c249ce209474f52d8ae9a6b` |

## Controlli

La [regola](../../../hosting/gis-runtime-artifact/verify_build345_evidence.py) richiede le 58 prove precedenti e le 28 nuove vincolate al [commit delle evidenze](https://github.com/mrhz1973/cursor-coordinate-converter/commit/749b14d3c4578e4ace9ef9c5da1c204ffbfad4c7). Le modifiche sono riconciliate a ritroso fino alla 337. Il confronto al momento della decisione richiede il contenuto corrente della 345. Il [controllo delle firme](../../../hosting/gis-runtime-artifact/release_authority.py) continua a richiedere decisione indipendente, validità temporale, corrispondenza della configurazione, ricevuta reale della migrazione e riscontro della pagina attiva. Il limite per i successivi aggiornamenti resta 32 file. La prima decisione sintetica occupa 13 260 byte su 16 384.

- Respinte 86 omissioni, 86 sostituzioni di impronte, 28 alterazioni dei nuovi file e una modifica della pagina. Verificati anche rifiuto dei riferimenti superati, firma non valida, scadenza e assenza della ricevuta di migrazione. Per il caso positivo della prima decisione firma e migrazione sono simulate. Una prova distinta usa una chiave temporanea e un repository di prova per il ciclo di firma e revoca della pubblicazione successiva.
- In ambiente locale il passaggio diretto 337 → 345 verifica l’intera pagina su HTTP e HTTPS. Dopo il cambio restano sia la copia originale sia la copia di emergenza private. Provato separatamente il [rientro 337 → 345 → 337E](../2026-12-14-gis-v2-main-345/publisher-mac.json) con certificato volutamente rifiutato, seguito da un nuovo permesso di laboratorio per 337E → 345.
- La [ricostruzione della 337E](../../../hosting/gis-runtime-artifact/emergency_337.py) usa esclusivamente l’originale verificato e modifiche fisse. I byte coincidono con il [ramo di sola emergenza](https://github.com/mrhz1973/cursor-coordinate-converter/commit/3a2e866072057d498ca21e8138790c40ab681f44). Il registro V2 vincola la copia. Prima della sostituzione la 337 resta intatta. Dopo una sostituzione fallita il ritorno della pagina usa la 337E. Un controllo inconcludente conserva il registro per la verifica esplicita. La 337E non è autorizzabile come aggiornamento. Una decisione riferita alla 337 originale non abilita il ritorno dalla 337E alla 345.
- [Inventario](../../../hosting/gis-runtime-artifact/production-candidate/SHA256.json) con 21 moduli e sei unità. Controllati sei percorsi pubblici, 12 richieste GET e HEAD, nove percorsi vietati, POST e collegamento simbolico rifiutati. Diciotto varianti di configurazione respinte. Ventisei prove del servizio candidato superate. Nessuna installazione su Linux.

## Verifica ancora necessaria

Sul dispositivo fisico, in un profilo controllato e con dati di prova, osservare la riapertura con e senza punto salvato, il cambio app e il blocco schermo. Verificare i pulsanti di recupero, il contenuto della traccia dopo conferma e annullamento, le mappe offline e l’assenza di contatti prima del consenso. Chiudere in sicurezza le vecchie schede dopo il salvataggio per evitare scritture concorrenti. Su ciascun profilo autorizzato verificare il salvataggio riuscito della copia di rientro, la scomparsa del solo punto di riapertura e la conservazione degli altri dati. Nessun azzeramento degli archivi reali. Il GPS web si ferma in secondo piano.

La 337 originale conserva il problema noto di rete. La 337E riguarda il recupero dell’HTML della fase 2. Il [ritorno amministrativo alla fase 1](../../../hosting/gis-runtime-artifact/production-candidate/PHASE2-TRANSITION.md) resta distinto. Restano da qualificare installazione, backup, ripristino e pubblicazione ordinaria sul VPS e da ottenere verifica esterna, firma e verifica operatore. Nessun intervento sul server, nessun rilascio, nessuna GitHub Action. LEGACY_RETIREMENT_EXECUTION_POLICY_BLOCKED, R2 in STOP senza nuovi tentativi, aggiramenti o deleghe.
