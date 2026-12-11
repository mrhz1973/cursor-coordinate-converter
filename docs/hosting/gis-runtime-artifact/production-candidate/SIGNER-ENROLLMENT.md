# GIS — identità firmataria indipendente

12/12/2026, circa 01:17 Amman. L'operatore approva la proposta di detenere l'autorità di firma dei rilasci, distinta dall'identità SSH del proponente. L'approvazione di questa scelta non costituisce una firma di rilascio, una qualifica del canale amministrativo o autorizzazione alla Build339 LIVE.

HEAD ingresso df4244b5bfb52018378fd12f1a27d5f016015649 verificata nativamente sul Mac. OpenSSH_10.5p1 disponibile. Percorsi della chiave dedicata `~/.ssh/tmar-gis-release-authority_ed25519` e `.pub` assenti, directory .ssh presente. Nessun materiale chiave generato, trasferito o installato.

## Enrollment

L'operatore genera personalmente dal Terminale Mac una chiave Ed25519 dedicata, protetta con passphrase non vuota, distinta dalle chiavi SSH esistenti. La passphrase non viene comunicata alla chat o ai connettori. Non memorizzarla in script, repository, automazioni o sul VPS. Non usare chiavi prive di passphrase, non caricare automaticamente la chiave in un agente, non riutilizzare credenziali SSH. La chiave privata non deve essere letta o trasferita dall'assistente. L'indipendenza della firma dipende dall'effettivo controllo della passphrase e dalla verifica del contenuto prima di ogni firma.

Dopo generazione: acquisire esclusivamente la chiave pubblica e il fingerprint SHA256, con verifica di formato Ed25519 e corrispondenza alla conferma operatore. Il formato trust previsto da release_authority.py è una sola riga:

`tmar-gis-release-authority ssh-ed25519 <base64 pubblico>\n`

Namespace delle decisioni di release: `tmar-gis-release-v2`. Non usare il namespace per firmare materiale di prova o attestazioni non vere. Nessun record di approvazione reale fino ai gate effettivi. Configurazione trust root-controlled sul VPS, esclusivamente chiave pubblica, da qualificare nel pass amministrativo previsto.

## Gate

PHASE2_SIGNER_OWNER_APPROVED / PHASE2_SIGNER_ENROLLMENT_PENDING. Nessun trust anchor provisionato, nessuna modifica VPS, nessuna Actions. Baseline statica Build337 preservata, candidata 339 invariata, 340 isolata. Restano qualifica canale amministrativo, transizione specifica legacy, effettiva configurazione/isolamento, rollback alla fase1 e attestazioni indipendenti prima della distribuzione.
