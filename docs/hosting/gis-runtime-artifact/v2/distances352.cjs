'use strict';

// From the checkout root, with Microsoft Edge, Node and Playwright installed:
// node docs/hosting/gis-runtime-artifact/v2/distances352.cjs [path-to-web-352.html]
// Optional: NODE_PATH for Playwright and EDGE_PATH for the Edge executable.
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { chromium } = require('playwright');

const BUILD = 352;
const SITE = 'https://gis-test.invalid/gis';
const ORIGIN = new URL(SITE).origin;
const ICON = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');
const ICONS = new Set(['/assets/measure-polygon.png', '/assets/waypoint-map.png']);
const ROW = '#gpsArchiveRows .gps-archive-row';
const LONG_TRACK = 'Traversée Caffè & <Nord> · Antimeridiano sintetico';
const PARTIAL = 'Sentiero Caffè a metà';
const REVERSED = 'Étage con orari invertiti';
const RECORDING = 'Rilevazione déjà vu';
const GPX_SEGMENTS = [
  [['10:00:05.250', 0, 179.990, 8], ['10:01:00.000', 0, 179.995, 2300],
    ['10:01:59.999', 0, -179.997, 10], ['10:02:12.000', 0, -179.993, 0]],
  [['10:02:28.000', 9, -25.21, 0], ['10:03:05.000', 9, -25.21, 1600]],
  [['10:03:50.000', -1.1, -26.2]],
  [['10:04:00.000', -1.200, -27], ['10:04:22.111', -1.197, -27], ['10:04:58.000', -1.200, -27]],
  [['10:05:00.000', 60, -30], ['10:05:30.000', 60.001, -29.98]],
  [['10:05:53.000', 7, -33], ['10:06:00.000', 7.001, -33]],
  [['10:06:10.000', -12.250, -28.11], ['10:06:59.999', -12.248, -28.11], ['10:07:02.000', -12.247, -28.11]],
  [['10:08:50.000', 1.15, -25.55]],
];
const GPS_SEGMENTS = [
  { segment: 0, points: [['10:20:10.000', 0, -25], ['10:20:20.000', 0, -24.999], ['10:21:01.000', 0, -25.0007]] },
  { segment: 2, points: [['10:22:40.000', 10.5, -35], ['10:23:10.000', 10.5005, -35]] },
];
const iso = time => `2026-01-15T${time}Z`;

// Meridian and equator arcs reduce to angle times radius. The oblique sample
// uses the central angle from the dot and cross products of unit vectors.
const METERS_PER_DEGREE = 6371000 * Math.PI / 180;
const OBLIQUE_METERS = 1117.478454386189;
const FULL_METERS = [0.017 * METERS_PER_DEGREE, 0, 0, 0.006 * METERS_PER_DEGREE,
  OBLIQUE_METERS, 0.001 * METERS_PER_DEGREE, 0.003 * METERS_PER_DEGREE, 0];
const RANGE_METERS = [0.012 * METERS_PER_DEGREE, ...FULL_METERS.slice(1, 6), 0.002 * METERS_PER_DEGREE];
const GPS_METERS = [0.0027 * METERS_PER_DEGREE, 0.0005 * METERS_PER_DEGREE];
const sum = values => values.reduce((total, value) => total + value, 0);

function gpx(name, index, segments) {
  const xmlName = name.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const track = segments.map(points => `<trkseg>${points.map(([time, latitude, longitude, altitude]) => {
    const stamp = time === null ? '' : `<time>${iso(time)}</time>`;
    const elevation = altitude === undefined ? '' : `<ele>${altitude}</ele>`;
    return `<trkpt lat="${latitude}" lon="${longitude}">${elevation}${stamp}</trkpt>`;
  }).join('')}</trkseg>`).join('');
  return {
    name: `sintetica-distanze-${index}.gpx`, mimeType: 'application/gpx+xml',
    buffer: Buffer.from(`<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="QA" xmlns="http://www.topografix.com/GPX/1/1">
  <trk><name>${xmlName}</name>${track}</trk>
</gpx>`),
  };
}

