# Integrazione della 344 e prova di recupero

14 dicembre 2026, Amman · GIS-GPS-ROLLBACK-A · PASS_SCOPED · [QA del file](../2026-12-14-gis-gps-rollback-344/REPORT.md) · [Revisione](../2026-12-14-gis-gps-rollback-344/REVIEW.md)

Dopo la QA, [l’integrazione](https://github.com/mrhz1973/cursor-coordinate-converter/commit/ced45ee71b58bb18e53f60d1453e392821214bab) ha unito cb139fd92deb8f3c5c72c0ca457e250b27d44c15 e ba8d6ae2d8647e31d8f8a391e054ba630921cce1. Un solo file HTML cambia, con 53 righe aggiunte e 25 rimosse. [Confronto GitHub](integration.json) HTTP 200, 11 576 573 byte identici a Git, SHA-256 83322445e21d1862f2363458da85683c080705cc7bd5890d8026fa1b8144ab5a. Alberi Windows e Mac allineati, zero workflow.

## Prove locali sul Mac

- [Preparazione e ripristino](publisher-mac.json) con il selettore di produzione ancora sulla 343. La 344 è esclusa dal selettore storico. Il laboratorio usa una decisione simulata, un solo sito temporaneo per due transazioni e sei file per transazione. Con TLS non attendibile sulla candidata torna la 337. Con certificato locale attendibile si verifica la 344. Backup esatto della 337 con permessi 0600, nessuna operazione pendente.
- [Lettura lenta](slow-344-mac.json) su loopback, TLS 1.3, HTTP 200. La pagina compressa è arrivata intera in 8,859 secondi, senza una risposta 504 in coda. Durata imposta dal lettore nel laboratorio. Nessuna misura di velocità del VPS.
- Riproduzione sul commit che aggiunge queste prove con `python3 -E -s -S -B v2/qualify_main341.py --restore-344` e `python3 -E -s -S -B v2/gis_delivery/test_download344.py` dalla directory del pacchetto, usando il checkout canonico sincronizzato all’integrazione per le prove storiche. La regola effettiva è verificata separatamente dopo il cambio di selettore.

## Limiti

La prova di recupero dei file è distinta da quella degli archivi del browser. Al primo salvataggio riuscito la 337 dimentica il centro GPS, mentre restano tentativi di rete impliciti nella 337. Servono ancora le verifiche sui dispositivi, la revisione esterna, la migrazione, il backup e il ripristino nel contesto effettivo. Restano in vigore i blocchi per amministrazione, firma e rilascio. Nessun intervento sul VPS, R2 STOP.
