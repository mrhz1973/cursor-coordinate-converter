---
description: "GOI GIS Tool core guard: identità, invarianti minimi, pointer a CORE BOOT/metodo/esecuzione."
scope: "Binding guardrail; consult on demand, no bootstrap preload"
---

# GOI GIS Tool — Core (guard)

## Identità e invarianti non negoziabili

- Repo canonico `mrhz1973/cursor-coordinate-converter`; runtime = monolite **`coordinate_converter Claude.html`** (HTML standalone, vanilla JS).
- **origin/main = unica memoria persistente e fonte di verità operativa**; le chat precedenti sono solo storico.
- Single-file / vanilla JS: no framework (React/Vue/Svelte), no TypeScript, no build step/bundler/transpiler, no ES modules, no npm/`package.json`; nessuna nuova dipendenza (CDN o altro) senza richiesta esplicita. Lista strategica completa **Rejected patterns**: [`docs/roadmap.md`](../../docs/roadmap.md) §Notice (on-demand).
- **OPSEC/offline-first:** nessuna chiamata di rete in background senza azione esplicita dell'utente; nessun GPS silenzioso all'avvio; geoloc opt-in single-shot; nessuna `watchPosition`; posizione/testi incollati = potenzialmente sensibili.
- **Patch scoped:** modifiche mirate, mai riscrittura file interi; non toccare aree non correlate allo scope del prompt.

## Pointer

- **CORE BOOT / navigazione / AUTO-VIA (scope-bound):** README `AI-BOOT` → [`docs/FRONTIER.md`](../../docs/FRONTIER.md) (LIVE STATE) → WU hot-header. Metodo: [`docs/OPERATING_MEMORY.md`](../../docs/OPERATING_MEMORY.md) §4 (on-demand). Template QA: [`docs/QA-CHECKLIST.md`](../../docs/QA-CHECKLIST.md).
- **Esecuzione diretta ChatGPT** (RIEPILOGO, autosync, session guard): [`docs/method-rules/30-output-workflow.md`](30-output-workflow.md). Architettura HTML/monolite + standard UI/UX GIS: [`docs/method-rules/10-html-architecture.md`](10-html-architecture.md).
- **Checkpoint/Finito:** metodo canonico OM §4; esecuzione diretta rule 30.

## Response style

- Italiano; diretti, senza preamboli; citare nomi funzione e numeri di riga.
