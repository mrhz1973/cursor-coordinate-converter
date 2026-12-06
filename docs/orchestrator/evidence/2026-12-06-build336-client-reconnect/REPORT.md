# Build336 — ripristino connettività client e gate residuo

06/12/2026. HEAD main 91ab30bf440460d583a563078cea77914f4f96d3 verificata; runtime VPS 5db5309eea2b777bdf27ab44c5762b99b8545a12, SHA256 0217ce0383e0aee03619111c6f072cc4ce7938ad50eeb06d87419eba583ebf90, servizio active. Nessuna modifica runtime o deploy.

- Tailscale risultava Stopped su entrambi i client, con configurazione preesistente. Riattivato con up ordinario; nessuna modifica ACL/account/exit node o configurazione VPS. Mac e Windows Running, peer VPS online, ping tramite DERP(mad), connessione diretta non stabilita.
- Windows: download HTTPS canonico con TLS e compressione, HTTP 200, 2.825.990 byte compressi, 1,998038 s; file decodificato SHA256 esattamente uguale a Build336. Prova di integrità del trasporto, non browser QA.
- Preparazione ed esecuzione del driver LIVE Windows: comando rifiutato dal connettore (Command not allowed), nessuna esecuzione o attestazione browser; nessun tentativo di aggiramento.
- Mac: dopo riattivazione timeout risoluzione hostname; successivo tentativo con resolve non ha prodotto ricevuta verificabile. Nuovo controllo diretto HTTPS HTTP 200, curl exit 18, 2.783.265 byte compressi in 6,986520 s; documento incompleto. Mac client Running, peer visibile online via relay, nessuna connessione diretta confermata.
- ABQA LIVE resta INCOMPLETE, nessun PASS operatore. Il nuovo dato utile è il trasferimento completo Windows, non una certificazione di stabilità generalizzata. NEXT esecuzione del driver browser tramite modalità normalmente autorizzata su client con trasferimento completo; non ripetere comando rifiutato o tentativi identici su percorso invariato. HUD mobile, timer e tema desktop non ancora implementati. P0/DTM invariati.