function savedRecording() {
  let seq = 0;
  return {
    name: 'registrazione-distanze-sintetica.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({
      kind: 'tmar-gis-gps-recording', schema: 1, id: '00000000-0000-4000-8000-000000000352',
      createdAt: Date.parse(iso(GPS_SEGMENTS[0].points[0][0])), segmentCount: 3,
      config: {
        name: RECORDING, sampling: { mode: 'and', seconds: 5, metres: 5, accuracy: null },
        style: { color: '#2563eb', lineStyle: 'solid', width: 3, opacity: 0.9, cursor: 'arrow', cursorSize: 24 },
      },
      samples: GPS_SEGMENTS.flatMap(({ segment, points }) => points.map(([time, lat, lon]) => ({
        seq: seq++, segment, fix: { lat, lon, ts: Date.parse(iso(time)), accuracy: 5 },
      }))),
    })),
  };
}

function expectedRows(numbers, meters) {
  assert.equal(numbers.length, meters.length);
  return numbers.map((number, index) => ({ number, meters: meters[index] }));
}

const FULL_ROWS = expectedRows([1, 2, 3, 4, 5, 6, 7, 8], FULL_METERS);
const RANGE_ROWS = expectedRows([1, 2, 3, 4, 5, 6, 7], RANGE_METERS);

async function openArchive(context, sha256, width, height, errors) {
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
  const response = await page.goto(SITE, { waitUntil: 'domcontentloaded' });
  assert.ok(response?.ok());
  assert.equal(await response.headerValue('x-qa-artifact-sha256'), sha256);
  await page.waitForFunction(() => typeof gisProfile !== 'undefined' && gisProfile.writable() &&
    !document.body.inert && !document.body.classList.contains('gis-boot') && state.viewCenter);
  assert.deepEqual(await page.evaluate(() => [
    APP_BUILD_NUM, isSecureContext, navigator.onLine, state.forceOffline, internetApiFetchAllowed(),
    Intl.DateTimeFormat().resolvedOptions().timeZone, innerWidth, matchMedia('(pointer: coarse)').matches,
  ]), [BUILD, true, false, true, false, 'Europe/Rome', width, width === 390]);
  await page.locator('[data-role="track-map-toggle"]').click();
  await page.locator('#trackModal[open] #gpsExtendedArchive').waitFor();
  await page.waitForFunction(() => !document.getElementById('gpsArchiveImport').disabled);
  return page;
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
  return page.locator(ROW).filter({ has: page.locator('.gps-archive-name').and(page.getByText(name, { exact: true })) });
}

function archiveSnapshot(page) {
  return page.evaluate(async () => {
    const journal = createGpsJournal(window);
    const entries = (await journal.list()).filter(entry => entry.status === 'saved');
    return Object.fromEntries(await Promise.all(entries.map(async entry => [entry.config.name, {
      visible: entry.visible, rev: entry.rev, doc: await journal.snapshot(entry.id),
    }])));
  });
}

async function openTiming(page, name) {
  const track = row(page, name);
  const toggle = track.locator('button[data-gps-times]');
  const panel = track.locator('[data-time-panel]');
  await track.waitFor();
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
  await toggle.click();
  await panel.locator('[data-time-stat="count"][data-value]').waitFor();
  assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
  return panel;
}

function parts(panel) {
  return panel.locator('details[data-time-parts]');
}

async function openParts(panel) {
  const details = parts(panel);
  await details.waitFor();
  assert.equal(await details.evaluate(element => element.open), false);
  await details.locator('summary').click();
}

async function assertParts(panel, expected, label) {
  const details = parts(panel);
  const rows = details.locator('[data-time-part]:visible');
  await details.locator(`[data-time-part="${expected[0].number}"]`).waitFor();
  assert.equal(await details.evaluate(element => element.open), true, `${label} · dettaglio aperto`);
  const actual = await rows.evaluateAll(elements => elements.map(element => ({
    number: Number(element.getAttribute('data-time-part')),
    meters: element.getAttribute('data-meters'), text: element.innerText,
  })));
  assert.deepEqual(actual.map(part => part.number), expected.map(part => part.number), label);
  for (const [index, part] of actual.entries()) {
    const message = `${label} · segmento ${part.number}`;
    assertMeters(part.meters, expected[index].meters, message);
    assertDistanceUnit(part.text, expected[index].meters, message);
  }
}

