'use strict';

// From the checkout root, with Node, Playwright and Microsoft Edge installed:
// node docs/hosting/gis-runtime-artifact/v2/archive349.cjs [path-to-web-349.html] [path-to-web-348.html]
// Supply both paths to exercise rollback with the published 348 and the same IndexedDB profile.
// Optional environment variables: NODE_PATH (Playwright), EDGE_PATH (Edge executable).
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { chromium } = require('playwright');

const SITE = 'https://gis-test.invalid/gis';
const ICON = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');
const ICONS = new Set(['/assets/measure-polygon.png', '/assets/waypoint-map.png']);
const NORTH = 'Caffè Étage Nord';
const SPECIAL = 'Caffè & <Verde>';
const SOUTH = 'Étage Sud TracciaSinteticaConNomeLungoSenzaSpaziPerVerificaMobile';
const GPS = 'Rilevazione déjà vu';
const NAMES = [NORTH, SPECIAL, SOUTH, GPS];
const ROW = '#gpsArchiveRows .gps-archive-row';
const BUILD = 349;

function gpx(name, index) {
  const xmlName = name.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const lat = 1 + index / 10;
  return {
    name: `sintetica-${index}.gpx`, mimeType: 'application/gpx+xml',
    buffer: Buffer.from(`<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="QA" xmlns="http://www.topografix.com/GPX/1/1">
  <trk><name>${xmlName}</name><trkseg>
    <trkpt lat="${lat}" lon="-25.01"/><trkpt lat="${lat + 0.01}" lon="-25.02"/>
  </trkseg></trk>
</gpx>`),
  };
}

function savedRecording() {
  const ts = 1700000000000;
  return {
    name: 'registrazione-sintetica.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({
      kind: 'tmar-gis-gps-recording', schema: 1, id: '00000000-0000-4000-8000-000000000349',
      createdAt: ts, segmentCount: 1,
      config: {
        name: GPS, sampling: { mode: 'and', seconds: 5, metres: 5, accuracy: null },
        style: { color: '#2563eb', lineStyle: 'solid', width: 3, opacity: 0.9, cursor: 'arrow', cursorSize: 24 },
      },
      samples: [0, 1].map(seq => ({
        seq, segment: 0, fix: { lat: 1.8 + seq / 100, lon: -25.03, ts: ts + seq * 6000, accuracy: 5 },
      })),
    })),
  };
}

async function openArchive(page, sha256) {
  const response = await page.goto(SITE, { waitUntil: 'domcontentloaded' });
  assert.ok(response?.ok());
  assert.equal(await response.headerValue('x-qa-artifact-sha256'), sha256);
  await page.waitForFunction(() => typeof gisProfile !== 'undefined' && gisProfile.writable() &&
    !document.body.inert && !document.body.classList.contains('gis-boot') && state.viewCenter);
  assert.deepEqual(await page.evaluate(() => [
    APP_BUILD_NUM, isSecureContext, navigator.onLine, state.forceOffline,
    internetApiFetchAllowed(), globalThis.qaGpsCalls,
  ]), [BUILD, true, false, true, false, 0]);
  await page.locator('[data-role="track-map-toggle"]').click();
  await page.locator('#trackModal[open] #gpsExtendedArchive').waitFor();
  await page.waitForFunction(() => !document.getElementById('gpsArchiveImport').disabled);
}

async function importFiles(page, files) {
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.locator('#gpsArchiveImport').click(),
  ]);
  assert.equal(await chooser.element().getAttribute('id'), 'gpsArchiveFile');
  await chooser.setFiles(files);
  await page.waitForFunction(() => !document.getElementById('gpsArchiveImport').disabled &&
    document.getElementById('gpsArchiveStatus').textContent.startsWith('Importazione completata'));
}

function row(page, name) {
  return page.locator(ROW).filter({ has: page.getByText(name, { exact: true }) });
}

function selection(page, name) {
  return row(page, name).getByRole('checkbox', { name, exact: true });
}

