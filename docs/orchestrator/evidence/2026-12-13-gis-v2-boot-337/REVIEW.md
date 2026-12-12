# Review · Diagnosi di avvio della 337

13 dicembre 2026, Amman · Review GPT sostitutiva limitata alla diagnosi e al laboratorio · PASS scoped. Review esterna post-hoc pendente. [Rapporto](REPORT.md)

## Verifiche

- Perimetro. Sole letture di stato e traffico per il percorso GIS, sorgenti Git, due strumenti locali e documentazione. Nessuna integrazione del laboratorio nel servizio. Nessun caricamento dell’app nel profilo personale. Nessuna modifica al monolite, alla regola di rilascio o ai 32 riferimenti richiesti.
- Isolamento. Edge avviato con una directory temporanea per esecuzione e contesto dedicato per caso. Risposte di prova per impostazione predefinita. Solo con l’opzione espressa è ammessa una singola navigazione GET sul nome privato esatto. Richieste secondarie respinte. TLS verificato. Nessuna posizione richiesta, nessun accesso al profilo dell’operatore, profili di prova eliminati.
- Attribuzione. Distinti documento intero verificato per hash, quattro blocchi verificati dentro Edge e prefissi sintetici. Risultati acquisiti da entrambi i lati in una sola coppia lenta e veloce. Calcolo indipendente sulle misure di coda al primo FIN. Le due differenze coincidono a 3.246.863 byte. Mancano il corpo della scheda personale e una registrazione diretta dell’eccezione nel processo. Nessuna diagnosi certa di rete o del dispositivo.
- Laboratorio. Nessuna porta esposta. Con la coppia locale si separano scadenza assoluta della singola scrittura, trasferimento che progredisce, arresto, limite cumulativo e ripristino. Identità integrale dei due casi positivi. Sette rifiuti nel predicato simulato. Il limite cumulativo è accelerato nel test. La selezione di percorso è provata separatamente. Nessuna asserzione di parità con la configurazione reale né di correzione sul VPS.
- Limiti. Un mittente che continua a progredire può occupare più a lungo una connessione. Prima dell’uso effettivo occorrono verifica dei limiti di concorrenza, isolamento di metodi e percorsi, casi di interruzione, convalida degli header, comportamento a client disconnesso, ripristino e prova HTTPS. Evitare tentativi automatici ripetuti nel browser e qualunque ricarica durante lavoro non salvato.
- Operatività. L’operatore ha confermato mappa e comandi dopo un singolo aggiornamento della stessa scheda. Resta aperto il difetto intermittente. Nessuna chiusura funzionale o autorizzazione alla pubblicazione.

## Impronte dei due strumenti verificati

| File | SHA-256 |
| --- | --- |
| [diagnose337.cjs](../../../hosting/gis-runtime-artifact/v2/diagnose337.cjs) | `86a60c18f223c254fcafd409c4243ba6e9d712f0cf2cd3186323cb224bc670ae` |
| [delivery337.py](../../../hosting/gis-runtime-artifact/v2/delivery337.py) | `9062b36f5ce92352cc0e44af2cb8b7d5a32bef265dced7729251125cbdee0303` |

Rieseguire dalla radice del repository con gli oggetti Git già disponibili e Edge installato. Solo laboratorio locale per impostazione predefinita.

```sh
node docs/hosting/gis-runtime-artifact/v2/diagnose337.cjs
python3 -ESB docs/hosting/gis-runtime-artifact/v2/delivery337.py
```