function assertMeters(raw, expected, label) {
  assert.ok(typeof raw === 'string' && raw.trim(), `${label} · attributo numerico presente`);
  const actual = Number(raw);
  assert.ok(Number.isFinite(actual) && actual >= 0, `${label} · metri finiti non negativi`);
  if (expected === 0) {
    assert.equal(actual, 0, label);
  } else {
    assert.ok(Math.abs(actual - expected) < 0.000002, `${label} · ${actual} m, attesi ${expected} m`);
  }
}

function assertDistanceUnit(text, meters, label) {
  assert.match(text, meters >= 1000 ? /\d\s*km\b/ : /\d\s*m\b/, `${label} · unità visibile`);
}

async function assertDistance(panel, expected, label) {
  const stat = panel.locator('[data-time-stat="distance"]');
  await stat.waitFor();
  assertMeters(await stat.getAttribute('data-value'), expected, label);
  assertDistanceUnit(await stat.innerText(), expected, label);
}

async function assertNoDistance(panel, label) {
  assert.equal(await panel.locator('[data-time-stat="distance"][data-value], [data-time-part][data-meters]').count(),
    0, `${label} · nessuna distanza disponibile`);
  assert.equal(await parts(panel).isVisible(), false, `${label} · nessun dettaglio visibile`);
}

async function copySummary(page, panel) {
  const next = await page.evaluate(() => globalThis.qaClipboard.length);
  await panel.locator('[data-time-copy]').click();
  await page.waitForFunction(count => globalThis.qaClipboard.length === count, next + 1);
  return page.evaluate(index => globalThis.qaClipboard[index], next);
}

async function applyRange(panel, start, end) {
  await panel.locator('[data-time-start]').fill(start);
  await panel.locator('[data-time-end]').fill(end);
  await panel.locator('[data-time-apply]').click();
}

function assertTimeOnlyCopy(text, timestamp) {
  assert.ok(text.includes(timestamp), 'la copia contiene gli orari del riepilogo');
  assert.doesNotMatch(text, /distanza|distance|\d\s*(?:km|m)\b|179[.,]\d+|25[.,]21|28[.,]11/i);
  assert.ok(!text.includes(LONG_TRACK), 'la copia non contiene il nome della traccia');
}

async function testPagination(page, panel) {
  await assertDistance(panel, sum(FULL_METERS), 'distanza totale GPX senza ponti né dislivello');
  const copy = await copySummary(page, panel);
  assertTimeOnlyCopy(copy, '11:00:05.250');
  await openParts(panel);
  await assertParts(panel, FULL_ROWS.slice(0, 5), 'antimeridiano, immobilità, un punto, andata e ritorno e tratta obliqua');
  await parts(panel).locator('[data-time-next]').click();
  await assertParts(panel, FULL_ROWS.slice(5), 'distanze nella seconda pagina');
  await assertDistance(panel, sum(FULL_METERS), 'totale invariato alla seconda pagina');
  assert.equal(await copySummary(page, panel), copy, 'testo copiato invariato con dettaglio e cambio pagina');
  await parts(panel).locator('[data-time-prev]').click();
  await assertParts(panel, FULL_ROWS.slice(0, 5), 'ritorno alla prima pagina');
  await parts(panel).locator('[data-time-next]').click();
}

