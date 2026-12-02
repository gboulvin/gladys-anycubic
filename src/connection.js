// Shared by the `test_connection` manifest action and the widget button.

import { probeBroker } from './anycubic/mqtt.js';
import { isConfigured } from './config.js';
import { MESSAGES } from './i18n.js';

/** Try the printer broker, resolve a multi-language message. */
export async function testConnection(config, probe = probeBroker) {
  if (!isConfigured(config)) return MESSAGES.notConfigured;
  try {
    await probe({
      host: config.host,
      port: config.port,
      useTls: config.security === 'tls',
      username: config.username,
      password: config.password,
      clientId: `gladys-test-${Math.random().toString(16).slice(2, 8)}`,
    });
    return MESSAGES.reachable;
  } catch (err) {
    return MESSAGES.unreachable(err.message);
  }
}
