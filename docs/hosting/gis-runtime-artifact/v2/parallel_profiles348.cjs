'use strict';

// From the checkout root, with Node, Playwright and Microsoft Edge installed:
// node docs/hosting/gis-runtime-artifact/v2/parallel_profiles348.cjs
// Optional environment variables: NODE_PATH (Playwright), EDGE_PATH (Edge executable).
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { chromium } = require('playwright');

const SITE = 'https://gis-test.invalid/gis';
const SHA256 = '2fe8df8da38722fbb6cc5d10fc08c00b6d5c8a894c3c7da339580dd110f04fe3';
const A = { name: 'Waypoint QA A', lat: 1.2345, lon: -32.3456 };
const B = { name: 'Waypoint QA B', lat: 2.3456, lon: -33.4567 };
const B_WHILE_A_BUSY = { name: 'Waypoint QA B parallelo', lat: 3.4567, lon: -34.5678 };
const A_AFTER_RETRY = { name: 'Waypoint QA A riprova', lat: 4.5678, lon: -35.6789 };
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

async function createProfile(browser, html, pageErrors) {
  const context = await browser.newContext({
    locale: 'it-IT', viewport: { width: 1440, height: 900 },
    offline: true, serviceWorkers: 'block',
  });
  context.setDefaultTimeout(10000);
  context.on('page', page => page.on('pageerror', error => pageErrors.push(error.message)));
  await context.route('**/*', route => {
    const request = route.request();
    if (request.url() === SITE && request.method() === 'GET' && request.isNavigationRequest()) {
      return route.fulfill({
        contentType: 'text/html; charset=utf-8',
        headers: { 'x-qa-artifact-sha256': SHA256 },
        body: html,
      });
    }
    return route.abort('internetdisconnected');
  });
  await context.routeWebSocket('**/*', socket => socket.close());
  await context.addInitScript(() => {
    globalThis.qaGpsRequests = 0;
    function denyPosition(_success, failure) {
      globalThis.qaGpsRequests += 1;
      failure?.({ code: 1, message: 'Geolocation disabled for QA' });
      return 1;
    }
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition: denyPosition, watchPosition: denyPosition, clearWatch() {} },
    });
  });
  return context;
}

async function assertResponse(response) {
  assert.ok(response?.ok(), 'GIS did not return an intercepted document');
  assert.equal(response.url(), SITE);
  // Edge may evict this large response from the inspector cache. The route
  // serves the verified buffer directly and marks every intercepted navigation.
  assert.equal(await response.headerValue('x-qa-artifact-sha256'), SHA256);
}

async function open(context) {
  const page = await context.newPage();
  await assertResponse(await page.goto(SITE, { waitUntil: 'domcontentloaded' }));
  return page;
}

async function assertReady(page) {
  await page.waitForFunction(() => typeof gisProfile !== 'undefined' && gisProfile.writable() && !document.body.inert &&
    !document.body.classList.contains('gis-boot') && state.viewCenter);
  assert.deepEqual(await page.evaluate(() => [
    APP_BUILD_NUM, isSecureContext, navigator.onLine, state.forceOffline,
    internetApiFetchAllowed(), globalThis.qaGpsRequests,
  ]), [348, true, false, true, false, 0]);
  assert.equal(await page.locator('#gisProfileGate').isVisible(), false);
}

async function assertWaypoints(page, expected) {
  const { loaded, stored } = await page.evaluate(() => {
    const points = rows => (rows || []).map(({ name, lat, lon }) => ({
      name, lat: Number(lat.toFixed(6)), lon: Number(lon.toFixed(6)),
    }));
    return {
      loaded: points(state.mapWaypoints),
      stored: points(JSON.parse(localStorage.getItem('coordconv_v2'))?.mapWaypoints),
    };
  });
  assert.deepEqual(loaded, expected, 'unexpected waypoints in the app');
  assert.deepEqual(stored, expected, 'unexpected waypoints in localStorage');
}

async function addWaypoint(page, point) {
  await page.locator('[data-role="waypoint-map-toggle"]').click();
  await page.locator('#wpAddBtn').click();
  await page.locator('#wpFieldName').fill(point.name);
  await page.locator('#wpFieldCoord').fill(`${point.lat} ${point.lon}`);
  await page.locator('#wpEditorSave').click();
  await page.locator('#waypointEditor').waitFor({ state: 'hidden' });
  await page.waitForFunction(name => JSON.parse(localStorage.getItem('coordconv_v2'))
    ?.mapWaypoints?.some(point => point.name === name), point.name);
  await page.locator('#waypointModalClose').click();
}

