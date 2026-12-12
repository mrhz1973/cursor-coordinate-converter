# GIS V2 · prova locale su Mac del 12 dicembre 2026

**Base** `21e31ea08398582b98cc5c1789f85da7fd049e85` verificata con git ls-remote. Python 3.13.0, utente ordinario. Nessuna Actions. [Perimetro e riproduzione](../../../hosting/gis-runtime-artifact/V2-LOCAL.md).

## Risultati

Prima prova di sviluppo 5/5. Dopo l'estrazione del preparatore condiviso, suite finale 6/6 in 8,359 s. Le due esecuzioni si sovrappongono e non si sommano.

| Test | Risultato circoscritto |
| --- | --- |
| test_damaged_frame | Payload alterato rifiutato prima del backup e del cambio |
| test_extra_file_rejected | Inventario con file aggiuntivo rifiutato |
| test_failed_readiness_restores_337 | Errore TLS simulato dopo la 339, ritorno automatico alla 337 esatta, journal chiuso |
| test_isolation | Due porte su loopback, rimozione del runtime TEST nella copia temporanea senza effetto sulla 337 |
| test_refused_approval | Approvazione di prova negata, 337 conservata |
| test_switch | Passaggio 337 → 339, backup privato 0600, stato aggiornato e 340 separata |

HTTP reale su 127.0.0.1. Le prove includono percorsi privati negati e POST rifiutato. Controllo sorgenti reale tramite GitHub. TLS, stato servizio della prova e approvazioni sintetici. I processi di test condividono l'utente locale. Nessuna certificazione dell'isolamento Linux, delle origini browser, del lettore assistivo, dei permessi reali o di HTTPS sul nuovo sito. Nessuna QA umana o nuova QA browser del prodotto.

## Integrità

Le tre directory locali sono state verificate anche separatamente dal preparatore. Totale 18 file, senza hard link o file simbolici, sei per copia. Radice 0700. Nessun file del pacchetto aggiunto al repository.

| Build | SHA-256 runtime |
| --- | --- |
| 337 | 40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960 |
| 339 | 305d1e9939aec320413a36f03baefdacff308d0793db15f89adf20a426ba0608 |
| 340 | 18fd5da01b97cba0366c5a7c6697b9004c64563e3e3f55ea79a1430da36240c5 |

- prepare_v2_local.py · 917414edef06859e091464025579fc5f0a915c510b8f70d322bb0fc0c03d4e69
- test_v2_local.py · d25919f060ed3291211848e0b1477b80e7c4c3777cc2c3a62736e1e7bd263d0f

## VPS e limiti

Controllo ordinario SSH in sola lettura alle 01:37:17 UTC. Servizio GIS attivo. /opt root:root 0755 senza scrittura per l'account. /opt/tmar-gis-v2 non visibile, nessuna creazione. Python 3.12.3 lato server. Nessuna nuova verifica HTTPS in questo passaggio. R2 non ritentata, fase 2 e rilasci fermi. Nessuna modifica a infrastruttura o dati utente. L'inventario dei percorsi Git e dei rami non equivale a una revisione riga per riga del repository.
