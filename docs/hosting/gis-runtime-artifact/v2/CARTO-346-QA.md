# CARTO Voyager desktop 346

Verifica locale su macOS con WebKit, origine temporanea condivisa e rete esterna bloccata. La prova apre 337, 346, 337 e 346 in viste distinte. Crea una traccia e un waypoint sintetici nella 337, verifica i dati dopo ogni riapertura, salva una chiave fittizia dalla 346 e verifica che persista separatamente dai dati e dai file esportati da GIS.

- Baseline 337, SHA-256 `40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960`.
- Candidata 346, SHA-256 `ea31cb68d3ef6a0b9d40027ef0af78a94df651f902c73fd143b3150765738d77`.
- Esito `CARTO_WEB_QUALIFICATION_PASS 337 346 337 346`.

```sh
work=$(mktemp -d)
git show '02b5a7b80305057300b66047eaa940a59127281e:coordinate_converter Claude.html' > "$work/337.html"
git show '1ff5465fcbea80647a17ccb2374a24a9e6f45ea9:coordinate_converter Claude.html' > "$work/346.html"
xcrun swiftc -warnings-as-errors -module-cache-path "$work/cache" \
  docs/hosting/gis-runtime-artifact/v2/CartoReleaseCheck.swift -o "$work/check"
"$work/check" "$work/337.html" "$work/346.html"
```

La prova locale non attesta il funzionamento del canale di rilascio, l’autorizzazione firmata della 346 o la risposta di CARTO a una chiave reale. Sul VPS resta la 337 e la regola di prima pubblicazione resta vincolata alla 345. [Transizione amministrativa](../production-candidate/PHASE2-TRANSITION.md).
