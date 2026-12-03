# Audit indipendente UI offline e accessibilità — 03/12/2026

Scope: verifica indipendente Build329, senza modifiche live. Prova locale di correzione accessibilità, NON runtime candidate canonica né gate di release. Nessun dato personale reale, nessuna richiesta ai provider, profili Chromium isolati, file locale, rete pagina emulata offline e URL di rete bloccate via CDP. P0, DTM, HTTPS proxy e registrazione GPS non modificati.

## Identità
- HEAD verificata tramite ls-remote: 8616bbdf352249361090d85037f16fe0c00b772b.
- Runtime originale SHA-256 2d5371cbd446424a0db98d0d907631b651e964c181ffa2d7ca8d02f43e7c52b2.
- Chrome 158.0.8127.89 e Edge 158.0.4370.45 su macOS; entrambi Chromium, non prove Gecko/WebKit.
- Avvio: 8/8 casi (1440x900, 768x1024, 390x844, 320x568 per browser); readyState complete, larghezza documento e body pari al viewport, navigator.onLine false, zero eccezioni JS intercettate, zero controlli senza nome tra i ruoli analizzati nell'albero accessibilità iniziale.
- Analisi statica: 209 controlli, 149 con associazione label/label wrapping/ARIA/title secondo euristica; 60 da approfondire (41 input, 13 select, 6 textarea). Zero pulsanti senza type dentro form letterali. Euristica non equivalente all'albero accessibilità.

## Difetto riprodotto
Menu Impostazioni aperto: il combobox languageSelect ha nome vuoto in 8/8 casi; themeSelect ha nome Tema. Correzione locale verificata: aggiungere id="languageSettingsLbl" allo span con data-i18n="settings.lang"; aggiungere aria-labelledby="languageSettingsLbl" a select id="languageSelect". Esattamente due aggiunte di attributi (63 byte); rimuovendole si riottiene il runtime originale byte-identico. SHA-256 copia sperimentale 6bdbaefd2d07350a3838712169cb7b52a4f00487607fcc8d351a46ba8fb1be23.

## Risultato
8/8 casi browser/viewport della correzione: nome Lingua, tema invariato, zero eccezioni JS intercettate. 6/6 casi di cambio lingua it/en/fr nei due browser a 390x844: nome accessibile identico alla relativa etichetta visibile Lingua/Language/Langue. Evidenza grezza: RESULTS.json. Sono prove mirate, non ABQA di release, non QA iPhone reale, non certificazione accessibilità completa. Nessun runtime modificato su origin o VPS; integrare la correzione nel futuro bundle UI solo attraverso gate canonico.

Blocco HTTPS precedente invariato. Nessuna nuova versione, nessun deploy.
