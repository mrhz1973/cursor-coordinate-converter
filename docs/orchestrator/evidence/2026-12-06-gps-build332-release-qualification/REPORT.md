# Build332 GPS-TRACK-RECORDING-A — release qualification

Candidata 28e0b790ea8843f004e9db3b4c65fc9db345c19c; blob cd88647670791b0845ce550038061f7480f81a89; SHA256 150753ccfa2f4cf19268a5ffc5208feedca52825b713e0c9f568b2f046b64938; 11.486.869 byte. R7 ricostruito esattamente dai sette builder; solo tre marker di versione cambiati. Base documentale 548702f2c8b849b1bff561179f8fe5b7f73ba468. Build331 ultimo LIVE/CLOSED.

## QA e review GPT sostitutiva, perimetro verificato

R7 Windows: 63/63 e WMM reference 84/84 documentati nel rapporto ownership. Sul candidato esatto Edge macOS: 63/63 regressioni e 5/5 fallback/lifecycle osservati nel precedente pass GPT. Prima recovery 6/9 incompleta (entrambe richieste reset rifiutate durante stato UI non idle); ripetizione 9/9 dopo attesa precondizione idle, stesso SHA, una richiesta accettata e una rifiutata. Nessuna modifica al runtime. Ricevute temporanee macOS di quel pass non più presenti; conservata attestazione osservata in chat, non presentata come nuova esecuzione.

Nuove prove persistenti: Firefox Gecko 6/6 e WKWebView WebKit 6/6 sullo SHA candidato, profili/archivi isolati, CSP, GPS sintetico. Web Locks nativi presenti in entrambi. Boot, nessun GPS implicito, apertura nonmodale REC, start esplicito singolo watcher, chiusura con pausa e campione conservato, nessuna eccezione non gestita. Vedi risultati e driver nel dossier.

Review GPT sostitutiva su sorgente Git pinnato al commit completo e SHA verificato (reviewer esterno non acquisito):
- Lifecycle: show/showModal e aria-modal coerenti, chiusura e minimize specifici, classe close condivisa. Prove GIS, ramo non-GIS simulato, drag/resize/touch e fallback.
- Storage/create-path: journal dedicato con whitelist esplicite per config, fix e formato portabile; codec spaziale con validazione finita e range, limiti 50k/250k, rifiuto XML DOCTYPE/ENTITY; transazioni, revisioni, lock per mutazioni UI, reject duplicati, recovery e reset. Percorsi legacy e state.mapWaypoints non sostituiti; roundtrip tracce/poligoni/waypoint, abort, rollback e assenza Web Locks verificati. Nessuna garanzia atomica tra storage diversi. Campioni non committati non garantiti.
- OPSEC/rete: nessun nuovo endpoint/provider diretto; watchPosition da Avvia esplicito, clearWatch e generation guard; hidden/pagehide/chiusura sospendono; follow automatico e orientamento subordinati a offline forzato, orientamento sola consultazione. Nessun dato operativo nelle prove.
- Compatibilità/fallback: Chromium, Gecko, WebKit nel perimetro dei test; GPS/bussola assenti o permesso negato non producono valori inventati. WMM reference e vettore sintetico, barometro non qualificato.

Esito review GPT sostitutiva PASS circoscritto alla release software con fallback; esterna post-hoc PENDING. L'operatore ha richiesto esplicitamente il rilascio online per provare l'app; QA fisica GPS/bussola/iPhone e compatibilità Safari app/Android restano da acquisire nel collaudo, non sono dichiarate PASS. Nessuna certificazione GPS-only o accuratezza sensori, nessun background tracking. Non ripetere il collaudo umano precedente della Build331.

Gate successivo: preflight VPS e backup verificato, fast-forward e riavvio solo goi-gis-app, integrità HTTP/HTTPS, ABQA LIVE; QA operatore residua. Nessun deploy attestato da questo documento. P0 non applicato, DTM HOLD. Zoom senza schermate nere registrato separatamente nel backlog su richiesta operatore, nessuna modifica zoom in questo bundle.
