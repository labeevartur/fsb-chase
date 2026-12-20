// Связь проектора и телефонов через сервер обмена сообщениями (MQTT поверх WebSocket).
// Работает там, где обычный HTTPS/WSS доступен, без прямого WebRTC-соединения между устройствами.
// Подключение идёт сразу к двум серверам: если один недоступен, связь идёт через второй.
// Повторные копии одного сообщения отбрасываются по номеру.

export const RELAY_BROKERS = [
  { url: 'wss://public.cloud.shiftr.io', username: 'public', password: 'public' },
  { url: 'wss://broker.emqx.io:8084/mqtt' },
  { url: 'wss://broker.hivemq.com:8884/mqtt' },
];

const TOPIC_ROOT = 'fsbc/v2';
const enc = new TextEncoder();
const dec = new TextDecoder();

function encodeLength(n) {
  const out = [];
  do {
    let b = n % 128;
    n = Math.floor(n / 128);
    if (n > 0) b |= 128;
    out.push(b);
  } while (n > 0);
  return out;
}

function utf8Field(str) {
  const b = enc.encode(str);
  return [b.length >> 8, b.length & 255, ...b];
}

function connectPacket(clientId, keepalive, username, password) {
  let flags = 0x02; // clean session
  const payload = [...utf8Field(clientId)];
  if (username) {
    flags |= 0x80;
    payload.push(...utf8Field(username));
  }
  if (password) {
    flags |= 0x40;
    payload.push(...utf8Field(password));
  }
  const body = [
    ...utf8Field('MQTT'),
    4, // уровень протокола 3.1.1
    flags,
    keepalive >> 8, keepalive & 255,
    ...payload,
  ];
  return new Uint8Array([0x10, ...encodeLength(body.length), ...body]);
}

function subscribePacket(packetId, topics) {
  const body = [packetId >> 8, packetId & 255];
  for (const t of topics) body.push(...utf8Field(t), 0);
  return new Uint8Array([0x82, ...encodeLength(body.length), ...body]);
}

function publishPacket(topic, payload) {
  const t = utf8Field(topic);
  const p = enc.encode(payload);
  const body = new Uint8Array(t.length + p.length);
  body.set(t, 0);
  body.set(p, t.length);
  return new Uint8Array([0x30, ...encodeLength(body.length), ...body]);
}

class BrokerSocket {
  constructor(spec, clientId, owner) {
    const cfg = typeof spec === 'string' ? { url: spec } : spec;
    this.url = cfg.url;
    this.username = cfg.username || '';
    this.password = cfg.password || '';
    this.clientId = clientId;
    this.owner = owner;
    this.ws = null;
    this.connAcked = false;
    this.ready = false;
    this.closed = false;
    this.buf = new Uint8Array(0);
    this.packetId = 1;
    this.retry = 1000;
    this.pingTimer = 0;
    this.subFallbackTimer = 0;
    this.reconnectTimer = 0;
    this.pokeTimer = 0;
    this.lastRecv = 0;
    this.connect();
  }

  connect() {
    if (this.closed) return;
    clearTimeout(this.reconnectTimer);
    clearTimeout(this.subFallbackTimer);
    clearTimeout(this.pokeTimer);
    let ws;
    try {
      ws = new WebSocket(this.url, ['mqtt']);
    } catch (_) {
      this.scheduleReconnect();
      return;
    }
    this.ws = ws;
    this.connAcked = false;
    this.ready = false;
    this.buf = new Uint8Array(0);
    ws.binaryType = 'arraybuffer';
    const openTimeout = setTimeout(() => {
      if (!this.ready && this.ws === ws) { try { ws.close(); } catch (_) {} }
    }, 8000);
    ws.onopen = () => {
      try { ws.send(connectPacket(this.clientId, 30, this.username, this.password)); } catch (_) {}
    };
    ws.onmessage = (e) => {
      this.lastRecv = Date.now();
      clearTimeout(this.pokeTimer);
      const chunk = new Uint8Array(e.data);
      const merged = new Uint8Array(this.buf.length + chunk.length);
      merged.set(this.buf, 0);
      merged.set(chunk, this.buf.length);
      this.buf = merged;
      this.parse();
      if (this.ready) clearTimeout(openTimeout);
    };
    ws.onerror = () => {};
    ws.onclose = () => {
      clearTimeout(openTimeout);
      clearTimeout(this.subFallbackTimer);
      clearTimeout(this.pokeTimer);
      clearInterval(this.pingTimer);
      if (this.ws !== ws) return;
      const wasReady = this.ready;
      this.connAcked = false;
      this.ready = false;
      if (wasReady) this.owner.onBrokerChange();
      this.scheduleReconnect();
    };
  }

