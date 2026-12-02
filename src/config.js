// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. This module provides the defaults and normalizes the
// received object, so the rest of the code never deals with `undefined`.
// -----------------------------------------------------------------------------

// Defaults: they MUST stay consistent with the `default` values declared in the
// `config_schema` of the manifest (checked by test/manifest.test.js).
export const DEFAULT_CONFIG = {
  host: '',
  port: 9883,
  // 'tls' | 'plain': how the printer broker is reached.
  security: 'tls',
  device_id: '',
  username: '',
  password: '',
  printer_name: 'Anycubic printer',
};

const text = (value, fallback) => (typeof value === 'string' ? value.trim() : fallback);

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const port = Number(raw.port ?? DEFAULT_CONFIG.port);
  return {
    host: text(raw.host, DEFAULT_CONFIG.host),
    port: Number.isInteger(port) && port > 0 && port < 65536 ? port : DEFAULT_CONFIG.port,
    security: raw.security === 'plain' ? 'plain' : 'tls',
    device_id: text(raw.device_id, DEFAULT_CONFIG.device_id),
    username: text(raw.username, DEFAULT_CONFIG.username),
    // A password is kept as typed: spaces may be part of it.
    password: typeof raw.password === 'string' ? raw.password : DEFAULT_CONFIG.password,
    printer_name: text(raw.printer_name, '') || DEFAULT_CONFIG.printer_name,
  };
}

/** The printer can be reached once the address and the printer id are known. */
export function isConfigured(config) {
  return config.host !== '' && config.device_id !== '';
}
