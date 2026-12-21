# TMAR GIS Tool · Regole per Codex

Dal 15 dicembre 2026 il proprietario autorizza il coordinatore di GIS a
delegare attività indipendenti ai subagenti interni di Codex e a scegliere
per ciascuna modello e livello di ragionamento. La regola vale nelle
sessioni successive di questo repository. La scelta del modello della chat
principale resta all’utente. Per il lavoro ordinario è consigliato
**GPT-6.2 Sol con ragionamento Medio**.

## Priorità di sviluppo · 18 dicembre 2026

Il proprietario ha sospeso lo sviluppo di OPSEC. Nelle prossime versioni
non esporre o attivare OPSEC rigoroso e non rendere il suo collaudo una
condizione per il lavoro ordinario. Conservare il codice e le prove
esistenti in Git per l'eventuale ripresa su richiesta esplicita del
proprietario. La scelta si applica alle prossime versioni, senza
ricostruire gli artefatti web già vincolati. La modalità Solo mappe
salvate resta una funzione cartografica indipendente.

## Rilascio ordinario GIS web · 21 dicembre 2026

Il titolare ha autorizzato e attivato il [canale di revisione per Mac e Windows](docs/hosting/gis-runtime-artifact/review-channel/README.md).
Usare il profilo GIS ordinario da una postazione abilitata. Il flusso ricorrente
non richiede una password amministrativa. Non riaprire le vecchie finestre di
registrazione né ripetere l'installazione. Il coordinatore raccoglie le prove e
la revisione indipendente della pagina definitiva, verifica il client fidato,
controlla il verbale e lo registra una volta. Per il client iniziale l'impronta
SHA-256 verificata è `85d7d5ecd8a6075674a10881ce460ade6eb2dc7328043888389c5efc75e4a6ae`.
Conservare firma del servizio, copia, ripristino e riscontro della pagina servita.
Se l'esito è incerto rileggere il registro sul VPS prima di procedere.
L’accesso Tailscale di chi usa la mappa non attribuisce poteri di rilascio.
Gli aggiornamenti dell’iPhone rimangono separati.

## Inizio del lavoro

Il coordinatore segue [AI BOOT](README.md#ai-boot-agenti--fermarsi-qui-per-lo-stato-operativo)
e lo [stato operativo](docs/FRONTIER.md). Verifica il repository canonico,
il ramo, la revisione remota e le modifiche locali. Conserva il lavoro
preesistente. Prima di distribuire le attività registra la revisione di
partenza e verifica se sono già in corso compilazioni pertinenti.
Comunica a ogni subagente gli obiettivi, la revisione, i file di sua
competenza, le verifiche richieste e i vincoli applicabili. Passa solo i
dati necessari.

## Scelta dei modelli

| Attività delegata | Modello preferito | Ragionamento |
| --- | --- | --- |
| Test ripetitivi, lettura dei log e controllo dei risultati | GPT-6.2 Sol | Basso |
| Sviluppo Swift, cartografia e test con nuovi casi limite | GPT-6.2 Sol | Medio, alto se necessario |
| Analisi di schermate e usabilità dei comandi | GPT-6.1 Terra | Medio |
| Crash complessi, persistenza, migrazioni, continuità GPS e integrità delle tracce | GPT-6.3 Astra | Alto |
| Architettura e revisione finale di modifiche complesse | GPT-6.3 Astra | Extra alto, Max solo in casi eccezionali |

Scegli in base al compito e alle opzioni offerte dalla sessione. Se una
preferenza è indisponibile, usa un equivalente o prosegui direttamente.
Mantieni il modello già selezionato dall’utente nella chat principale.

## Divisione e verifica del lavoro

- Per interventi piccoli basta il coordinatore. Per lavori separabili
  usa da uno a tre subagenti, entro le capacità della sessione.
  Non avviare analisi duplicate. Una richiesta di pausa sospende le deleghe.
- Un solo autore per file alla volta. In caso di sovrapposizione, procedi
  in sequenza. I subagenti riportano le modifiche, i controlli svolti,
  i limiti e i rischi residui. Non delegano a loro volta.
- Per interventi delicati richiedi una revisione indipendente in sola
  lettura. Distingui questa verifica interna dalla revisione esterna
  prevista dal metodo e dalla conferma dell’operatore sul dispositivo.
- Solo il coordinatore integra le modifiche, verifica il diff e gestisce
  versionamento, commit, push, evidenze, FRONTIER e autosync F3. Restano
  validi Dev Method, TASK DELTA, AUTO-VIA e i gate applicabili.
- Solo il coordinatore gestisce Xcode, firma, backup, installazioni,
  dispositivi reali e VPS, nei limiti delle autorizzazioni già ricevute.
  La delega non autorizza rilasci o interventi amministrativi.
  Non usare IDE o agenti di sviluppo esterni come esecutori.
- Esegui una sola compilazione o prova pesante alla volta sul Mac.
  Se la lettura va in timeout, verifica il processo prima di riprovare.
  Usa dati sintetici e solo il dispositivo di riferimento indicato in
  FRONTIER. Non avviare il GPS reale per un test automatico. Non pubblicare
  tracce, credenziali, profili di firma o identificativi personali.
- Test e QA si eseguono localmente. Niente GitHub Actions senza esplicita
  autorizzazione separata. Prima di ogni push verifica che la destinazione
  e i commit in arrivo non avviino workflow automatici. Distingui prove
  nuove, evidenze riusate e verifiche ancora aperte.
