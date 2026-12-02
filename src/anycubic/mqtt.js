// -----------------------------------------------------------------------------
// Minimal MQTT 3.1.1 client (QoS 0, subscribe only).
//
// The printer runs its own MQTT broker in LAN mode. The integration's only
// runtime dependency is the Gladys SDK, so instead of pulling an MQTT library
// for one subscription, this file speaks the three packets it needs: CONNECT,
// SUBSCRIBE and PINGREQ, and reads PUBLISH. The packet codec is pure (tested
// without a socket); the client adds the socket and the reconnection.
// -----------------------------------------------------------------------------

import net from 'node:net';
import tls from 'node:tls';
import { EventEmitter } from 'node:events';

const PACKET = { CONNECT: 1, CONNACK: 2, PUBLISH: 3, SUBSCRIBE: 8, PINGREQ: 12 };

function encodeLength(length) {
  const bytes = [];
  let rest = length;
  do {
    let digit = rest % 128;
    rest = Math.floor(rest / 128);
    if (rest > 0) digit |= 0x80;
    bytes.push(digit);
  } while (rest > 0);
  return Buffer.from(bytes);
}

function encodeString(text) {
  const body = Buffer.from(text, 'utf8');
  const prefix = Buffer.alloc(2);
  prefix.writeUInt16BE(body.length);
  return Buffer.concat([prefix, body]);
}

function packet(firstByte, body) {
  return Buffer.concat([Buffer.from([firstByte]), encodeLength(body.length), body]);
}

export function encodeConnect({ clientId, username, password, keepAlive = 30 }) {
  let flags = 0x02; // clean session
  const payload = [encodeString(clientId)];
  if (username) {
    flags |= 0x80;
    payload.push(encodeString(username));
    if (password) {
      flags |= 0x40;
      payload.push(encodeString(password));
    }
  }
  const keepAliveBytes = Buffer.alloc(2);
  keepAliveBytes.writeUInt16BE(keepAlive);
  const header = Buffer.concat([encodeString('MQTT'), Buffer.from([4, flags]), keepAliveBytes]);
  return packet(PACKET.CONNECT << 4, Buffer.concat([header, ...payload]));
}

export function encodeSubscribe(packetId, topic) {
  const id = Buffer.alloc(2);
  id.writeUInt16BE(packetId);
  return packet(
    (PACKET.SUBSCRIBE << 4) | 0x02,
    Buffer.concat([id, encodeString(topic), Buffer.from([0])]),
  );
}

export function encodePingreq() {
  return Buffer.from([PACKET.PINGREQ << 4, 0]);
}

/**
 * Cut as many complete packets as `buffer` holds.
 * @returns {{ packets: {type: number, flags: number, body: Buffer}[], rest: Buffer }}
 */
export function decodePackets(buffer) {
  const packets = [];
  let offset = 0;
  while (offset + 2 <= buffer.length) {
    let multiplier = 1;
    let length = 0;
    let cursor = offset + 1;
    let digit;
    do {
      if (cursor >= buffer.length) return { packets, rest: buffer.subarray(offset) };
      digit = buffer[cursor];
      length += (digit & 0x7f) * multiplier;
      multiplier *= 128;
      cursor += 1;
    } while (digit & 0x80);
    if (cursor + length > buffer.length) break;
    packets.push({
      type: buffer[offset] >> 4,
      flags: buffer[offset] & 0x0f,
      body: buffer.subarray(cursor, cursor + length),
    });
    offset = cursor + length;
  }
  return { packets, rest: buffer.subarray(offset) };
}

/** Read a PUBLISH body (QoS 0 or 1) into its topic and payload. */
export function decodePublish({ flags, body }) {
  const topicLength = body.readUInt16BE(0);
  const topic = body.subarray(2, 2 + topicLength).toString('utf8');
  const qos = (flags >> 1) & 0x03;
  const start = 2 + topicLength + (qos > 0 ? 2 : 0);
  return { topic, payload: body.subarray(start) };
}

/**
 * MQTT client that stays connected: reconnects with a growing delay.
 * Events: `connected`, `disconnected`, `message` (topic, payload), `error`.
 */
export class MqttClient extends EventEmitter {
  constructor({ host, port, useTls, username, password, topic, clientId }) {
    super();
    Object.assign(this, { host, port, useTls, username, password, topic, clientId });
    this.socket = null;
    this.buffer = Buffer.alloc(0);
    this.stopped = true;
    this.attempt = 0;
    this.timers = [];
  }

  start() {
    this.stopped = false;
    this.#open();
  }

  stop() {
    this.stopped = true;
    this.#clearTimers();
    this.socket?.destroy();
    this.socket = null;
  }

  #clearTimers() {
    for (const timer of this.timers) {
      clearTimeout(timer);
      clearInterval(timer);
    }
    this.timers = [];
  }

  #open() {
    // The printer broker uses a self-signed certificate on the home network:
    // the address is the one the user typed, so the chain is not verified.
    const socket = this.useTls
      ? tls.connect({ host: this.host, port: this.port, rejectUnauthorized: false })
      : net.connect({ host: this.host, port: this.port });
    this.socket = socket;
    this.buffer = Buffer.alloc(0);
    socket.setTimeout(20_000);
    socket.on(this.useTls ? 'secureConnect' : 'connect', () => {
      socket.write(
        encodeConnect({
          clientId: this.clientId,
          username: this.username,
          password: this.password,
        }),
      );
    });
    socket.on('data', (chunk) => this.#onData(socket, chunk));
    socket.on('timeout', () => socket.destroy());
    socket.on('error', (err) => this.emit('error', err));
    socket.on('close', () => {
      if (this.socket !== socket) return;
      this.#clearTimers();
      this.socket = null;
      this.emit('disconnected');
      if (!this.stopped) {
        this.attempt += 1;
        const delay = Math.min(5_000 * 2 ** Math.min(this.attempt - 1, 5), 120_000);
        this.timers.push(setTimeout(() => this.#open(), delay));
      }
    });
  }

  #onData(socket, chunk) {
    const { packets, rest } = decodePackets(Buffer.concat([this.buffer, chunk]));
    this.buffer = rest;
    for (const pkt of packets) {
      if (pkt.type === PACKET.CONNACK) {
        if (pkt.body[1] !== 0) {
          this.emit('error', new Error(`MQTT connection refused (code ${pkt.body[1]})`));
          socket.destroy();
          return;
        }
        this.attempt = 0;
        socket.write(encodeSubscribe(1, this.topic));
        this.timers.push(setInterval(() => socket.write(encodePingreq()), 15_000));
        this.emit('connected');
      } else if (pkt.type === PACKET.PUBLISH) {
        const { topic, payload } = decodePublish(pkt);
        this.emit('message', topic, payload);
      }
    }
  }
}

/** Check that the broker answers: resolves once CONNACK is accepted. */
export function probeBroker(options, timeoutMs = 8_000) {
  return new Promise((resolve, reject) => {
    const client = new MqttClient({ ...options, topic: options.topic ?? '#' });
    const timer = setTimeout(() => done(new Error('timeout')), timeoutMs);
    function done(err) {
      clearTimeout(timer);
      client.stop();
      if (err) reject(err);
      else resolve();
    }
    client.on('connected', () => done());
    client.on('error', (err) => done(err));
    client.start();
  });
}
