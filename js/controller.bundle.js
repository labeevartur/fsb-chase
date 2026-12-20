(() => {
  // js/shared.js
  var SQUADS = [
    { id: 0, name: "\u0410\u041B\u042C\u0424\u0410", color: "#38bdf8", glow: "rgba(56, 189, 248, 0.55)", keyCode: "Space", keyLabel: "\u041F\u0420\u041E\u0411\u0415\u041B" },
    { id: 1, name: "\u0412\u042B\u041C\u041F\u0415\u041B", color: "#34d399", glow: "rgba(52, 211, 153, 0.55)", keyCode: "Enter", keyLabel: "ENTER" },
    { id: 2, name: "\u0413\u0420\u041E\u041C", color: "#fbbf24", glow: "rgba(251, 191, 36, 0.55)", keyCode: "KeyA", keyLabel: "A / \u0424" },
    { id: 3, name: "\u0429\u0418\u0422", color: "#f472b6", glow: "rgba(244, 114, 182, 0.55)", keyCode: "KeyL", keyLabel: "L / \u0414" }
  ];
  function cleanRoom(s) {
    return (s || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
  }

  // js/relay.js
  var RELAY_BROKERS = [
    { url: "wss://public.cloud.shiftr.io", username: "public", password: "public" },
    { url: "wss://broker.emqx.io:8084/mqtt" },
    { url: "wss://broker.hivemq.com:8884/mqtt" }
  ];
  var TOPIC_ROOT = "fsbc/v2";
  var enc = new TextEncoder();
  var dec = new TextDecoder();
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
    let flags = 2;
    const payload = [...utf8Field(clientId)];
    if (username) {
      flags |= 128;
      payload.push(...utf8Field(username));
    }
    if (password) {
      flags |= 64;
      payload.push(...utf8Field(password));
    }
    const body = [
      ...utf8Field("MQTT"),
      4,
      // уровень протокола 3.1.1
      flags,
      keepalive >> 8,
      keepalive & 255,
      ...payload
    ];
    return new Uint8Array([16, ...encodeLength(body.length), ...body]);
  }
  function subscribePacket(packetId, topics) {
    const body = [packetId >> 8, packetId & 255];
    for (const t of topics) body.push(...utf8Field(t), 0);
    return new Uint8Array([130, ...encodeLength(body.length), ...body]);
  }
  function publishPacket(topic, payload) {
    const t = utf8Field(topic);
    const p = enc.encode(payload);
    const body = new Uint8Array(t.length + p.length);
    body.set(t, 0);
    body.set(p, t.length);
    return new Uint8Array([48, ...encodeLength(body.length), ...body]);
  }
  var BrokerSocket = class {
    constructor(spec, clientId, owner) {
      const cfg = typeof spec === "string" ? { url: spec } : spec;
      this.url = cfg.url;
      this.username = cfg.username || "";
      this.password = cfg.password || "";
      this.clientId = clientId;
      this.owner = owner;
      this.ws = null;
      this.connAcked = false;
      this.ready = false;
      this.closed = false;
      this.buf = new Uint8Array(0);
      this.packetId = 1;
      this.retry = 1e3;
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
        ws = new WebSocket(this.url, ["mqtt"]);
      } catch (_) {
        this.scheduleReconnect();
        return;
      }
      this.ws = ws;
      this.connAcked = false;
      this.ready = false;
      this.buf = new Uint8Array(0);
      ws.binaryType = "arraybuffer";
      const openTimeout = setTimeout(() => {
        if (!this.ready && this.ws === ws) {
          try {
            ws.close();
          } catch (_) {
          }
        }
      }, 8e3);
      ws.onopen = () => {
        try {
          ws.send(connectPacket(this.clientId, 30, this.username, this.password));
        } catch (_) {
        }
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
      ws.onerror = () => {
      };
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
      this.retry = Math.min(this.retry * 1.7, 8e3);
      this.reconnectTimer = setTimeout(() => this.connect(), wait);
    }
    poke() {
      if (this.closed) return;
      if (!this.ws || this.ws.readyState >= 2) {
        this.retry = 1e3;
        this.connect();
        return;
      }
      if (this.ready && Date.now() - this.lastRecv > 8e3) {
        const sentAt = Date.now();
        this.raw(new Uint8Array([192, 0]));
        clearTimeout(this.pokeTimer);
        this.pokeTimer = setTimeout(() => {
          if (!this.closed && this.ready && this.lastRecv < sentAt) {
            try {
              if (this.ws) this.ws.close();
            } catch (_) {
            }
          }
        }, 3e3);
      }
    }
    markReady() {
      if (this.ready || !this.connAcked) return;
      clearTimeout(this.subFallbackTimer);
      this.ready = true;
      this.retry = 1e3;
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
      if (type === 2) {
        if (body[1] === 0) {
          this.connAcked = true;
          this.retry = 1e3;
          if (this.owner.topics.length) {
            this.raw(subscribePacket(this.packetId++, this.owner.topics));
            clearTimeout(this.subFallbackTimer);
            this.subFallbackTimer = setTimeout(() => this.markReady(), 600);
          } else {
            this.markReady();
          }
          clearInterval(this.pingTimer);
          this.pingTimer = setInterval(() => {
            if (Date.now() - this.lastRecv > 45e3) {
              try {
                this.ws.close();
              } catch (_) {
              }
              return;
            }
            this.raw(new Uint8Array([192, 0]));
          }, 15e3);
        } else {
          try {
            this.ws.close();
          } catch (_) {
          }
        }
      } else if (type === 9) {
        this.markReady();
      } else if (type === 3) {
        const qos = flags >> 1 & 3;
        const tlen = body[0] << 8 | body[1];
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
      try {
        this.ws.send(bytes);
        return true;
      } catch (_) {
        return false;
      }
    }
    close() {
      this.closed = true;
      clearTimeout(this.reconnectTimer);
      clearTimeout(this.subFallbackTimer);
      clearTimeout(this.pokeTimer);
      clearInterval(this.pingTimer);
      try {
        if (this.ws) this.ws.close();
      } catch (_) {
      }
    }
  };
  var Emitter = class {
    constructor() {
      this.h = {};
    }
    on(ev, fn) {
      (this.h[ev] = this.h[ev] || []).push(fn);
      return this;
    }
    emit(ev, ...args) {
      for (const fn of this.h[ev] || []) {
        try {
          fn(...args);
        } catch (e) {
          console.error(e);
        }
      }
    }
  };
  var Relay = class extends Emitter {
    constructor({ role, room: room2, cid: cid2 }) {
      super();
      this.role = role;
      this.room = room2;
      this.cid = String(cid2 || role + "-" + Math.random().toString(36).slice(2, 10)).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40);
      this.sid = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
      this.seq = 0;
      this.seen = /* @__PURE__ */ new Map();
      this.topics = [];
      this.destroyed = false;
      this.online = false;
      this.setRoom(room2);
      const idBase = "fsbc-" + this.cid.replace(/[^a-zA-Z0-9]/g, "").slice(0, 10) + "-" + Math.random().toString(36).slice(2, 7);
      this.sockets = RELAY_BROKERS.map((spec, i) => new BrokerSocket(spec, idBase + "-" + i, this));
    }
    base() {
      return `${TOPIC_ROOT}/${this.room}`;
    }
    setRoom(room2) {
      this.room = room2;
      if (this.role === "host") {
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
        this.emit(online ? "online" : "offline");
      } else if (online) {
        this.emit("resubscribe");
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
      try {
        env = JSON.parse(payload);
      } catch (_) {
        return;
      }
      if (!env || typeof env !== "object") return;
      const key = env.s + ":" + env.n;
      if (this.seen.has(key)) return;
      this.seen.set(key, Date.now());
      if (this.seen.size > 4e3) {
        const cutoff = Date.now() - 6e4;
        for (const [k, t] of this.seen) if (t < cutoff) this.seen.delete(k);
        if (this.seen.size > 4e3) this.seen.clear();
      }
      this.emit("message", topic, env);
    }
    destroy() {
      this.destroyed = true;
      for (const s of this.sockets) s.close();
    }
  };
  var ClientLink = class extends Emitter {
    constructor({ room: room2, cid: cid2 }) {
      super();
      this.cid = cid2;
      this.relay = new Relay({ role: "client", room: room2, cid: cid2 });
      this.open = false;
      this.closed = false;
      this.lastHostMsg = 0;
      this.lastHostSeq = /* @__PURE__ */ new Map();
      this.relay.on("online", () => {
        this.sendRaw({ t: "ping" });
        this.emit("server");
      });
      this.relay.on("resubscribe", () => {
        this.sendRaw({ t: "ping" });
      });
      this.relay.on("offline", () => this.emit("server-lost"));
      this.relay.on("message", (topic, env) => {
        if (env.f !== "host" || !env.m) return;
        const sid = typeof env.s === "string" ? env.s : "";
        const seq = typeof env.n === "number" ? env.n : 0;
        const mt = env.m.t;
        if ((mt === "snap" || mt === "state" || mt === "lobby") && sid && seq > 0) {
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
          this.emit("open");
        }
        this.emit("data", env.m);
      });
      this.pingTimer = setInterval(() => {
        if (this.closed) return;
        this.sendRaw({ t: "ping" });
        if (this.open && Date.now() - this.lastHostMsg > 15e3) {
          this.open = false;
          this.emit("host-lost");
        }
      }, 3e3);
    }
    get serverOnline() {
      return this.relay.online;
    }
    poke() {
      if (this.closed) return;
      this.relay.poke();
      this.sendRaw({ t: "ping" });
    }
    sendRaw(msg) {
      return this.relay.publish(`${this.relay.base()}/up`, { f: "client", c: this.cid, m: msg });
    }
    send(msg) {
      if (!this.open && !this.serverOnline && msg.t !== "peek" && msg.t !== "hello") return;
      this.sendRaw(msg);
    }
    setRoom(room2) {
      this.relay.setRoom(room2);
      this.open = false;
      this.lastHostMsg = 0;
      this.lastHostSeq.clear();
    }
    close() {
      if (this.closed) return;
      this.closed = true;
      clearInterval(this.pingTimer);
      this.open = false;
      this.relay.destroy();
      this.emit("close");
    }
  };

  // js/controller.js
  var $ = (s) => document.querySelector(s);
  var qs = new URLSearchParams(location.search);
  var room = cleanRoom(qs.get("room"));
  var cid = "";
  try {
    cid = sessionStorage.getItem("fsbc-cid") || "";
  } catch (_) {
  }
  if (!cid) {
    cid = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    try {
      sessionStorage.setItem("fsbc-cid", cid);
    } catch (_) {
    }
  }
  var savedName = "";
  try {
    savedName = localStorage.getItem("fsbc-name") || "";
  } catch (_) {
  }
  $("#nameInput").value = savedName;
  if (room) {
    $("#roomInput").value = room;
    $("#roomInputWrap").classList.add("hidden");
    $("#roomBadge").textContent = "\u041A\u041E\u041C\u041D\u0410\u0422\u0410 " + room;
  } else {
    $("#roomBadge").textContent = "\u0412\u0412\u0415\u0414\u0418 \u041A\u041E\u0414 \u041A\u041E\u041C\u041D\u0410\u0422\u042B";
  }
  var conn = null;
  var connected = false;
  var joined = false;
  var welcomed = false;
  var lastRehelloAt = 0;
  var lastStateAt = 0;
  var lastRenameAt = 0;
  var nameDirty = false;
  var nameSavedTimer = 0;
  var countdownStartedAt = 0;
  var countdownForcedRace = false;
  var countdownGuardTimer = 0;
  var DEFAULT_WAIT_HINT = "\u0421\u043C\u043E\u0442\u0440\u0438 \u043D\u0430 \u044D\u043A\u0440\u0430\u043D \u043F\u0440\u043E\u0435\u043A\u0442\u043E\u0440\u0430 \u2014 \u0441\u043A\u043E\u0440\u043E \u0441\u0442\u0430\u0440\u0442 \u043F\u043E\u0433\u043E\u043D\u0438!<br />\u041F\u0440\u0438\u0433\u043E\u0442\u043E\u0432\u044C \u043F\u0430\u043B\u0435\u0446 \u043A \u043A\u043D\u043E\u043F\u043A\u0435 \xAB\u0413\u0410\u0417!\xBB";
  var initialMode = qs.get("mode") === "solo" ? "solo" : "team";
  var lobbyInfo = {
    mode: initialMode,
    teamCount: 4,
    squads: SQUADS.map((s) => ({ id: s.id, name: s.name, color: s.color, count: 0 }))
  };
  var selectedSquad = null;
  var myState = {
    name: savedName || "\u0410\u0433\u0435\u043D\u0442 007",
    color: "#38bdf8",
    squadId: 0,
    phase: "lobby",
    localTaps: 0,
    localTapTimes: []
  };
  var vib = (pattern) => {
    try {
      if (navigator.vibrate) navigator.vibrate(pattern);
    } catch (_) {
    }
  };
  function setConnPill(state, text) {
    const el = $("#connPill");
    el.className = "conn-pill " + state;
    el.textContent = text;
  }
  function showScreen(id) {
    ["screenJoin", "screenWait", "screenRace", "screenFinish"].forEach((sid) => {
      $("#" + sid).classList.toggle("hidden", sid !== id);
    });
  }
  function renderSquadPicker(container, currentSquad, onPick, allowAuto = true) {
    if (lobbyInfo.mode !== "team") {
      container.innerHTML = "";
      return;
    }
    const squads = lobbyInfo.squads || SQUADS.slice(0, lobbyInfo.teamCount || 4);
    let html = allowAuto ? `
    <button type="button" class="sq-btn ${currentSquad === null ? "active" : ""}" data-sq="auto" style="--accent:#94a3b8">
      <span class="sq-title">\u0410\u0432\u0442\u043E</span>
      <span class="sq-sub">\u0432 \u043C\u0435\u043D\u044C\u0448\u0438\u0439 \u043E\u0442\u0440\u044F\u0434</span>
    </button>` : "";
    for (const s of squads) {
      html += `
      <button type="button" class="sq-btn ${currentSquad === s.id ? "active" : ""}" data-sq="${s.id}" style="--accent:${s.color}">
        <span class="sq-title">${s.name}</span>
        <span class="sq-sub">${s.count || 0} \u0447\u0435\u043B.</span>
      </button>`;
    }
    container.innerHTML = html;
    container.querySelectorAll(".sq-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const val = btn.dataset.sq === "auto" ? null : Number(btn.dataset.sq);
        onPick(val);
      });
    });
  }
  function syncJoinUI() {
    const isTeam = lobbyInfo.mode === "team";
    $("#squadPickerWrap").classList.toggle("hidden", !isTeam);
    $("#modeTag").textContent = isTeam ? "\u0420\u0435\u0436\u0438\u043C: \u041A\u043E\u043C\u0430\u043D\u0434\u044B \u0424\u0421\u0411" : "\u0420\u0435\u0436\u0438\u043C: \u041A\u0430\u0436\u0434\u044B\u0439 \u0437\u0430 \u0441\u0435\u0431\u044F \u2022 \u043B\u0438\u0447\u043D\u0430\u044F \u043C\u0430\u0448\u0438\u043D\u0430 \u0424\u0421\u0411";
    renderSquadPicker($("#squadPicker"), selectedSquad, (val) => {
      selectedSquad = val;
      syncJoinUI();
    });
  }
  function syncWaitUI() {
    const isTeam = lobbyInfo.mode === "team";
    $("#waitSquadWrap").classList.toggle("hidden", !isTeam);
    if (isTeam) {
      const sq = SQUADS[myState.squadId] || SQUADS[0];
      if (sq) $("#waitSquadLabel").textContent = sq.name;
      renderSquadPicker($("#waitSquadPicker"), myState.squadId, (val) => {
        if (val === null) return;
        myState.squadId = val;
        send({ t: "squad", squadId: val });
        syncWaitUI();
      }, false);
    } else {
      $("#waitSquadLabel").textContent = "\u041B\u0438\u0447\u043D\u0430\u044F \u043C\u0430\u0448\u0438\u043D\u0430 \u0424\u0421\u0411";
    }
  }
  function send(msg) {
    if (conn && !conn.closed && (conn.open || conn.serverOnline)) {
      try {
        conn.sendRaw(msg);
      } catch (_) {
      }
    }
  }
  var helloTimer = 0;
  var hostWaitTimer = 0;
  function sendHelloOnce() {
    if (!conn || conn.closed || !joined) return;
    lastRehelloAt = Date.now();
    conn.sendRaw({
      t: "hello",
      v: 11,
      cid,
      name: myState.name,
      squadId: welcomed ? myState.squadId : selectedSquad
    });
  }
  function connectPeer() {
    if (!room) return;
    if (conn && !conn.closed && conn.relay.room === room) {
      announce();
      return;
    }
    if (conn) {
      try {
        conn.close();
      } catch (_) {
      }
    }
    connected = false;
    welcomed = false;
    setConnPill("wait", "\u041F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u0435 \u043A \u0441\u0435\u0440\u0432\u0435\u0440\u0443\u2026");
    const c = conn = new ClientLink({ room, cid });
    c.on("server", () => {
      if (conn !== c) return;
      if (!c.open) setConnPill("wait", "\u0421\u0435\u0440\u0432\u0435\u0440 \u043E\u043D\u043B\u0430\u0439\u043D \u2022 \u0438\u0449\u0435\u043C \u043F\u0440\u043E\u0435\u043A\u0442\u043E\u0440\u2026");
      announce();
    });
    c.on("server-lost", () => {
      if (conn !== c) return;
      connected = false;
      setConnPill("bad", "\u041D\u0435\u0442 \u0441\u0432\u044F\u0437\u0438 \u0441 \u0441\u0435\u0440\u0432\u0435\u0440\u043E\u043C \u2014 \u043F\u0435\u0440\u0435\u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0430\u0435\u043C\u0441\u044F\u2026");
    });
    c.on("open", () => {
      if (conn !== c) return;
      clearTimeout(hostWaitTimer);
      connected = true;
      setConnPill("ok", "\u041D\u0430 \u0441\u0432\u044F\u0437\u0438 \u2022 " + room);
      if (joined && !welcomed) announce();
    });
    c.on("data", (m) => {
      if (conn !== c) return;
      if (m && m.t === "welcome") clearInterval(helloTimer);
      onMessage(m);
    });
    c.on("host-lost", () => {
      if (conn !== c) return;
      connected = false;
      setConnPill("bad", c.serverOnline ? "\u041F\u0440\u043E\u0435\u043A\u0442\u043E\u0440 \u043D\u0435 \u043E\u0442\u0432\u0435\u0447\u0430\u0435\u0442 \u2014 \u0436\u0434\u0451\u043C\u2026" : "\u041D\u0435\u0442 \u0441\u0432\u044F\u0437\u0438 \u0441 \u0441\u0435\u0440\u0432\u0435\u0440\u043E\u043C \u2014 \u043F\u0435\u0440\u0435\u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0430\u0435\u043C\u0441\u044F\u2026");
    });
    clearTimeout(hostWaitTimer);
    hostWaitTimer = setTimeout(() => {
      if (conn === c && !c.open) {
        setConnPill("bad", c.serverOnline ? "\u041A\u043E\u043C\u043D\u0430\u0442\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430 \u2014 \u043F\u0440\u043E\u0432\u0435\u0440\u044C \u043A\u043E\u0434" : "\u041D\u0435\u0442 \u0441\u0432\u044F\u0437\u0438 \u0441 \u0441\u0435\u0440\u0432\u0435\u0440\u043E\u043C \u2014 \u043F\u0435\u0440\u0435\u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0430\u0435\u043C\u0441\u044F\u2026");
      }
    }, 12e3);
  }
  function announce() {
    if (!conn || conn.closed) return;
    clearInterval(helloTimer);
    if (joined) {
      sendHelloOnce();
      const link = conn;
      helloTimer = setInterval(() => {
        if (conn !== link || link.closed || welcomed) {
          clearInterval(helloTimer);
          return;
        }
        sendHelloOnce();
      }, 1500);
    } else {
      conn.sendRaw({ t: "peek", cid });
    }
  }
  function ensureClientOnline() {
    if (!room) return;
    if (!conn || conn.closed) {
      connectPeer();
    } else {
      conn.poke();
      if (joined && !welcomed) announce();
    }
  }
  window.addEventListener("online", ensureClientOnline);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") ensureClientOnline();
  });
  function clearCountdownGuard() {
    if (countdownGuardTimer) {
      clearInterval(countdownGuardTimer);
      countdownGuardTimer = 0;
    }
  }
  function startCountdownGuard() {
    clearCountdownGuard();
    countdownGuardTimer = setInterval(() => {
      if (!joined || myState.phase !== "countdown") {
        clearCountdownGuard();
        return;
      }
      if (Date.now() - countdownStartedAt >= 4300) {
        countdownForcedRace = true;
        clearCountdownGuard();
        myState.phase = "racing";
        const gasBtn2 = $("#gasBtn");
        if (gasBtn2) gasBtn2.classList.remove("locked");
        $("#gasMain").textContent = "\u0413\u0410\u0417! \u0416\u041C\u0418!";
        $("#gasSub").textContent = "\u0422\u0410\u041F\u0410\u0419 \u0411\u042B\u0421\u0422\u0420\u0415\u0415!";
        if (conn && !conn.closed) {
          conn.poke();
          if (Date.now() - lastRehelloAt > 1500) sendHelloOnce();
        }
      }
    }, 400);
  }
  function applyState(m) {
    const prevPhase = myState.phase;
    let effectivePhase = m.phase;
    if (effectivePhase === "countdown") {
      if (countdownForcedRace) {
        effectivePhase = "racing";
      } else if (prevPhase !== "countdown") {
        countdownStartedAt = Date.now();
        startCountdownGuard();
      }
    } else {
      clearCountdownGuard();
      if (effectivePhase === "lobby" || effectivePhase === "finished" || effectivePhase === "racing") {
        countdownForcedRace = false;
      }
    }
    myState.phase = effectivePhase;
    myState.color = m.racerColor || myState.color;
    if (typeof m.squadId === "number") myState.squadId = m.squadId;
    document.documentElement.style.setProperty("--accent", myState.color);
    if (!joined) return;
    const waitHintEl = $("#screenWait .wait-hint");
    if (m.phase === "lobby") {
      myState.localTaps = 0;
      myState.localTapTimes = [];
      document.body.classList.remove("in-turbo");
      $("#waitSquadLabel").textContent = lobbyInfo.mode === "team" ? m.racerName : "\u041B\u0438\u0447\u043D\u0430\u044F \u043C\u0430\u0448\u0438\u043D\u0430 \u0424\u0421\u0411";
      if (waitHintEl) {
        waitHintEl.innerHTML = m.inRace === false ? "\u0412 \u0440\u0435\u0436\u0438\u043C\u0435 \xAB\u041A\u0430\u0436\u0434\u044B\u0439 \u0437\u0430 \u0441\u0435\u0431\u044F\xBB \u0441\u0435\u0439\u0447\u0430\u0441 \u043C\u0430\u043A\u0441\u0438\u043C\u0443\u043C 8 \u043C\u0430\u0448\u0438\u043D \u2014 \u043E\u0436\u0438\u0434\u0430\u0439 \u043E\u0441\u0432\u043E\u0431\u043E\u0436\u0434\u0435\u043D\u0438\u044F \u043C\u0435\u0441\u0442\u0430!" : DEFAULT_WAIT_HINT;
      }
      syncWaitUI();
      showScreen("screenWait");
      return;
    }
    if (effectivePhase === "countdown" || effectivePhase === "racing" || effectivePhase === "arrest") {
      if (effectivePhase === "countdown" && prevPhase !== "countdown") {
        myState.localTaps = 0;
        myState.localTapTimes = [];
      }
      if (m.inRace === false) {
        document.body.classList.remove("in-turbo");
        $("#waitSquadWrap").classList.add("hidden");
        $("#waitSquadLabel").textContent = "\u041E\u0436\u0438\u0434\u0430\u043D\u0438\u0435 \u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0435\u0433\u043E \u0440\u0430\u0443\u043D\u0434\u0430";
        if (waitHintEl) {
          waitHintEl.textContent = "\u041F\u043E\u0433\u043E\u043D\u044F \u0443\u0436\u0435 \u0438\u0434\u0451\u0442 \u2014 \u0442\u044B \u0430\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u0438 \u0432\u044B\u0439\u0434\u0435\u0448\u044C \u043D\u0430 \u0441\u0442\u0430\u0440\u0442 \u0432 \u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0435\u043C \u0440\u0430\u0443\u043D\u0434\u0435!";
        }
        showScreen("screenWait");
        return;
      }
      showScreen("screenRace");
      $("#raceAgentName").textContent = myState.name;
      $("#raceSquadName").textContent = m.racerName;
      $("#statSpeed").textContent = `${m.speedKmh}`;
      $("#statCps").textContent = `${Math.max(m.cps, getLocalCps())}`;
      $("#statPlace").textContent = `${m.place} / ${m.totalRacers}`;
      $("#turboFill").style.width = `${Math.round((m.inTurbo ? 1 : m.turboCharge) * 100)}%`;
      $("#turboLabel").textContent = m.inTurbo ? "\u26A1 \u0422\u0423\u0420\u0411\u041E \u0410\u041A\u0422\u0418\u0412\u041D\u041E!" : `\u0422\u0423\u0420\u0411\u041E ${Math.round(m.turboCharge * 100)}%`;
      document.body.classList.toggle("in-turbo", !!m.inTurbo);
      const gasBtn2 = $("#gasBtn");
      if (effectivePhase === "countdown") {
        gasBtn2.classList.add("locked");
        $("#gasMain").textContent = m.countdown || "3";
        $("#gasSub").textContent = "\u041F\u0420\u0418\u0413\u041E\u0422\u041E\u0412\u042C\u0421\u042F!";
      } else if (effectivePhase === "arrest") {
        gasBtn2.classList.add("locked");
        $("#gasMain").textContent = "\u0417\u0410\u0414\u0415\u0420\u0416\u0410\u041D!";
        $("#gasSub").textContent = "\u041F\u0415\u0420\u0415\u0425\u0412\u0410\u0422 \u0417\u0410\u0412\u0415\u0420\u0428\u0401\u041D";
      } else {
        gasBtn2.classList.remove("locked");
        $("#gasMain").textContent = m.inTurbo ? "\u26A1 \u0422\u0423\u0420\u0411\u041E!" : "\u0413\u0410\u0417! \u0416\u041C\u0418!";
        $("#gasSub").textContent = typeof m.remainingMeters === "number" ? `\u0422\u0410\u041F\u0410\u0419 \u0411\u042B\u0421\u0422\u0420\u0415\u0415 \u2022 ${m.remainingMeters} \u043C \u0434\u043E \u0446\u0435\u043B\u0438` : "\u0422\u0410\u041F\u0410\u0419 \u0411\u042B\u0421\u0422\u0420\u0415\u0415!";
      }
      return;
    }
    if (m.phase === "finished") {
      document.body.classList.remove("in-turbo");
      showScreen("screenFinish");
      if (m.inRace === false) {
        $("#finBadge").textContent = "\u0420\u0410\u0423\u041D\u0414 \u0417\u0410\u0412\u0415\u0420\u0428\u0401\u041D";
        $("#finTitle").textContent = `\u041F\u043E\u0431\u0435\u0434\u0438\u043B: ${m.winnerName}`;
        $("#finTaps").textContent = "0";
        $("#finMvp").classList.add("hidden");
        return;
      }
      $("#finBadge").textContent = m.isWinner ? "\u{1F3C6} \u041F\u041E\u0411\u0415\u0414\u0410!" : `\u041C\u0415\u0421\u0422\u041E #${m.place}`;
      $("#finTitle").textContent = m.isWinner ? "\u041F\u0420\u0415\u0421\u0422\u0423\u041F\u041D\u0418\u041A \u0417\u0410\u0414\u0415\u0420\u0416\u0410\u041D!" : `\u041F\u043E\u0431\u0435\u0434\u0438\u043B: ${m.winnerName}`;
      $("#finTaps").textContent = String(m.myTaps || myState.localTaps);
      $("#finMvp").classList.toggle("hidden", !m.isMvp);
      if (m.isWinner && prevPhase !== "finished") vib([80, 40, 80, 40, 200]);
    }
  }
  function onMessage(m) {
    if (!m || !m.t) return;
    if (m.t === "lobby") {
      lobbyInfo = m;
      syncJoinUI();
      if (!joined) return;
      const phase = m.phase;
      if (phase === "countdown" || phase === "racing" || phase === "arrest") {
        if (Date.now() - lastStateAt > 1200) {
          const sq = m.squads && m.squads.find((s) => s.id === myState.squadId) || SQUADS[myState.squadId] || SQUADS[0];
          const fallbackInRace = m.mode === "team" ? true : welcomed;
          applyState({
            phase,
            mode: m.mode || lobbyInfo.mode,
            inRace: fallbackInRace,
            countdown: phase === "countdown" ? "\u2026" : "",
            speedKmh: 0,
            cps: getLocalCps(),
            racerCps: 0,
            turboCharge: 0,
            inTurbo: false,
            place: 1,
            totalRacers: m.squads && m.squads.length || m.teamCount || 4,
            remainingMeters: null,
            myTaps: myState.localTaps,
            racerName: m.mode === "team" && sq ? sq.name : myState.name,
            racerColor: m.mode === "team" && sq ? sq.color : myState.color,
            squadId: myState.squadId,
            winnerName: "",
            isWinner: false,
            isMvp: false
          });
          if (Date.now() - lastRehelloAt > 2e3) sendHelloOnce();
        }
      } else if (phase === "lobby") {
        if (myState.phase !== "lobby" && Date.now() - lastStateAt > 1200) {
          const sq = m.squads && m.squads.find((s) => s.id === myState.squadId) || SQUADS[myState.squadId];
          applyState({
            phase: "lobby",
            mode: m.mode || lobbyInfo.mode,
            inRace: true,
            racerName: m.mode === "team" && sq ? sq.name : myState.name,
            racerColor: m.mode === "team" && sq ? sq.color : myState.color,
            squadId: myState.squadId
          });
        } else if (myState.phase === "lobby") {
          syncWaitUI();
        }
      } else if (phase === "finished") {
        if (myState.phase !== "finished" && Date.now() - lastStateAt > 1200) {
          applyState({
            phase: "finished",
            mode: m.mode || lobbyInfo.mode,
            inRace: true,
            myTaps: myState.localTaps,
            place: 1,
            winnerName: "\u0413\u043E\u043D\u043A\u0430 \u0437\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u0430",
            isWinner: false,
            isMvp: false
          });
        }
      } else if (myState.phase === "lobby") {
        syncWaitUI();
      }
      return;
    }
    if (m.t === "full") {
      $("#joinErr").textContent = `\u0412 \u0440\u0435\u0436\u0438\u043C\u0435 \xAB\u041A\u0430\u0436\u0434\u044B\u0439 \u0437\u0430 \u0441\u0435\u0431\u044F\xBB \u0443\u0436\u0435 \u043C\u0430\u043A\u0441\u0438\u043C\u0443\u043C (${m.max}) \u043C\u0430\u0448\u0438\u043D!`;
      joined = false;
      welcomed = false;
      showScreen("screenJoin");
      return;
    }
    if (m.t === "welcome") {
      joined = true;
      welcomed = true;
      lobbyInfo = { mode: m.mode, teamCount: m.teamCount, squads: m.squads };
      if (Date.now() - lastRenameAt > 1200 && !nameDirty) {
        myState.name = m.name;
        $("#waitName").textContent = myState.name;
        $("#raceAgentName").textContent = myState.name;
        const wi = $("#waitNameInput");
        if (wi && document.activeElement !== wi) wi.value = myState.name;
      }
      myState.squadId = m.squadId;
      myState.color = m.color || "#38bdf8";
      document.documentElement.style.setProperty("--accent", myState.color);
      syncWaitUI();
      const activePhase = m.phase === "countdown" || m.phase === "racing" || m.phase === "arrest";
      const alreadyActive = myState.phase === "countdown" || myState.phase === "racing" || myState.phase === "arrest";
      if (activePhase && m.inRace !== false) {
        showScreen("screenRace");
        if (m.phase === "racing") {
          myState.phase = "racing";
          $("#gasBtn").classList.remove("locked");
          $("#gasMain").textContent = "\u0413\u0410\u0417! \u0416\u041C\u0418!";
          $("#gasSub").textContent = "\u0422\u0410\u041F\u0410\u0419 \u0411\u042B\u0421\u0422\u0420\u0415\u0415!";
        }
      } else if ((!m.phase || m.phase === "lobby" || m.inRace === false) && !alreadyActive) {
        showScreen("screenWait");
      }
      vib(30);
      return;
    }
    if (m.t === "state") {
      lastStateAt = Date.now();
      applyState(m);
      return;
    }
    if (m.t === "snap") {
      lastStateAt = Date.now();
      lobbyInfo = { mode: m.mode, teamCount: m.teamCount, squads: m.squads };
      if (!joined) {
        syncJoinUI();
        return;
      }
      const me = m.players ? m.players[cid] : null;
      if (me) {
        welcomed = true;
        clearInterval(helloTimer);
      } else if (Date.now() - lastRehelloAt > 1500) {
        sendHelloOnce();
      }
      const racers = Array.isArray(m.racers) ? m.racers : [];
      let r = null;
      if (me && me.rid) {
        r = racers.find((x) => x.id === me.rid) || null;
      } else if (!me && m.mode === "team") {
        const sq = typeof myState.squadId === "number" ? myState.squadId : 0;
        r = racers.find((x) => x.sq === sq) || racers[0] || null;
      }
      const inRace = me ? !!r : m.mode === "team" ? !!r : false;
      const isWinner = !!(m.winnerId && r && m.winnerId === r.id);
      applyState({
        phase: m.phase,
        mode: m.mode,
        inRace,
        countdown: m.countdown,
        speedKmh: r ? r.sp : 0,
        cps: me ? me.cps : 0,
        racerCps: r ? r.cps : 0,
        turboCharge: r ? r.tc : 0,
        inTurbo: !!(r && r.tb),
        place: r ? r.pl : 1,
        totalRacers: m.totalRacers || racers.length || 1,
        remainingMeters: r ? r.rem : m.dist || 0,
        myTaps: me ? me.t : myState.localTaps,
        racerName: r ? r.n : myState.name,
        racerColor: r ? r.c : myState.color,
        squadId: me ? me.sq : myState.squadId,
        winnerName: m.winnerName || "",
        isWinner,
        isMvp: !!(me && me.mvp)
      });
    }
  }
  function getLocalCps() {
    const now = performance.now();
    while (myState.localTapTimes.length && now - myState.localTapTimes[0] > 1e3) {
      myState.localTapTimes.shift();
    }
    return myState.localTapTimes.length;
  }
  $("#roomInput").addEventListener("input", (e) => {
    const val = cleanRoom(e.target.value);
    if (e.target.value !== val) e.target.value = val;
    if (val.length >= 4 && val !== room) {
      room = val;
      connected = false;
      welcomed = false;
      $("#roomBadge").textContent = "\u041A\u041E\u041C\u041D\u0410\u0422\u0410 " + room;
      $("#joinErr").textContent = "";
      connectPeer();
    }
  });
  $("#joinForm").addEventListener("submit", (e) => {
    e.preventDefault();
    $("#joinErr").textContent = "";
    if (!room) {
      const entered = cleanRoom($("#roomInput").value);
      if (entered.length < 3) {
        $("#joinErr").textContent = "\u0412\u0432\u0435\u0434\u0438 \u043A\u043E\u0434 \u043A\u043E\u043C\u043D\u0430\u0442\u044B \u0441 \u044D\u043A\u0440\u0430\u043D\u0430 \u043F\u0440\u043E\u0435\u043A\u0442\u043E\u0440\u0430";
        return;
      }
      room = entered;
      $("#roomBadge").textContent = "\u041A\u041E\u041C\u041D\u0410\u0422\u0410 " + room;
      connectPeer();
    }
    const name = ($("#nameInput").value || "").trim().slice(0, 18) || "\u0410\u0433\u0435\u043D\u0442 007";
    try {
      localStorage.setItem("fsbc-name", name);
    } catch (_) {
    }
    myState.name = name;
    joined = true;
    welcomed = false;
    if (conn && !conn.closed) {
      announce();
    } else {
      connectPeer();
    }
    $("#waitName").textContent = name;
    const wi = $("#waitNameInput");
    if (wi) wi.value = name;
    showScreen("screenWait");
  });
  function commitWaitName(showFeedback = true) {
    const input = $("#waitNameInput");
    if (!input) return;
    const raw = (input.value || "").trim().slice(0, 18);
    if (!raw) {
      input.value = myState.name;
      nameDirty = false;
      return;
    }
    const changed = raw !== myState.name;
    myState.name = raw;
    nameDirty = false;
    lastRenameAt = Date.now();
    try {
      localStorage.setItem("fsbc-name", raw);
    } catch (_) {
    }
    $("#waitName").textContent = raw;
    $("#raceAgentName").textContent = raw;
    $("#nameInput").value = raw;
    input.value = raw;
    if (joined && (changed || showFeedback)) {
      send({
        t: "hello",
        v: 10,
        cid,
        name: raw,
        squadId: welcomed ? myState.squadId : selectedSquad,
        rename: true
      });
    }
    if (showFeedback) {
      const badge = $("#waitNameSaved");
      if (badge) {
        badge.classList.remove("hidden");
        clearTimeout(nameSavedTimer);
        nameSavedTimer = setTimeout(() => badge.classList.add("hidden"), 1800);
      }
    }
  }
  var waitNameForm = $("#waitNameForm");
  var waitNameInput = $("#waitNameInput");
  if (waitNameInput) {
    waitNameInput.addEventListener("input", () => {
      nameDirty = true;
      const badge = $("#waitNameSaved");
      if (badge) badge.classList.add("hidden");
    });
    waitNameInput.addEventListener("blur", () => {
      if (nameDirty) commitWaitName(true);
    });
  }
  if (waitNameForm) {
    waitNameForm.addEventListener("submit", (e) => {
      e.preventDefault();
      commitWaitName(true);
      if (waitNameInput) waitNameInput.blur();
    });
  }
  var gasBtn = $("#gasBtn");
  var fxLayer = $("#tapFx");
  var pendingTaps = 0;
  var tapFlushTimer = 0;
  var lastTapSendAt = 0;
  function flushTaps() {
    clearTimeout(tapFlushTimer);
    tapFlushTimer = 0;
    if (pendingTaps <= 0) return;
    const n = Math.min(pendingTaps, 10);
    pendingTaps -= n;
    lastTapSendAt = performance.now();
    send({ t: "tap", n });
    if (pendingTaps > 0) {
      tapFlushTimer = setTimeout(flushTaps, 110);
    }
  }
  function queueTap() {
    pendingTaps++;
    const since = performance.now() - lastTapSendAt;
    if (!tapFlushTimer && since >= 110) {
      flushTaps();
    } else if (!tapFlushTimer) {
      tapFlushTimer = setTimeout(flushTaps, Math.max(20, 110 - since));
    }
  }
  function spawnRipple(clientX, clientY) {
    const rect = gasBtn.getBoundingClientRect();
    const x = clientX ? clientX - rect.left : rect.width / 2;
    const y = clientY ? clientY - rect.top : rect.height / 2;
    const rip = document.createElement("span");
    rip.className = "tap-ripple";
    rip.style.left = x + "px";
    rip.style.top = y + "px";
    fxLayer.appendChild(rip);
    setTimeout(() => rip.remove(), 420);
    const pop = document.createElement("span");
    pop.className = "tap-pop";
    pop.textContent = document.body.classList.contains("in-turbo") ? "\u26A1+1" : "+1";
    pop.style.left = x + (Math.random() - 0.5) * 34 + "px";
    pop.style.top = y - 10 + "px";
    fxLayer.appendChild(pop);
    setTimeout(() => pop.remove(), 500);
  }
  gasBtn.addEventListener("contextmenu", (e) => e.preventDefault());
  gasBtn.addEventListener("dblclick", (e) => e.preventDefault());
  gasBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (myState.phase !== "racing" && !qs.has("preview")) return;
    const now = performance.now();
    myState.localTaps++;
    myState.localTapTimes.push(now);
    $("#statCps").textContent = String(getLocalCps());
    gasBtn.classList.add("pressed");
    setTimeout(() => gasBtn.classList.remove("pressed"), 85);
    spawnRipple(e.clientX, e.clientY);
    vib(15);
    queueTap();
  });
  if (qs.get("preview") === "race") {
    joined = true;
    myState.phase = "racing";
    myState.name = "\u0410\u0433\u0435\u043D\u0442 007";
    $("#raceAgentName").textContent = "\u0410\u0433\u0435\u043D\u0442 007";
    $("#raceSquadName").textContent = "\u0410\u041B\u042C\u0424\u0410";
    $("#statSpeed").textContent = "194";
    $("#statCps").textContent = "8";
    $("#statPlace").textContent = "1 / 4";
    $("#turboFill").style.width = "78%";
    $("#turboLabel").textContent = "\u0422\u0423\u0420\u0411\u041E 78%";
    $("#gasMain").textContent = "\u0413\u0410\u0417! \u0416\u041C\u0418!";
    $("#gasSub").textContent = "\u0422\u0410\u041F\u0410\u0419 \u0411\u042B\u0421\u0422\u0420\u0415\u0415 \u2022 142 \u043C \u0434\u043E \u0446\u0435\u043B\u0438";
    setConnPill("ok", "\u041D\u0430 \u0441\u0432\u044F\u0437\u0438 \u2022 DEMO");
    showScreen("screenRace");
  } else {
    syncJoinUI();
    showScreen("screenJoin");
    if (room) {
      connectPeer();
      if (qs.get("autojoin") !== "0") {
        const name = (savedName || "").trim().slice(0, 18) || "\u0410\u0433\u0435\u043D\u0442 " + String(Math.floor(100 + Math.random() * 900));
        myState.name = name;
        $("#nameInput").value = name;
        joined = true;
        $("#waitName").textContent = name;
        if (waitNameInput) waitNameInput.value = name;
        showScreen("screenWait");
        announce();
      }
    }
  }
  window.__ctrl = { getState: () => myState, showScreen };
})();
