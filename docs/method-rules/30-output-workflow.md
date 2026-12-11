---
description: Output workflow and final summaries
scope: "Binding guardrail; consult on demand, no bootstrap preload"
---

# Output workflow

**Casa canonica del metodo:** [`docs/OPERATING_MEMORY.md`](../../docs/OPERATING_MEMORY.md) §4 — indice regole (A/B/C/D/D1/D2/D2bis/E/F/G/H/I + DELTA/`TASK-DELTA` + CBG/`CONTEXT-BUDGET-GUARD`+`CONNECTOR-SCHEMA-GUARD`+`CONNECTOR-DISCOVERY-HARD-GUARD`+`TOOL-PAYLOAD-GUARD` + `agg` + mini-regole L10N-FREEZE / QA-HUMAN-NO-OPSEC). Registry discovery (`omitted`/`plain`/`thin`) = **solo** README AI-BOOT. LIVE STATE = [`docs/FRONTIER.md`](../../docs/FRONTIER.md). Template QA: [`docs/QA-CHECKLIST.md`](../../docs/QA-CHECKLIST.md).

Questa rule contiene **solo** l'esecuzione diretta ChatGPT (non il metodo orchestratore).

## Contratto — TASK DELTA (default)

Default corrente: i contratti operativi sono **TASK DELTA** (`METHOD-TASK-DELTA`).

- L'assenza del boilerplate standard (session guard, git, remote PASS, deploy, ABQA generica, autosync, F3, `/tmp`, RIEPILOGO, coda finito) **non** rende il prompt incompleto.
- ChatGPT applica automaticamente il metodo stabile da OM §4 + questa rule (incluso profilo `CLOSURE: STANDARD_RUNTIME_BUNDLE` quando dichiarato o implicito per bundle runtime standard).
- ChatGPT **non** inventa scope/acceptance task-specific mancanti.
- Se manca un'informazione **realmente decisionale** (scope, acceptance, rischio, stop, FULL SHA necessari) → **STOP**.
- Se manca soltanto boilerplate canonico → applicare il repository method.
- Un intervento operativo resta **autosufficiente in esecuzione**: implementazione, verifiche standard, memoria orchestratore e RIEPILOGO nello stesso pass; nessun pass separato di sola verifica salvo output mancante/contraddittorio, test fallito, rischio concreto, richiesta esplicita utente, o task dichiaratamente audit.

## RIEPILOGO

A fine intervento, riepilogo numerato (`1.`, `2.`, …) con, quando applicabile: autosync orchestratore (eseguito sì/no, file memoria, hash commit, esito push, conferma monolite **escluso** o motivo, motivi di mancato autosync); `git status --short`; `git diff --stat`; file modificati; regioni toccate; cosa fatto/rimosso; funzioni; chiavi i18n; cosa non toccato; lint/check; se l'intervento non richiedeva commit; limiti/backlog.

Il testo completo mostrato all’operatore a fine pass va persistito anche in [`docs/runtime/LAST_EXECUTION_REPORT.md`](../../docs/runtime/LAST_EXECUTION_REPORT.md) (salvo dati temporanei inutili). **Mai** chiedere all’operatore di copiare/incollare quel riepilogo in ChatGPT: l’operatore scrive **`agg`** se occorre riacquisire; non è un passaggio obbligatorio dopo ogni esecuzione. FAIL di prodotto non giustifica il paste se il report è su GitHub.

### LAST_EXECUTION_REPORT — contratto (esecuzione)

Dopo ogni pass concluso e pushato, **sovrascrivere** `docs/runtime/LAST_EXECUTION_REPORT.md` (file esistente; non crearne un secondo). FRONTIER resta l’unica LIVE STATE; il report è EVIDENCE/HANDOFF e **non prevale** su FRONTIER.

**A. Header sintetico:** BLOCK, GATE, NEXT, runtime LIVE, candidate FULL SHA / build / blob / deployed state, result esecuzione, working tree.

**B. RIEPILOGO COMPLETO** (non abbreviato): autosync; `git status`; diff stat; file modificati; regioni; cosa fatto; funzioni; i18n; non toccato; lint/selftest/ABQA se applicabile; commit runtime/docs; evidence; limiti/backlog; `STATO FRESCO DA ORIGIN`.

**C. OUTPUT GIT** (verificabile **prima** del commit container): `git log --oneline -5`; `git rev-parse HEAD`; `git rev-parse origin/main`; `git branch --show-current`; `git ls-remote origin refs/heads/main`.

