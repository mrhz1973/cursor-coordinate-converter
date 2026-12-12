# Ripristino 337 · protezione di rete e indicatore

12 dicembre 2026 · **FINDING** · [Ricevuta](fallback-win.json) · [Sequenza precedente](REPORT.md) · [Procedura](../../../hosting/gis-runtime-artifact/v2/SINGLE.md)

## TASK DELTA

GIS-ARTIFACT-RELEASE-A · DELICATO · ingresso [7d0c7e4](https://github.com/mrhz1973/cursor-coordinate-converter/commit/7d0c7e4319d21711c07590581bceec1da5a455c8). Un solo punto aperto dal ripristino locale. Accertare se il profilo di protezione offline del laboratorio consente di tornare ai byte 337 senza connessioni implicite ai tre provider, senza perdere dati e con indicatore coerente. Stop su risposta esterna, errori inattesi, perdita di dati o discordanza. Chiusura limitata alla diagnosi e memoria F3. Nessuna nuova build o modifica alla risposta reale.

## Riscontro

Edge 159 Windows. HTML e cinque file verificati da Git per 341 e 337. Nel profilo temporaneo della 341, dati sintetici e una preferenza di rete pregressa con forceOffline=false. Riapertura della 337 dallo stesso URL HTTPS virtuale, con la Content Security Policy offline di [origin.py](../../../hosting/gis-runtime-artifact/v2/origin.py), Referrer-Policy no-referrer e X-DNS-Prefetch-Control off aggiunti esclusivamente alla risposta HTML intercettata. Le direttive [style-src](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/style-src), [connect-src](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/connect-src) e [img-src](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/img-src) limitano risorse e connessioni della pagina.

- Il browser ha segnalato 53 violazioni applicate, una per Google Fonts, quattro per Open-Meteo e 48 per CARTO. Nessuna richiesta estranea arrivata al secondo filtro del driver, nessuna risposta dei provider, un favicon locale simulato. I 52 messaggi aggiuntivi di rifiuto fetch corrispondono alle richieste già bloccate. Il primo conteggio li attribuiva a errori generici. Il driver finale separa solo i messaggi CSP dei tre host attesi in questa modalità.
- Riletti waypoint, traccia, poligono, preferenze, area offline e gli stessi due PNG decodificati. Nessuna osservazione GPS avviata.
- **Indicatore incoerente.** Il motore dichiara rete attiva, la casella offline è deselezionata e la classe e il testo del comando di stato segnalano online. La 337 usa lo stato di rete del browser e la preferenza salvata. La protezione delle risorse agisce separatamente. L’uso volontario dei servizi bloccati non sarebbe disponibile durante questa modalità.

## Esito e riproduzione

```sh
node docs/hosting/gis-runtime-artifact/v2/browser_qa341.cjs --fallback
```

[Driver](../../../hosting/gis-runtime-artifact/v2/browser_qa341.cjs) · [Esperimento](../../../hosting/gis-runtime-artifact/v2/rehearse341.cjs). Codice di uscita 2 per il finding riscontrato. La prova riguarda il nuovo documento di recupero, senza misurazioni DNS di sistema, altre schede, macOS, dispositivi reali o VPS. Non ripetere a oggetto invariato.

Il ritorno dei byte resta dimostrato solo in laboratorio. La sola intestazione non risolve il consenso della 337. Escludere questa variante dalla procedura ordinaria. Prima di contare sul ripristino automatico in esercizio, verificare una versione precedente che rispetti anche il consenso e rappresenti correttamente la rete. Se il problema consente di mantenere il servizio in sicurezza, preferire una correzione qualificata. Nessuna riscrittura di preferenze utente, modifica della 337 o del proxy. Resta aperta la prova effettiva.
