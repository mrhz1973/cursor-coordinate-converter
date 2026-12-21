'use strict';

// From the checkout root, with Microsoft Edge, Node and Playwright installed:
// node docs/hosting/gis-runtime-artifact/v2/segments351.cjs [path-to-web-351.html]
// Optional: NODE_PATH for Playwright and EDGE_PATH for the Edge executable.
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { chromium } = require('playwright');

const BUILD = 351;
const SITE = 'https://gis-test.invalid/gis';
const ORIGIN = new URL(SITE).origin;
const ICON = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');
const ICONS = new Set(['/assets/measure-polygon.png', '/assets/waypoint-map.png']);
const ROW = '#gpsArchiveRows .gps-archive-row';
const LONG_TRACK = 'Traversée Caffè & <Nord> · TracciaSinteticaSegmentata';
const PARTIAL = 'Sentiero Caffè a metà';
const REVERSED = 'Étage con orari invertiti';
const RECORDING = 'Rilevazione déjà vu';
const TIMES = [
  ['00:54:10.200', '00:54:20.800'],
  ['00:55:12.100'],
  ['00:56:45.500', '00:56:59.999'],
  ['00:57:22.600', '00:58:00.000', '00:58:19.500'],
  ['00:58:40.150', '00:58:55.300'],
  ['00:59:40.250'],
  ['01:00:10.750', '01:00:35.125'],
  ['01:01:05.000', '01:01:05.000'],
  ['01:01:30.251'],
  ['01:02:00.000', '01:02:59.999', '01:03:03.550'],
  ['01:04:11.123'],
];
const GPS_TIMES = [['04:01:10.000', '04:01:29.450'], ['04:03:01.300']];
const GPS_SEGMENTS = [0, 2];
const iso = time => `2026-03-29T${time}Z`;

function gpx(name, index, segments) {
  const xmlName = name.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  let point = 0;
  const track = segments.map(times => `<trkseg>${times.map(time => {
    const latitude = (1 + index / 10 + point++ / 1000).toFixed(3);
    const stamp = time === null ? '' : `<time>${iso(time)}</time>`;
    return `<trkpt lat="${latitude}" lon="-25.01">${stamp}</trkpt>`;
  }).join('')}</trkseg>`).join('');
  return {
    name: `sintetica-segmenti-${index}.gpx`, mimeType: 'application/gpx+xml',
    buffer: Buffer.from(`<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="QA" xmlns="http://www.topografix.com/GPX/1/1">
  <trk><name>${xmlName}</name>${track}</trk>
</gpx>`),
  };
}

function savedRecording() {
  let seq = 0;
  return {
    name: 'registrazione-segmenti-sintetica.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({
      kind: 'tmar-gis-gps-recording', schema: 1, id: '00000000-0000-4000-8000-000000000351',
      createdAt: Date.parse(iso(GPS_TIMES[0][0])), segmentCount: 3,
      config: {
        name: RECORDING, sampling: { mode: 'and', seconds: 5, metres: 5, accuracy: null },
        style: { color: '#2563eb', lineStyle: 'solid', width: 3, opacity: 0.9, cursor: 'arrow', cursorSize: 24 },
      },
      samples: GPS_TIMES.flatMap((times, index) => times.map(time => ({
        seq, segment: GPS_SEGMENTS[index], fix: { lat: 1.8 + seq++ / 100, lon: -25.03, ts: Date.parse(iso(time)), accuracy: 5 },
      }))),
    })),
  };
}

// Explicitly select the expected rows and samples before calculating their displayed values.
function expectedRows(groups, segmentNumbers) {
  return groups.map((times, index) => {
    const first = Date.parse(iso(times[0]));
    const last = Date.parse(iso(times.at(-1)));
    return {
      part: String(segmentNumbers[index]), count: String(times.length), first: String(first), last: String(last),
      span: String(last - first), gap: index === 0 ? null : String(first - Date.parse(iso(groups[index - 1].at(-1)))),
    };
  });
}

