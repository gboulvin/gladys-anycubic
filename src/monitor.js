// -----------------------------------------------------------------------------
// Printer monitor: keeps the last known state, publishes it to Gladys and fires
// the scene triggers on job transitions.
//
// Reports come from the printer's local MQTT broker (src/anycubic/mqtt.js).
// `apply()` is the one place that turns a parsed report into Gladys states and
// events, so the tests drive it directly, without a socket.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { MqttClient } from './anycubic/mqtt.js';
import { PRINT_STATES, parseReport } from './anycubic/report.js';
import { FEATURE, printer } from './devices/printer.js';
import { isConfigured } from './config.js';

const logger = createLogger({ name: 'monitor' });

/** Scene trigger keys, as declared in the manifest `scene_triggers`. Forever. */
export const TRIGGERS = {
  PRINT_STARTED: 'print_started',
  PRINT_FINISHED: 'print_finished',
  PRINTER_OFFLINE: 'printer_offline',
};

const ENDED_STATES = [PRINT_STATES.FINISHED, PRINT_STATES.FAILED, PRINT_STATES.CANCELLED];

// Which state key feeds which feature.
const FEATURE_OF = {
  state: FEATURE.STATE,
  progress: FEATURE.PROGRESS,
  remaining_minutes: FEATURE.REMAINING,
  nozzle_temp: FEATURE.NOZZLE,
  bed_temp: FEATURE.BED,
  layer: FEATURE.LAYER,
  file_name: FEATURE.FILE,
};

const TEXT_KEYS = ['state', 'file_name'];

// An unchanged value is re-sent every 30 minutes: it stays recently dated.
const HEARTBEAT_MS = 30 * 60 * 1000;

export class PrinterMonitor {
  constructor(gladys, { onChange, onOnlineChange } = {}) {
    this.gladys = gladys;
    this.onChange = onChange ?? (() => {});
    this.onOnlineChange = onOnlineChange ?? (() => {});
    this.state = {};
    this.online = false;
    this.config = null;
    this.client = null;
  }

  /** The last known values (a copy), with `online`. */
  snapshot() {
    return { ...this.state, online: this.online };
  }

  /** (Re)start the connection to the printer; stops the previous one. */
  start(config) {
    this.stop();
    this.config = config;
    if (!isConfigured(config)) {
      logger.info('Printer not configured yet: nothing to monitor');
      return;
    }
    const client = new MqttClient({
      host: config.host,
      port: config.port,
      useTls: config.security === 'tls',
      username: config.username,
      password: config.password,
      // Wildcard on the model segment: the user only knows the device id.
      topic: `anycubic/anycubicCloud/v1/printer/public/+/${config.device_id}/#`,
      clientId: `gladys-${Math.random().toString(16).slice(2, 10)}`,
    });
    client.on('connected', () => {
      logger.info('Connected to the printer broker');
      this.setOnline(true);
    });
    client.on('disconnected', () => this.setOnline(false));
    // Never log the credentials: the error text of a socket does not hold them.
    client.on('error', (err) => logger.warn(`Printer connection: ${err.message}`));
    client.on('message', (_topic, payload) => {
      this.apply(parseReport(payload)).catch((err) => logger.error('Report handling failed', err));
    });
    this.client = client;
    client.start();
  }

  stop() {
    this.client?.stop();
    this.client = null;
    this.online = false;
  }

  setOnline(online) {
    const wasOnline = this.online;
    this.online = online;
    if (!online && wasOnline && this.config) {
      this.gladys
        .publishSceneEvent(TRIGGERS.PRINTER_OFFLINE, {
          device: printer.deviceExternalId(this.gladys, this.config),
          printer_name: this.config.printer_name,
        })
        .catch((err) => logger.error('printer_offline event failed', err));
    }
    this.onOnlineChange(online);
    this.onChange();
  }

  /** Merge a parsed report: publish what changed, fire the job triggers. */
  async apply(update) {
    if (!this.config || Object.keys(update).length === 0) return;
    const before = this.state.state;
    this.state = { ...this.state, ...update };
    const ids = this.gladys.externalIds('printer', this.config.device_id);
    const states = Object.entries(update)
      .filter(([key]) => FEATURE_OF[key])
      .map(([key, value]) => ({
        device_feature_external_id: ids.feature(FEATURE_OF[key]),
        // Text features carry `text`, numeric ones `state`.
        ...(TEXT_KEYS.includes(key) ? { text: value } : { state: value }),
      }));
    if (states.length > 0) {
      await this.gladys.publishChangedStates(states, { heartbeat: HEARTBEAT_MS });
    }
    const after = this.state.state;
    if (after !== before) {
      await this.#fireTransition(before, after);
    }
    this.onChange();
  }

  async #fireTransition(before, after) {
    const data = {
      device: printer.deviceExternalId(this.gladys, this.config),
      file_name: this.state.file_name ?? '',
    };
    const wasRunning = before === PRINT_STATES.PRINTING || before === PRINT_STATES.PAUSED;
    // One event per TRANSITION, never one per report (300 events/minute cap).
    if (after === PRINT_STATES.PRINTING && !wasRunning) {
      await this.gladys.publishSceneEvent(TRIGGERS.PRINT_STARTED, data);
    } else if (wasRunning && ENDED_STATES.includes(after)) {
      await this.gladys.publishSceneEvent(TRIGGERS.PRINT_FINISHED, { ...data, result: after });
    }
  }
}
