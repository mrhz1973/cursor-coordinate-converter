# Build345 · Recupero della traccia sul telefono

14 dicembre 2026, Amman · GIS-GPS-RECOVERY-A · DELICATO · [Revisione](REVIEW.md) · [Identità, confronti e impronte](provenance.json)

## TASK DELTA

Dopo il [problema riprodotto sulla 344](../2026-12-14-gis-v2-ios-interruption-344/REPORT.md) l’operatore ha autorizzato la preparazione e l’integrazione, dopo le verifiche, della sola 345 al posto della 344, l’adeguamento dei controlli e una copia di sola emergenza. Un unico indirizzo. La 337 originale resta attiva e intatta. Nessuna modifica al VPS, installazione o rilascio.

**345** · [Sorgente](https://github.com/mrhz1973/cursor-coordinate-converter/commit/1ed89672d82b1e6c1fa552da537775c89cc4349f) da [main](https://github.com/mrhz1973/cursor-coordinate-converter/commit/eb6fc36a006e45c64e35339ae5fb5fdb046f4534), blob `e46960b9cbf67061494da8f61af2447f26ad560d`, SHA-256 `96170c2bb917d9d2eec1028618760a971fe2fcbeb6a6193c3c5272b71783d6ee`, 11576980 byte. Solo l’HTML. Inversione esatta fino alla 344. Il pannello compatto visualizza i comandi reali Riprova salvataggio e Recupera quando sono disponibili. Al ritorno alla vista estesa e a operazione conclusa i pulsanti rientrano nella posizione originaria.

**337E** · [Copia di emergenza](https://github.com/mrhz1973/cursor-coordinate-converter/commit/3a2e866072057d498ca21e8138790c40ab681f44) derivata dal [deploy originale](https://github.com/mrhz1973/cursor-coordinate-converter/commit/02b5a7b80305057300b66047eaa940a59127281e), identità distinta `GIS-EMERGENCY-337E`, blob `9ba1ebdebe7acbee0062547c72b2ad00ee711e2b`, SHA-256 `67a7f733c83b4641afba0f6d7b39e321df82b52e4c249ce209474f52d8ae9a6b`, 11558891 byte. Mantiene il numero della famiglia 337 e mostra B337E sul telefono. Contiene le 16 modifiche al consenso già verificate in [laboratorio](../2026-12-14-gis-v2-recovery-network-344/REPORT.md) e i marcatori di emergenza. L’originale resta verificabile separatamente. La 337E non entra nel ramo ordinario come pagina da pubblicare.

## Prove locali sulle sorgenti esatte

| Ambito | Esito | Riscontri |
| --- | --- | --- |
| Interruzione della scrittura della pausa | Controlli disponibili, rifiuto senza effetti, conferma con pausa persistente, due riavvii. Sul telefono anche secondo errore in pausa manuale e Riprova riuscito | [iPhone simulato](iphone-recovery.json) · [iPad simulato](ipad-recovery.json) |
| Ciclo senza errore | Riapertura sull’ultimo punto, nessun GPS automatico, traccia in pausa, mappa da parziale a completa | [iPhone simulato](iphone-field.json) · [iPad simulato](ipad-field.json) |
| Comandi e cambio di dimensioni | 8 controlli per piattaforma. Bersaglio raggiungibile su quattro dimensioni da 320 a 1024 px. Un solo comando con zoom al 150%, clic verificato dopo ritorno allo zoom iniziale | [Windows](compact-win.json) · [Mac](compact-mac.json) |
| Scheda nascosta e mappa | 11 controlli per piattaforma | [Windows](field-win.json) · [Mac](field-mac.json) |
| GPS e aperture | 16 controlli per piattaforma | [Windows](edge-win.json) · [Mac](edge-mac.json) |
| Consenso rete 345 | 11 casi per piattaforma | [Windows](consent-win.json) · [Mac](consent-mac.json) |
| Ritorno alla 337 originale | 17 controlli per piattaforma. Dati e rimozione del punto PASS scoped, richieste implicite FINDING | [Windows](restore-win.json) · [Mac](restore-mac.json) |
| 337E e ritorno alla 345 | 11 casi di consenso, cinque avvii offline e quattro cicli con dati per sistema. Nessuna richiesta ai fornitori, nessuna attivazione GPS al caricamento | [Windows](emergency-win.json) · [Mac](emergency-mac.json) |
| WebKit su Mac fuori schermo | 9 controlli con l’originale e 12 con la copia corretta | [337](webkit-mac.json) · [337E](webkit-337e.json) |
| TLS locale della 345 | Sei GET e sei HEAD, credenziali e percorsi privati rifiutati, cinque lettori storici rifiutati | [Mac](tls-mac.json) |

Con la 337E sono stati controllati due waypoint, linea, poligono, impostazioni, due immagini offline e una bozza con due punti in pausa. Al salvataggio sulla versione precedente si perde solo il punto GPS di riapertura fra gli elementi misurati. Non ricompare tornando alla 345. I profili chiusi non vengono modificati da remoto. Il sito conserva la scelta online preesistente ma resta offline a ogni avvio fino a conferma. I sensori erano simulati. La pagina web smette di registrare in secondo piano.

[Due tentativi Mac interrotti](mac-restore-incomplete.json) nella prova con l’originale, con 24 errori ciascuno. Il secondo ha localizzato l’errore nella risposta sintetica di Edge. Aggiunta un’attesa per l’avvio della 337 nel banco di prova senza eliminare controlli o errori. La prova completata mantiene il finding di rete. La causa del precedente timeout iOS non è accertata. Il controllo mirato di errore sulla 345 verifica il percorso di recupero.

I profili e i simulatori temporanei sono stati rimossi. Nessuna app su dispositivo personale, firma o autorizzazione di distribuzione. Restano le prove su apparati fisici, la revisione esterna e le verifiche della fase 2. GitHub Actions non usate. R2 in STOP.
