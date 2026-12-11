# GIS — RDC-first

Data UTC: 2026-12-11T14:31:17+00:00. Decisione operatore: evitare richieste manuali e verifiche ripetitive quando RDC può eseguire l'attività. [Regola canonica](../../hosting/gis-deploy-access.md#rdc-first--regola-operativa-11122026), richiamata da FRONTIER.

- Sessione SSH ordinaria gestita da RDC verificata nel pass precedente; preferire tale canale per le operazioni consentite. Distinguere trasporto, privilegi e ammissibilità. Riutilizzare evidenze valide; intervento operatore solo se indispensabile.
- Nessuna nuova esecuzione VPS, nessuna modifica a runtime, accessi o servizi. Il canale amministrativo e i precedenti rifiuti non sono superati. GIS-only assoluto, DEPLOY HOLD invariato; NEXT come FRONTIER.
- Task commit 230128be1a6f264a7c0624971e40339b1f3d8f7d verificato; working tree pulito. F3 container PENDING_SELF_REFERENCE, push/HEAD finale EXTERNAL_ONLY.
