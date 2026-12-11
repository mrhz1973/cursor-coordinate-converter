# GIS-ARTIFACT-RELEASE-A — identificazione esatta delega legacy

11/12/2026. HEAD ingresso 6b7f27627a654ac7be8dad7b1c202c9899b5daf6 verificata via git ls-remote. Operatore autenticato nella propria sessione SSH amministrativa VPS e richiede esplicitamente inserimento dei comandi di lettura. RDC Mac verifica finestra/scheda Terminale e prompt root@ubuntu; esegue soltanto il censimento richiesto, acquisisce risultato delimitato. Primo tentativo di lettura scheda errore AppleScript, corretto; un temporaneo CONFLICT del connettore, poi comando consegnato e receipt acquisita. Nessuna operazione di produzione precedentemente rifiutata ritentata, nessuna mutazione del VPS.

```text
Matching Defaults entries for tmar-gis-deploy on ubuntu:
    env_reset, mail_badpass,
    secure_path=/usr/local/sbin\:/usr/local/bin\:/usr/sbin\:/usr/bin\:/sbin\:/bin\:/snap/bin,
    use_pty

User tmar-gis-deploy may run the following commands on ubuntu:
    (root) NOSETENV: NOPASSWD: /usr/local/sbin/tmar-gis-release
/etc/sudoers.d/tmar-gis-deploy:1:tmar-gis-deploy ALL=(root) NOPASSWD: NOSETENV:/usr/local/sbin/tmar-gis-release
```

Esito: individuata concessione GIS dedicata nel file /etc/sudoers.d/tmar-gis-deploy. Il risultato di sudo -l non riporta altre concessioni a tale account. Non è ancora verificata integralmente la composizione e ripristinabilità del file, non è stato modificato o ritirato il grant. LEGACY_CHANNEL_TRANSITION_REQUIRED: non intervenire su sudo generale, SSH, altri servizi o configurazioni condivise; preservare rollback. PRODUCTION_CHANNEL_BLOCKED e INFRA_MIGRATION_NOT_QUALIFIED restano aperti, nessuna installazione o deploy. La capacità attestata di inserire il blocco read-only in Terminale non qualifica automaticamente un percorso amministrativo mutante né annulla precedenti rifiuti. Non ripetere il censimento appena acquisito, non attribuire PASS di migrazione.

Build337 ultima LIVE attestata; Build339 candidata invariata; sviluppo 340 sospeso. Nessuna modifica runtime, credenziale o impostazione. NEXT: qualificazione effettiva e consentita della procedura GIS-only, review, manifest, trust indipendente e cutover 337 con rollback/parità; poi 339.