async function assertResults(page, names, total, countWord = 'di') {
  const actual = await page.locator(`${ROW}:visible .gps-archive-name`).allTextContents();
  assert.deepEqual(actual.sort(), [...names].sort(), 'risultati visibili');
  assert.match(await page.locator('#gpsArchiveCount').innerText(),
    new RegExp(`^\\s*${names.length}\\s+${countWord}\\s+${total}(?!\\d)`), 'conteggio dei risultati');
}

function archiveSnapshot(page) {
  return page.evaluate(async () => {
    const journal = createGpsJournal(window);
    const rows = (await journal.list()).filter(row => row.status === 'saved');
    return Object.fromEntries(await Promise.all(rows.map(async row => [row.config.name, {
      visible: row.visible, doc: await journal.snapshot(row.id),
    }])));
  });
}

async function assertVisibility(page, expected) {
  const docs = await archiveSnapshot(page);
  assert.deepEqual(Object.fromEntries(Object.entries(docs).map(([name, entry]) => [name, entry.visible])), expected);
}

async function assertControlsFit(page, expectedRows) {
  const framing = row(page, NORTH).locator('[data-gps-frame="menu"]');
  await framing.click();
  assert.deepEqual(await row(page, NORTH).locator('.gps-archive-framing button:visible')
    .evaluateAll(buttons => buttons.map(button => button.dataset.gpsFrame)), ['all', 'first', 'last']);
  const controls = page.locator(`${ROW} :is(button, select, input):visible`);
  assert.ok(await controls.count() >= 7 * expectedRows + 3, 'controlli presenti nelle righe');
  for (const control of await controls.all()) {
    await control.scrollIntoViewIfNeeded();
    const clipped = await control.evaluate(el => {
      const bounds = el.getBoundingClientRect();
      const container = el.closest('#gpsArchiveRows');
      const range = document.createRange();
      if (el.tagName === 'BUTTON') range.selectNodeContents(el);
      const text = range.getBoundingClientRect();
      const area = container.getBoundingClientRect();
      const tol = 1;
      return bounds.width <= 0 || bounds.height <= 0 || bounds.left < Math.max(0, area.left) - tol ||
        bounds.right > Math.min(innerWidth, area.left + container.clientWidth) + tol ||
        el.scrollWidth > el.clientWidth + tol || el.scrollHeight > el.clientHeight + tol ||
        (el.tagName === 'BUTTON' && (text.left < bounds.left - tol || text.right > bounds.right + tol ||
          text.top < bounds.top - tol || text.bottom > bounds.bottom + tol));
    });
    assert.equal(clipped, false, `controllo troncato: ${await control.evaluate(el => el.getAttribute('aria-label') || el.textContent)}`);
    await control.click({ trial: true });
  }
  await framing.click();
}

