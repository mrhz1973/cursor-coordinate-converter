# GIS V2 · R2 conclusa con ripristino

20 dicembre 2026, Amman · [Prenotazione unica](../../inbox/2026-12-20_gis-r2-prenotazione.md) · [Decisione del titolare](../../../hosting/gis-runtime-artifact/production-candidate/PHASE2-TRANSITION.md#mandato-9)

## Esito sul VPS

La prenotazione `ccc677020572c86fef6bdcea8013d61562d1d591` è consumata e resta registrata. Un errore di percorso della shell locale ha preceduto l'avvio. L'assenza del marcatore e del processo SSH è stata verificata prima di riaprire la stessa finestra. Una sola connessione amministrativa con autenticazione personale, script R2 di 11.722 byte e confronto del digest sul Mac e sul VPS.

La procedura è arrivata al controllo successivo allo spostamento della regola. Il riscontro è stato `complete withdrawal of the legacy sudo grant not verified`. Il programma ha segnalato `FAILURE_ROLLBACK_VERIFIED` e terminato con stato 1. Il codice ricevuto dal Mac riguarda l'intera procedura. R2 non registra il codice e il testo originali del controllo interno. La revoca è stata annullata.

Verifica successiva con l'account ordinario, in sola lettura.

- La delega GIS risulta di nuovo presente. La verifica del solo permesso di eseguire il vecchio comando ha restituito il percorso atteso. Il comando di pubblicazione è rimasto inattivo.
- Directory di backup rilevata, proprietario root e modalità 0700. La procedura ha verificato il backup prima di spostare la regola. L'account ordinario vede i metadati della directory. Conservare il backup. R2 richiede la destinazione assente e resta chiusa.
- Servizio GIS e proxy attivi. Helper, drop-in e HTML originali verificati. HTTPS /gis ha restituito 200 con 11.557.899 byte e SHA-256 `40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960`.
- La fase 2 resta da qualificare. La 337 è in servizio. Correzione del gateway dei cinque file, pubblicazione 345 e 346 e verifica della chiave CARTO sul profilo desktop ancora aperte. iPhone 0.19 in attesa della prova sul campo.

## Diagnosi in laboratorio

Il [controllo R2](../../../hosting/gis-runtime-artifact/production-candidate/legacy-transition/retire-legacy-grant.py#L56-L65) richiede lo stato 1 e uno specifico testo di diniego. Sul VPS è presente sudo 1.9.15p5, Ubuntu 24.04. Nel sorgente upstream il ramo privo di concessioni può scrivere il diniego e completare la consultazione con successo. Il programma può così restituire lo stato 0. [Elenco dei permessi](https://github.com/sudo-project/sudo/blob/SUDO_1_9_15p5/plugins/sudoers/display.c#L499-L514) · [Esito della consultazione](https://github.com/sudo-project/sudo/blob/SUDO_1_9_15p5/src/sudo.c#L1228-L1251)

Sul Mac la risposta sintetica di diniego con stato 0 ha riprodotto lo stesso STOP della R2. Con stato 1 il controllo è passato. Con stato 2 è stato respinto. La causa esatta sul VPS rimane da confermare perché la risposta interna originale è assente.

## Proposta per la prossima verifica

Prova isolata sul Mac, con risposte simulate, senza modifiche allo script R2. La proposta verifica il diniego esatto per utente e host, l'assenza di errori e il rifiuto della verifica del [singolo comando](https://github.com/sudo-project/sudo/blob/SUDO_1_9_15p5/plugins/sudoers/display.c#L577-L626) in modalità elenco. Un codice di uscita da solo è insufficiente.

Tre casi attesi superati e 17 casi anomali respinti, inclusi utente o host diversi, errori, privilegi aggiuntivi, dati incompleti e autorizzazioni contraddittorie. Transazioni simulate su file temporanei superate per ritiro, ripristino dopo esito dubbio e rifiuto di un backup preesistente. La copia precedente è stata preservata. La prova copre il modello locale e le risposte sintetiche.

Una futura revisione richiede una decisione distinta, un backup separato e diagnostica limitata agli esiti dei controlli, con ripristino in caso di dubbio. La decisione del 20 dicembre per R2 è esaurita. Ogni ripresa di questo tentativo è limitata alla verifica in lettura.
