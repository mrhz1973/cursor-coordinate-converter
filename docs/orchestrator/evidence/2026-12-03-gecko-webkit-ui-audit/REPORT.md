# Verifica UI Gecko e WebKit — 03/12/2026

Scope: estensione dell'audit indipendente dell'interfaccia Build329. Nessuna modifica runtime live, nessun dato personale, nessuna attivazione GPS, nessuna richiesta ai provider. Non costituisce candidate QA, ABQA live o attestazione operatore.

## Identità e ambiente

- HEAD verificata mediante ls-remote: ee63a8fdf41afed1c97c94dbb4fe5aafa0145de3.
- Runtime Build329 SHA-256: 2d5371cbd446424a0db98d0d907631b651e964c181ffa2d7ca8d02f43e7c52b2.
- Fixture locale: stesso testo HTML con la sola aggiunta di meta CSP restrittiva per impedire connessioni e risorse di rete; SHA-256 caf383983512028efcbbc6f989beada857f578eed32bd411c4d5a2c7f045c9a3. Non è una copia byte-identica del runtime distribuito.
- Firefox 161.0, motore Gecko: profilo isolato, proxy HTTP/HTTPS locale non disponibile, CSP restrittiva, WebDriver BiDi. Test non equivalente a navigator.onLine=false.
- WebKit di sistema macOS: WKWebView, websiteDataStore non persistente, navigazione limitata alla fixture, CSP restrittiva, osservatori di errori e unhandledrejection. SafariDriver disponibile, ma Safari come applicazione e iOS reale non collaudati.

## Risultati

4/4 casi per ogni motore (1440x900, 768x1024, 390x844, 320x568): document readyState complete, larghezza documento e body uguale al viewport, apertura menu Impostazioni e presenza dei selettori Lingua e Tema.
Firefox: eventi console classificati come CSP_BLOCK 53/36/20/16; nessun evento di altra categoria rilevato nella finestra di osservazione. WebKit: eventi securitypolicyviolation 53/37/21/17; zero eventi JS error/unhandledrejection e zero navigazioni negate rilevati. Non si deduce che ogni risorsa bloccata sia necessariamente una richiesta di rete: CSP blocca anche altre categorie di risorse.
I numeri di pulsanti visibili differiscono (Gecko 24; WebKit 14/13/13/13); conteggio diagnostico, non criterio PASS, da approfondire prima di attestare equivalenza funzionale. Nessuna prova dei workflow GIS, del touch fisico, dei permessi, dello storage persistente o della precisione geolocalizzazione.

## Limiti e NEXT

Compatibilità iniziale verificata su tre famiglie di motori, sommando le precedenti prove Chromium. Il blocco HTTPS/provider resta separato e invariato; nessuna apertura bundle runtime. P0, DTM e traccia GPS invariati. Non certificare Safari/iPhone/Android/Windows da questi risultati macOS. Integrare le verifiche in futuro bundle UI dopo decisione sullo scope e gate canonico.