async function testSearchAndActions(page, pass) {
  const search = page.locator('#gpsArchiveSearch');
  const show = page.locator('#gpsArchiveShow');
  const hide = page.locator('#gpsArchiveHide');
  const clear = page.locator('#gpsArchiveClear');
  await assertResults(page, NAMES, 4);
  assert.equal(await search.inputValue(), '');
  await assertControlsFit(page, 4);
  pass('controlli completi e accessibili a 1440 px');

  const initialVisibility = { [NORTH]: true, [SPECIAL]: true, [SOUTH]: true, [GPS]: false };
  await assertVisibility(page, initialVisibility);
  await search.fill('CAFFE');
  await assertResults(page, [NORTH, SPECIAL], 4);
  await search.fill('  nOrD   CAFFE  ');
  await assertResults(page, [NORTH], 4);
  await search.fill('VU deJa');
  await assertResults(page, [GPS], 4);
  await clear.click();
  assert.equal(await search.inputValue(), '');
  await assertResults(page, NAMES, 4);
  pass('ricerca per parole con accenti, maiuscole, spazi e reset');

  await selection(page, NORTH).check();
  await selection(page, SPECIAL).check();
  await search.fill('NORD');
  await hide.click();
  await row(page, NORTH).getByRole('button', { name: 'Mostra', exact: true }).waitFor();
  await assertVisibility(page, { ...initialVisibility, [NORTH]: false });
  await search.fill('<verde>');
  await assertResults(page, [SPECIAL], 4);
  assert.equal(await selection(page, SPECIAL).isChecked(), true);
  await hide.click();
  await row(page, SPECIAL).getByRole('button', { name: 'Mostra', exact: true }).waitFor();
  await assertVisibility(page, { ...initialVisibility, [NORTH]: false, [SPECIAL]: false });
  await search.fill('nord');
  assert.equal(await selection(page, NORTH).isChecked(), true);
  await show.click();
  await row(page, NORTH).getByRole('button', { name: 'Nascondi', exact: true }).waitFor();
  await assertVisibility(page, { ...initialVisibility, [SPECIAL]: false });
  pass('Mostra e Nascondi agiscono sulle selezioni visibili e conservano quelle fuori ricerca');

  await search.fill('assente-349');
  await assertResults(page, [], 4);
  const noMatches = page.locator('#gpsArchiveNoMatch');
  assert.equal(await noMatches.isVisible(), true);
  const emptyIt = await noMatches.innerText();
  assert.match(emptyIt, /nessun|nessuna/i);
  assert.equal(await show.isDisabled(), true);
  assert.equal(await hide.isDisabled(), true);
  for (const [lang, countWord, label, noResults] of [
    ['en', 'of', 'Search tracks', /no\s+/i],
    ['fr', 'sur', 'Rechercher des traces', /aucun/i],
    ['it', 'di', 'Cerca tracce', /nessun|nessuna/i],
  ]) {
    await page.evaluate(lang => applyLanguage(lang), lang);
    assert.equal(await search.inputValue(), 'assente-349');
    await assertResults(page, [], 4, countWord);
    assert.match(await noMatches.innerText(), noResults);
    assert.equal(await page.getByRole('searchbox', { name: label, exact: true }).count(), 1);
  }
  pass('ricerca senza corrispondenze e aggiornamento dell’interfaccia in IT, EN e FR');

  await clear.click();
  assert.equal(await selection(page, NORTH).isChecked(), true);
  assert.equal(await selection(page, SPECIAL).isChecked(), true);
  await selection(page, NORTH).uncheck();
  await search.fill('sud');
  assert.equal(await show.isDisabled(), true);
  assert.equal(await hide.isDisabled(), true);
  await search.fill('verde');
  assert.equal(await selection(page, SPECIAL).isChecked(), true);
  const accepted = page.waitForEvent('dialog').then(async dialog => {
    const type = dialog.type();
    await dialog.accept();
    assert.equal(type, 'confirm');
  });
  await Promise.all([accepted, row(page, SPECIAL).getByRole('button', { name: 'Elimina', exact: true }).click()]);
  await row(page, SPECIAL).waitFor({ state: 'detached' });
  await assertResults(page, [], 3);
  await clear.click();
  assert.equal(await show.isDisabled(), true);
  assert.equal(await hide.isDisabled(), true);
  assert.equal(await page.locator(`${ROW} input:checked`).count(), 0);
  await assertResults(page, [NORTH, SOUTH, GPS], 3);
  pass('la rimozione cancella la selezione della traccia e aggiorna il totale');
}