  scheduleReconnect() {
    if (this.closed) return;
    clearTimeout(this.reconnectTimer);
    const wait = this.retry;
    this.retry = Math.min(this.retry * 1.7, 8000);
    this.reconnectTimer = setTimeout(() => this.connect(), wait);
  }

  poke() {
    if (this.closed) return;
    if (!this.ws || this.ws.readyState >= 2) {
      this.retry = 1000;
      this.connect();
      return;
    }
    if (this.ready && Date.now() - this.lastRecv > 8000) {
      const sentAt = Date.now();
      this.raw(new Uint8Array([0xc0, 0x00]));
      clearTimeout(this.pokeTimer);
      this.pokeTimer = setTimeout(() => {
        if (!this.closed && this.ready && this.lastRecv < sentAt) {
          try { if (this.ws) this.ws.close(); } catch (_) {}
        }
      }, 3000);
    }
  }

  markReady() {
    if (this.ready || !this.connAcked) return;
    clearTimeout(this.subFallbackTimer);
    this.ready = true;
    this.retry = 1000;
    this.owner.onBrokerChange();
  }

  parse() {
    let buf = this.buf;
    while (buf.length >= 2) {
      let mult = 1, len = 0, i = 1, b;
      do {
        if (i >= buf.length) {
          this.buf = buf;
          return;
        }
        b = buf[i++];
        len += (b & 127) * mult;
        mult *= 128;
      } while (b & 128);
      if (buf.length < i + len) {
        this.buf = buf;
        return;
      }
      const type = buf[0] >> 4;
      const flags = buf[0] & 15;
      const body = buf.subarray(i, i + len);
      buf = buf.subarray(i + len);
      this.handle(type, flags, body);
    }
    this.buf = buf;
  }

  handle(type, flags, body) {
    if (type === 2) { // CONNACK
      if (body[1] === 0) {
        this.connAcked = true;
        this.retry = 1000;
        if (this.owner.topics.length) {
          this.raw(subscribePacket(this.packetId++, this.owner.topics));
          clearTimeout(this.subFallbackTimer);
          this.subFallbackTimer = setTimeout(() => this.markReady(), 600);
        } else {
          this.markReady();
        }
        clearInterval(this.pingTimer);
        this.pingTimer = setInterval(() => {
          if (Date.now() - this.lastRecv > 45000) {
            try { this.ws.close(); } catch (_) {}
            return;
          }
          this.raw(new Uint8Array([0xc0, 0x00]));
        }, 15000);
      } else {
        try { this.ws.close(); } catch (_) {}
      }
    } else if (type === 9) { // SUBACK
      this.markReady();
    } else if (type === 3) { // PUBLISH
      const qos = (flags >> 1) & 3;
      const tlen = (body[0] << 8) | body[1];
      const topic = dec.decode(body.subarray(2, 2 + tlen));
      let off = 2 + tlen;
      if (qos > 0) off += 2;
      const payload = dec.decode(body.subarray(off));
      this.owner.onPublish(topic, payload);
    }
  }

  subscribe(topics) {
    if (!this.connAcked || !topics.length) return;
    this.raw(subscribePacket(this.packetId++, topics));
  }

