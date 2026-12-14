# Revisione del controllo di pubblicazione 345

14 dicembre 2026, Amman · DELICATO · REVIEW_GPT_SOSTITUTIVA_PASS_SCOPED · EXTERNAL_REVIEW_POST_HOC_PENDING · [Rapporto](REPORT.md)

## Oggetto

Confronto dei controlli con la [base delle prove](https://github.com/mrhz1973/cursor-coordinate-converter/commit/749b14d3c4578e4ace9ef9c5da1c204ffbfad4c7). Le [prove della 345 e della 337E](../2026-12-14-gis-compact-recovery-345/REVIEW.md) sono vincolate con i risultati dell’integrazione. La nuova regola riusa la verifica storica della 344 e non concede alla 344 un percorso di pubblicazione. Il vettore di identità include commit, blob, impronta, dimensione, numero e identificativo del programma. La sola famiglia numerica 337 non identifica la copia di emergenza.

## Esito del controllo

1. La base della migrazione resta l’originale. La ricostruzione dai byte originali coincide con la 337E verificata separatamente e funziona senza disponibilità del ramo remoto. Il registro del primo passaggio richiede la copia esatta e rifiuta la versione precedente del registro. I percorsi sono fissi e privati. Le [prove delle interruzioni](../2026-12-14-gis-v2-main-345/recovery-mac.json) includono la perdita o modifica di ciascuna copia, errori dopo la sostituzione e dopo l’aggiornamento dello stato, una seconda interruzione e il rifiuto di una verifica inconcludente.
2. Il [controllo della prima decisione](../../../hosting/gis-runtime-artifact/test_build345_first_release.py) ha verificato separatamente le basi originali e di emergenza. Il riconoscimento di una 337E già attiva richiede una decisione riferita a quell’identità e una verifica della risposta. Non rende la 337E un aggiornamento ordinario. Il blocco dopo errore e la riabilitazione indipendente restano invariati.
3. I [risultati Mac](QA-MAC.json) riguardano i file preparati in una cartella temporanea, con impronte verificate. Corretto un nome di ricevuta nel nuovo controllo, letto l’HTML dall’oggetto Git del checkout parziale e caricato esplicitamente il controllo nuovo nella prova diretta. I tentativi preparatori incompleti non sono conteggiati. Il controllo di laboratorio della transazione è stato esteso dopo la prima ricevuta per provare anche un passaggio diretto con la nuova regola, indipendente dal rientro dopo errore. Il pubblicatore e la ricetta 337E sono rimasti identici a quelli delle prove di interruzione.
4. Il server di prova ha servito la 337, la 345 e la 337E sullo stesso percorso in momenti distinti. Le sei risorse pubbliche restano le stesse. Nessun ramo è stato esposto come sito di collaudo. L’identità reale dell’operatore non è stata usata per firmare.

## Riproduzione mirata

Su un checkout sincronizzato, da utente ordinario su Mac, impostare TMAR_FIXTURE_SOURCE alla radice del checkout e TMAR_FIXTURE_MAIN al commit corrente già verificato. I controlli seguenti si eseguono dalla cartella [gis-runtime-artifact](../../../hosting/gis-runtime-artifact/production-candidate/PROCEDURE.md) per la revisione corrispondente. La prova delle interruzioni usa gli oggetti Git della 337 e della 345.

```text
python3 -E -s -S -B test_build345_first_release.py
python3 -E -s -S -B test_offline_recovery345.py
python3 -E -s -S -B test_phase2_transition.py
python3 -E -s -S -B test_production_candidate.py
python3 -E -s -S -B test_release_authority.py
python3 -E -s -S -B v2/check_layout.py
python3 -E -s -S -B v2/qualify_main341.py --recovery-345
```

## Limiti

Verifica interna. Restano aperti i rischi delle vecchie schede, delle richieste della 337 originale e dei profili chiusi o senza salvataggio riuscito. L’errore precedente nei tempi di pausa su simulatore resta senza causa dimostrata. Le prove di errore forzato verificano il recupero. Non costituiscono una prova di continuità GPS in background. Nessuna installazione, qualifica reale sul VPS o firma di produzione. Fase 2 sospesa, R2 in STOP.
