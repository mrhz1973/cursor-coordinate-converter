# Verifica interna della prova iOS locale

14 dicembre 2026, Amman · REVIEW_GPT_SOSTITUTIVA_PASS_SCOPED · EXTERNAL_REVIEW_POST_HOC_PENDING · [Esiti](REPORT.md)

1. Il [preparatore](../../../hosting/gis-runtime-artifact/v2/ios_offline345.py) verifica la 345 contro il blob e i byte di main. Il [contenitore](../../../hosting/gis-runtime-artifact/v2/ios_offline345.swift) verifica dimensione e SHA-256 prima di caricare i dati. Avvio interrotto in caso di identità errata. La regola WebKit per bloccare richieste HTTP e HTTPS viene predisposta prima del caricamento in memoria. È ammessa solo la navigazione principale iniziale verso l’origine di prova. Nessuna interfaccia per scegliere un indirizzo, inviare risultati o inserire dati personali.
2. Il contenitore usa un archivio WebKit proprio, così si può verificare la persistenza dopo chiusura. La prova genera waypoint, posizioni e immagini fittizi. I risultati di fase rimangono nella cartella locale della prova. Il controllo successivo usa l’esito della fase precedente, accetta solo la sequenza prevista e si ferma se il risultato manca o è incoerente. Il pilota legge gli esiti esclusivamente dal contenitore del nuovo simulatore.
3. Il primo confronto tra lo script generato su Windows e quello inserito nel contenitore ha evidenziato una differenza. Il lettore di comandi preesistente rimuove l’ultimo ritorno a capo. Verificato per ciascuna sequenza che si tratta esattamente di un byte LF e che il resto coincide. Controllata la sintassi JavaScript. [Impronte prima e dopo](inputs.json). La pagina GIS non passa attraverso questa trasformazione.
4. Xcode 27.2 ha verificato il sorgente con gli SDK per dispositivo e simulatore e gli avvisi trattati come errori. Solo il simulatore riceve un eseguibile. Il pilota crea un ambiente nuovo per ogni scenario, confronta nome e identificativo con gli ambienti preesistenti prima della rimozione e si arresta in caso di ambiguità. Non seleziona un telefono o un simulatore personale.
5. I risultati riguardano il recupero in una vista WebKit controllata. Il filtro di rete del contenitore non dimostra da solo l’assenza di richieste implicite del prodotto. Per il consenso restano valide le [prove dedicate](../2026-12-14-gis-compact-recovery-345/REPORT.md). La prova a schermo bloccato e quella sui sensori fisici restano aperte. Il contenitore non abilita il tracciamento in background.

## Riproduzione mirata

Da un Mac con runtime di simulazione già disponibile e checkout pulito, nella cartella `docs/hosting/gis-runtime-artifact/v2`, con lo stesso HTML identificato nelle ricevute e senza privilegi amministrativi.

```text
python3 -E -s -S -B ios_offline345.py field
python3 -E -s -S -B ios_offline345.py recovery
```

Le due prove hanno usato i nuovi sorgenti in una cartella privata con le dipendenze già verificate del checkout. Nessun cambiamento al runtime o all’autorità di pubblicazione è necessario per riprodurre il controllo.