  publish(topic, payload) {
    if (!this.ready) return false;
    return this.raw(publishPacket(topic, payload));
  }

  raw(bytes) {
    if (!this.ws || this.ws.readyState !== 1) return false;
    try { this.ws.send(bytes); return true; } catch (_) { return false; }
  }

  close() {
    this.closed = true;
    clearTimeout(this.reconnectTimer);
    clearTimeout(this.subFallbackTimer);
    clearTimeout(this.pokeTimer);
    clearInterval(this.pingTimer);
    try { if (this.ws) this.ws.close(); } catch (_) {}
  }
}

class Emitter {
  constructor() { this.h = {}; }
  on(ev, fn) { (this.h[ev] = this.h[ev] || []).push(fn); return this; }
  emit(ev, ...args) { for (const fn of this.h[ev] || []) { try { fn(...args); } catch (e) { console.error(e); } } }
}

export class Relay extends Emitter {
  constructor({ role, room, cid }) {
    super();
    this.role = role;
    this.room = room;
    this.cid = String(cid || (role + '-' + Math.random().toString(36).slice(2, 10))).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
    this.sid = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    this.seq = 0;
    this.seen = new Map();
    this.topics = [];
    this.destroyed = false;
    this.online = false;
    this.setRoom(room);
    const idBase = 'fsbc-' + this.cid.replace(/[^a-zA-Z0-9]/g, '').slice(0, 10) + '-' + Math.random().toString(36).slice(2, 7);
    this.sockets = RELAY_BROKERS.map((spec, i) => new BrokerSocket(spec, idBase + '-' + i, this));
  }

  base() { return `${TOPIC_ROOT}/${this.room}`; }

  setRoom(room) {
    this.room = room;
    if (this.role === 'host') {
      this.topics = [`${this.base()}/up`];
    } else {
      this.topics = [`${this.base()}/all`, `${this.base()}/to/${this.cid}`];
    }
    for (const s of this.sockets || []) s.subscribe(this.topics);
  }

  poke() {
    if (this.destroyed) return;
    for (const s of this.sockets) s.poke();
  }

  onBrokerChange() {
    const online = this.sockets.some((s) => s.ready);
    if (online !== this.online) {
      this.online = online;
      this.emit(online ? 'online' : 'offline');
    } else if (online) {
      this.emit('resubscribe');
    }
  }

  publish(topic, envelope) {
    if (this.destroyed) return false;
    envelope.s = this.sid;
    envelope.n = ++this.seq;
    const payload = JSON.stringify(envelope);
    let ok = false;
    for (const s of this.sockets) if (s.publish(topic, payload)) ok = true;
    return ok;
  }

  onPublish(topic, payload) {
    let env;
    try { env = JSON.parse(payload); } catch (_) { return; }
    if (!env || typeof env !== 'object') return;
    const key = env.s + ':' + env.n;
    if (this.seen.has(key)) return;
    this.seen.set(key, Date.now());
    if (this.seen.size > 4000) {
      const cutoff = Date.now() - 60000;
      for (const [k, t] of this.seen) if (t < cutoff) this.seen.delete(k);
      if (this.seen.size > 4000) this.seen.clear();
    }
    this.emit('message', topic, env);
  }

  destroy() {
    this.destroyed = true;
    for (const s of this.sockets) s.close();
  }
}

// Виртуальное соединение с одним телефоном на стороне проектора
export class HostLink extends Emitter {
  constructor(relay, cid) {
    super();
    this.relay = relay;
    this.cid = cid;
    this.peer = cid;
    this.open = true;
    this.lastSeen = Date.now();
  }
  send(msg) {
    if (!this.open) return;
    this.relay.publish(`${this.relay.base()}/to/${this.cid}`, { f: 'host', m: msg });
  }
  close() {
    if (!this.open) return;
    this.open = false;
    this.emit('close');
  }
}

