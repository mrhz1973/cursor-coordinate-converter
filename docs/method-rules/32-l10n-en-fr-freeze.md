---
description: L10N — freeze EN/FR
scope: "Binding guardrail; consult on demand, no bootstrap preload"
---

# L10N — freeze EN/FR (stub → OM §4)

Casa canonica: [`docs/OPERATING_MEMORY.md`](../../docs/OPERATING_MEMORY.md) §4 **mini-regola L10N-FREEZE**.

Sintesi vincolante: **italiano** = lingua attiva per nuove stringhe UI; espansione/manutenzione evolutiva **EN/FR congelata**; dizionari/selettore/`data-i18n` esistenti preservati in runtime; vietate nuove traduzioni EN/FR, backfill, parità formale fittizia; unfreeze solo con decisione esplicita dell'operatore. Prevalenza su ogni richiesta storica di parità IT/EN/FR per nuove feature. Nessuna modifica runtime richiesta da questo freeze.
