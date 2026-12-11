# LAST_EXECUTION_REPORT

> EVIDENCE/HANDOFF — FRONTIER unica LIVE STATE. [Rapporto precedente](https://github.com/mrhz1973/cursor-coordinate-converter/blob/b4c0a09a4a45c6e6dfa1314a75cf1f67c7a2acf7/docs/runtime/LAST_EXECUTION_REPORT.md).

## A. Header sintetico

| Campo | Valore |
| --- | --- |
| BLOCK | GPS-REC-HUD-A; GIS-ARTIFACT-RELEASE-A |
| GATE | AUTHORITY_BASELINE_BINDING_PASS_SCOPED / PROTECTED_APPROVAL_READER_MAC_FIXTURE_PASS_SCOPED / PRODUCTION_CHANNEL_BLOCKED / INFRA_MIGRATION_NOT_QUALIFIED / DEPLOY HOLD |
| NEXT | Qualifica reale autorità/trasporto/entrypoint, review intero candidato e Linux delta, manifest GIS-only/rollback/parità |
| Runtime LIVE | Build337, ultimo preflight operatore attestato, nessuna nuova readiness |
| Candidate FULL SHA | 233ac011228d39ec6dfe1bf68bc461d5920d8ce8 |
| Build / ID / blob | 338 / GPS-REC-HUD-A / a67f7f688f66fb585745c20ed01c4b02ac9acbe4 |
| Result | Hardening approvazione, Mac 38/35/14/17 PASS scoped; pipeline locale PASS; nessuna mutazione VPS |
| Working tree | Pulito prima del container |
| RUNTIME_CANDIDATE_SHA | 233ac011228d39ec6dfe1bf68bc461d5920d8ce8 |
| REMOTE_HEAD_AT_EVIDENCE_TIME | 455512354eaf10e6aba7fac14ead6641d192feb8 |
| real_task_commit | 455512354eaf10e6aba7fac14ead6641d192feb8 |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

Evidence: [Rapporto](../orchestrator/evidence/2026-12-11-artifact-approval-hardening/REPORT.md) · [Inbox](../orchestrator/inbox/2026-12-11_1448_riepilogo_gis-artifact-approval-hardening.md).

## B. RIEPILOGO

# GIS-ARTIFACT-RELEASE-A — hardening autorità e handoff

Data UTC: 2026-12-11T14:48:03+00:00. [Rapporto](../orchestrator/evidence/2026-12-11-artifact-approval-hardening/REPORT.md) · [Candidato](../hosting/gis-runtime-artifact/INTEGRATION-CANDIDATE.md).

1. Decisione operatore: completare migrazione definitiva, eliminare debito tecnico, nessun workaround; GIS-only e RDC-first vincolanti. Handoff dopo questo pass, non ricominciare.
2. Approval ora lega identità candidata e baseline completa; publisher richiede reader esplicito separato, senza fallback a record nella propria directory scrivibile. ProtectedApprovalReader controlla UID emittente distinto, path assoluto e antenati, dirfd/O_NOFOLLOW, metadata e digest record. FixtureApprovalReader same-UID esclusivamente test-only, da escludere da produzione. Non emette approvazioni reali o installa servizi.
3. Mac scoped: modello 38/38, publisher 35/35, confine autorità 14/14 (metadata foreign-UID simulati), intake 17/17; integrazione locale GitHub reale e HTTP loopback publish338/rollback337 SHA/byte esatti, quattro asset e sei path privati negati per scenario. Approvazione/readiness HTTPS sintetiche. Precedenti Linux sandbox 64/64 riferiti a codice precedente; nuovo delta Linux e reale separazione UID/ACL/mount non qualificati. Review GPT in-pass circoscritta, non review indipendente o sostitutiva completa.
4. Gate AUTHORITY_BASELINE_BINDING_PASS_SCOPED / PROTECTED_APPROVAL_READER_MAC_FIXTURE_PASS_SCOPED / PRODUCTION_CHANNEL_BLOCKED / INFRA_MIGRATION_NOT_QUALIFIED / DEPLOY HOLD. NEXT: qualificare reale autorità/UID/ACL/mount, trasporto autenticato/entrypoint, review intero candidato e Linux del delta, manifest configurazione GIS-only, backup/rollback e parità dei due origin; nessun intervento fuori scope o bypass delle precedenti restrizioni. Preflight amministrativo e SSH ordinario interattivo già acquisiti; non ripetere senza necessità di freschezza. Migrazione inizialmente 337 immutata, poi 338 e QA prevista, solo dopo gate PASS.
5. Nessuna modifica al VPS o al runtime; Build338 SHA ed5878f9d37eecc4aa4309bc7fed51609904e5636558a3da838ba0c9f39cb9d0 invariato. Cartografie/cache HOLD separate; P0 non applicato, DTM HOLD. Primo controllo pubblicazione arrestato prima di scrivere per parser porcelain; corretto, perimetro esatto verificato. Task commit 455512354eaf10e6aba7fac14ead6641d192feb8, HEAD/origin/main/ls-remote identici, hash codice e runtime verificati, working tree pulito prima del container. F3 container PENDING_SELF_REFERENCE, verifica finale EXTERNAL_ONLY.

## C. OUTPUT GIT PRE-CONTAINER

```text
git log -5 --oneline
4555123 feat(gis): bind release approval to baseline and separate authority reader
b4c0a09 docs: autosync RDC-first rule
230128b docs(gis): adopt RDC-first operator interaction rule
bed2878 docs: autosync operator preflight and ordinary SSH transport evidence
e7da104 docs(gis): attest operator preflight and ordinary interactive RDC SSH test
git rev-parse HEAD
455512354eaf10e6aba7fac14ead6641d192feb8
git rev-parse origin/main
455512354eaf10e6aba7fac14ead6641d192feb8
git ls-remote origin refs/heads/main
455512354eaf10e6aba7fac14ead6641d192feb8	refs/heads/main
git branch --show-current
main
git status --short
(empty)
```
