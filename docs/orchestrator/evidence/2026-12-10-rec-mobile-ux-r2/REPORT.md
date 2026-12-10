# GPS-REC-HUD-A — correzione UX mobile R2

10/12/2026. HEAD pre-pass daf963395fc10bbbaa04e3820a992f1cfc22b327; Build337 LIVE invariata, SHA256 40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960. Feedback operatore su screenshot reali del cellulare: Autocentro spezzato, funzione Auto poco chiara, duplicati nei dettagli REC e selettore Campionamento tagliato. Approvazione del delta UX, non attestazione QA operatore PASS. Le schermate con cartografia e coordinate operative non sono pubblicate.

## Delta e identita

Candidato sperimentale isolato: 6d9a1c8df1999569b8e2d642d5518bf457f8595925b97682a90ad2908299093b, 11560773 byte. Build marker 337 conservato per test, non nuova release. DELTA.json: 12 sostituzioni esatte, ricostruzione inversa byte-identica alla base. Riproduzione: node apply-delta.cjs BASE OUTPUT; richiede base SHA esatto e output nuovo, nessuna modifica del file in-place. Monolite candidato non duplicato nel repository.

- HUD mobile quattro controlli con larghezza proporzionale; testo non spezzabile adattato alla larghezza disponibile; touch target 44px mantenuti.
- Un solo toggle orientamento N/direzione, con stato canonico del controller nav, feedback prima di Avvia, nessuna acquisizione GPS implicita. Etichetta usa le risorse linguistiche esistenti; nessun nuovo dizionario EN/FR.
- Nella sola classe body.gis-mode.gps-rec-hud: esclusi da visualizzazione gear interno, stato, qualita fix, Avvia/Pausa/Stop, Autocentro/Ricentra e relativo hint duplicati. Restano i controlli canonici DOM e gli handler; la bussola conserva il controllo di permesso/riprova se non disponibile, mentre il duplicato del sensore disponibile e nascosto.
- X mobile nel posto del pulsante Torna mappa; accessibilita con etichetta esistente. X e gear chiudono dettagli senza disarmare il watcher; scroll reset. Gear apre impostazioni anche con traccia terminata; azioni Salva/Esporta/Cancella restano accessibili.
- Campionamento su riga dedicata a larghezza intera, font select 16px. Layout desktop e altre impostazioni preservati; nessun cambio dei parametri di campionamento, storage, journal, geometria, tile, OPSEC, rete, sensori o orientamento sottostante.

## QA candidata

Windows Edge headless 158, profili temporanei, HTTP locale confinato, CSP connect-src none, host resolution limitata a loopback e GPS/compass sintetici. Nessun contatto provider, dati personali o GPS reale. HUD test base adattati esclusivamente nei due casi del comando orientamento unificato; aggiunti 8 controlli su 4 viewport. Originale finish-tests.js byte-identico alla fonte Git docs/orchestrator/evidence/2026-12-07-rec-hud-337/finish-tests.js, hash in INPUTS.json. Precedente preparazione R1 STOP per anchor whitespace e runner incompleto, nessuna modifica runtime LIVE; R2 riproduzione esatta verificata.

- HUD: 26/26 PASS, inclusi palette desktop e modali non-GIS, nessun GPS implicito, timer/metriche, orientamento, preferenze/Undo, salvataggio e geometria touch; 320x640, 390x844, 768x1024, 844x390. Otto controlli aggiuntivi: 4 layout quattro pulsanti su una riga + 4 layout dettagli/X/gear/scroll e sampling. [Risultati](HUD-RESULTS.json).
- Finalizzazione: 8/8 PASS, inclusi draft vuoto, export, reload, salvataggio e viewport. [Risultati](HUD-FINISH-RESULTS.json).
- Totale 34/34 scoped PASS; zero eccezioni, errori console/intercettazione e tentativi secondari osservati dai runner. Non QA LIVE, non prova Safari/iPhone reale o sensori fisici.

## Gate

QA operatore Build337 non chiusa: finding UX da integrare e collaudare nel candidato release. Nessun deploy, nessun cambio gateway o privilegi. Restano priorita cartografie HTTPS (pacchetto amministrativo in staging, attivazione HOLD), zoom-out R2 e cache privata R2 nei rispettivi perimetri. NEXT: comporre il bundle secondo il gate corrente senza introdurre modifiche non correlate, review del delta integrato, QA candidata e solo dopo deploy/ABQA LIVE e QA operatore. Non ripetere prove identiche gia consumate.
