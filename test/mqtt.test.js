import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  decodePackets,
  decodePublish,
  encodeConnect,
  encodePingreq,
  encodeSubscribe,
} from '../src/anycubic/mqtt.js';

test('CONNECT carries the credentials flags and the client id', () => {
  const pkt = encodeConnect({ clientId: 'c1', username: 'u', password: 'p' });
  const [decoded] = decodePackets(pkt).packets;
  assert.equal(decoded.type, 1);
  assert.equal(decoded.body[7], 0xc2, 'clean session + user + password');
  assert.ok(decoded.body.includes(Buffer.from('c1')));
  const anonymous = decodePackets(encodeConnect({ clientId: 'c1' })).packets[0];
  assert.equal(anonymous.body[7], 0x02);
});

test('SUBSCRIBE and PINGREQ are well formed', () => {
  const [sub] = decodePackets(encodeSubscribe(1, 'a/#')).packets;
  assert.equal(sub.type, 8);
  assert.equal(sub.flags, 2);
  assert.deepEqual([...encodePingreq()], [0xc0, 0]);
});

test('decodePackets keeps a partial packet for the next chunk, and splits two', () => {
  const body = Buffer.concat([Buffer.from([0, 1]), Buffer.from('t'), Buffer.from('hello')]);
  const publish = Buffer.concat([Buffer.from([0x30, body.length]), body]);
  const both = Buffer.concat([publish, publish]);
  const first = decodePackets(both.subarray(0, publish.length + 3));
  assert.equal(first.packets.length, 1);
  const second = decodePackets(Buffer.concat([first.rest, both.subarray(publish.length + 3)]));
  assert.equal(second.packets.length, 1);
  assert.deepEqual(decodePublish(second.packets[0]), { topic: 't', payload: Buffer.from('hello') });
});

test('decodePackets reads a multi-byte remaining length', () => {
  const body = Buffer.alloc(200, 1);
  const pkt = Buffer.concat([Buffer.from([0x30, 0xc8, 0x01]), body]);
  assert.equal(decodePackets(pkt).packets[0].body.length, 200);
});