const FULL_ROWS = expectedRows(TIMES, TIMES.map((_, index) => index + 1));
const RANGE_ROWS = expectedRows([TIMES[3].slice(1), ...TIMES.slice(4, 9), TIMES[9].slice(0, 2)], [4, 5, 6, 7, 8, 9, 10]);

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
  await details.locator(`[data-time-part="${expected[0].part}"]`).waitFor();
  assert.equal(await details.evaluate(element => element.open), true, `${label} · dettaglio aperto`);
  const actual = await rows.evaluateAll(elements => elements.map(element => ({
    part: element.getAttribute('data-time-part'), count: element.getAttribute('data-count'),
    first: element.getAttribute('data-first'), last: element.getAttribute('data-last'),
    span: element.getAttribute('data-span'), gap: element.getAttribute('data-gap'),
  })));
  assert.deepEqual(actual, expected, label);
}

async function assertNoParts(panel, label) {
  assert.equal(await parts(panel).isVisible(), false, `${label} · nessun dettaglio visibile`);
  assert.equal(await panel.locator('[data-time-part]').count(), 0, `${label} · nessuna riga di dettaglio`);
}

async function assertPageButtons(panel, previous, next) {
  for (const [selector, available] of [['prev', previous], ['next', next]]) {
    const button = parts(panel).locator(`button[data-time-${selector}]`);
    if (available) {
      assert.equal(await button.isVisible(), true, `paginazione ${selector}`);
      assert.equal(await button.isEnabled(), true, `paginazione ${selector} disponibile`);
    } else if (await button.isVisible()) {
      assert.equal(await button.isDisabled(), true, `paginazione ${selector} al limite`);
    }
  }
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

async function testPagination(page, panel) {
  const copy = await copySummary(page, panel);
  assert.match(copy, /01:54:10/);
  assert.ok(!copy.includes(LONG_TRACK) && !copy.includes('-25.01'), 'copia del riepilogo senza nome o coordinate');
  await openParts(panel);
  await assertParts(panel, FULL_ROWS.slice(0, 5), 'prima pagina dei segmenti originali');
  await assertPageButtons(panel, false, true);
  await parts(panel).locator('[data-time-next]').click();
  await assertParts(panel, FULL_ROWS.slice(5, 10), 'seconda pagina con il distacco dalla pagina precedente');
  await assertPageButtons(panel, true, true);
  await parts(panel).locator('[data-time-next]').click();
  await assertParts(panel, FULL_ROWS.slice(10), 'ultima pagina con un segmento di un punto');
  await assertPageButtons(panel, true, false);
  assert.equal(await copySummary(page, panel), copy, 'copia invariata con dettaglio e cambio pagina');
  await parts(panel).locator('[data-time-prev]').click();
  await assertParts(panel, FULL_ROWS.slice(5, 10), 'ritorno alla pagina precedente');
}

async function testRangeAndZone(panel) {
  const start = panel.locator('[data-time-start]');
  const end = panel.locator('[data-time-end]');
  const utc = panel.locator('input[type="checkbox"][data-time-utc]');
  assert.equal(await utc.isChecked(), false);
  await start.fill('2026-03-29T01:58');
  await assertNoParts(panel, 'modifica della fascia');
  await end.fill('2026-03-29T03:02');
  await assertNoParts(panel, 'fascia in attesa di applicazione');
  await panel.locator('[data-time-apply]').click();
  await assertParts(panel, RANGE_ROWS.slice(0, 5), 'fascia locale, pagina iniziale e numeri originali');
  assert.match(await parts(panel).locator('[data-time-part="4"]').innerText(), /\b01:58\b/);
  await parts(panel).locator('[data-time-next]').click();
  await assertParts(panel, RANGE_ROWS.slice(5), 'ultima pagina della fascia locale');

  await utc.check();
  assert.equal(await start.inputValue(), '2026-03-29T00:58');
  assert.equal(await end.inputValue(), '2026-03-29T01:02');
  await assertParts(panel, RANGE_ROWS.slice(0, 5), 'passaggio a UTC, stessa fascia e ritorno a pagina 1');
  assert.match(await parts(panel).locator('[data-time-part="4"]').innerText(), /\b00:58\b/);
  await parts(panel).locator('[data-time-next]').click();
  await assertParts(panel, RANGE_ROWS.slice(5), 'ultima pagina della fascia UTC');
  await utc.uncheck();
  assert.equal(await start.inputValue(), '2026-03-29T01:58');
  assert.equal(await end.inputValue(), '2026-03-29T03:02');
  await assertParts(panel, RANGE_ROWS.slice(0, 5), 'ritorno all’ora locale e alla pagina 1');

  await applyRange(panel, '2026-03-29T01:59', '2026-03-29T01:59');
  await assertParts(panel, expectedRows([TIMES[5]], [6]), 'fascia di un punto con durata zero e nessun distacco');
  assert.equal(await parts(panel).locator('button[data-time-prev]:visible, button[data-time-next]:visible').count(), 0);
  await applyRange(panel, '2026-03-29T03:05', '2026-03-29T03:05');
  await assertNoParts(panel, 'fascia vuota');
}

async function assertMobileGeometry(panel) {
  const details = parts(panel);
  const controls = details.locator('summary, button[data-time-prev]:visible, button[data-time-next]:visible');
  const elements = [...await controls.all(), ...await details.locator('[data-time-part]:visible').all()];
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
      gpx(LONG_TRACK, 1, TIMES),
      gpx(PARTIAL, 2, [['04:11:00.000', null, '04:12:21.000'], ['04:13:04.000']]),
      gpx(REVERSED, 3, [['04:15:21.000', '04:16:21.000'], ['04:14:21.000']]),
    ]);
    await importFiles(desktop, savedRecording());
    for (const name of [LONG_TRACK, PARTIAL, REVERSED, RECORDING]) await row(desktop, name).waitFor();
    const snapshot = await archiveSnapshot(desktop);
    assert.equal(snapshot[LONG_TRACK].doc.segments.length, 11);
    assert.equal(snapshot[LONG_TRACK].visible, true);
    assert.equal(snapshot[RECORDING].visible, false);
    assert.equal(snapshot[RECORDING].doc.segmentCount, 3);
    assert.deepEqual(snapshot[RECORDING].doc.samples.map(sample => sample.segment), [0, 0, 2]);
    const writes = await desktop.evaluate(() => globalThis.qaJournalWrites);
    assert.ok(writes > 0, 'il contatore ha rilevato le scritture di importazione');
    await pass(desktop, 'tre GPX e un JSON GPS sintetici nel profilo isolato');

    const panel = await openTiming(desktop, LONG_TRACK);
    await testPagination(desktop, panel);
    await pass(desktop, '11 segmenti in tre pagine, distacchi tra pagine e copia invariata');
    await testRangeAndZone(panel);
    await pass(desktop, 'fascia, numeri originali, campione singolo, estremi inclusi, cambio d’ora e UTC');

    for (const name of [PARTIAL, REVERSED]) {
      const invalid = await openTiming(desktop, name);
      await invalid.locator('[data-time-note]').waitFor({ state: 'visible' });
      await assertNoParts(invalid, name);
    }
    const recording = await openTiming(desktop, RECORDING);
    await openParts(recording);
    await assertParts(recording, expectedRows(GPS_TIMES, [1, 3]), 'numeri originali della registrazione GPS JSON nascosta');
    await applyRange(recording, '2026-03-29T06:03', '2026-03-29T06:03');
    await assertParts(recording, expectedRows([GPS_TIMES[1]], [3]), 'fascia GPS sul solo segmento originale 3');
    await pass(desktop, 'numerazione GPS JSON con segmenti vuoti e nessuna riga dai GPX incompleti o fuori ordine');
    assert.equal(await desktop.evaluate(() => globalThis.qaJournalWrites), writes, 'zero transazioni di scrittura durante le consultazioni');
    assert.deepEqual(await archiveSnapshot(desktop), snapshot, 'dati, revisioni e visibilità intatti');
    await desktop.close();

    const mobile = await openArchive(context, sha256, 390, 844, errors);
    const mobileWrites = await mobile.evaluate(() => globalThis.qaJournalWrites);
    const compact = await openTiming(mobile, LONG_TRACK);
    await openParts(compact);
    await assertParts(compact, FULL_ROWS.slice(0, 5), 'prima pagina a 390 px');
    await assertMobileGeometry(compact);
    await parts(compact).locator('[data-time-next]').click();
    await assertParts(compact, FULL_ROWS.slice(5, 10), 'seconda pagina a 390 px');
    await assertMobileGeometry(compact);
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
