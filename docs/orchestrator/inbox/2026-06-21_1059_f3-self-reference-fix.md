> Archivio · Nomi e percorsi normalizzati. Per citazioni e dati originali consultare la revisione `da4ce7741774581cc49607d3eb913a6bc10d9112`.

# Follow-up F3 — eliminazione self-reference SHA in EXECUTION_HISTORY

**Data:** 2026-06-21  
**Baseline iniziale:** `52e7a61d28aa67a25bda7c3556086ba2363bb9cb`  
**Classificazione:** docs/metodo · GIS-only · blocco **delicato**  
**Review Claude downstream:** GO  
**Commit task:** `79295f705a60059ef020359756be0b571f11623d`  
**Commit autosync:** (commit 2, stesso intervento)

## Diagnosi

Il commit autosync `52e7a61` conteneva riferimenti interni a `ed58302` (SHA pre-amend) come HEAD/remote/autosync — **self-reference non stabilizzabile**. Non-compliance rispetto a convenzione `PENDING_SELF_REFERENCE`.

## File commit task (79295f7)

1. `docs/method-rules/30-output-workflow.md` — home canonica F3: anchor stabile, container pending, verifica esterna, anti-amend, anti-finalize, backfill HISTORY.
2. `docs/runtime/LAST_EXECUTION_REPORT.template.md` — campi distinti task/container/EXTERNAL_ONLY.
3. `docs/OPERATING_MEMORY.md` — mirror breve F3 §4 (senza alterare Regole A–F).
4. `docs/runtime/EXECUTION_HISTORY.md` — corretto con `real_task_commit` anchor, previous container storico, `PENDING_SELF_REFERENCE`, `EXTERNAL_ONLY`.

## Anti-ricorsione (conferme)

- **Nessun amend** di `52e7a61` né del commit task.
- `EXECUTION_HISTORY.md` **non** riscritto dopo il commit task.
- `current_report_container` resta **`PENDING_SELF_REFERENCE`** nel file pubblicato.
- Nuovo HEAD finale attestato **esternamente** (report esecutore storico + seed Regola F), non nel file.
- **Nessun** terzo commit / finalize-hash.
- Container del commit task (`79295f7`) backfillabile in **HISTORY** solo da un report **futuro** — non in questa chiusura.

## Runtime / deploy / QA

- **Monolite:** non modificato.
- **Deploy VPS:** N/A — blocco docs/metodo.
- **QA operatore visiva:** N/A — nessuna modifica runtime.

## File autosync (commit 2)

- `docs/orchestrator/latest.md`
- `docs/orchestrator/inbox/2026-06-21_1059_f3-self-reference-fix.md` (questo file)

**Non inclusi in commit 2:** `EXECUTION_HISTORY.md`, template, OM, rule, README, roadmap, monolite.

## Prossimo passo consigliato

Riprendere backlog runtime (candidato **B5.5C**) o, in report futuro, backfill in HISTORY del container `79295f7` quando sarà esterno e verificabile.
