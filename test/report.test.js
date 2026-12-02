import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PRINT_STATES, parseReport } from '../src/anycubic/report.js';

test('a print report gives the state, progress, time, layers and file', () => {
  const update = parseReport(
    JSON.stringify({
      type: 'print',
      state: 'printing',
      data: {
        filename: 'benchy.gcode',
        progress: '42',
        remain_time: 75,
        curr_layer: 12,
        total_layers: 300,
      },
    }),
  );
  assert.deepEqual(update, {
    state: PRINT_STATES.PRINTING,
    file_name: 'benchy.gcode',
    progress: 42,
    remaining_minutes: 75,
    layer: 12,
    total_layers: 300,
  });
});

test('the firmware spelling "stoped" is a cancelled print; progress is clamped', () => {
  const update = parseReport({ type: 'print', state: 'stoped', data: { progress: 250 } });
  assert.equal(update.state, PRINT_STATES.CANCELLED);
  assert.equal(update.progress, 100);
});

test('a temperature report gives the four temperatures', () => {
  const update = parseReport(
    Buffer.from(
      JSON.stringify({
        type: 'tempature',
        data: {
          curr_nozzle_temp: 215.04,
          curr_hotbed_temp: 60,
          target_nozzle_temp: 220,
          target_hotbed_temp: 60,
        },
      }),
    ),
  );
  assert.deepEqual(update, {
    nozzle_temp: 215,
    bed_temp: 60,
    nozzle_target: 220,
    bed_target: 60,
  });
});

test('garbage and unknown reports are ignored', () => {
  assert.deepEqual(parseReport('not json'), {});
  assert.deepEqual(parseReport('null'), {});
  assert.deepEqual(parseReport({ type: 'ota' }), {});
  assert.deepEqual(parseReport({ type: 'print', state: 'weird', data: { progress: null } }), {});
});
