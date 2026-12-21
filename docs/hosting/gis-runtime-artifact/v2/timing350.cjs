'use strict';

// From the checkout root, with Node, Playwright and Microsoft Edge installed:
// node docs/hosting/gis-runtime-artifact/v2/timing350.cjs [path-to-web-350.html]
// Optional environment variables: NODE_PATH (Playwright), EDGE_PATH (Edge executable).
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { chromium } = require('playwright');

const BUILD = 350;
const SITE = 'https://gis-test.invalid/gis';
const ORIGIN = new URL(SITE).origin;
const ICON = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');
const ICONS = new Set(['/assets/measure-polygon.png', '/assets/waypoint-map.png']);
const ROW = '#gpsArchiveRows .gps-archive-row';
const MIDNIGHT = 'Traversée Caffè & <Nord>';
const PARTIAL = 'Circuito Caffè a metà';
const REVERSED = 'Sentiero Étage FuoriOrdinePerVerificaMobile';
const GPS = 'Rilevazione déjà vu';
const NAMES = [MIDNIGHT, PARTIAL, REVERSED, GPS];
const MIDNIGHT_TIMES = [
  ['2026-01-14T22:58:50.125Z', '2026-01-14T22:59:00Z', '2026-01-14T23:59:00+01:00', '2026-01-14T22:59:59.975Z'],
  ['2026-01-14T23:00:00Z', '2026-01-14T23:00:59.999Z', '2026-01-14T23:01:10.400Z'],
  ['2026-01-14T23:01:20Z', '2026-01-14T23:02:05.900Z'],
];
const PARTIAL_TIMES = [
  ['2026-01-15T10:00:02.500Z', null, '2026-01-15T10:03:12Z'],
  ['2026-01-15T10:04:05Z', '2026-01-15T10:04:06Z'],
];
const REVERSED_TIMES = [['2026-01-15T10:13:30Z', '2026-01-15T10:13:10Z']];
const GPS_TIMES = ['2026-03-29T00:59:40.250Z', '2026-03-29T01:00:10.750Z', '2026-03-29T01:00:35.125Z'];

function gpx(name, index, segments) {
  const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  let point = 0;
  const tracks = segments.map(segment => `<trkseg>${segment.map(time => {
    const lat = (1 + index / 10 + point++ / 1000).toFixed(3);
    return `<trkpt lat="${lat}" lon="-25.01">${time === null ? '' : `<time>${escape(time)}</time>`}</trkpt>`;
  }).join('')}</trkseg>`).join('');
  return {
    name: `sintetica-orari-${index}.gpx`, mimeType: 'application/gpx+xml',
    buffer: Buffer.from(`<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="QA" xmlns="http://www.topografix.com/GPX/1/1">
  <trk><name>${escape(name)}</name>${tracks}</trk>
</gpx>`),
  };
}

