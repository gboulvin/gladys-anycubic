import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, isConfigured, normalizeConfig } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig trims text, coerces the port and validates the security', () => {
  const config = normalizeConfig({
    host: ' 192.168.1.50 ',
    port: '1883',
    security: 'plain',
    device_id: ' abc ',
    password: ' p ',
  });
  assert.equal(config.host, '192.168.1.50');
  assert.equal(config.port, 1883);
  assert.equal(config.security, 'plain');
  assert.equal(config.device_id, 'abc');
  assert.equal(config.password, ' p ', 'a password is kept as typed');
  assert.equal(normalizeConfig({ security: 'whatever' }).security, 'tls');
  assert.equal(normalizeConfig({ port: 'x' }).port, DEFAULT_CONFIG.port);
  assert.equal(normalizeConfig({ port: 70000 }).port, DEFAULT_CONFIG.port);
});

test('isConfigured needs the address and the printer id', () => {
  assert.equal(isConfigured(normalizeConfig()), false);
  assert.equal(isConfigured(normalizeConfig({ host: 'h' })), false);
  assert.equal(isConfigured(normalizeConfig({ host: 'h', device_id: 'd' })), true);
});