Distinguere sempre:
- `RUNTIME_CANDIDATE_SHA` (monolite / candidate vivo, se applicabile)
- `REMOTE_HEAD_AT_EVIDENCE_TIME` (HEAD remoto al momento della stesura, prima del commit report)
- docs/report HEAD = `PENDING_SELF_REFERENCE` / `EXTERNAL_ONLY`

Non tentare di far coincidere in modo autoreferenziale il contenuto del file con il commit che lo contiene. Disciplina F3 invariata: `real_task_commit` = commit task; `current_report_container` = `PENDING_SELF_REFERENCE`; fatti del proprio autosync = `EXTERNAL_ONLY`; nessun terzo commit.

### STATO FRESCO DA ORIGIN

Dopo push o chiusura blocco, in coda al RIEPILOGO, riportare (prima `git fetch origin`):

```text
STATO FRESCO DA ORIGIN
origin/main HEAD:
working tree:
ultimo blocco PASS:
prossimo candidato:
note operative:
```

### File copiabile `/tmp`

Oltre al riepilogo in chat, creare `/tmp/NN-goi-gis-riepilogo.md` (piani: `/tmp/NN-goi-gis-plan.md`) — primo `NN` a due cifre libero. Contenuto identico al messaggio finale. Se la creazione fallisce, segnalarlo e riportare comunque il riepilogo completo in chat.

### Piano importante senza scrittura file

Se il task è read-only, nessuna scrittura né pubblicazione. Se il salvataggio del piano è autorizzato, ChatGPT aggiorna direttamente un file `docs/orchestrator/inbox/YYYY-MM-DD_HHMM_plan_<slug>.md` e `latest.md` (sintesi e puntatore), con commit/push selettivi di sola memoria orchestratore e regole pertinenti; applicare F3 se richiesto dal tipo di task. Esclusi monolite, checkpoint/session e roadmap. Nessun `finito` runtime. Nessun passaggio a un IDE esterno.

## Autosync orchestratore (esecuzione)

Metodo e motivazioni: OM §4. Sequenza operativa a fine intervento (salvo eccezione esplicita utente «non aggiornare orchestratore» / «solo locale, non pubblicare memoria», da citare nel RIEPILOGO):

1. Aggiornare `docs/orchestrator/latest.md` (sintesi breve; mai log esteso).
2. Creare/aggiornare **un** file `docs/orchestrator/inbox/YYYY-MM-DD_HHMM_<slug>.md` per l'intervento (non un file per micro-fix). Per task reale GIS-only **e** per pass docs/method con autosync: sovrascrivere `docs/runtime/LAST_EXECUTION_REPORT.md` col contratto A/B/C sopra (disciplina F3: `real_task_commit` = commit task; container corrente `PENDING_SELF_REFERENCE`; fatti del proprio autosync = `EXTERNAL_ONLY`, omessi o sentinella terminale; **nessun terzo commit**; published = immutable).
3. Commit/push selettivi di sola memoria orchestratore (`docs/orchestrator/**` + `docs/runtime/LAST_EXECUTION_REPORT.md`) + `docs/method-rules/**` pertinenti se toccate. **Mai** `coordinate_converter Claude.html` nell'autosync salvo richiesta esplicita; se modificato ma fuori commit, descriverlo nell'inbox.
4. `docs/checkpoint.md` e `docs/session-geolocalizzazione-e-mappa.md`: legacy, non toccare nell'autosync. `docs/roadmap.md` fuori dall'autosync salvo richiesta esplicita.

Alias **`aggio`**: aggiornamento memoria GIS nel perimetro definito da OM §6. Alias **`agg`**: riacquisizione e prosecuzione da origin/main dopo un pass o aggiornamento da verificare, secondo README AI-BOOT e OM §6; non è un passaggio obbligatorio fra esecutori.

## Session guard / PASS tecnico remoto

Come da OM §4 e README AI-BOOT: prima di patch non read-only verificare repo root, branch (`main`), `git status --short` (fermarsi e riportare se incoerente — la decisione spetta all'operatore). Dopo push: output verbatim (`git log --oneline -5`, `git status --short`, `git rev-parse HEAD`, `git rev-parse origin/main`, `git branch --show-current`, `git show --stat HEAD`, `git ls-remote origin main`); autorità finale = `git ls-remote`; tracking locale valido solo se combacia; RAW secondario. PASS remoto richiede HEAD = origin/main = ls-remote, branch main, status pulito, output verbatim.