// Check projected points against the real dialog and toolbar, not a copy of
// the bounds algorithm. Keep a reference snapshot across visibility changes.
async function testFrame(page, pass) {
  const route = 'Rotta 180';
  const points = [[1.6,179.8],[1.68,-179.94],[1.45,179.88],[1.49,-179.8]];
  const seg = rows => '<trkseg>' + rows.map(([lat,lon]) =>
    `<trkpt lat="${lat}" lon="${lon}"/>`).join('') + '</trkseg>';
  const file = gpx(route, 0);
  file.buffer = Buffer.from(file.buffer.toString().replace(/<trkseg>[^]*?<\/trkseg>/,
    seg(points.slice(0,2)) + seg(points.slice(2))));
  await importFiles(page, [file]);
  const name = page.locator('#gpsArchiveSearch');
  await name.fill('180');
  const line = row(page, route);
  const button = mode => line.locator('[data-gps-frame="' + mode + '"]');
  const before = await archiveSnapshot(page);
  assert.equal(before[route].doc.segments.length,2);
  await button('menu').click();
  await page.keyboard.press('Escape');
  assert.equal(await button('menu').getAttribute('aria-expanded'), 'false');
  assert.ok(await page.locator('#trackModal[open]').isVisible());
  await line.getByRole('button', {name:'Nascondi',exact:true}).click();
  await line.getByRole('button', {name:'Mostra',exact:true}).waitFor();
  const choose = async (mode,pts) => {
    await button('menu').click();
    await button(mode).click();
    await page.waitForFunction(() => !document.getElementById('gpsArchiveImport').disabled);
    await page.evaluate(() => new Promise(f=>requestAnimationFrame(()=>requestAnimationFrame(f))));
    const g = await page.evaluate(ps => {
      const root = document.getElementById('miniMap'), z=state.mapZoom, center=state.viewCenter;
      const box = el => {const {x,y,width:w,height:h}=el.getBoundingClientRect();return {x,y,w,h}};
      const map=box(root),panel=box(document.getElementById('trackModal')),rail=box(root.querySelector('.tile-ctrls'));
      const projected=ps.map(([lat,lon])=>{
        const pt=gisMapPxAt(root,lat,center.lon+lonShortestDelta(center.lon,lon),center,z,true);
        return [pt.x+map.x,pt.y+map.y];
      });
      return {map,panel,rail,z,center,projected,status:document.getElementById('gpsArchiveStatus').textContent};
    },pts);
    if (process.env.GIS_FRAME_QA) console.log(mode,JSON.stringify(g));
    assert.equal(g.status,'');
    const inside = (r,x,y) => r.x <= x && x <= r.x+r.w && r.y <= y && y <= r.y+r.h;
    for (const [x,y] of g.projected) {
      assert.ok(inside(g.map,x,y)&&!inside(g.panel,x,y)&&!inside(g.rail,x,y),JSON.stringify(g));
    }
    assert.equal(await name.inputValue(),'180');
    return g;
  };
  const all = await choose('all', points);
  assert.ok(all.z>9, 'attraversamento breve del meridiano 180');
  await line.getByRole('button', {name:'Nascondi',exact:true}).waitFor();
  pass('due segmenti a cavallo di 180°, traccia nascosta resa visibile e inquadrata fuori dai comandi');
  const first = await choose('first',[points[0]]);
  const last = await choose('last',[points.at(-1)]);
  assert.equal(first.z,all.z);
  assert.equal(last.z,all.z);
  assert.notDeepEqual(first.center,last.center);
  for(const g of [first,last]) {
    const [[x,y]]=g.projected;
    assert.ok(Math.abs(x-(g.panel.x+g.panel.w+g.rail.x)/2)<1);
    assert.ok(Math.abs(y-(g.map.y+g.map.h/2))<1);
  }
  assert.deepEqual(await archiveSnapshot(page),before);
  pass('partenza e arrivo mantengono lo zoom, i dati di tutti i segmenti e la ricerca');

  await line.getByRole('button', { name: 'Nascondi', exact: true }).click();
  const show = line.getByRole('button', { name: 'Mostra', exact: true });
  await show.waitFor();
  await line.getByRole('button', { name: 'Modifica', exact: true }).click();
  const input = page.locator('#gpsEditName');
  await input.fill('Prova 180');
  await selection(page,route).check();
  await button('menu').click();
  for (const action of [button('first'), show, page.locator('#gpsArchiveShow')]) {
    await action.click();
    await page.waitForFunction(() => !document.getElementById('gpsArchiveImport').disabled);
    assert.match(await page.locator('#gpsArchiveStatus').textContent(),/Prima salva o annulla/);
    assert.ok(await show.isVisible());
    assert.equal(await input.inputValue(),'Prova 180');
  }
  await page.locator('#gpsEditCommit').click();
  await row(page,'Prova 180').waitFor();
  const edited=(await archiveSnapshot(page))['Prova 180'];
  assert.equal(edited.visible,false);
  assert.deepEqual(edited.doc.segments,before[route].doc.segments);
  await selection(page,'Prova 180').uncheck();
  pass('traccia nascosta in modifica, visibilità protetta e salvataggio senza perdere punti');

  const moved=row(page,'Prova 180');
  const view=()=>page.evaluate(()=>[state.mapZoom,state.viewCenter]);
  const old=await view();
  assert.ok(await page.evaluate(()=>trackBrushRequestActivate()));
  await moved.locator('[data-gps-frame="menu"]').click();
  await moved.locator('[data-gps-frame="all"]').click();
  await page.waitForFunction(()=>document.getElementById('gpsArchiveStatus').textContent.includes('Termina lo strumento'));
  assert.equal(await page.evaluate(()=>trackBrushPhase()),'armed');
  assert.deepEqual(await view(),old);
  assert.deepEqual((await archiveSnapshot(page))['Prova 180'],edited);
  await page.evaluate(()=>trackBrushExitToIdle());
  pass('pennello attivo, inquadratura e visibilità invariate');

  await name.fill('');
  file.buffer = Buffer.from(file.buffer.toString().replace('Rotta 180','Meridiano')
    .replace(/<trkseg>[^]*<\/trkseg>/,seg([[1,-179.8],[1.01,-179.8]])));
  await importFiles(page, [file]);
  const meridian = row(page,'Meridiano');
  await meridian.locator('[data-gps-frame="menu"]').click();
  await meridian.locator('[data-gps-frame="all"]').click();
  await page.waitForFunction(()=>!document.getElementById('gpsArchiveImport').disabled);
  assert.ok((await view())[0]>12, 'una traccia a longitudine costante non deve aprire il mondo');
  pass('inquadratura di una traccia nord-sud lunga circa un chilometro');
}

