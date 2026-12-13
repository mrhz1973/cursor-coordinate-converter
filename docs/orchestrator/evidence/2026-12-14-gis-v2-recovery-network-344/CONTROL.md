# Rete al ripristino · confronto con file invariati

14 dicembre 2026, Amman · GIS-GPS-ROLLBACK-A · DELICATO · ingresso [7cc9b04](https://github.com/mrhz1973/cursor-coordinate-converter/commit/7cc9b0495a07957b98368bebc8ea515ec81b6d4d) · [Provenienza](inputs.json)

## TASK DELTA

La 344 conserva la preferenza dell’utente ma parte offline. La 337 la applica all’avvio. Dopo il [rilievo](../2026-12-14-gis-gps-rollback-344/REPORT.md), misurare il comportamento della 337 originale in cinque profili separati al ripristino, incluso un primo accesso e il cambio di modalità. L’[esperimento con 341](../2026-12-12-gis-v2-single/FALLBACK.md) resta storico. A parte, valutare in memoria la sola gestione del consenso già qualificata in GIS. Nessuna nuova build, modifica ai file pubblicabili o installazione.

## Riscontro con i file originali

[Windows](control-win.json) e [Mac](control-mac.json) concordano. URL HTTPS virtuale, risposte locali, dispositivi e sensori simulati, profili Edge rimossi. Sei file per pacchetto. Solo il documento della 337 riceve in prova il filtro offline. Il browser risulta connesso. Nessuna richiesta a fornitori ha raggiunto il secondo filtro. Nessuna misurazione DNS di sistema o verifica del VPS.

| Profilo al ritorno | Stato mostrato dalla 337 | Tentativi fermati dal browser all’avvio per sistema |
| --- | --- | --- |
| Nuovo, prima apertura sulla 337 | Online | 1 font, 4 quote, 48 tessere |
| Primo salvataggio fatto nella 344 | Offline | 1 font |
| Preferenza offline già salvata | Offline | 1 font |
| Preferenza per la rete già salvata | Online | 1 font, 4 quote, 16 tessere |
| Preferenza per la rete e protezione rigorosa | Online | 1 font |

La 337 importa il carattere anche in modalità offline. Il solo caso senza discordanza registrata riguarda la preferenza offline già salvata, limitatamente al riavvio. Nel nuovo profilo della 344, un clic sul comando di rete della 337 ha mostrato Online mentre il filtro ha ancora fermato 4 richieste di quote e 8 di cartografia. Il secondo clic ha ripristinato lo stato offline. Restano uguali preferenze, due waypoint, linea, poligono e i due PNG nei profili con dati. **Esito complessivo FINDING.** La sola intestazione non consente un ripristino ordinario affidabile.

## Esperimento di consenso separato

[Windows](consent-lab-win.json) e [Mac](consent-lab-mac.json) · 11 casi su sette documenti per sistema. Il [codice di prova](../../../hosting/gis-runtime-artifact/v2/recovery_consent_lab.cjs) preleva 16 modifiche del consenso tra le sorgenti della 339 e della 341, controlla il contesto di ciascuna e le applica solo in memoria a una copia del file della 337. Le due dichiarazioni d’identità sono sostituite da marcatori LAB non pubblicabili. Inversione esatta verso il file storico. Nessun file HTML derivato nel repository. Sorgente distribuibile assente. L’esperimento non sostituisce una versione di ripristino approvata.

Caricamento offline, preferenze pregresse conservate, conferma esplicita, annullamento, protezione rigorosa, revoca e nuova apertura. Richieste volontarie intercettate solo nel laboratorio. Zero trasferimenti a fornitori reali. Il primo lancio su Mac si è fermato prima del browser per un modulo assente nella copia temporanea. Aggiunto il modulo invariato dallo stesso commit e completata la prova. Nessun esito di produzione.

## Riproduzione dei soli casi con input cambiato

Dalla radice sincronizzata, con Edge e Node già disponibili, usare `node docs/hosting/gis-runtime-artifact/v2/browser_qa341.cjs --recovery-net-344 MODO` con uno tra `new-337`, `new-344`, `offline`, `online` e `strict`. Uscita 2 per discordanza, 1 per prova incompleta. L’esperimento separato è `node docs/hosting/gis-runtime-artifact/v2/browser_consent.cjs --lab-recovery-consent`. Gli esiti delle due prove vanno conservati distinti.
