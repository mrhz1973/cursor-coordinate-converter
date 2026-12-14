# Revisione del recupero su schermo compatto

14 dicembre 2026, Amman · DELICATO · REVIEW_GPT_SOSTITUTIVA_PASS_SCOPED per la sola strumentazione · EXTERNAL_REVIEW_POST_HOC_PENDING · [Esito 344 in HOLD](REPORT.md)

## Oggetto e condizioni

- [Identità dei file](provenance.json) su main `93581415a5bfcd1bfea84803875ce653a9c64161`. [Confronto dei frammenti](comparison.json) tra il deploy storico della 337 e la 344 esatto per le righe elencate, conteggio su LF. Le righe di commento, gli spazi e gli a capo interni fanno parte dell’impronta. Un elenco vuoto indica l’assenza del selettore specificato.
- [Esecuzione](../../../hosting/gis-runtime-artifact/v2/ios_field344.py) sul Mac in simulatori temporanei distinti. L’opzione di interruzione carica il [caso negativo](../../../hosting/gis-runtime-artifact/v2/ios_pause344.cjs) sopra il [caso di base](../../../hosting/gis-runtime-artifact/v2/ios_field344.cjs). L’opzione di laboratorio richiede il profilo telefono e aggiunge soltanto l’[esperimento a schermo](../../../hosting/gis-runtime-artifact/v2/ios_hud_lab344.cjs). Il file servito è l’HTML della 344 con le risorse verificate. Nel laboratorio cambia la disposizione a schermo mediante codice del contenitore, mai distribuito come pagina GIS.
- Il profilo iniziale è vuoto. Il sensore è sostituito da quello di prova. La prima interruzione richiede bozza attesa, due campioni confermati, pagina passata in secondo piano e osservazione già terminata. L’annullamento interessa una sola scrittura di stato nel registro della bozza sintetica. Si verifica anche il corrispondente evento di annullamento. La seconda interruzione esiste solo nel laboratorio e riguarda la pausa manuale.
- Il banco controlla geometria e visibilità e verifica il bersaglio al centro del pulsante dopo eventuale scorrimento. Il comando viene azionato via JavaScript solo se colpibile e abilitato. La conferma è simulata in due passaggi. Nessuna pressione fisica o interazione con dati reali. Il riconoscimento del problema su iPhone si basa su due aree prive di qualsiasi rettangolo, anche dopo apertura delle opzioni. I dati della traccia sono verificati per identità, stato e tempi ordinati dei campioni, senza attestazione di tutti i campi.
- L’interruzione lascia intenzionalmente una prima lettura ancora attiva. Se dopo il recupero o al secondo riavvio la bozza non è in pausa, o manca un bersaglio raggiungibile, il controllo restituisce FINDING con codice 2. Se una condizione della prova viene meno, la prova rimane incompleta. Il risultato del laboratorio è distinto in ricevuta e richiede anche il secondo tentativo di salvataggio. È escluso dal rilascio.

## Riproduzione mirata

Su Mac Apple Silicon con Xcode e runtime iOS Simulator 27.2 già disponibili, utente ordinario, checkout che contiene l’oggetto 344 e Node. Dalla radice del repository, usare il solo caso pertinente quando cambia l’oggetto.

```text
python3 -E -s -S -B docs/hosting/gis-runtime-artifact/v2/ios_field344.py phone --interrupt-pause
python3 -E -s -S -B docs/hosting/gis-runtime-artifact/v2/ios_field344.py tablet --interrupt-pause
python3 -E -s -S -B docs/hosting/gis-runtime-artifact/v2/ios_field344.py phone --lab-hud
```

Nel primo ciclo è stato usato il driver Python prima dell’aggiunta del selettore di laboratorio. Le due impronte sono conservate. Lo script di interruzione eseguito nel browser rimane identico. Verificate generazione e sintassi degli script con Node. L’avvio del driver iOS su Windows è escluso per la dipendenza Unix `fcntl`. I quattro ingressi errati sono stati verificati sul Mac e rifiutati prima di creare simulatori. Verificata la rimozione dei tre simulatori e dei pacchetti temporanei.

## Prima di una candidata corretta

Oltre alle prove ordinarie, verificare i due comandi sui byte della futura candidata senza aiuto del laboratorio, compatibilità con pannello esteso, orientamento, ingrandimento, conferma e annullamento, dispositivi fisici, persistenza e assenza di avvii impliciti. Rimane aperta la causa del timeout occasionale. Il caso forzato dimostra l’effetto di un errore di scrittura e l’utilità di mostrare i comandi, senza stimare la probabilità dell’errore nell’uso reale.
