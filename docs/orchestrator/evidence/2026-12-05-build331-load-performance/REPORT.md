# Build331 — audit parziale prestazioni caricamento HTTPS

Data: 05/12/2026. Richiesta operatore: caricamento molto lento del GIS sul browser Windows. Audit read-only del runtime e della rete; nessuna nuova release, modifica gateway o richiesta cartografica esterna.

## Stato verificato

HEAD origin/main via git ls-remote: e66e0b67c0ee455cabbde34208b77f6f852a8c7f. Runtime VPS Build331 CLOSED, checkout 0ca945090eb3d8b546584473910e3ae44c6c91ac, SHA256 f9e7d3c150769f91cbaf98ad78de8d101d85e63bcb2a32a3fda0a3f404a0e84d; servizio active; dimensione runtime nota dalle evidenze di rilascio 11375447 byte. FRONTIER invariata; gate corrente audit HTTPS cartografie, GPS separato.

## Misure da Windows

DELLRUGMARTY, Desktop Commander Win. GET curl con --compressed, HTTPS canonico /gis?v=f9e7d3c1, senza proxy HTTP locale:
- HTTP 200, curl exit 0.
- DNS 0.010139 s; connessione 3.102109 s; TLS cumulativo 3.205077 s; TTFB cumulativo 3.295976 s; tempo totale 8.234476 s.
- 2766471 byte trasferiti, velocità media 335962 byte/s (2.69 Mbit/s). Il valore non misura direttamente il tempo di inizializzazione JS. Il body non è stato conservato né verificato per hash in questa misura.
- La quantità trasferita è circa il 24.3% dei byte nominali del runtime: compatibile con compressione attiva; Content-Encoding e integrità del body decompresso non attestati in questo pass.
- HEAD separata: HTTP/1.1 200 OK, Content-Type text/html, Content-Length 0, Cache-Control no-store. Il valore zero riguarda la risposta HEAD, non la dimensione del documento GET. Nessun ETag, Last-Modified, Vary o Content-Encoding riportato dal filtro dei campi osservati. Il no-store non permette di riutilizzare normalmente la risposta nella cache HTTP; non basta per attestare il comportamento GET o tutte le condizioni di navigazione.
- Stato peer Tailscale Online/Active true, endpoint corrente presente, regione relay riportata mad. Non dimostra se il trasferimento GET è avvenuto direttamente o tramite relay; ping specifico non eseguito.

## Limiti e proposta

Sonda comparativa VPS HTTP/HTTPS e successiva sonda GET con header/hash e ping non eseguite: richiesta bloccata dagli strumenti. Nessuna attribuzione causale definitiva alla rete, Tailscale, gateway o JS. Precedenti trasferimenti HTTPS incompleti in ABQA R1 e curl restano evidenze separate; ABQA R3 24/24 PASS non è benchmark prestazionale.

NEXT tecnico per questa diagnosi: completare confronto tempi server/client e misurare avvio JS isolato; verificare header della GET e possibilità di validazione cache per il solo documento statico/versionato, senza cache pubbliche o allentamento OPSEC. Non modificare cache dati, provider, ACL, TLS o infrastruttura. Un intervento sul gateway è distinto dal deploy GIS ordinario e richiede il gate pertinente; non attribuire autorizzazione implicita. Non cambiare la sequenza canonica dei blocchi runtime; nessun bundle concorrente. P0, DTM, HTTPS cartografie e GPS invariati.
