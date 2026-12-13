# Rete e dati al ripristino della 344

14 dicembre 2026, Amman · GIS-GPS-ROLLBACK-A · DELICATO · [Prova di controllo](CONTROL.md) · [Revisione](REVIEW.md) · [Impronte e limiti](lab-checks.json)

## TASK DELTA

[Ingresso](https://github.com/mrhz1973/cursor-coordinate-converter/commit/7cc9b0495a07957b98368bebc8ea515ec81b6d4d) sullo stesso VPS, una sola candidata 344, sola qualifica locale del problema di rete. Resta vincolante il [piano con un solo indirizzo](../../../hosting/gis-runtime-artifact/v2/SINGLE.md). Nessuna nuova versione pubblicabile, decisione, modifica ai file del servizio, al pacchetto della 337, alla 344, alle 58 prove richieste o alle firme.

## Confronto

[Prima serie](https://github.com/mrhz1973/cursor-coordinate-converter/commit/2a0cdfaaf59802833cbc4b86a96da3df5e0e7733) con gli originali e la prova separata del consenso. La 337 con il solo filtro segnala rete attiva all’avvio in tre dei cinque profili. Un quarto profilo presenta lo stesso difetto dopo un clic. In tutti e cinque il carattere esterno viene richiesto e bloccato. Il [riscontro completo](CONTROL.md) distingue tentativi, blocchi applicati e indicatori.

[Seconda serie Windows](recovery-lab-win.json) e [Mac](recovery-lab-mac.json). Stessi cinque tipi di profilo per ciascun sistema. Il laboratorio sostituisce solo la risposta intercettata dopo aver controllato il backup byte per byte. Copia in memoria con id GIS-LAB-RECOVERY-ONLY, numero non assegnato, indicatore LAB. Nessuna intestazione offline in questa seconda serie, nessuna comunicazione con il VPS. I filtri di sicurezza del laboratorio restano attivi. Qualsiasi tentativo verso un fornitore o invocazione automatica del GPS fa fallire la prova.

| Prima del recupero | Valore offline salvato dopo l’avvio sperimentale | Interfaccia e stato effettivo | Prova dei dati |
| --- | --- | --- | --- |
| Primo accesso senza profilo | Sì | Offline | Profilo vuoto |
| Impostazioni predefinite della 344 | Sì | Offline | Andata e ritorno |
| Preferenza offline già salvata | Sì | Offline | Andata e ritorno |
| Preferenza per la rete già salvata | No | Offline | Andata e ritorno |
| Preferenza per la rete e protezione rigorosa | No | Offline | Andata e ritorno |

Dieci aperture sperimentali in Edge con indicatore, casella e permessi di rete coerenti, zero chiamate rilevate ai fornitori e zero avvii automatici del GPS. La prova del consenso resta distinta, 11 casi in sette documenti per sistema, con conferma, revoca e servizi simulati. La preferenza per la rete salvata non si trasforma in consenso all’avvio.

Otto cicli su profili con dati, quattro per sistema. Dalla 344 esatta alla copia sperimentale e di nuovo alla 344, con riavvii del browser. Conservati due waypoint, traccia, poligono, preferenze controllate, due immagini offline e registrazione in pausa con due campioni. Il punto di riapertura è presente prima del recupero, assente al primo avvio sperimentale e ancora assente dopo il ritorno alla 344. Lo spegnimento del dispositivo o un errore di salvataggio impediscono di garantire la rimozione del punto su quel dispositivo.

## WebKit su Mac

[Ricevuta](recovery-lab-webkit.json). Dodici verifiche in un profilo non persistente su loopback, vista fuori schermo in larghezza mobile. Sequenza 344 → 344 → LAB → 344 → 344. La copia sperimentale ha conservato una precedente preferenza per la rete, con stato e indicatore effettivamente offline e senza violazioni del filtro o riattivazione del GPS. Al ritorno alla 344 il waypoint è rimasto presente e il punto di riapertura è rimasto assente. Un rilevamento esplicito successivo ha funzionato. Controllo separato da Edge, con protezione offline di WebKit attiva. Nessuna verifica su iPhone fisico.

A input cambiato, dal Mac con account ordinario, usare `python3 -E -s -S -B docs/hosting/gis-runtime-artifact/v2/webkit_writers341.py --lab-recovery-data`.

## Controlli e riproduzione

- [Prova dei profili](../../../hosting/gis-runtime-artifact/v2/recovery_network344.cjs), [esperimento in memoria](../../../hosting/gis-runtime-artifact/v2/recovery_consent_lab.cjs). 16 regioni di consenso trasferite con verifica del contesto e due regioni di identificazione riservate al laboratorio. Controllo inverso esatto della 337. Impronta sperimentale 8095d00abb73624610028bf5206b4862b73f17434d3770c5e81582b9dd4407ce, 11558881 byte.
- Riscontro indipendente su Windows con il modello del pacchetto. Byte originali accettati per ciascuna delle due identità, esperimento rifiutato come 337 e come 344. Il laboratorio non prepara una distribuzione.
- Primo ciclo Windows incompleto prima del recupero per scadenza dell’attesa durante la preparazione del GPS. Il controllo finale reimposta le dimensioni desktop dopo ogni riavvio e distingue i passi del registratore. Tentativo iniziale conservato, profilo rimosso. Il nuovo ciclo è completo.
- Solo a input cambiati, dalla radice del checkout sincronizzato su un profilo ordinario, usare `node docs/hosting/gis-runtime-artifact/v2/browser_qa341.cjs --lab-recovery-data MODO`, con `new-337`, `new-344`, `offline`, `online` o `strict`. L’URL HTTPS virtuale non misura la rete privata o i certificati. La prima serie è riproducibile dalla revisione indicata in [CONTROL](CONTROL.md).

## Limite di esercizio

**PASS_SCOPED soltanto per la prova in memoria. Ritorno operativo HOLD.** Il backup originale e l’esperimento hanno impronte diverse. L’automazione attuale deve ripristinare il backup esatto, perciò l’esperimento non è un sostituto ammesso. Occorre una decisione esplicita sul recupero prima di vincolare un file diverso, preservando l’originale. Nessun cambio della candidata o del sito. Restano la revisione, i dispositivi fisici, la gestione di vecchie schede e il canale amministrativo GIS qualificato per ogni fase operativa. R2 STOP.
