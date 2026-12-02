// -----------------------------------------------------------------------------
// Scene actions (manifest `scene_actions`), keyed by the manifest key.
// Scene TRIGGERS are fired by src/monitor.js.
//
// Rules: handlers receive RESOLVED fields and return the declared scalar
// `outputs`; throwing fails this action only; a scene action never fires a
// scene event as a consequence of being called (it would loop).
// -----------------------------------------------------------------------------

import { PRINT_STATES } from './anycubic/report.js';

export const SCENE_ACTIONS = {
  /** Read the last known printer status, for the next actions of the scene. */
  async get_print_status(_gladys, { monitor }) {
    const snapshot = monitor.snapshot();
    return {
      state: snapshot.state ?? PRINT_STATES.IDLE,
      progress: snapshot.progress ?? 0,
      remaining_minutes: snapshot.remaining_minutes ?? 0,
      online: snapshot.online,
    };
  },
};
