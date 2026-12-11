# GIS - accesso ordinario e rilascio ristretto

Riferimento operativo non segreto verificato il 07/12/2026. Non sostituisce README AI-BOOT, FRONTIER o OM 4. Stato del singolo rilascio in FRONTIER.

## Accesso

- Endpoint pubblico VPS GIS verificato: 31.70.139.73, TCP 22, account tmar-gis-deploy. Tailscale e il percorso HTTPS applicativo; SSH via hostname Tailscale non qualificato.
- OpenSSH Windows verificato sul Dell Rugged: C:\WINDOWS\System32\OpenSSH\ssh.exe. Nome file identita dedicata esistente nel profilo utente: tmar-gis-deploy_ed25519. Usare identita esplicita, autenticazione non interattiva e verifica host key stretta; non dipendere da ssh-agent, PATH o alias impliciti. Non leggere, copiare, pubblicare o rigenerare materiale privato.
- Mac: accesso dedicato verificato il 05/12; autenticazione corrente non riconfermata il 07/12.
- Privilegi limitati al solo helper /usr/local/sbin/tmar-gis-release con sudo NOPASSWD / NOSETENV. Hash helper readiness v2 approvato: 0944d2e356a08862c22822d130f4679045fc199355a816812fcfb5f3180944cd. Nessun root interattivo, sudo generale, modifica firewall/ACL o fallback non autorizzato.
- Git sul Dell: C:\Program Files\Git\cmd\git.exe, non nel PATH verificato. Autorita HEAD: git ls-remote origin refs/heads/main o URL canonico.

## Evoluzione autorizzata 11/12/2026

[Contratto distribuzione del solo artefatto](gis-runtime-artifact/CONTRACT.md): architettura approvata, preparatore locale candidato qualificato scoped; nuova infrastruttura non installata. Il canale e hash installati indicati sopra restano quelli effettivi fino a evidenza di migrazione. Gate e NEXT in FRONTIER; nessun bypass del blocco amministrativo precedente.

## Gate di rilascio

Seguire OM e FRONTIER. Verificare account, helper, stato/base VPS, hash runtime; preflight del target esatto di origin/main con hash base e candidato. Dopo QA candidata e review previste, usare solo procedura autorizzata. Helper: origine canonica, fast-forward, diff GIS-only, backup verificato, restart del solo servizio GIS, readiness HTTP/HTTPS con hash e rollback conservativo. Dopo deploy tecnico PASS: ABQA LIVE e poi QA operatore. Un preflight non e un deploy. Se il canale rifiuta una richiesta, conservare evidenza e gate bloccato; non aggirare restrizioni.

Evidenze: [preflight 337](../orchestrator/evidence/2026-12-07-rec-hud-337/DEPLOY-PREFLIGHT-PASS.md), [qualifica helper Build331](../orchestrator/evidence/2026-12-05-build331-live-release/REPORT.md).
