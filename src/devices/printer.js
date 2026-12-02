// -----------------------------------------------------------------------------
// Device type: 3D PRINTER (one per configuration).
//
// The external id is built from the printer's own device id (the one in its
// MQTT topics), never from its label: renaming the printer keeps its history.
// The printer PUSHES its reports (no polling): src/monitor.js publishes them.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
} from '@gladysassistant/integration-sdk';

export const DEVICE_TYPE = 'printer';

/** Feature keys: forever, Gladys keys history and dashboards on them. */
export const FEATURE = {
  STATE: 'state',
  PROGRESS: 'progress',
  REMAINING: 'remaining',
  NOZZLE: 'nozzle-temperature',
  BED: 'bed-temperature',
  LAYER: 'layer',
  FILE: 'file',
};

const temperature = (ids, key, name, max) => ({
  name,
  external_id: ids.feature(key),
  category: DEVICE_FEATURE_CATEGORIES.TEMPERATURE_SENSOR,
  type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
  unit: DEVICE_FEATURE_UNITS.CELSIUS,
  min: 0,
  max,
  read_only: true,
  has_feedback: false,
  keep_history: true,
});

const text = (ids, key, name) => ({
  name,
  external_id: ids.feature(key),
  category: DEVICE_FEATURE_CATEGORIES.TEXT,
  type: DEVICE_FEATURE_TYPES.TEXT.TEXT,
  min: 0,
  max: 0,
  read_only: true,
  has_feedback: false,
  keep_history: false,
});

export const printer = {
  key: DEVICE_TYPE,

  /** The device external_id, or `undefined` while the printer id is unknown. */
  deviceExternalId(gladys, config) {
    return config.device_id ? gladys.externalIds(DEVICE_TYPE, config.device_id).device : undefined;
  },

  buildDevice(gladys, config) {
    const ids = gladys.externalIds(DEVICE_TYPE, config.device_id);
    return {
      name: config.printer_name,
      external_id: ids.device,
      features: [
        text(ids, FEATURE.STATE, 'Print status'),
        {
          name: 'Progress',
          external_id: ids.feature(FEATURE.PROGRESS),
          category: DEVICE_FEATURE_CATEGORIES.UNKNOWN,
          type: DEVICE_FEATURE_TYPES.SENSOR.INTEGER,
          unit: DEVICE_FEATURE_UNITS.PERCENT,
          min: 0,
          max: 100,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
        {
          name: 'Remaining time',
          external_id: ids.feature(FEATURE.REMAINING),
          category: DEVICE_FEATURE_CATEGORIES.DURATION,
          type: DEVICE_FEATURE_TYPES.DURATION.INTEGER,
          unit: DEVICE_FEATURE_UNITS.MINUTES,
          min: 0,
          max: 100000,
          read_only: true,
          has_feedback: false,
          keep_history: false,
        },
        temperature(ids, FEATURE.NOZZLE, 'Nozzle temperature', 400),
        temperature(ids, FEATURE.BED, 'Bed temperature', 150),
        {
          name: 'Current layer',
          external_id: ids.feature(FEATURE.LAYER),
          category: DEVICE_FEATURE_CATEGORIES.UNKNOWN,
          type: DEVICE_FEATURE_TYPES.SENSOR.INTEGER,
          min: 0,
          max: 100000,
          read_only: true,
          has_feedback: false,
          keep_history: false,
        },
        text(ids, FEATURE.FILE, 'File name'),
      ],
    };
  },
};
