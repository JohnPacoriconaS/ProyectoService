import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const sdk = await readFile(new URL('../src/index.ts', import.meta.url), 'utf8');
const ui = await readFile(new URL('../src/widget-ui.ts', import.meta.url), 'utf8');
const types = await readFile(new URL('../src/widget-types.ts', import.meta.url), 'utf8');

test('SDK exposes all supported triggers', () => {
  for (const trigger of ['LOGIN', 'LOGOUT', 'DURING', 'MANUAL']) assert.match(sdk, new RegExp(`["']${trigger}["']`));
  for (const method of ['onLogin', 'onLogout', 'onDuring', 'onManual', 'destroy']) assert.match(sdk, new RegExp(`${method}:`));
  assert.match(sdk, /bindHostActions(?:[:,])/);
});

test('host forms and logout links wait for widget completion before continuing', () => {
  assert.match(sdk, /document\.addEventListener\('submit', onSubmit, true\)/);
  assert.match(sdk, /document\.addEventListener\('click', onClick, true\)/);
  assert.match(sdk, /form\.requestSubmit\(submitter\)/);
  assert.match(sdk, /window\.location\.assign\(target\.href\)/);
  assert.match(sdk, /data-satisfaccion-logout/);
  assert.match(sdk, /data-satisfaccion-manual/);
  assert.match(sdk, /if \(!isLogout && !isManual\) return/);
  assert.match(sdk, /data-satisfaccion-ignore/);
  assert.match(sdk, /element\?\.closest\('\[data-satisfaccion-ignore\]'\)/);
  assert.match(sdk, /void startLogin\(context\)/);
  assert.match(sdk, /requestUserToken\(context\)[\s\S]*initializePublic\([\s\S]*trigger: 'LOGIN'/);
  assert.match(sdk, /clearLoginStarted\(context\)/);
});

test('widget is centered over a blurred full-screen backdrop', () => {
  assert.match(ui, /:host\s*\{[\s\S]*position: fixed; inset: 0/);
  assert.match(ui, /place-items: center/);
  assert.match(ui, /backdrop-filter: blur\(6px\)/);
});

test('SDK isolates styles in Shadow DOM and accepts backend-issued short-lived tokens', () => {
  assert.match(ui, /attachShadow\(\{ mode: "open" \}\)/);
  assert.match(types, /getUserToken\?: \(\) => Promise<string>/);
  assert.match(sdk, /await context\.getUserToken\(\)/);
});

test('SDK loads UI only after eligibility and does not trust browser identity', () => {
  assert.match(sdk, /await import\('\.\/widget-ui\.js'\)/);
  assert.doesNotMatch(`${sdk}\n${ui}`, /localStorage|integrationId|widget-token/);
});

test('SDK does not log response errors or persist bearer credentials', () => {
  assert.doesNotMatch(`${sdk}\n${ui}`, /console\.(?:log|warn|error)\s*\(/);
  assert.doesNotMatch(`${sdk}\n${ui}`, /localStorage\.setItem\([^,]*(?:token|jwt|credential)/i);
  assert.doesNotMatch(`${sdk}\n${ui}`, /sessionStorage\.setItem\([^,]*(?:token|jwt|credential)/i);
});
