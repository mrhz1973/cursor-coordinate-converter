# GIS V2 · R3 · Connessione chiusa in attesa di autenticazione

20 dicembre 2026, Amman · [Prenotazione R3](../../inbox/2026-12-20_gis-r3-prenotazione.md) · [Esito precedente R2](../2026-12-20-gis-r2-rollback/REPORT.md)

**Tentativo unico consumato.** Il titolare aveva autorizzato una sola richiesta con backup aggiuntivo e ripristino automatico. La richiesta è stata riservata nella revisione 8c871fa1bcc801e7837206769ffeb244ebc35978. Ogni ripresa di questa operazione resta limitata alla verifica in lettura.

## Preparazione sul Mac

- Preflight dell’account ordinario, controllo del servizio 337, della configurazione e dell’identità SSH. Verificati presenza della directory del backup R2, assenza della destinazione R3 e permesso precedente.
- Script R3 verificato sul Mac, 15067 byte, SHA-256 `cbc1494c2cef58be7328dbfc7255015ed4a51dc65b062801584508be5a82a16b`. Introdotti controllo del nome del server anche con delega attiva, verifica separata del permesso sul singolo comando in modalità elenco, confronto del backup precedente e secondo backup esclusivo. Gestione delle interruzioni durante la transazione.
- Prove locali su file sintetici. Quattro risposte attese, 20 casi anomali respinti, sei prove integrate su ritiro, permessi contraddittori, cambio di stato del servizio, interruzione, collisione del backup e copia precedente alterata. Queste prove riguardano il laboratorio.

## Esito e verifica indipendente

Una sola invocazione di OpenSSH dal Terminale del Mac. Richiesta di password osservata nella finestra dedicata. La connessione TCP risultava in CLOSE_WAIT mentre il prompt locale era ancora visibile. Il client locale disconnesso è stato identificato tramite processo padre e destinazione, quindi chiuso con SIGINT. Il codice locale -2 deriva da tale chiusura. Nessuna ricevuta di esecuzione R3. La causa della chiusura remota resta indeterminata.

Il controllo separato tramite account ordinario ha confermato la delega precedente e il relativo permesso. La directory del backup R2 è presente, proprietario root e modalità 0700. La destinazione R3 è assente. Nessun secondo backup o intervento di ripristino riscontrato sul VPS. Servizio GIS e proxy attivi. Helper, drop-in e HTML originali con digest esatti. HTTPS /gis ha restituito 200 e 11.557.899 byte con SHA-256 `40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960`.

La fase 2 rimane in attesa. Un nuovo tentativo richiede autorizzazione distinta, verifica fresca e prenotazione separata. In quella eventualità è preferibile aprire prima una finestra locale e connettersi solo quando il titolare preme Invio. Il tempo di attesa in chat precede così l’autenticazione SSH.