async function testRange(page, panel) {
  await panel.locator('[data-time-start]').fill('2026-01-15T11:01');
  await assertNoDistance(panel, 'primo estremo in modifica');
  await panel.locator('[data-time-end]').fill('2026-01-15T11:06');
  await assertNoDistance(panel, 'fascia in attesa di applicazione');
  await panel.locator('[data-time-apply]').click();
  await assertDistance(panel, sum(RANGE_METERS), 'fascia senza tratte da o verso punti esterni');
  await assertParts(panel, RANGE_ROWS.slice(0, 5), 'prima pagina della fascia, primo tratto tagliato');
  await parts(panel).locator('[data-time-next]').click();
  await assertParts(panel, RANGE_ROWS.slice(5), 'seconda pagina della fascia, ultimo tratto tagliato');
  assertTimeOnlyCopy(await copySummary(page, panel), '11:06:59.999');

  await applyRange(panel, '2026-01-15T11:01', '2026-01-15T11:01');
  const crossing = 0.008 * METERS_PER_DEGREE;
  await assertDistance(panel, crossing, 'solo il tratto breve attraverso l’antimeridiano');
  await assertParts(panel, expectedRows([1], [crossing]), 'due estremi inclusi al millisecondo');

  await applyRange(panel, '2026-01-15T11:08', '2026-01-15T11:08');
  await assertDistance(panel, 0, 'fascia con un punto in tutto il GPX');
  await assertParts(panel, expectedRows([8], [0]), 'un punto con distanza zero');

  await applyRange(panel, '2026-01-15T11:10', '2026-01-15T11:10');
  await assertNoDistance(panel, 'fascia vuota');
  await panel.locator('[data-time-reset]').click();
  await assertDistance(panel, sum(FULL_METERS), 'distanza completa dopo il reset');
  await assertParts(panel, FULL_ROWS.slice(0, 5), 'prima pagina dopo il reset');
}

async function assertMobileGeometry(panel) {
  const details = parts(panel);
  const controls = details.locator('summary, button[data-time-prev]:visible, button[data-time-next]:visible');
  const elements = [panel.locator('[data-time-stat="distance"]'), ...await controls.all(),
    ...await details.locator('[data-time-part]:visible').all()];
  for (const element of elements) {
    await element.scrollIntoViewIfNeeded();
    const { clipped, name } = await element.evaluate(el => {
      const bounds = el.getBoundingClientRect();
      const archive = el.closest('#gpsArchiveRows');
      const limit = archive.getBoundingClientRect().left + archive.clientLeft;
      const left = Math.max(0, limit);
      const right = Math.min(innerWidth, limit + archive.clientWidth);
      const tol = 1;
      const clipped = bounds.width <= 0 || bounds.height <= 0 || bounds.left < left - tol ||
        bounds.right > right + tol || el.scrollWidth > el.clientWidth + tol || el.scrollHeight > el.clientHeight + tol;
      return { clipped, name: el.getAttribute('aria-label') || el.textContent.trim() };
    });
    assert.equal(clipped, false, `elemento non contenuto a 390 px: ${name}`);
  }
  for (const control of await controls.all()) {
    if (await control.isEnabled()) await control.click({ trial: true });
  }
}

