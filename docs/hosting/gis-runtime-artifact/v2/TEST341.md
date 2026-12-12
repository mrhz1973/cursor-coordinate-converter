# GIS V2 · Build341 prima su TEST

12 dicembre 2026 · GIS-V2-NET-CONSENT-A · DELICATO · [Stato vivo](../../../FRONTIER.md) · [Rapporto](../../../orchestrator/evidence/2026-12-12-gis-v2-consent/REPORT.md)

> **Aggiornamento del 12 dicembre.** [341 integrata e qualificata in locale](../../../orchestrator/evidence/2026-12-12-gis-v2-main-341/REPORT.md). Un solo indirizzo per l’esercizio. Le istruzioni sotto si riferiscono alla fase precedente, in cui la 341 era separata da main. Il controllo di rifiuto del ramo isolato in test341_lab.py richiede quella base storica. Per il pacchetto attuale vedere [SINGLE.md](SINGLE.md).

## TASK DELTA storico

**Obiettivo.** Correggere l’avvio con rete implicita e qualificare la sola candidata 341 derivata dalla 339. L’operatore ha scelto TEST come prima destinazione. L’autorizzazione riguarda preparazione, progettazione e controlli. Attivazione, gestione dei certificati, passaggio su main, firme e rilascio restano separati.

**Base e perimetro.** Il parent 1bb37c5520874126e9f01e4ea7b1231e7c9fe845 ha lo stesso blob 1fb4fb96af8e3dc706c98a273129e1773e2a22b5 della sorgente 339 c6294bad03619dbd0a669bbea17b5aae48a583ab. Il ramo [candidate/gis-v2-offline-341](https://github.com/mrhz1973/cursor-coordinate-converter/commit/834dd3f4a20f3c63f3a6ba1434c7b9b30854f640) cambia il solo monolite. Rimangono invariati 337 fase 1, main 339, sviluppo 340, i pin di produzione e la fixture storica [LAYOUT.json](LAYOUT.json). Nessuna 342.

**Accettazione.** Avvio senza provider, font esterno, GPS o bussola. Le preferenze booleane esistenti sopravvivono ai salvataggi. Una preferenza esistente non abilita la rete. Conferma esplicita dai due comandi esistenti, annullamento senza effetti, ritorno offline, OPSEC indipendente. Controllare persistenza e separazione su dati sintetici, prova HTTP del browser, pacchetto separato e trasporto HTTPS locale, con controlli distinti sull’origine proposta.

**Stop e chiusura.** Arrestare il passo interessato in caso di deriva, chiamata imprevista, mancato isolamento o assenza di approvazione. CLOSURE limitata alla qualificazione della candidata e alla memoria F3. Nessun finito runtime, nessuna Actions, nessun comando amministrativo. R2 resta ferma.

## Riproduzione mirata

Usare solo per variazioni dell’oggetto o dell’ambiente. Checkout main canonico pulito e allineato. Rendere disponibile il ref remoto della candidata tramite Git. Nessuna dipendenza npm. L’argomento dello script Edge è lo SHA della candidata. Il codice verifica il digest del runtime e delle cinque risorse prima di servire i file su due indirizzi loopback effimeri.

```sh
git fetch --no-tags origin refs/heads/candidate/gis-v2-offline-341:refs/remotes/origin/candidate/gis-v2-offline-341
node docs/hosting/gis-runtime-artifact/v2/browser_consent.cjs 834dd3f4a20f3c63f3a6ba1434c7b9b30854f640
```

Su macOS, da utente ordinario, con Python 3.13 e OpenSSL 3. Il primo comando Python crea una directory privata accanto al checkout, la scrive su stderr e produce la ricevuta JSON su stdout. Il secondo usa la stessa directory. Richiede Swift e WebKit. I dati WebKit sono temporanei.

```sh
cd docs/hosting/gis-runtime-artifact/v2
python3 -E -s -S -B test341_lab.py
GIS_V2_TEST341_PACK="<directory privata appena creata>" python3 -E -s -S -B webkit341.py
```

I sei file sono in test-341. TEST-ONLY.json resta fuori dal contenuto web. [test341_lab.py](test341_lab.py) usa le verifiche di Git, il lettore e il server esistenti. Il test è vincolato alla storia e agli hash correnti. Una variazione del runtime di main richiede rivalutazione. TLS effimero con fiducia locale del solo processo e listener su 127.0.0.1. Il lettore storico 340 e il preparatore per main devono rifiutare la 341 isolata.

[Il driver Edge](browser_consent.cjs) usa intercettazione e risposte sintetiche per CARTO e Open-Meteo. La risoluzione esterna è preclusa. Durante le prove il criterio di sicurezza dei contenuti consente i due provider soltanto per rendere osservabile l’opt-in nel driver. [Il laboratorio TLS](test341_lab.py) e [WebKit](webkit341.swift) mantengono la restrizione offline della configurazione originaria. Nessuno dei due profili è una configurazione di produzione. Nessun segreto, dato personale o certificato del VPS è necessario.
