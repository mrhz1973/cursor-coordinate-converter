# GIS V2 · Verifica HTTPS e preparazione della 345

17 dicembre 2026, Amman. Riferimento osservato su GitHub origin/main, Windows e Mac: `d940a35e5eca1c988502d11d2d8b3b8c6c973033`. Working tree puliti al controllo.

## Origine privata in esercizio

GET HTTPS su `/gis`, senza credenziali aggiuntive né modifica sul VPS.

| Client | Riscontro |
| --- | --- |
| Mac, prima richiesta | HTTP 200, verifica TLS riuscita. Scadenza a 30,007834 s con 69.992 byte su rete. Contenuto incompleto, escluso dal confronto d’integrità. |
| Mac, seconda richiesta | HTTP 200, verifica TLS riuscita. Primo byte a 0,366669 s, trasferimento completo a 1,750096 s, 2.830.520 byte su rete. |
| Windows | HTTP 200, verifica TLS riuscita. Primo byte a 0,600821 s, trasferimento completo a 1,902747 s, 2.830.520 byte su rete. |

Il contenuto decompresso della seconda richiesta Mac ha SHA-256 `40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960`, uguale alla 337 originale. L’interruzione iniziale non si è ripetuta in queste due richieste. Causa e comportamento del browser restano da verificare se ricompare.

## Pacchetto 345

Preparato sul Mac con `prepare_artifact.py` e verificato dal preparatore contro il riferimento main sopra. Risultato `CANDIDATE_PREPARATION_PASS`, 11.576.980 byte, SHA-256 `96170c2bb917d9d2eec1028618760a971fe2fcbeb6a6193c3c5272b71783d6ee`. Directory privata temporanea `tmar-gis-candidate-c2_y9ck4`. Preparazione locale, `release_authorized=false`. Dopo un nuovo avanzamento di main il manifesto va rigenerato con il riferimento osservato.

## Stato della qualifica

Continua a valere la [decisione su un solo indirizzo e collaudo isolato](../../../hosting/gis-runtime-artifact/v2/SINGLE.md). Il controllo HTTPS riguarda la 337, mentre la [prova del pacchetto 345 e del rientro 337E](../2026-12-14-gis-v2-main-345/REPORT.md) rimane di laboratorio. R2 in STOP. Fase 2 sospesa. Restano da soddisfare i gate operativi per installazione, pubblicazione, backup e rollback reali, firma e riscontro operatore. Nessuna GitHub Action o prova su iPhone.
