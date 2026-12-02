// -----------------------------------------------------------------------------
// Anycubic status reports -> a flat, normalized printer state.
//
// The printer publishes JSON reports whose `type` says what they carry:
//   { "type": "print", "action": "update", "state": "printing",
//     "data": { "filename", "progress", "remain_time", "curr_layer",
//               "total_layers", "print_time" } }
//   { "type": "tempature", "data": { "curr_nozzle_temp", "curr_hotbed_temp",
//               "target_nozzle_temp", "target_hotbed_temp" } }
// ("tempature" is the firmware's own spelling). Unknown reports are ignored.
// -----------------------------------------------------------------------------

/** Normalized job states. The keys are stable: scenes store them. */
export const PRINT_STATES = {
  IDLE: 'idle',
  PRINTING: 'printing',
  PAUSED: 'paused',
  FINISHED: 'finished',
  FAILED: 'failed',
  CANCELLED: 'cancelled',
};

const STATE_ALIASES = {
  free: PRINT_STATES.IDLE,
  idle: PRINT_STATES.IDLE,
  ready: PRINT_STATES.IDLE,
  standby: PRINT_STATES.IDLE,
  printing: PRINT_STATES.PRINTING,
  busy: PRINT_STATES.PRINTING,
  heating: PRINT_STATES.PRINTING,
  preheating: PRINT_STATES.PRINTING,
  checking: PRINT_STATES.PRINTING,
  downloading: PRINT_STATES.PRINTING,
  started: PRINT_STATES.PRINTING,
  start: PRINT_STATES.PRINTING,
  resumed: PRINT_STATES.PRINTING,
  resume: PRINT_STATES.PRINTING,
  paused: PRINT_STATES.PAUSED,
  pause: PRINT_STATES.PAUSED,
  pausing: PRINT_STATES.PAUSED,
  finished: PRINT_STATES.FINISHED,
  finish: PRINT_STATES.FINISHED,
  complete: PRINT_STATES.FINISHED,
  completed: PRINT_STATES.FINISHED,
  done: PRINT_STATES.FINISHED,
  failed: PRINT_STATES.FAILED,
  error: PRINT_STATES.FAILED,
  stoped: PRINT_STATES.CANCELLED,
  stopped: PRINT_STATES.CANCELLED,
  stop: PRINT_STATES.CANCELLED,
  canceled: PRINT_STATES.CANCELLED,
  cancelled: PRINT_STATES.CANCELLED,
};

const finite = (value) => {
  const number = Number(value);
  return value !== null && value !== '' && Number.isFinite(number) ? number : undefined;
};

/**
 * Turn one raw report into a partial state (only the fields it carries).
 * @param {Buffer|string|object} raw
 * @returns {Record<string, string|number>} `{}` when the report is not understood
 */
export function parseReport(raw) {
  let message = raw;
  if (Buffer.isBuffer(raw) || typeof raw === 'string') {
    try {
      message = JSON.parse(raw.toString());
    } catch {
      return {};
    }
  }
  if (!message || typeof message !== 'object') return {};
  const data = message.data && typeof message.data === 'object' ? message.data : {};
  const update = {};
  if (message.type === 'print') {
    const state = STATE_ALIASES[String(message.state ?? message.action ?? '').toLowerCase()];
    if (state) update.state = state;
    if (typeof data.filename === 'string') update.file_name = data.filename;
    const progress = finite(data.progress);
    if (progress !== undefined) update.progress = Math.min(100, Math.max(0, Math.round(progress)));
    const remain = finite(data.remain_time);
    if (remain !== undefined) update.remaining_minutes = Math.max(0, Math.round(remain));
    const layer = finite(data.curr_layer);
    if (layer !== undefined) update.layer = Math.max(0, Math.round(layer));
    const layers = finite(data.total_layers);
    if (layers !== undefined) update.total_layers = Math.max(0, Math.round(layers));
  } else if (message.type === 'tempature' || message.type === 'temperature') {
    const fields = {
      nozzle_temp: data.curr_nozzle_temp,
      bed_temp: data.curr_hotbed_temp,
      nozzle_target: data.target_nozzle_temp,
      bed_target: data.target_hotbed_temp,
    };
    for (const [key, value] of Object.entries(fields)) {
      const number = finite(value);
      if (number !== undefined) update[key] = Math.round(number * 10) / 10;
    }
  }
  return update;
}