// This synthetic key exercises partitioning of the application's tile database.
// Waypoints are persisted separately by the app in localStorage.
async function tileDatabaseMarker(page, value = null) {
  return page.evaluate(async marker => {
    const db = await getTileDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction('tiles', marker === null ? 'readonly' : 'readwrite');
      const store = transaction.objectStore('tiles');
      const key = 'qa-parallel-profiles-348';
      const request = marker === null ? store.get(key) : store.put(marker, key);
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
    });
  }, value);
}

async function assertBusy(page) {
  await page.locator('#gisProfileGate[data-reason="busy"]').waitFor();
  assert.equal(await page.locator('#gisProfileRetry').isVisible(), true);
  assert.equal(await page.locator('[data-role="waypoint-map-toggle"]').isVisible(), false);
  assert.deepEqual(await page.evaluate(() => [gisProfile.writable(), globalThis.qaGpsRequests]), [false, 0]);
}

async function run() {
  const html = readFileSync(resolve(__dirname, '../../../../coordinate_converter Claude.html'));
  assert.equal(hash(html), SHA256, 'expected the original GIS 348 artifact');
  const browser = await chromium.launch({
    ...(process.env.EDGE_PATH ? { executablePath: process.env.EDGE_PATH } : { channel: 'msedge' }),
    headless: true,
    args: ['--disable-background-networking', '--host-resolver-rules=MAP * ~NOTFOUND'],
  });
  try {
    const pageErrors = [];
    const [profileA, profileB] = await Promise.all([
      createProfile(browser, html, pageErrors), createProfile(browser, html, pageErrors),
    ]);
    const [tabA, tabB] = await Promise.all([open(profileA), open(profileB)]);
    await Promise.all([assertReady(tabA), assertReady(tabB)]);
    await Promise.all([assertWaypoints(tabA, []), assertWaypoints(tabB, [])]);
    await Promise.all([addWaypoint(tabA, A), addWaypoint(tabB, B)]);
    await Promise.all([assertWaypoints(tabA, [A]), assertWaypoints(tabB, [B])]);
    console.log('PASS: scritture simultanee e localStorage separato');

    await tileDatabaseMarker(tabA, 'A');
    assert.equal(await tileDatabaseMarker(tabB), undefined);
    await tileDatabaseMarker(tabB, 'B');
    await Promise.all([tabA, tabB].map(async page => {
      await assertResponse(await page.reload({ waitUntil: 'domcontentloaded' }));
      await assertReady(page);
    }));
    await Promise.all([assertWaypoints(tabA, [A]), assertWaypoints(tabB, [B])]);
    assert.deepEqual(await Promise.all([tileDatabaseMarker(tabA), tileDatabaseMarker(tabB)]), ['A', 'B']);
    console.log('PASS: ricarica dei waypoint e isolamento del database IndexedDB delle tessere');

    const secondTabA = await open(profileA);
    await assertBusy(secondTabA);
    await addWaypoint(tabB, B_WHILE_A_BUSY);
    await Promise.all([assertReady(tabA), assertReady(tabB)]);
    await assertWaypoints(tabA, [A]);
    await assertWaypoints(tabB, [B, B_WHILE_A_BUSY]);
    await assertBusy(secondTabA);
    console.log('PASS: seconda scheda A bloccata mentre B continua a salvare');

    await tabA.close();
    const [retryResponse] = await Promise.all([
      secondTabA.waitForNavigation({ waitUntil: 'domcontentloaded' }),
      secondTabA.locator('#gisProfileRetry').click(),
    ]);
    await assertResponse(retryResponse);
    await assertReady(secondTabA);
    await assertWaypoints(secondTabA, [A]);
    assert.equal(await tileDatabaseMarker(secondTabA), 'A');
    await addWaypoint(secondTabA, A_AFTER_RETRY);
    await Promise.all([assertWaypoints(secondTabA, [A, A_AFTER_RETRY]), assertWaypoints(tabB, [B, B_WHILE_A_BUSY])]);
    await Promise.all([assertReady(secondTabA), assertReady(tabB)]);
    assert.deepEqual(pageErrors, [], 'browser JavaScript errors');
    console.log('PASS: Riprova riapre A dopo il rilascio e consente il salvataggio');
    console.log(JSON.stringify({ build: 348, sha256: SHA256, edge: browser.version(), offline: true }));
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
