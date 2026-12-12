# GIS V2 sullo stesso VPS · preparazione locale

12 dicembre 2026 · GIS-ARTIFACT-RELEASE-A · infrastruttura separata dal runtime.

## TASK DELTA

- Obiettivo. Preparare copie GIS indipendenti sullo stesso modello del sito attuale e provare aggiornamento e ripristino senza privilegi. Destinazione futura richiesta dall'operatore sul VPS esistente, senza acquistare un altro server.
- Perimetro. Preparatore locale e test su Mac. Riuso del lettore statico, del server con limiti di connessione, del publisher con journal e della verifica Git. Nessuna modifica alle policy, al manifest di produzione, al runtime o alla macchina Linux.
- Accettazione. 337 di riferimento, 339 candidata e 340 di sviluppo con file indipendenti. Sei soli file per copia. Verifiche HTTP su origini locali diverse, backup privato e rollback esatto, arresto su dati alterati, accessi fuori elenco e approvazione negata.
- Stop. Deriva dei riferimenti, hash inatteso, test fallito o intervento in produzione. R2 rimane bloccata. Nessuna deroga ai gate di produzione. Nessuna GitHub Actions.

## Uso locale

Da un checkout affidabile di main sincronizzato con origin/main, con gli oggetti storici e il ramo candidate/gis-rec-a11y-340 disponibili, dalla directory di questo documento, come utente ordinario con Python 3.13 sul Mac:

```sh
python3 -B test_v2_local.py
python3 -B prepare_v2_local.py
```

Le letture Git richiedono GitHub. Il preparatore crea una nuova cartella privata accanto al checkout, stampa il percorso e non sostituisce cartelle esistenti. LOCAL-ONLY.json resta separato dalle tre copie e riporta release_authorized=false. Per ogni copia si verificano il monolite, quattro asset e il NOTICE IGM. Il lettore statico mappa il NOTICE dal nome interno assets/igm-notice.md al percorso pubblico previsto. Le copie vanno lette con il lettore del progetto. La directory padre contiene i metadati e non deve essere esposta.

Il ramo di sviluppo viene controllato a SHA esatto. La 340 rimane fuori dalla catena di rilascio. Alla variazione della build occorre aggiornare esplicitamente i riferimenti di prova dopo verifica. Il preparatore non modifica il VPS e non genera approvazioni.

## Confine della futura installazione

Un solo VPS. La fase 1 continua a servire la 337. Il percorso proposto /opt/tmar-gis-v2 è da qualificare e non è stato creato. Il nuovo spazio dovrà limitarsi ai file GIS, con stato, backup e approvazioni esterni ai contenuti web e una separazione effettiva fra scrittura, lettura e autorizzazione. L'account ordinario non può inizializzare la directory in /opt. Si conserva il vincolo di non estendere i privilegi esistenti.

La versione TEST richiede un'origine separata. Un semplice suffisso del percorso sullo stesso host e porta non separa i dati del browser. Per LIVE conservare l'origine e la compatibilità degli URL esistenti. L'assegnazione di un'origine TEST autorizzata e la configurazione iniziale sul server restano da qualificare. Nessuna nuova porta o modifica a proxy, Tailscale, firewall, SSH, deleghe o servizi condivisi. La verifica in locale non costituisce autorizzazione a trasferire, installare o attivare file.

La procedura amministrativa R2 resta ferma. Riferimenti al [piano GIS-only](MIGRATION-PLAN.md), al [blocco amministrativo](../../orchestrator/evidence/2026-12-12-legacy-retirement-admin-block/REPORT.md) e alle [prove locali](../../orchestrator/evidence/2026-12-12-gis-v2-local/REPORT.md).
