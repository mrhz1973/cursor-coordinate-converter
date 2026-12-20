# GIS web · verifica da due computer

20 dicembre 2026. **337 in esercizio. Controllo di consegna riuscito, servizio di firma indipendente da qualificare.** Il controllo non ha aperto il socket di pubblicazione, creato decisioni o riservato invii. La configurazione protetta del VPS è rimasta invariata. Le quattro copie e le prove di ripristino sono quelle della [migrazione](../2026-12-20-gis-migrazione-337/QUALIFICA.md).

## Cosa è stato verificato

| Controllo | Esito |
| --- | --- |
| Mac, Bash e OpenSSH | GIS_HOST_CHECK, NO_SIGNED_DECISION |
| Windows, Git Bash e OpenSSH di Windows | GIS_HOST_CHECK, NO_SIGNED_DECISION, uscita 0 |
| Revisione verificata dalle due postazioni e dalla cache VPS | fe5187c39bc1575a756ec77b57487c2e613fea10 |
| Preparazione della 345, separatamente sul Mac e con il ruolo ordinario sul VPS | 86 file di prova, identità esatta, release_authorized false |
| 337 sul VPS, richieste HTTP e HTTPS complete | 200, stesso SHA-256, 11 557 899 byte, 0,031 e 0,073 secondi |
| Mac, GET HTTPS con compressione negoziata | 200, certificato verificato, 2 830 452 byte trasferiti in 3,009 secondi, 11 557 899 byte decodificati con impronta esatta |
| Mac, GET HTTPS senza compressione | Uno dei trasferimenti è terminato con curl 18 dopo 9 109 504 byte e 19,96 secondi. Una risposta 200 da sola non prova la consegna |
| Browser Windows, percorso di rete privato | Client Tailscale in esecuzione, dispositivo offline, risoluzione attesa ma connessione HTTPS non stabilita con curl 7. Nessun intervento sulla rete del PC |

Il canale SSH per proporre un rilascio e il percorso HTTPS privato del browser sono distinti. Nessun intervento su Nginx, regole di rete, servizio di produzione, cartografia o app nativa. Nessuna GitHub Action.

## Prove locali

- [15 casi di consegna](../../../hosting/gis-runtime-artifact/test_deliver_signed.py) superati. Due chiamanti concorrenti condividono una sola riserva persistente sul VPS. Il vecchio client non consulta questa riserva. Usare il percorso comune. Non ripetere una transazione dall'esito incerto.
- [6 casi del programma di avvio](../../../hosting/gis-runtime-artifact/test_delivery_launcher.py) superati con trasporto locale simulato, inclusi file assente, errore, scadenza e risposta difforme. Correzioni dopo revisione interna del client 5cf35a6. Impronta del file HTML calcolata prima di contattare il servizio e scadenza locale della connessione.
- [7 casi OpenSSH](../../../hosting/gis-runtime-artifact/test_check_signer_possession.py) superati con identità temporanee. Verifiche di contesto, scadenza, manomissione, riuso, identità diversa e risposta non valida. Revisione interna separata favorevole per il solo possesso.

Il [verificatore di possesso](../../../hosting/gis-runtime-artifact/check_signer_possession.py) vincola una sfida casuale e monouso alla configurazione, alla policy, alla ricevuta, alle identità pubbliche e alla revisione, in un contesto separato dalle decisioni di rilascio. Il chiamante deve avere già autenticato il custode e l’impronta prevista per via indipendente. L’unico esito positivo è POSSESSION_ONLY_NOT_ENROLLED. Nessun servizio di firma reale è stato registrato o provato e nessuna chiave di produzione è stata generata.

Vedi [decisione del titolare e ripresa](../../inbox/2026-12-20_1818_gis-consegna-condivisa.md). I test di laboratorio non attestano una pubblicazione reale della 345 o della 346.
