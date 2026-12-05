# GPS-TRACK-RECORDING-A — feedback operatore sul pannello REC

Data 06/12/2026. Base runtime Build332, deploy b9681327f60843bd79afdfd99eaca32287b6cbc9, SHA256 150753ccfa2f4cf19268a5ffc5208feedca52825b713e0c9f568b2f046b64938; status VPS verificato nel pass. ABQA LIVE precedente INCOMPLETE (timeout readiness); nessuna chiusura del blocco. Feedback operatore reale, non PASS QA.

## Delta richiesto
- Configura: pulsante con icona ingranaggio leggibile, apertura/chiusura effettivamente visibile; verificare finding operatore (pallino, click senza risultato). Impostazioni scrollabili e usabili su mobile.
- Due pulsanti -/+ per scala proporzionale di pannello, caratteri e controlli, con limiti viewport, mantenimento leggibilità/touch e drag/resize; usare layout canonico. Proposta step 10%, senza alterare scala cartografica.
- Un solo pulsante minimizza verso REC; rimuovere X ridondante. Minimizzare non interrompe acquisizione esplicitamente avviata in pagina visibile; Pausa/Stop conservano semantica. Non modificare disarmo su hidden/pagehide, permessi o protezioni.
- REC in barra lampeggia con punto rosso durante registrazione realmente attiva; stato pausa distinto; nessun lampeggio inattivo; alternativa statica prefers-reduced-motion. Indicatore qualità posizione distinto dal lampeggio.
- Esporta apre scelta formato (GPX, JSON TMAR, CSV, GeoJSON già disponibili); rimuovere select formato dal pannello principale. Annullare senza download; conservare conferma di copertura/lossiness e percorso export esistente.
- Orientamento accessibile direttamente nel pannello, fuori da Configura: Nord in alto / Direzione in alto. Proposta: in Direzione usare bussola qualificata con autorizzazione esplicita se disponibile, altrimenti course GPS valido in movimento, altrimenti Nord in alto con stato esplicito. Conservare vincoli forced-offline, sola consultazione, sicurezza WMM e azione esplicita sensori. Verificare adattamento ai browser mobili.
- Indicatore posizione colorato con valore accuracy in metri (verde <=5, giallo >5-15, arancione >15-50, rosso >50; soglie UX proposte, non classe GNSS). Distinguere ricerca, assenza posizione valida/obsoleta, permesso negato, inattivo; simbolo barrato quando indisponibile, non dichiarare assenza segnale radio. API web non espone numero satelliti, tipo fix GNSS o fonte garantita: nessun valore inventato. Fonte W3C CRD Geolocation 18/11/2026 https://www.w3.org/TR/2026/CRD-geolocation-20261118/.
- Acceptance: desktop e viewport mobile 320/390/768, touch, pannello config visibile e raggiungibile; ridimensionamento proporzionale, formati solo su export, orientamento e fallback, REC lampeggiante durante watcher attivo, stati accuracy/fix simulati, stop/pausa/hidden/pagehide e reload senza autostart. Nessun cambiamento al journal, schema dati, rete, waypoint o cap. Review lifecycle/sensori e ABQA secondo metodo.

## Stato
Richiesta registrata, implementazione e test ancora da eseguire. Desktop Commander Mac session terminated al tentativo di ripresa; nessuna mutazione runtime. Il precedente backlog MAP-ZOOM-TILE-CONTINUITY-A resta aperto, separato.
