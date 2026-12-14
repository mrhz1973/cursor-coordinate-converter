# Revisione 345 e 337E

14 dicembre 2026, Amman · DELICATO · REVIEW_GPT_SOSTITUTIVA_PASS_SCOPED · EXTERNAL_REVIEW_POST_HOC_PENDING · [Esiti](REPORT.md)

1. Verificati i due rami indipendenti, la corrispondenza dei byte Git e RAW, le impronte del programma, la sintassi di entrambi i blocchi di script e l’inversione dei delta. Nessun workflow nei genitori e nei nuovi alberi. Il ramo della 345 cambia solo il programma rispetto al main di ingresso. Il ramo di emergenza cambia solo il programma rispetto alla 337. La copia destinata esclusivamente al ripristino è riconoscibile dall’identificativo completo anche se condivide il contatore della famiglia 337.
2. [Il caso di prova della 345](../../../hosting/gis-runtime-artifact/v2/ios_recovery345.cjs) usa le funzioni di misura, senza installare il codice di laboratorio che spostava i pulsanti. Verificato il rifiuto della presenza delle operazioni di spostamento nel codice iniettato. Le due prove sul telefono includono interruzione e secondo tentativo, verifica dei dati dopo riapertura e controllo della pausa. Il banco di prova usa tocchi simulati dopo aver controllato il bersaglio. [Controllo di rotazione e ridimensionamento](../../../hosting/gis-runtime-artifact/v2/compact345.cjs) con ingresso del mouse sintetico di Edge. I controlli sul cambio di dimensioni non attestano rotazione fisica o accessibilità completa.
3. La 345 sposta i pulsanti già associati ai comandi originali. Nessuna nuova lettura GPS, modifica delle conferme, riscrittura degli archivi o richiesta di rete introdotta dal delta. La 337E parte offline, con scelta esplicita dell’utente per l’accesso alla rete. La prova su Edge usa il [file Git esatto](../../../hosting/gis-runtime-artifact/v2/emergency337.cjs) e verifica separatamente la conservazione dell’originale. Un consenso memorizzato non riaccende la rete. La rimozione del punto di riapertura è legata al salvataggio riuscito sulla copia precedente.
4. Il problema della 344 è riprodotto e la correzione è verificata localmente. Rimangono la revisione esterna e la verifica su dispositivi fisici. La pubblicazione richiede appartenenza a main della sola 345, pin dei controlli, migrazione qualificata, firma indipendente, autorizzazione, verifica del backup e del recupero sul VPS. Il passaggio amministrativo e il rilascio non sono autorizzati.

## Riproduzione selettiva

Da radice del repository, per il solo oggetto cambiato. I simulatori richiedono il Mac con runtime e strumenti già presenti. I casi di consenso accettano lo SHA completo della [sorgente verificata](provenance.json). Per il caso `--emergency-345` i profili previsti sono `new-337`, `new-345`, `offline`, `online` e `strict`.

```text
node docs/hosting/gis-runtime-artifact/v2/browser_qa341.cjs --compact-345
node docs/hosting/gis-runtime-artifact/v2/browser_qa341.cjs --field-345
node docs/hosting/gis-runtime-artifact/v2/browser_qa341.cjs --gps-start-345
node docs/hosting/gis-runtime-artifact/v2/browser_qa341.cjs --restore-345
node docs/hosting/gis-runtime-artifact/v2/browser_qa341.cjs --emergency-345 online
node docs/hosting/gis-runtime-artifact/v2/browser_consent.cjs 1ed89672d82b1e6c1fa552da537775c89cc4349f
node docs/hosting/gis-runtime-artifact/v2/browser_consent.cjs 3a2e866072057d498ca21e8138790c40ab681f44
python3 -E -s -S -B docs/hosting/gis-runtime-artifact/v2/ios_field344.py phone --recovery-345
python3 -E -s -S -B docs/hosting/gis-runtime-artifact/v2/ios_field344.py tablet --field-345
python3 -E -s -S -B docs/hosting/gis-runtime-artifact/v2/webkit_writers341.py --emergency-345
```

Le prove della 337 originale conservano il codice 2 per il problema di rete. L’aggiunta del dettaglio degli errori e dell’attesa della pagina nel controllo per Mac è successiva al passaggio su Windows. I pacchetti di prova hanno impronte distinte. Le prove di un caso superato non sono ripetute in assenza di modifiche all’oggetto.
