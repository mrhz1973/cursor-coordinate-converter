# Build330 — deploy verificato e ABQA LIVE PASS, QA operatore PENDING

Registrazione UTC 2026-12-03T23:32:57.867878+00:00. UI-SETTINGS-A11Y-A, ROUTINE / STANDARD_RUNTIME_BUNDLE.

## Identità e deploy

- Candidato 0a7667825d63b69c2dfa1e0114bace53586e3fe9; integrazione main e checkout VPS riportato dall'operatore 7495c79ccec83cc5f63f20a253d902a393494562; blob 4984cbc3a1894f3d440f142e1597ad663bbea32b; SHA-256 9f9c81581367f7e0f62fa607175f9f69e59decded80216b97e5686cf8d2c2ef0; 11.374.100 byte.
- Operatore: output backup PASS, percorso /var/backups/goi-gis-runtime/prebuild330-MuUoMq; confronto backup, fetch, fast-forward, SHA256 OK, riavvio solo goi-gis-app, active e DEPLOY_330_OK. Esecuzione VPS attestata dall'output operatore, non da sessione amministrativa agente.
- Verifica diretta indipendente via TMAR Desktop Commander Mac, 03/12/2026 23:27:46 UTC: HEAD origin/main corrispondente; HTTP tecnico e HTTPS canonico entrambi 200, 11.374.100 byte, SHA256 esatta. Nessuna modifica a SSH, ACL, proxy o altri servizi.
- URL QA: https://ionos-n8n-new.tailc01234.ts.net/gis?v=9f9c8158

## ABQA LIVE

Eseguita da ChatGPT con Desktop Commander Mac, CDP, Chrome ed Edge, profili temporanei. Navigazione del documento HTTPS effettivo consentita; richieste secondarie bloccate dal test, dati personali e archivi non toccati. Cache del browser disabilitata durante la verifica, nessuna prova della cache cartografica. Nessun contatto intenzionale con provider esterni.

Criteri: pagina inizializzata, apertura/chiusura menu Impostazioni, nome accessibile Lingua e Tema, relazione label univoca, build 330 in title/footer/about, assenza overflow orizzontale nel documento, nessuna eccezione JS intercettata. Test multilingua: en/fr/it su viewport 390 per ciascun browser.

- R1: quattro configurazioni complete su otto, quattro timeout di readiness, due errori di intercettazione Chrome. Esito incompleto, non PASS.
- R2: Chrome 4/4, Edge 2/4; i due casi Edge non completati avevano document.readyState loading, classe gis-boot presente, senza build label, allo scadere dell'attesa. 6/6 cambi lingua PASS, zero errori di intercettazione. Non si attribuisce con certezza la lentezza al runtime o alla rete.
- R3 mirato: Edge 768x1024 e 320x568 entrambi PASS con attesa estesa, zero errori di intercettazione.
- Risultato finale cumulativo R2/R3 per casi distinti: 8/8 viewport/browser e 6/6 cambi lingua PASS. Risultati integrali delle tre esecuzioni conservati; non nascondere timeout iniziali. Nessuna certificazione universale, nessun test su iPhone fisico.

AUTOMATED BROWSER QA UI-SETTINGS-A11Y-A PASS (scoped; R2/R3).
Gate: QA FINALE CHATGPT — PENDING. Nessuna attestazione QA operatore acquisita; non CLOSED.
P0, DTM, storage/sessione delicato e backlog proxy/GPS invariati. Accesso permanente amministrativo non configurato.
