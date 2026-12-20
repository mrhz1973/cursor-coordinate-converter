# GIS web · una sola consegna da Mac e Windows

20 dicembre 2026. Il titolare approva la configurazione iniziale di un firmatario automatico **indipendente per GIS web**, mantenendo firma e verifica di ogni versione. Nessun acquisto e nessuna richiesta di aprire il Terminale per ogni modifica. Il titolare conferma di disporre solo del Mac, del PC e del VPS. Non c'è un secondo firmatario o metodo di recupero già registrato. La preferenza per [la prova utente sul VPS](2026-12-20_1611_gis-firma-345-mac.md) resta attuale.

## Stato

- Il [client condiviso](../../hosting/gis-runtime-artifact/DELIVERY-MAC.md) raggiunge il servizio da entrambe le postazioni. La 337 resta online. Nessun invio al publisher.
- L’autorizzazione a configurare il servizio è acquisita. Non richiederla di nuovo. Il servizio di firma indipendente non è attivo. L’emittente sul VPS verifica le firme ricevute, non le produce. Il percorso documentato di [registrazione](../../hosting/gis-runtime-artifact/production-candidate/SIGNER-ENROLLMENT.md) riguarda la chiave personale. Il semplice accesso SSH, anche amministrativo, non attesta un'identità di firma.
- Manca un’autorità indipendente autenticata che possa attestare la nuova identità e la sua custodia. Il [controllo pubblico](../../hosting/gis-runtime-artifact/check_signer_possession.py) distingue il possesso della chiave dall’autorizzazione a pubblicare. Nessuna modifica alle identità attive, alla ricevuta o agli accessi. Evitare di ripresentare il vecchio documento della 345.
- Restano necessarie la qualifica del firmatario, delle sue regole e del suo isolamento rispetto a chi propone il codice, la verifica indipendente della configurazione e una nuova decisione per ogni versione. Il controllo deve coprire la revisione, le prove, le identità di partenza e arrivo, la validità temporale e il ripristino. Nessuna decisione ricavata dal solo push.

## Ordine di lavoro

Con firma valida, verificare backup e versione servita. Pubblicare prima la 345 esatta, verificare la parità e le funzioni sul VPS, poi integrare la 346 e richiedere la sua decisione sulla base della 345. Configurare CARTO solo nel profilo e nell'origine GIS del titolare sul Mac. Nessun segreto nell'HTML, nel VPS, nei log o in Git. Lasciare la 0.19 sull'iPhone fino alla prova. Non riaprire R2 o R3.

[Prove di consegna e limiti](../evidence/2026-12-20-gis-consegna-condivisa/REPORT.md) · [Compatibilità CARTO](../evidence/2026-12-20-gis-carto-346/COMPATIBILITA.md)
