import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { FEATURE, printer } from '../src/devices/printer.js';
import { normalizeConfig } from '../src/config.js';
import { PrinterMonitor, TRIGGERS } from '../src/monitor.js';

const config = normalizeConfig({ host: '192.168.1.50', device_id: 'abc123' });

function setup() {
  const gladys = createFakeGladys();
  const monitor = new PrinterMonitor(gladys);
  monitor.config = config; // start() would open a socket
  return { gladys, monitor };
}

test('nothing is discovered before the printer is configured', () => {
  assert.deepEqual(buildDiscoveredDevices(createFakeGladys(), normalizeConfig()), []);
});

test('Gladys accepts the printer, whose features carry every required column', async () => {
  const gladys = createFakeGladys();
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  const [device] = gladys.fake.discoveredDevices;
  assert.equal(device.external_id, printer.deviceExternalId(gladys, config));
  for (const feature of device.features) {
    for (const column of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
      assert.notEqual(feature[column], undefined, `${feature.external_id}: ${column}`);
    }
    assert.ok(feature.min <= feature.max);
  }
});

test('the external id depends on the printer id, not on its name', () => {
  const gladys = createFakeGladys();
  const renamed = normalizeConfig({ ...config, printer_name: 'Other name' });
  assert.equal(printer.deviceExternalId(gladys, config), printer.deviceExternalId(gladys, renamed));
});

test('a report publishes the matching feature states, only the changed ones', async () => {
  const { gladys, monitor } = setup();
  await monitor.apply({ state: 'printing', progress: 10, nozzle_target: 220 });
  const ids = gladys.externalIds('printer', 'abc123');
  const published = gladys.fake.states.map((s) => s.device_feature_external_id);
  assert.ok(published.includes(ids.feature(FEATURE.STATE)));
  assert.ok(published.includes(ids.feature(FEATURE.PROGRESS)));
  assert.equal(published.length, 2, 'targets have no feature');
  const before = gladys.fake.states.length;
  await monitor.apply({ progress: 10 });
  assert.equal(gladys.fake.states.length, before, 'an unchanged value is not re-sent');
});

test('print_started fires once per job, print_finished carries the result', async () => {
  const { gladys, monitor } = setup();
  await monitor.apply({ state: 'printing', file_name: 'a.gcode' });
  await monitor.apply({ state: 'paused' });
  await monitor.apply({ state: 'printing' });
  await monitor.apply({ state: 'failed' });
  const events = gladys.fake.sceneEvents;
  assert.deepEqual(
    events.map((e) => e.key),
    [TRIGGERS.PRINT_STARTED, TRIGGERS.PRINT_FINISHED],
  );
  assert.equal(events[0].data.device, printer.deviceExternalId(gladys, config));
  assert.equal(events[1].data.result, 'failed');
  assert.equal(events[1].data.file_name, 'a.gcode');
});

test('an idle report after a finished job fires nothing more', async () => {
  const { gladys, monitor } = setup();
  await monitor.apply({ state: 'printing' });
  await monitor.apply({ state: 'finished' });
  await monitor.apply({ state: 'idle' });
  assert.equal(gladys.fake.sceneEvents.length, 2);
});

test('losing the connection fires printer_offline once, after being online', async () => {
  const { gladys, monitor } = setup();
  const changes = [];
  monitor.onOnlineChange = (online) => changes.push(online);
  monitor.setOnline(false);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'never online: no outage');
  monitor.setOnline(true);
  monitor.setOnline(false);
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    [TRIGGERS.PRINTER_OFFLINE],
  );
  assert.deepEqual(changes, [false, true, false]);
});

test('a deliberate stop is not an outage', () => {
  const { gladys, monitor } = setup();
  monitor.online = true;
  monitor.stop();
  assert.equal(monitor.online, false);
  assert.equal(gladys.fake.sceneEvents.length, 0);
});