export function createHostRelay(room) {
  const relay = new Relay({ role: 'host', room });
  const links = new Map();
  relay.on('message', (topic, env) => {
    if (env.f === 'host' || !env.c) return;
    let link = links.get(env.c);
    if (env.m && env.m.t === 'bye') {
      if (link) {
        link.emit('data', env.m);
        links.delete(env.c);
        link.close();
      }
      return;
    }
    if (!link || !link.open) {
      link = new HostLink(relay, env.c);
      links.set(env.c, link);
      relay.emit('connection', link);
      link.emit('open');
    }
    link.lastSeen = Date.now();
    if (env.m && env.m.t !== 'ping') link.emit('data', env.m);
  });
  // Телефоны, которые долго молчат (45 с), считаются отключившимися
  const sweeper = setInterval(() => {
    const now = Date.now();
    for (const [cid, link] of [...links]) {
      if (now - link.lastSeen > 45000) {
        links.delete(cid);
        link.close();
      }
    }
  }, 5000);
  relay.broadcast = (msg) => relay.publish(`${relay.base()}/all`, { f: 'host', m: msg });
  const origDestroy = relay.destroy.bind(relay);
  relay.destroy = () => { clearInterval(sweeper); origDestroy(); };
  relay.links = links;
  return relay;
}

// Соединение телефона с проектором
export class ClientLink extends Emitter {
  constructor({ room, cid }) {
    super();
    this.cid = cid;
    this.relay = new Relay({ role: 'client', room, cid });
    this.open = false;
    this.closed = false;
    this.lastHostMsg = 0;
    this.lastHostSeq = new Map();
    this.relay.on('online', () => {
      this.sendRaw({ t: 'ping' });
      this.emit('server');
    });
    this.relay.on('resubscribe', () => {
      this.sendRaw({ t: 'ping' });
    });
    this.relay.on('offline', () => this.emit('server-lost'));
    this.relay.on('message', (topic, env) => {
      if (env.f !== 'host' || !env.m) return;
      // Отбрасываем устаревшие состояния от той же сессии хоста (при рассинхроне двух брокеров)
      const sid = typeof env.s === 'string' ? env.s : '';
      const seq = typeof env.n === 'number' ? env.n : 0;
      const mt = env.m.t;
      if ((mt === 'snap' || mt === 'state' || mt === 'lobby') && sid && seq > 0) {
        const prev = this.lastHostSeq.get(sid) || 0;
        if (seq < prev) return;
        this.lastHostSeq.set(sid, seq);
        if (this.lastHostSeq.size > 32) {
          const oldest = this.lastHostSeq.keys().next().value;
          this.lastHostSeq.delete(oldest);
        }
      }
      this.lastHostMsg = Date.now();
      if (!this.open) {
        this.open = true;
        this.emit('open');
      }
      this.emit('data', env.m);
    });
    this.pingTimer = setInterval(() => {
      if (this.closed) return;
      this.sendRaw({ t: 'ping' });
      if (this.open && Date.now() - this.lastHostMsg > 15000) {
        this.open = false;
        this.emit('host-lost');
      }
    }, 3000);
  }
  get serverOnline() { return this.relay.online; }
  poke() {
    if (this.closed) return;
    this.relay.poke();
    this.sendRaw({ t: 'ping' });
  }
  sendRaw(msg) {
    return this.relay.publish(`${this.relay.base()}/up`, { f: 'client', c: this.cid, m: msg });
  }
  send(msg) {
    if (!this.open && !this.serverOnline && msg.t !== 'peek' && msg.t !== 'hello') return;
    this.sendRaw(msg);
  }
  setRoom(room) { this.relay.setRoom(room); this.open = false; this.lastHostMsg = 0; this.lastHostSeq.clear(); }
  close() {
    if (this.closed) return;
    this.closed = true;
    clearInterval(this.pingTimer);
    this.open = false;
    this.relay.destroy();
    this.emit('close');
  }
}
