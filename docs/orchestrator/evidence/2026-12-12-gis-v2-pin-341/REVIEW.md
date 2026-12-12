# Review GPT sostitutiva · Regola della prima pubblicazione

12 dicembre 2026 · DELICATO · REVIEW_GPT_SOSTITUTIVA_PASS_SCOPED · REVIEW ESTERNA POST-HOC PENDING

[Delta, prove e limiti](REPORT.md) · [Review prodotto sui medesimi byte](../2026-12-12-gis-v2-consent/REVIEW.md) · [Autorizzazione candidata](../../../hosting/gis-runtime-artifact/release_authority.py)

Revisione interna del solo cambiamento nel repository. Nessun revisore esterno o assenso umano sul rilascio. La verifica della configurazione finale e la revisione del servizio completo restano aperte.

| Area | Verifica del cambiamento |
| --- | --- |
| Identità | Prima release esatta dopo la 337. Commit sorgente e merge sono distinti. Un commit con lo stesso HTML non sostituisce quello approvato. Controllati dimensione, SHA-256, oggetto Git, numero e identificativo della build. |
| Provenienza | La verifica della 339 separa la lettura storica dal controllo sulla HEAD corrente. Il verificatore attivo controlla la 341 su main, i genitori del merge, le 18 modifiche e la sequenza inversa fino alla 337. Le prove restano identiche fra commit vincolato e HEAD. |
| Decisione | Restano obbligatori il controllo Ed25519 indipendente, la validità temporale, le autorizzazioni, il digest della configurazione, la ricevuta di migrazione e la disponibilità della base. Le 21 impronte richieste rientrano nel limite di 32. Invariati i limiti di dimensione. La funzione che verifica le prove restituisce release_authorized falso. |
| Regressioni | Escluse come basi anche 339 e 340, oltre alla 338. Il test delle pubblicazioni successive usa solo byte sintetici fuori dall’intervallo riservato. Nessun nuovo numero di build assegnato al prodotto. La prova di ingresso e quella della firma sintetica restano distinte. |
| Superficie e dati | Aggiunto un solo modulo di verifica al manifest. Nessun cambiamento a unità, servizio statico, percorsi pubblici, chiavi di archivio, localizzazione, GPS o runtime. Sei risorse identiche dopo il ritorno alla 337 in laboratorio. |
| Recupero | La decisione deve includere anche la [segnalazione di incoerenza](../2026-12-12-gis-v2-single/fallback-win.json). Il recupero dei file non risolve il comportamento di rete della 337. Prima del rilascio effettivo occorre valutare quel rischio e il recupero dei dati dei dispositivi. |

Il [manifest](../../../hosting/gis-runtime-artifact/production-candidate/MANIFEST.json) conserva production_authorized e first_release.authorization falsi e release_hold vero. La sola idoneità dei byte della 341 non attiva l’emittente, il publisher o la migrazione. R2 in STOP.
