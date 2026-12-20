# LAST_EXECUTION_REPORT

## A · GIS V2 · 20 dicembre 2026, Amman

| Campo | Valore |
| --- | --- |
| BLOCK | GIS-ARTIFACT-RELEASE-A · Consegna condivisa Mac e Windows |
| GATE | Controllo in lettura riuscito da due computer. Nessuna decisione firmata |
| NEXT | Qualifica del firmatario indipendente, poi decisioni distinte per 345 e 346 |
| Runtime LIVE | 337 statica · 02b5a7b80305057300b66047eaa940a59127281e · byte e TLS verificati |
| RUNTIME_CANDIDATE_SHA | 1ed89672d82b1e6c1fa552da537775c89cc4349f |
| Build / ID / blob | 345 · GIS-GPS-RECOVERY-A · e46960b9cbf67061494da8f61af2447f26ad560d |
| Successiva | 346 CARTO sul ramo dedicato · runtime 1ff5465fcbea80647a17ccb2374a24a9e6f45ea9 |
| Riscontri | [Rapporto](../orchestrator/evidence/2026-12-20-gis-consegna-condivisa/REPORT.md) · [Ripresa](../orchestrator/inbox/2026-12-20_1818_gis-consegna-condivisa.md) |
| Working tree | Mac e Windows puliti al controllo iniziale |
| real_task_commit | fe5187c39bc1575a756ec77b57487c2e613fea10 |
| REMOTE_HEAD_AT_EVIDENCE_TIME | fe5187c39bc1575a756ec77b57487c2e613fea10 |
| previous_report_container | fe5187c39bc1575a756ec77b57487c2e613fea10 |
| docs/report HEAD | PENDING_SELF_REFERENCE |
| current_report_container | PENDING_SELF_REFERENCE |
| final_remote_head_after_report_push | EXTERNAL_ONLY |

## B · Riepilogo

1. Il titolare autorizza la configurazione iniziale di un firmatario indipendente per GIS web. Nessun servizio di firma già registrato oltre all'identità personale.
2. Client Mac e Windows verificati sul VPS. Superate 15 prove del mittente, 6 di avvio e 7 di possesso della chiave con dati temporanei. Mac e VPS hanno verificato la candidata 345 e gli 86 file.
3. 337 integra via HTTPS dal Mac con compressione. Rilevato un trasferimento incompleto senza compressione. Percorso web privato dal PC ancora offline. Nessun invio al publisher.
4. Nessuna variazione al trust, ai quattro backup, all'iPhone 0.19 o ad altri servizi. 346 su ramo dedicato. Nessuna chiave CARTO acquisita, zero Actions.

## C · Output Git prima del checkpoint

```text
fe5187c GIS: bound shared SSH delivery, preflight sparse HTML and verify public key possession separately [skip ci]
5cf35a6 GIS: use one tested launcher on macOS and Git for Windows [skip ci]
0bce90b GIS: share signed delivery and durable claim on VPS for Mac and Windows [skip ci]
81e99c8 GIS: clarify routine web release consent and testing on the live VPS [skip ci]
db59d56 GIS: record paused delivery, desktop checks and operator workflow preference [skip ci]
fe5187c39bc1575a756ec77b57487c2e613fea10
fe5187c39bc1575a756ec77b57487c2e613fea10
main
fe5187c39bc1575a756ec77b57487c2e613fea10	refs/heads/main
```
