import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { normalizeConfig } from '../src/config.js';
import { PrinterMonitor } from '../src/monitor.js';
import { SCENE_ACTIONS } from '../src/scenes.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);

test('get_print_status returns exactly the declared outputs', async () => {
  const gladys = createFakeGladys();
  const monitor = new PrinterMonitor(gladys);
  monitor.config = normalizeConfig({ host: 'h', device_id: 'd' });
  await monitor.apply({ state: 'printing', progress: 55, remaining_minutes: 30 });
  monitor.online = true;
  const outputs = await SCENE_ACTIONS.get_print_status(gladys, { fields: {}, monitor });
  assert.deepEqual(outputs, {
    state: 'printing',
    progress: 55,
    remaining_minutes: 30,
    online: true,
  });
  const declared = manifest.scene_actions
    .find((a) => a.key === 'get_print_status')
    .outputs.map((o) => o.key);
  assert.deepEqual(Object.keys(outputs).sort(), [...declared].sort());
});

test('get_print_status answers idle and offline before any report', async () => {
  const monitor = new PrinterMonitor(createFakeGladys());
  const outputs = await SCENE_ACTIONS.get_print_status(null, { monitor });
  assert.deepEqual(outputs, { state: 'idle', progress: 0, remaining_minutes: 0, online: false });
});

test('print_finished data only carries declared keys', async () => {
  const gladys = createFakeGladys();
  const monitor = new PrinterMonitor(gladys);
  monitor.config = normalizeConfig({ host: 'h', device_id: 'd' });
  await monitor.apply({ state: 'printing', file_name: 'x.gcode' });
  await monitor.apply({ state: 'finished' });
  const trigger = manifest.scene_triggers.find((t) => t.key === 'print_finished');
  const declared = [...trigger.fields, ...trigger.variables].map((e) => e.key);
  for (const event of gladys.fake.sceneEvents) {
    for (const key of Object.keys(event.data)) {
      assert.ok(
        manifest.scene_triggers.find((t) => t.key === event.key),
        event.key,
      );
      if (event.key === 'print_finished') assert.ok(declared.includes(key), key);
    }
  }
});
