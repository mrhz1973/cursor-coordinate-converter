# GIS · Correzione della consegna e prova di ripristino

13 dicembre 2026, ora di Amman · GIS-HTTPS-DELIVERY-A · DELICATO · GIS_DELIVERY_CANDIDATE_LOCAL_ROLLBACK_PASS_SCOPED

[FRONTIER](../../../FRONTIER.md) · [Modifica e istruzioni](../../../hosting/gis-runtime-artifact/v2/gis_delivery/README.md) · [Identità](IDENTITY.json) · [Mac](QA-MAC.json) · [Windows](QA-WINDOWS.json) · [Review](REVIEW.md)

## TASK DELTA

Autorizzazione dell’operatore alla preparazione e alle prove isolate della correzione per il solo GIS, incluso il ripristino. [Ingresso GitHub](https://github.com/mrhz1973/cursor-coordinate-converter/commit/c2fa665f71a8b91f60046e8e09a345e011d625e1) corrispondente a entrambi i checkout, nessuna WU. [Diagnosi precedente](../2026-12-13-gis-v2-boot-337/REPORT.md). Estensione limitata rispetto al [piano](../../../hosting/gis-runtime-artifact/MIGRATION-PLAN.md). Nessun permesso di installazione o di riavvio. Nessun replay della procedura amministrativa R2. Accesso ordinario in lettura per controllare stato e impronte, collaudo su Mac e Windows, nessuna GitHub Actions.

## Identificazione e correzione

Il [file archiviato del 9 novembre](https://github.com/mrhz1973/cursor-coordinate-converter/blob/c2fa665f71a8b91f60046e8e09a345e011d625e1/docs/orchestrator/evidence/2026-11-09-gpt-routing-280/infra/proxy/gis_same_origin_proxy.py) corrisponde byte per byte al file del VPS. Confermate anche le impronte dei due frammenti Nginx esistenti. Il candidato cartografico del 10 dicembre è diverso ed è escluso. La versione in uso serve la 337, la 342 resta nel repository. Il pacchetto di correzione del trasporto non contiene versioni dell’app.

| Oggetto | Byte | SHA-256 |
| --- | ---: | --- |
| Proxy attuale e backup ripristinato | 43.518 | `ae32a22ac5b66fc4771e3d19d5fe7f89b34ce6ccfec0e1c02dc792a4165dc06d` |
| Candidato locale | 45.595 | `e1fe1de07af53890322d7326f639d9920b16a0da01979e9dd635d484ea8358ed` |
| Modifica reversibile | 3.817 | `1f764167854381198d6a6c1fb186a71b86473b8667b5cd5f670a3208e9cd1061` |

Il percorso esterno resta `/gis`. L’inoltro usa il nome interno del documento. L’invio HTML può superare i cinque secondi se progredisce. Restano il limite di cinque secondi di inattività e il tetto di 60 secondi per il corpo. Protezione anche contro risposte statiche incomplete e contro l’aggiunta di una seconda risposta dopo l’errore di scrittura. Altri metodi, tipi di contenuto, codici e destinazioni conservano il comportamento precedente.

## Prova completa sul Mac

Il processo del proxy legge il file effettivo della prova, con impronta verificata e sole destinazioni di loopback. Il gestore statico del repository serve i due HTML originali. Un ponte locale riproduce la riscrittura del percorso e la consegna a blocchi con gzip su TLS 1.3 verificato. Lettura del corpo interno rallentata a 1.280 KiB/s, coda locale limitata. I tempi misurano la consegna in queste condizioni di laboratorio.

| Stato | Durata | Byte decodificati | Esito |
| --- | ---: | ---: | --- |
| Originale con lettura lenta, 337 | 5,531 s | 7.202.664 | HTTP 200 incompleto, seconda risposta 504 in coda |
| Correzione con lettura lenta, 337 | 8,861 s | 11.557.899 | Integro, SHA-256 esatto |
| Seconda richiesta durante la precedente | 0,090 s | 11.557.899 | Integro, nessuna attesa del primo lettore |
| Dopo disconnessione, 337 | 0,118 s | 11.557.899 | Servizio disponibile |
| Correzione con lettura lenta, 342 | 8,876 s | 11.570.852 | Integro, SHA-256 esatto |
| Ripristino con velocità ordinaria, 337 | 0,089 s | 11.557.899 | Integro, processo originale riavviato in laboratorio |
| Ripristino con lettura lenta, 337 | 5,529 s | 7.202.664 | Ritorno del difetto e della risposta 504 in coda |

Una connessione completamente ferma ha liberato la risorsa dopo 5,144 s. Il frammento ricevuto è il prefisso esatto del documento senza errori aggiunti. Dopo una disconnessione volontaria il contatore delle connessioni è tornato a zero. Due immagini alterate sono state respinte. Un controllo finale negativo simulato ha esercitato il ramo di ripristino. Il laboratorio ha sostituito atomicamente il file dalla copia di sicurezza, verificato l’identità iniziale e la trasformazione inversa, quindi avviato un nuovo processo. È una prova del ripristino locale, senza attestazione del ripristino operativo tramite systemd.

## Windows e controlli comuni

Nella prima prova Windows ha accodato l’intero documento originale, ricevuto in 8,891 s. La precondizione del confronto completo è fallita. Registrata separatamente la compatibilità. Con il candidato, 337 integra in 8,922 s, 342 integra in 8,937 s, arresto senza avanzamento in 5,015 s, disconnessione e ritorno alla 337 originale integra in 0,188 s. Nessuna attribuzione a Windows della riproduzione locale ottenuta sul Mac.

Su entrambi i computer, 15 controlli di risposta e instradamento, 5 casi di scrittura e 5 rifiuti di materiale alterato. Inclusi invii parziali, chiusura, assenza di avanzamento, scadenza cumulativa con orologio controllato e ripristino delle impostazioni della connessione. Destinazioni e limiti precedenti confrontati direttamente. Copie locali del pacchetto identiche in quattro file, directory privata sul Mac.

Windows, [suite storica del proxy](https://github.com/mrhz1973/cursor-coordinate-converter/blob/c2fa665f71a8b91f60046e8e09a345e011d625e1/docs/orchestrator/evidence/2026-11-09-gpt-routing-280/infra/proxy/test_gis_same_origin_proxy.py) eseguita in cartella temporanea sul candidato. 21 casi superati, inclusi TLS, richieste lente e percorsi di calcolo. Un caso su 22 escluso esplicitamente perché dipende dalla copia esterna `routing-candidate-277-compare-snap.html`, assente. Verificata separatamente l’identità delle destinazioni, senza ricostruire o attestare quel vecchio HTML.

## Limiti e stato

Il ponte in laboratorio simula il livello Nginx. Nessun intervento su Nginx reale, servizi, rete, trust dei dispositivi, certificati esistenti, profili browser, mappe o dati. Non è una misura di velocità sul VPS. La correzione risolve il taglio riprodotto in laboratorio. Il difetto può ripresentarsi sulla 337 LIVE. Un intervento reale richiede approvazione distinta, controllo dello stato corrente, procedura di avvio e ripristino del solo componente, prove di carico e verifica completa HTTPS. La fase 2 resta sospesa e R2 in STOP. Nessuna firma o pubblicazione della 342.
