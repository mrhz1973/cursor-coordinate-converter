# Build337 - accesso SSH ripristinato, preflight PASS

07/12/2026. Operatore: sessione SSH pubblica riuscita senza password da Dell Rugged, identita dedicata, host key verificata, login Ubuntu 15:39:34 UTC. Verifica automatizzata successiva: hostname ubuntu, account tmar-gis-deploy; sudo -n -l limita NOPASSWD / NOSETENV a /usr/local/sbin/tmar-gis-release. Hash helper v2 approvato: 0944d2e356a08862c22822d130f4679045fc199355a816812fcfb5f3180944cd.
Status iniziale: HEAD 5db5309eea2b777bdf27ab44c5762b99b8545a12, SHA256 0217ce0383e0aee03619111c6f072cc4ce7938ad50eeb06d87419eba583ebf90, active.

Preflight effettivo: TMAR_GIS_PREFLIGHT_PASS, BASE 5db5309eea2b777bdf27ab44c5762b99b8545a12, TARGET 7c59793b721f30642fe606c80ef73bf16a9e9ded, candidato SHA256 40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960; SSH exit 0. Primo tentativo preflight non attestato per disconnessione tunnel; secondo con ricevuta completa. Comando deploy bloccato dal controllo piattaforma, senza ricevuta di esecuzione. Status successivo conferma esattamente Build336, stesso HEAD/hash, servizio active. Nessun backup nuovo, restart, deploy o ABQA LIVE 337 attribuito a questo pass.

Percorso pubblico Windows con identita esplicita verificato. SSH Tailscale non qualificato. Nessun cambio chiavi, agent, firewall, ACL o privilegi; nessun bypass. Autenticazione corrente Mac non riconfermata. [Runbook](../../../hosting/gis-deploy-access.md). Dopo aggiornamento documentale main: ripreflight sul nuovo target, senza ripetere QA candidata/review. P0 non applicato, DTM HOLD.