async function isolatedContext(browser, html, sha256, network) {
  const context = await browser.newContext({
    locale: 'it-IT', timezoneId: 'Europe/Rome', offline: true, serviceWorkers: 'block',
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
    globalThis.qaJournalWrites = 0;
    function denyPosition(_success, failure) {
      globalThis.qaGpsCalls++;
      failure?.({ code: 1, message: 'Geolocation disabled for QA' });
      return 1;
    }
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition: denyPosition, watchPosition: denyPosition, clearWatch() {} },
    });
    Object.defineProperty(navigator, 'clipboard', {
      value: { async writeText(value) { globalThis.qaClipboard.push(String(value)); } },
    });
    const transaction = IDBDatabase.prototype.transaction;
    IDBDatabase.prototype.transaction = function (stores, mode, ...options) {
      if (this.name === 'CoordConvGpsJournal' && mode === 'readwrite') globalThis.qaJournalWrites++;
      return transaction.call(this, stores, mode, ...options);
    };
  });
  return context;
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

  try {
    const context = await isolatedContext(browser, html, sha256, network);
    const desktop = await openArchive(context, sha256, 1440, 900, errors);
    await importFiles(desktop, [
      gpx(LONG_TRACK, 1, GPX_SEGMENTS),
      gpx(PARTIAL, 2, [[['10:21:00.000', 1.1, -25.21], [null, 1.2, -25.21], ['10:22:21.000', 1.3, -25.21]]]),
      gpx(REVERSED, 3, [[['10:25:21.000', 1.1, -25.33], ['10:24:21.000', 1.2, -25.33]]]),
    ]);
    await importFiles(desktop, savedRecording());
    for (const name of [LONG_TRACK, PARTIAL, REVERSED, RECORDING]) await row(desktop, name).waitFor();
    const snapshot = await archiveSnapshot(desktop);
    assert.equal(snapshot[LONG_TRACK].doc.segments.length, GPX_SEGMENTS.length);
    assert.equal(snapshot[LONG_TRACK].visible, true);
    assert.equal(snapshot[RECORDING].visible, false);
    assert.equal(snapshot[RECORDING].doc.segmentCount, 3);
    assert.deepEqual(snapshot[RECORDING].doc.samples.map(sample => sample.segment), [0, 0, 0, 2, 2]);
    const writes = await desktop.evaluate(() => globalThis.qaJournalWrites);
    assert.ok(writes > 0, 'il contatore ha rilevato le scritture di importazione');
    await pass(desktop, 'tre GPX e un JSON GPS sintetici nel profilo isolato');

    const panel = await openTiming(desktop, LONG_TRACK);
    await testPagination(desktop, panel);
    await pass(desktop, 'metri non arrotondati, distanza 2D, pause, paginazione e copia degli orari');
    await testRange(desktop, panel);
    await pass(desktop, 'taglio ai due estremi della fascia, antimeridiano, un punto, fascia vuota e reset');

    for (const name of [PARTIAL, REVERSED]) {
      const invalid = await openTiming(desktop, name);
      await invalid.locator('[data-time-note]').waitFor({ state: 'visible' });
      await assertNoDistance(invalid, name);
    }
    const recording = await openTiming(desktop, RECORDING);
    await assertDistance(recording, sum(GPS_METERS), 'distanza di una registrazione GPS senza ponte tra segmenti');
    await openParts(recording);
    await assertParts(recording, expectedRows([1, 3], GPS_METERS), 'distanza per segmento della registrazione GPS nascosta');
    await applyRange(recording, '2026-01-15T11:23', '2026-01-15T11:23');
    await assertDistance(recording, 0, 'fascia GPS senza il primo punto del segmento 3');
    await assertParts(recording, expectedRows([3], [0]), 'un punto nella registrazione GPS');
    await pass(desktop, 'distanze JSON GPS e nessuna distanza per orari mancanti o fuori ordine');
    assert.equal(await desktop.evaluate(() => globalThis.qaJournalWrites), writes, 'zero transazioni di scrittura durante le consultazioni');
    assert.deepEqual(await archiveSnapshot(desktop), snapshot, 'dati, revisioni e visibilità intatti');
    await desktop.close();

    const mobile = await openArchive(context, sha256, 390, 844, errors);
    const mobileWrites = await mobile.evaluate(() => globalThis.qaJournalWrites);
    const compact = await openTiming(mobile, LONG_TRACK);
    await assertDistance(compact, sum(FULL_METERS), 'distanza a 390 px dopo la riapertura');
    await openParts(compact);
    await assertParts(compact, FULL_ROWS.slice(0, 5), 'prima pagina a 390 px');
    await assertMobileGeometry(compact);
    await parts(compact).locator('[data-time-next]').click();
    await assertParts(compact, FULL_ROWS.slice(5), 'seconda pagina a 390 px');
    await assertMobileGeometry(compact);
    await applyRange(compact, '2026-01-15T11:01', '2026-01-15T11:06');
    await assertDistance(compact, sum(RANGE_METERS), 'totale della fascia a 390 px');
    await assertParts(compact, RANGE_ROWS.slice(0, 5), 'prima pagina filtrata a 390 px');
    assert.equal(await mobile.evaluate(() => globalThis.qaJournalWrites), mobileWrites, 'zero scritture a 390 px');
    assert.deepEqual(await archiveSnapshot(mobile), snapshot, 'archivio intatto dopo riapertura a 390 px');
    await pass(mobile, 'comandi e righe a 390 px, archivio invariato, zero richieste GPS o di rete');
    await context.close();
    assert.deepEqual(network, []);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ build: BUILD, sha256, edge: browser.version(), cases: cases.length, network, errors }));
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
