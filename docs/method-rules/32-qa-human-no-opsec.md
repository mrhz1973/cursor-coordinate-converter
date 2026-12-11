---
description: QA-HUMAN-NO-OPSEC
scope: "Binding guardrail; consult on demand, no bootstrap preload"
---

# QA-HUMAN-NO-OPSEC (stub → OM §4)

Casa canonica: [`docs/OPERATING_MEMORY.md`](../../docs/OPERATING_MEMORY.md) §4 **mini-regola QA-HUMAN-NO-OPSEC**.

Sintesi vincolante: la QA operatore **non include** test OPSEC/offline/rete — niente toggle `OPSEC strict`, niente prove `force offline`, niente verifica manuale di network gate/fetch/endpoint/CORS/firewall. Le verifiche OPSEC/rete restano obbligatorie ma sono coperte **prima**, tecnicamente (review, selftest, Automated Browser QA, Console/Network instrumentation). Se una proprietà OPSEC non è tecnicamente verificabile con affidabilità → gate `BLOCKED` / `FAIL` / `INCOMPLETE`, **mai** un caso QA umano. Problem OPSEC osservati incidentalmente dall'operatore restano finding. QA operatore = solo residuo umano percettivo/operativo.