function savedRecording() {
  return {
    name: 'registrazione-orari-sintetica.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({
      kind: 'tmar-gis-gps-recording', schema: 1, id: '00000000-0000-4000-8000-000000000350',
      createdAt: Date.parse(GPS_TIMES[0]), segmentCount: 1,
      config: {
        name: GPS, sampling: { mode: 'and', seconds: 5, metres: 5, accuracy: null },
        style: { color: '#2563eb', lineStyle: 'solid', width: 3, opacity: 0.9, cursor: 'arrow', cursorSize: 24 },
      },
      samples: GPS_TIMES.map((time, seq) => ({
        seq, segment: 0, fix: { lat: 1.8 + seq / 100, lon: -25.03, ts: Date.parse(time), accuracy: 5 },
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
    internetApiFetchAllowed(), Intl.DateTimeFormat().resolvedOptions().timeZone, globalThis.qaGpsCalls,
  ]), [BUILD, true, false, true, false, 'Europe/Rome', 0]);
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

async function assertSearchResults(page, names) {
  const actual = await page.locator(`${ROW}:visible .gps-archive-name`).allTextContents();
  assert.deepEqual(actual.sort(), [...names].sort(), 'risultati visibili della ricerca');
  assert.match(await page.locator('#gpsArchiveCount').innerText(), new RegExp(`^\\s*${names.length}\\s+di\\s+4(?!\\d)`));
}

function archiveSnapshot(page) {
  return page.evaluate(async () => {
    const journal = createGpsJournal(window);
    const rows = (await journal.list()).filter(entry => entry.status === 'saved');
    return Object.fromEntries(await Promise.all(rows.map(async entry => [entry.config.name, {
      visible: entry.visible, doc: await journal.snapshot(entry.id),
    }])));
  });
}

async function openTiming(page, name) {
  const track = row(page, name);
  const button = track.locator('button[data-gps-times]');
  const panel = track.locator('[data-time-panel]');
  assert.equal(await panel.count(), 1, `pannello orari di ${name}`);
  assert.equal(await button.getAttribute('aria-expanded'), 'false', `stato iniziale di ${name}`);
  assert.equal(await panel.isVisible(), false, `pannello inizialmente chiuso di ${name}`);
  await button.click();
  assert.equal(await button.getAttribute('aria-expanded'), 'true', `stato aperto di ${name}`);
  await panel.waitFor({ state: 'visible' });
  return { button, panel };
}

async function closeTiming({ button, panel }) {
  await button.click();
  assert.equal(await button.getAttribute('aria-expanded'), 'false');
  assert.equal(await panel.isVisible(), false);
}

async function assertStats(panel, expected, label) {
  for (const [key, value] of Object.entries(expected)) {
    const stat = panel.locator(`[data-time-stat="${key}"]`);
    if (value === null && await stat.count() === 0) continue;
    assert.equal(await stat.getAttribute('data-value'), value === null ? null : String(value), `${label} · ${key}`);
    if (value !== null) assert.ok(await stat.isVisible(), `${label} · ${key} visibile`);
  }
}

async function assertBounds(panel, start, end) {
  assert.equal(await panel.locator('input[type="datetime-local"][data-time-start]').inputValue(), start);
  assert.equal(await panel.locator('input[type="datetime-local"][data-time-end]').inputValue(), end);
}

async function applyRange(panel, start, end) {
  await panel.locator('[data-time-start]').fill(start);
  await panel.locator('[data-time-end]').fill(end);
  await panel.locator('[data-time-apply]').click();
}

async function assertNote(panel, label, pattern) {
  const note = panel.locator('[data-time-note]');
  assert.ok(await note.isVisible(), `${label} · avviso visibile`);
  assert.match((await note.innerText()).trim(), pattern, `${label} · testo dell’avviso`);
}

async function assertControlsFit(page, panel) {
  const panelControls = panel.locator(':is(button, select, input):visible');
  assert.ok(await panelControls.count() >= 6, 'controlli della fascia e della copia visibili');
  const controls = page.locator(`${ROW} :is(button, select, input):visible, #gpsArchiveSearch:visible`);
  for (const control of await controls.all()) {
    await control.scrollIntoViewIfNeeded();
    const geometry = await control.evaluate(el => {
      const bounds = el.getBoundingClientRect();
      const container = el.closest('#gpsArchiveRows') || el.closest('#gpsExtendedArchive');
      const area = container.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(el);
      const text = range.getBoundingClientRect();
      const areaLeft = area.left + container.clientLeft;
      const tol = 1;
      const clipped = bounds.width <= 0 || bounds.height <= 0 || bounds.left < Math.max(0, areaLeft) - tol ||
        bounds.right > Math.min(innerWidth, areaLeft + container.clientWidth) + tol ||
        el.scrollWidth > el.clientWidth + tol || el.scrollHeight > el.clientHeight + tol ||
        (el.tagName === 'BUTTON' && text.width > 0 && (text.left < bounds.left - tol ||
          text.right > bounds.right + tol || text.top < bounds.top - tol || text.bottom > bounds.bottom + tol));
      return { clipped, label: el.getAttribute('aria-label') || el.textContent.trim() || el.outerHTML };
    });
    assert.equal(geometry.clipped, false, `controllo troncato: ${geometry.label}`);
    if (await control.isEnabled()) await control.click({ trial: true });
  }
}

async function testMidnight(page, pass) {
  const timing = await openTiming(page, MIDNIGHT);
  const { panel } = timing;
  const full = {
    count: 9, segments: 3, first: Date.parse(MIDNIGHT_TIMES[0][0]), last: Date.parse(MIDNIGHT_TIMES[2][1]),
    within: 59999, between: 9600, startWait: null, endWait: null,
  };
  await assertStats(panel, full, 'riepilogo immediato');
  assert.equal(await panel.locator('[data-time-utc]').isChecked(), false);
  await assertBounds(panel, '2026-01-14T23:58', '2026-01-15T00:02');
  await assertControlsFit(page, panel);
  await pass(page, 'riepilogo immediato, millisecondi, parità, massimi tra e dentro i segmenti, controlli a 1440 px');

  await applyRange(panel, '2026-01-14T23:59', '2026-01-15T00:00');
  await panel.locator('[data-time-results]').waitFor({ state: 'visible' });
  await assertStats(panel, {
    count: 5, segments: 2, first: Date.parse(MIDNIGHT_TIMES[0][1]), last: Date.parse(MIDNIGHT_TIMES[1][1]),
    within: 59999, between: 25, startWait: 0, endWait: 0,
  }, 'estremi inclusi');
  await panel.locator('[data-time-copy]').click();
  await page.waitForFunction(() => globalThis.qaClipboard.length === 1);
  const [copied] = await page.evaluate(() => globalThis.qaClipboard);
  assert.match(copied, /23:59|22:59/, 'orario copiato');
  assert.ok(!copied.includes(MIDNIGHT) && !copied.includes('1.100') && !copied.includes('-25.01'),
    'la copia contiene gli orari senza nome o coordinate');
  await pass(page, 'fascia a mezzanotte con estremi al millisecondo e copia degli orari');

  await applyRange(panel, '2026-01-14T23:58', '2026-01-14T23:58');
  await assertStats(panel, {
    count: 1, segments: 1, first: full.first, last: full.first,
    within: null, between: null, startWait: 50125, endWait: 9874,
  }, 'minuto con un campione');
  await applyRange(panel, '2026-01-15T00:03', '2026-01-15T00:03');
  await assertStats(panel, {
    count: 0, segments: 0, first: null, last: null, within: null, between: null, startWait: null, endWait: null,
  }, 'fascia vuota');
  await assertNote(panel, 'fascia vuota', /nessun|vuot/i);
  await applyRange(panel, '2026-01-15T00:01', '2026-01-14T23:58');
  await assertNote(panel, 'ordine invertito della fascia', /inizio|fine|iniziale|finale|invert|valid|ordine/i);
  assert.equal(await panel.locator('[data-time-stat][data-value]').count(), 0, 'fascia invertita senza risultati');
  assert.equal(await panel.locator('[data-time-copy]').isDisabled(), true);
  await panel.locator('[data-time-reset]').click();
  await assertBounds(panel, '2026-01-14T23:58', '2026-01-15T00:02');
  await assertStats(panel, full, 'reset');
  await closeTiming(timing);
  await pass(page, 'fascia con un campione, fascia vuota, ordine invertito e reset');
}

async function testMissingAndReversed(page, pass) {
  const intervals = { within: null, between: null, startWait: null, endWait: null };
  const partial = await openTiming(page, PARTIAL);
  await assertNote(partial.panel, 'tempi GPX mancanti', /mancant|incomplet|assent/i);
  await assertStats(partial.panel, {
    count: 4, first: Date.parse(PARTIAL_TIMES[0][0]), last: Date.parse(PARTIAL_TIMES[1][1]), ...intervals,
  }, 'tempi GPX mancanti');
  assert.equal(await partial.panel.locator('[data-time-apply]:enabled, [data-time-copy]:enabled').count(), 0);
  await closeTiming(partial);
  const reversed = await openTiming(page, REVERSED);
  await assertNote(reversed.panel, 'tempi GPX fuori ordine', /incomplet|ordine|ordinat|sequenza|invert|coeren/i);
  await assertStats(reversed.panel, {
    count: 2, first: Date.parse(REVERSED_TIMES[0][0]), last: Date.parse(REVERSED_TIMES[0][1]), ...intervals,
  }, 'tempi GPX fuori ordine');
  assert.equal(await reversed.panel.locator('[data-time-apply]:enabled, [data-time-copy]:enabled').count(), 0);
  await closeTiming(reversed);
  await pass(page, 'campioni GPX incompleti e sequenza decrescente senza intervalli inventati');
}

async function testTimezone(page, pass) {
  const search = page.locator('#gpsArchiveSearch');
  await search.fill('  VU deJA  ');
  await assertSearchResults(page, [GPS]);
  const timing = await openTiming(page, GPS);
  const { panel } = timing;
  const utc = panel.locator('input[type="checkbox"][data-time-utc]');
  const full = {
    count: 3, segments: 1, first: Date.parse(GPS_TIMES[0]), last: Date.parse(GPS_TIMES[2]),
    within: 30500, between: null,
  };
  await assertBounds(panel, '2026-03-29T01:59', '2026-03-29T03:00');
  await assertStats(panel, { ...full, startWait: null, endWait: null }, 'registrazione JSON');

  const range = { ...full, startWait: 40250, endWait: 24874 };
  await panel.locator('[data-time-apply]').click();
  await assertStats(panel, range, 'passaggio all’ora legale');
  await utc.check();
  await assertBounds(panel, '2026-03-29T00:59', '2026-03-29T01:00');
  await assertStats(panel, range, 'stessa fascia mostrata in UTC');
  await panel.locator('[data-time-apply]').click();
  await assertStats(panel, range, 'stessa fascia applicata in UTC');
  await utc.uncheck();
  await assertBounds(panel, '2026-03-29T01:59', '2026-03-29T03:00');
  await assertStats(panel, range, 'ritorno al fuso locale');
  await panel.locator('[data-time-start]').fill('2026-03-29T01:58');
  await page.evaluate(async () => {
    // A window focus starts an asynchronous re-read of the peer archive.
    const start = document.querySelector('#gpsStart');
    if (start.disabled) throw new Error('Recorder not idle before focus');
    window.dispatchEvent(new Event('focus'));
    if (!start.disabled) throw new Error('Peer refresh did not start');
  });
  await page.waitForFunction(() => !document.querySelector('#gpsStart').disabled);
  await assertBounds(panel, '2026-03-29T01:58', '2026-03-29T03:00');
  assert.ok(await panel.locator('[data-time-copy]').isDisabled());
  await utc.check();
  await assertBounds(panel, '2026-03-29T00:58', '2026-03-29T01:00');
  assert.ok(await panel.locator('[data-time-copy]').isDisabled());
  await panel.locator('[data-time-end]').press('Enter');
  await assertStats(panel, { ...range, startWait: 100250 }, 'bozza convertita prima della verifica');
  await utc.uncheck();
  for (const minute of ['2026-03-29T02:15','2026-10-25T02:15']) {
    await applyRange(panel, minute, minute);
    await assertNote(panel, 'minuto locale inesistente o duplicato', /UTC/);
    assert.equal(await panel.locator('[data-time-stat]').count(), 0);
    assert.ok(await panel.locator('[data-time-copy]').isDisabled());
    await utc.check();
    await assertBounds(panel, '', '');
    await panel.locator('[data-time-reset]').click();
    await utc.uncheck();
  }
  assert.equal(await search.inputValue(), '  VU deJA  ');
  await assertSearchResults(page, [GPS]);
  await panel.locator('[data-time-apply]').press('Escape');
  assert.ok(await panel.isHidden() && await timing.button.isVisible());
  assert.ok(await timing.button.evaluate(e => document.activeElement===e));
  await pass(page, 'JSON GPS, passaggio all’ora legale, conversione UTC e ricerca conservata');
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

  async function pass(page, label) {
    assert.equal(await page.evaluate(() => globalThis.qaGpsCalls), 0, 'richieste GPS');
    assert.deepEqual(network, [], 'richieste di rete intercettate');
    assert.deepEqual(errors, [], 'errori di pagina o console');
    cases.push(label);
    console.log('PASS', label);
  }

  async function start(context, width, height) {
    const page = await context.newPage();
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
    return page;
  }

  try {
    const context = await browser.newContext({ locale: 'it-IT', timezoneId: 'Europe/Rome', offline: true, serviceWorkers: 'block' });
    context.setDefaultTimeout(10000);
    await context.route('**/*', route => {
      const request = route.request();
      const url = new URL(request.url());
      if (request.url() === SITE && request.method() === 'GET' && request.isNavigationRequest()) {
        return route.fulfill({
          contentType: 'text/html; charset=utf-8', headers: { 'x-qa-artifact-sha256': sha256 }, body: html,
        });
      }
      if (url.origin === ORIGIN && ICONS.has(url.pathname) && request.method() === 'GET' && request.resourceType() === 'image') {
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
      globalThis.qaClipboard = [];
      function denyPosition(_success, failure) {
        globalThis.qaGpsCalls += 1;
        failure?.({ code: 1, message: 'Geolocation disabled for QA' });
        return 1;
      }
      Object.defineProperty(navigator, 'geolocation', {
        value: { getCurrentPosition: denyPosition, watchPosition: denyPosition, clearWatch() {} },
      });
      Object.defineProperty(navigator, 'clipboard', {
        value: { async writeText(value) { globalThis.qaClipboard.push(String(value)); } },
      });
    });

    const desktop = await start(context, 1440, 900);
    await importFiles(desktop, [
      gpx(MIDNIGHT, 1, MIDNIGHT_TIMES), gpx(PARTIAL, 2, PARTIAL_TIMES), gpx(REVERSED, 3, REVERSED_TIMES),
    ]);
    await importFiles(desktop, savedRecording());
    for (const name of NAMES) await row(desktop, name).waitFor();
    await assertSearchResults(desktop, NAMES);
    const imported = await archiveSnapshot(desktop);
    for (const [name, times] of [[MIDNIGHT, MIDNIGHT_TIMES], [PARTIAL, PARTIAL_TIMES], [REVERSED, REVERSED_TIMES]]) {
      assert.equal(imported[name].visible, true);
      assert.equal(imported[name].doc.kind, 'tmar-gis-spatial-track');
      assert.deepEqual(imported[name].doc.segments.map(segment => segment.points.map(point => point.time)), times);
    }
    assert.equal(imported[GPS].visible, false);
    assert.equal(imported[GPS].doc.kind, 'tmar-gis-gps-recording');
    assert.deepEqual(imported[GPS].doc.samples.map(sample => sample.fix.ts), GPS_TIMES.map(Date.parse));
    await pass(desktop, 'tre GPX e una registrazione JSON sintetici importati in un profilo vuoto');

    const search = desktop.locator('#gpsArchiveSearch');
    await search.fill('  CAFFE  ');
    await assertSearchResults(desktop, [MIDNIGHT, PARTIAL]);
    await search.fill(' <NORD> traversee ');
    await assertSearchResults(desktop, [MIDNIGHT]);
    await desktop.locator('#gpsArchiveClear').click();
    await assertSearchResults(desktop, NAMES);
    await testMidnight(desktop, pass);
    await testMissingAndReversed(desktop, pass);
    await testTimezone(desktop, pass);
    assert.deepEqual(await archiveSnapshot(desktop), imported, 'orari, copia e ricerca lasciano integri dati e visibilità');
    await desktop.close();

    const mobile = await start(context, 390, 844);
    for (const name of NAMES) await row(mobile, name).waitFor();
    assert.equal(await mobile.locator('#gpsArchiveSearch').inputValue(), '');
    await assertSearchResults(mobile, NAMES);
    assert.deepEqual(await archiveSnapshot(mobile), imported, 'dati e visibilità dopo la riapertura');
    const timing = await openTiming(mobile, MIDNIGHT);
    await assertStats(timing.panel, { count: 9, segments: 3, within: 59999, between: 9600 }, 'riepilogo a 390 px');
    await assertControlsFit(mobile, timing.panel);
    await applyRange(timing.panel, '2026-01-14T23:59', '2026-01-15T00:00');
    await assertStats(timing.panel, { count: 5, segments: 2, startWait: 0, endWait: 0 }, 'fascia a 390 px');
    await closeTiming(timing);
    assert.deepEqual(await archiveSnapshot(mobile), imported, 'dati e visibilità dopo l’uso a 390 px');
    await pass(mobile, 'riapertura con archivio integro, controlli e fascia a 390 px, zero richieste GPS o di rete');
    await context.close();
    assert.deepEqual(network, [], 'rete fino alla chiusura');
    assert.deepEqual(errors, [], 'errori fino alla chiusura');
    console.log(JSON.stringify({ build: BUILD, sha256, edge: browser.version(), cases: cases.length, network, errors }));
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