async function rollbackArchive(context, before, pass) {
  const base=readFileSync(process.argv[3]);
  assert.equal(createHash('sha256').update(base).digest('hex'),
    '2fe8df8da38722fbb6cc5d10fc08c00b6d5c8a894c3c7da339580dd110f04fe3');
  const old=await context.newPage();
  old.on('pageerror', error=>assert.fail(error.message));
  await old.route(SITE,route=>route.fulfill({contentType:'text/html; charset=utf-8',body:base}));
  await old.goto(SITE,{waitUntil:'domcontentloaded'});
  await old.waitForFunction(()=>typeof gisProfile!=='undefined' && gisProfile.writable() &&
    !document.body.inert && !document.body.classList.contains('gis-boot') && state.viewCenter);
  assert.equal(await old.evaluate(()=>APP_BUILD_NUM),348);
  await old.locator('[data-role="track-map-toggle"]').click();
  await old.waitForFunction(()=>!document.getElementById('gpsArchiveImport').disabled);
  assert.deepEqual(await archiveSnapshot(old),before);
  assert.equal(await old.evaluate(()=>globalThis.qaGpsCalls),0);
  await old.close();
  pass('ritorno reale alla 348 nello stesso profilo, cinque documenti e visibilità integri');
}

async function run() {
  const html = readFileSync(process.argv[2] || 'coordinate_converter Claude.html');
  const sha256 = createHash('sha256').update(html).digest('hex');
  const errors = [], network = [], cases = [];
  const browser = await chromium.launch({
    ...(process.env.EDGE_PATH ? { executablePath: process.env.EDGE_PATH } : { channel: 'msedge' }),
    headless: true,
    args: ['--disable-background-networking', '--host-resolver-rules=MAP * ~NOTFOUND',
      '--proxy-server=http://127.0.0.1:1', '--proxy-bypass-list=<-loopback>'],
  });
  let page;

  async function createProfile() {
    const context = await browser.newContext({
      locale: 'it-IT', offline: true, serviceWorkers: 'block', viewport: { width: 1440, height: 900 },
    });
    context.setDefaultTimeout(10000);
    await context.route('**/*', route => {
      const request = route.request();
      const url = new URL(request.url());
      if (request.url() === SITE && request.method() === 'GET' && request.isNavigationRequest()) {
        return route.fulfill({
          contentType: 'text/html; charset=utf-8', headers: { 'x-qa-artifact-sha256': sha256 }, body: html,
        });
      }
      if (url.origin === new URL(SITE).origin && ICONS.has(url.pathname) &&
          request.method() === 'GET' && request.resourceType() === 'image') {
        return route.fulfill({ contentType: 'image/png', body: ICON });
      }
      network.push(request.url());
      return route.abort('internetdisconnected');
    });
    await context.routeWebSocket('**/*', socket => {
      network.push(socket.url());
      return socket.close();
    });
    await context.addInitScript(() => {
      globalThis.qaGpsCalls = 0;
      function denyPosition(_success, failure) {
        globalThis.qaGpsCalls += 1;
        failure?.({ code: 1, message: 'Geolocation disabled for QA' });
        return 1;
      }
      Object.defineProperty(navigator, 'geolocation', {
        value: { getCurrentPosition: denyPosition, watchPosition: denyPosition, clearWatch() {} },
      });
    });
    return context;
  }

  async function start(context, width, height) {
    page = await context.newPage();
    await page.setViewportSize({ width, height });
    if (width === 390) {
      const mobile = await context.newCDPSession(page);
      await mobile.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 3, mobile: true });
      await mobile.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
      await mobile.send('Network.emulateNetworkConditions', {
        offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0,
      });
    }
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await openArchive(page, sha256);
    assert.deepEqual(await page.evaluate(() => [innerWidth, matchMedia('(pointer: coarse)').matches]),
      [width, width === 390]);
  }

  function pass(label) {
    assert.deepEqual(network, [], 'richieste esterne intercettate');
    assert.deepEqual(errors, [], 'errori di pagina o di console');
    cases.push(label);
    console.log('PASS', label);
  }

  try {
    const context = await createProfile();
    await start(context, 1440, 900);
    await importFiles(page, [NORTH, SPECIAL, SOUTH].map(gpx));
    await importFiles(page, savedRecording());
    for (const name of NAMES) await row(page, name).waitFor();
    const imported = await archiveSnapshot(page);
    assert.equal(imported[GPS].doc.kind, 'tmar-gis-gps-recording');
    assert.equal(imported[GPS].doc.samples.length, 2);
    for (const name of [NORTH, SPECIAL, SOUTH]) {
      assert.equal(imported[name].doc.kind, 'tmar-gis-spatial-track');
      assert.equal(imported[name].doc.segments[0].points.length, 2);
    }
    pass('tre GPX e una registrazione GPS sintetica importati da Traccia');
    await testSearchAndActions(page, pass);
    await testFrame(page, pass);

    const beforeRestart = await archiveSnapshot(page);
    await page.locator('#gpsArchiveSearch').fill('deja');
    await assertResults(page, [GPS], 5);
    await selection(page, GPS).check();
    assert.equal(await page.evaluate(() => globalThis.qaGpsCalls), 0);
    await page.close();
    if (process.argv[3]) await rollbackArchive(context, beforeRestart, pass);

    await start(context, 390, 844);
    for (const name of [NORTH, SOUTH, GPS]) await row(page, name).waitFor();
    assert.equal(await page.locator('#gpsArchiveSearch').inputValue(), '');
    await assertResults(page, [NORTH, SOUTH, GPS, 'Prova 180', 'Meridiano'], 5);
    assert.deepEqual(await archiveSnapshot(page), beforeRestart);
    pass('riapertura in una nuova scheda con tracce e visibilità persistenti e ricerca vuota');
    await assertControlsFit(page, 5);
    await page.locator('#gpsArchiveSearch').fill('deja');
    await row(page,GPS).locator('[data-gps-frame="menu"]').click();
    await row(page,GPS).locator('[data-gps-frame="last"]').click();
    await page.waitForFunction(()=>!document.getElementById('gpsArchiveImport').disabled);
    const compact=await page.evaluate(()=>[gisPanelIsMinimized('trackModal'),state.viewCenter,state.mapZoom,
      document.getElementById('gpsArchiveStatus').textContent]);
    if (process.env.GIS_FRAME_QA) console.log('compact',compact);
    assert.equal(compact[3],'');
    assert.ok(Math.abs(compact[1].lat-1.81)<0.4 && Math.abs(compact[1].lon+25.03)<0.4);
    assert.equal(await page.evaluate(() => globalThis.qaGpsCalls), 0);
    await context.close();
    pass('controlli completi e accessibili a 390 px, nessuna rete e nessuna richiesta GPS');
    console.log(JSON.stringify({ build: BUILD, sha256, edge: browser.version(), cases: cases.length, network, errors }));
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
