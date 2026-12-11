---
description: QA operatore — consegna completa in un unico messaggio
scope: "Binding guardrail; consult on demand, no bootstrap preload"
---

# QA operatore — consegna completa e non incrementale (stub → OM §4)

Casa canonica: [`docs/OPERATING_MEMORY.md`](../../docs/OPERATING_MEMORY.md) §4 **Regola D2** (`QA-HUMAN-SHORT-TARGETED`) + template [`docs/QA-CHECKLIST.md`](../../docs/QA-CHECKLIST.md).

Sintesi vincolante:

- **ChatGPT è l'autore unico** della QA umana residua (un unico messaggio, normalmente 3–6 casi, formato vivo `QA-HUMAN-SHORT-TARGETED`; schema `Dove:`/`Azione:`/`Risultato atteso:` = SUPERSEDED).
- La fase tecnica non emette istruzioni QA operatore. ChatGPT emette il messaggio umano unico e riceve l’attestazione finale: `QA <BLOCK-ID> PASS operatore` oppure `QA <BLOCK-ID> FAIL operatore — <errore preciso>`.
- Vietata la distribuzione incrementale dei casi (un caso per messaggio, attesa esito, controlli trattenuti).
- QA in italiano (Regola D1), etichette UI visibili, nessun controllo già coperto da Automated Browser QA salvo residuo percettivo reale.
- FAIL → non `finito`. PASS con coda pre-autorizzata → auto-`finito` (OM §4 Regola H).
