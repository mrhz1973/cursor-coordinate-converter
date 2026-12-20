# GIS web · verifica separata della firma

21 dicembre 2026, Amman. Base GitHub e cache del VPS `ee6f470c10c777b9d7a824c6488edaaa3b579950`. Prima del checkpoint il checkout Mac era pulito. Nessun workflow automatico nella revisione osservata.

| Controllo | Esito |
| --- | --- |
| Consegna condivisa, comando check sul Mac e su Windows | GIS_HOST_CHECK, NO_SIGNED_DECISION |
| Registrazione e possesso con chiavi di prova | 14 test superati |
| Regole di pubblicazione | 23 test superati |
| Proiezione e confronto | 6 test superati |
| Coordinamento della transizione con operazioni simulate | 6 test superati, compresi 48 errori iniettati e 24 combinazioni di ripresa |
| Unità e timer candidati | Verifica di sintassi systemd senza attivazione |
| Versione sorgente della 345 verificata dal Mac e dal VPS | 86 file di prova verificati, rilascio ancora da autorizzare |
| Servizio attivo | HTTP e HTTPS corrispondenti alla 337 |
| Prova WebKit su Mac | 345 → 346 → 345 → 346, dati sintetici, connessioni esterne bloccate |

La prova WebKit usa il programma `CartoReleaseCheck.swift` al commit `093cf10752cc738aa81c29a0350f2609734c4b30`. Nella sola copia di laboratorio sono stati aggiornati il riferimento di partenza e il riepilogo da 337 a 345. SHA-256 della variante `1fbee5e0f17ecf577e2cb2ce140b0e54e4c27d794caae1a6b6cf6401147db9cd`. Verificati persistenza di traccia e waypoint, riapertura e separazione della chiave fittizia dall'esportazione. Nessuna prova del fornitore con credenziali reali.

La revisione interna ha rilevato che il primo prototipo cambiava il riferimento di fiducia prima della verifica del client e che la compatibilità storica non bastava per la 346. È stata separata la registrazione inattiva dal passaggio. Per la 346 occorre il riscontro successivo alla pubblicazione della 345. Verificato il pacchetto del Mac rispetto al codice controllato sul PC e confrontata l'identità SSH già nota sui due computer. L'attivazione, il controllo dei due client con la nuova identità e le due pubblicazioni rimangono aperti.
