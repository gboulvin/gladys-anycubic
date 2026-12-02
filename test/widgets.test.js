import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { testConnection } from '../src/connection.js';
import { normalizeConfig } from '../src/config.js';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { PrinterMonitor } from '../src/monitor.js';
import { PRINTER_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';

const gladys = createFakeGladys();
const config = normalizeConfig({ host: '192.168.1.50', device_id: 'abc123' });
const widget = WIDGETS[PRINTER_STATUS_WIDGET];
const monitor = new PrinterMonitor(gladys);
monitor.config = config;

const getContent = (cfg = config) =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config: cfg, monitor });

test('the content is valid, in every state', async () => {
  assert.deepEqual(validateWidgetContent(await getContent()), []);
  await monitor.apply({ state: 'printing', progress: 40 });
  monitor.online = true;
  assert.deepEqual(validateWidgetContent(await getContent()), []);
  assert.deepEqual(validateWidgetContent(await getContent(normalizeConfig())), []);
});

test('the live tiles reference features the integration publishes', async () => {
  const featureIds = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = (await getContent()).components.filter((c) => c.device_feature);
  assert.ok(tiles.length >= 3);
  for (const tile of tiles) assert.ok(featureIds.has(tile.device_feature), tile.device_feature);
});

test('the status rows follow the monitor', async () => {
  monitor.online = false;
  const { components } = await getContent();
  const items = components.find((c) => c.type === 'status').items;
  assert.equal(items[1].color, 'danger');
  assert.equal(items[0].value.en, 'Printing');
});

test('the button action answers a short multi-language toast; unknown ones fail', async () => {
  const { action } = (await getContent()).components.find((c) => c.type === 'button');
  // Unconfigured: answers at once, without opening a socket.
  const message = await widget.action(gladys, {
    actionKey: action.key,
    params: {},
    config: normalizeConfig(),
  });
  assert.ok(message.en && message.fr && message.de && message.es);
  assert.ok(message.en.length <= 200);
  await assert.rejects(widget.action(gladys, { actionKey: 'nope', config }), /Unknown/);
});

test('testConnection reports success, failure and a missing configuration', async () => {
  assert.match((await testConnection(config, async () => {})).en, /works/);
  const failed = await testConnection(config, async () => {
    throw new Error('ECONNREFUSED');
  });
  assert.match(failed.en, /ECONNREFUSED/);
  assert.match((await testConnection(normalizeConfig(), async () => {})).en, /configuration/);
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
