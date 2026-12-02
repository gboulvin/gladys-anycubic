// -----------------------------------------------------------------------------
// Device registry: the printer, built from the configuration.
// -----------------------------------------------------------------------------

import { isConfigured } from '../config.js';
import { printer } from './printer.js';

/**
 * Discovery payload for Gladys: the printer once it is configured, nothing
 * before (a printer without id could not get a stable external id).
 */
export function buildDiscoveredDevices(gladys, config) {
  return isConfigured(config) ? [printer.buildDevice(gladys, config)] : [];
}
