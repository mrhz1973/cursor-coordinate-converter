> Archivio · Nomi e percorsi normalizzati. Per citazioni e dati originali consultare la revisione `da4ce7741774581cc49607d3eb913a6bc10d9112`.

# Checkpoint ChatGPT esteso — 02 Workflow ChatGPT / esecutore storico / GitHub

**Data:** 2026-05-01

---

## 1. Ruoli

- ChatGPT: cervello, pianificazione, validazione, prompt.
- esecutore storico: implementazione codice.
- GitHub: stato persistente del progetto.

---

## 2. Workflow operativo standard

1. Idea / problema.
2. ChatGPT analizza e propone prossimo passo.
3. Utente conferma.
4. ChatGPT prepara istruzioni di implementazione.
5. esecutore storico esegue.
6. Utente riporta output.
7. ChatGPT verifica diff/stato.
8. Iterazione.
9. Chiusura con `finito` nell’editor.

---

## 3. Comando `finito`

`finito` nell’editor significa:

- riepilogo finale;
- aggiornamento docs;
- commit;
- push;
- repo pulito.

ChatGPT NON deve proporre commit manuali nel flusso normale.

---

## 4. Regola fondamentale ChatGPT

Sempre:

- lavorare a piccoli blocchi;
- non generare prompt lunghi senza conferma;
- separare istruzioni esterne e istruzioni di implementazione;
- non inserire spiegazioni nel istruzioni di implementazione;
- non toccare codice non correlato.

---

## 5. Modalità esecutore storico

- Plan + Auto → architettura / feature complesse.
- Agent + Auto → fix e patch localizzate.
- Chat esecutore storico → analisi.
- Inline edit → micro modifiche.

---

## 6. Controlli post esecutore storico

Quando serve:

```bash
git status --short
git diff --stat
```

---

## 7. Uso orchestrator

Prima di decisioni:

- leggere `docs/orchestrator/latest.md`;
- leggere inbox rilevanti;
- usare `aggio` per riallinearsi.

---

## 8. Anti-pattern

Da evitare:

- riscrivere grandi blocchi;
- introdurre framework;
- modificare architettura senza approvazione;
- duplicare store dati;
- introdurre rete non controllata.
