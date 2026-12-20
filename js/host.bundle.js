(() => {
  // js/shared.js
  var ROOM_ALPHABET = "ABCDEFGHJKLMNPRSTUVWXYZ23456789";
  var SQUADS = [
    { id: 0, name: "\u0410\u041B\u042C\u0424\u0410", color: "#38bdf8", glow: "rgba(56, 189, 248, 0.55)", keyCode: "Space", keyLabel: "\u041F\u0420\u041E\u0411\u0415\u041B" },
    { id: 1, name: "\u0412\u042B\u041C\u041F\u0415\u041B", color: "#34d399", glow: "rgba(52, 211, 153, 0.55)", keyCode: "Enter", keyLabel: "ENTER" },
    { id: 2, name: "\u0413\u0420\u041E\u041C", color: "#fbbf24", glow: "rgba(251, 191, 36, 0.55)", keyCode: "KeyA", keyLabel: "A / \u0424" },
    { id: 3, name: "\u0429\u0418\u0422", color: "#f472b6", glow: "rgba(244, 114, 182, 0.55)", keyCode: "KeyL", keyLabel: "L / \u0414" }
  ];
  var SOLO_COLORS = [
    "#38bdf8",
    "#34d399",
    "#fbbf24",
    "#f472b6",
    "#a78bfa",
    "#fb923c",
    "#2dd4bf",
    "#f87171"
  ];
  var MAX_SOLO_RACERS = 8;
  var RACE_LENGTHS = {
    short: { id: "short", meters: 340, label: "\u0411\u044B\u0441\u0442\u0440\u0430\u044F", approx: "~18 \u0441" },
    standard: { id: "standard", meters: 560, label: "\u0421\u0442\u0430\u043D\u0434\u0430\u0440\u0442", approx: "~30 \u0441" },
    long: { id: "long", meters: 840, label: "\u0414\u043B\u0438\u043D\u043D\u0430\u044F", approx: "~45 \u0441" }
  };
  var BOT_NAMES = [
    "\u0410\u0433\u0435\u043D\u0442 \u0421\u043E\u043A\u043E\u043B",
    "\u041C\u0430\u0439\u043E\u0440 \u0413\u0440\u043E\u043C\u043E\u0432",
    "\u0410\u0433\u0435\u043D\u0442 \u0412\u0438\u0445\u0440\u044C",
    "\u041E\u043F\u0435\u0440 \u0421\u043C\u0438\u0440\u043D\u043E\u0432",
    "\u0410\u0433\u0435\u043D\u0442 \u041A\u043E\u0431\u0440\u0430",
    "\u041A\u0430\u043F\u0438\u0442\u0430\u043D \u041E\u0440\u043B\u043E\u0432",
    "\u0410\u0433\u0435\u043D\u0442 \u0422\u0435\u043D\u044C",
    "\u041F\u043E\u043B\u043A\u043E\u0432\u043D\u0438\u043A \u0412\u043E\u043B\u043A"
  ];
  var RADIO_LINES = {
    start: [
      "\u0426\u0415\u041D\u0422\u0420: \u041E\u0431\u044A\u0435\u043A\u0442 \u043D\u0430 \u0441\u043F\u043E\u0440\u0442\u043A\u0430\u0440\u0435 \u0443\u0445\u043E\u0434\u0438\u0442 \u043A \u043F\u0440\u043E\u0441\u043F\u0435\u043A\u0442\u0443! \u041F\u0435\u0440\u0435\u0445\u0432\u0430\u0442!",
      "\u0426\u0415\u041D\u0422\u0420: \u0412\u0441\u0435\u043C \u0431\u043E\u0440\u0442\u0430\u043C \u2014 \u0432\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0441\u043F\u0435\u0446\u0441\u0438\u0433\u043D\u0430\u043B\u044B, \u0436\u043C\u0451\u043C \u0433\u0430\u0437!",
      "\u0426\u0415\u041D\u0422\u0420: \u041F\u043B\u0430\u043D \xAB\u041F\u0435\u0440\u0435\u0445\u0432\u0430\u0442\xBB \u0430\u043A\u0442\u0438\u0432\u0438\u0440\u043E\u0432\u0430\u043D! \u041D\u0435 \u0434\u0430\u0439\u0442\u0435 \u0446\u0435\u043B\u0438 \u0443\u0439\u0442\u0438!"
    ],
    turbo: [
      "\u0421\u041F\u0415\u0426\u0421\u0418\u0413\u041D\u0410\u041B! {name} \u0432\u0440\u0443\u0431\u0430\u0435\u0442 \u0422\u0423\u0420\u0411\u041E-\u0444\u043E\u0440\u0441\u0430\u0436!",
      "\u0424\u041E\u0420\u0421\u0410\u0416! {name} \u043B\u0435\u0442\u0438\u0442 \u043D\u0430 \u043C\u0430\u043A\u0441\u0438\u043C\u0430\u043B\u044C\u043D\u044B\u0445 \u043E\u0431\u043E\u0440\u043E\u0442\u0430\u0445!",
      "\u041A\u0420\u0410\u0421\u041D\u042B\u0419 \u041A\u041E\u0414! {name} \u0440\u0435\u0437\u043A\u043E \u0441\u043E\u043A\u0440\u0430\u0449\u0430\u0435\u0442 \u0434\u0438\u0441\u0442\u0430\u043D\u0446\u0438\u044E!"
    ],
    close: [
      "\u0426\u0415\u041D\u0422\u0420: \u0414\u043E \u0446\u0435\u043B\u0438 \u043C\u0435\u043D\u044C\u0448\u0435 80 \u043C\u0435\u0442\u0440\u043E\u0432 \u2014 \u0431\u0435\u0440\u0451\u043C \u0432 \u043A\u043E\u0440\u043E\u0431\u043E\u0447\u043A\u0443!",
      "\u0412\u041D\u0418\u041C\u0410\u041D\u0418\u0415: \u041E\u0431\u044A\u0435\u043A\u0442 \u0441\u0431\u0440\u0430\u0441\u044B\u0432\u0430\u0435\u0442 \u043A\u0443\u043F\u044E\u0440\u044B! \u0424\u0438\u043D\u0438\u0448\u043D\u044B\u0439 \u0440\u044B\u0432\u043E\u043A!",
      "\u0412\u0415\u0420\u0422\u041E\u041B\u0401\u0422: \u0426\u0435\u043B\u044C \u0432 \u043B\u0443\u0447\u0435 \u043F\u0440\u043E\u0436\u0435\u043A\u0442\u043E\u0440\u0430! \u0415\u0449\u0451 \u0447\u0443\u0442\u044C-\u0447\u0443\u0442\u044C!"
    ],
    lead: [
      "\u0421\u041C\u0415\u041D\u0410 \u041B\u0418\u0414\u0415\u0420\u0410! \u0412\u043F\u0435\u0440\u0451\u0434 \u0432\u044B\u0440\u044B\u0432\u0430\u0435\u0442\u0441\u044F {name}!",
      "\u041E\u041F\u0415\u0420\u0410\u0422\u0418\u0412\u041D\u041E! {name} \u0437\u0430\u0445\u0432\u0430\u0442\u044B\u0432\u0430\u0435\u0442 \u043F\u0435\u0440\u0432\u0443\u044E \u043F\u043E\u0437\u0438\u0446\u0438\u044E!"
    ],
    arrest: [
      "\u041E\u0411\u042A\u0415\u041A\u0422 \u0417\u0410\u0414\u0415\u0420\u0416\u0410\u041D! \u041E\u0442\u043B\u0438\u0447\u043D\u0430\u044F \u0440\u0430\u0431\u043E\u0442\u0430, {name}!",
      "\u041F\u0415\u0420\u0415\u0425\u0412\u0410\u0422 \u0417\u0410\u0412\u0415\u0420\u0428\u0401\u041D! {name} \u0431\u0435\u0440\u0451\u0442 \u043F\u0440\u0435\u0441\u0442\u0443\u043F\u043D\u0438\u043A\u0430!"
    ]
  };
  function makeRoomCode(len = 4) {
    let s = "";
    const a = new Uint32Array(len);
    crypto.getRandomValues(a);
    for (let i = 0; i < len; i++) s += ROOM_ALPHABET[a[i] % ROOM_ALPHABET.length];
    return s;
  }
  function cleanRoom(s) {
    return (s || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
  }
  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }
  function pick(arr) {
    return arr[Math.random() * arr.length | 0];
  }

  // js/game.js
  var ChaseGame = class {
    constructor(onEvent) {
      this.onEvent = onEvent || (() => {
      });
      this.mode = "team";
      this.teamCount = 4;
      this.raceLength = "standard";
      this.phase = "lobby";
      this.players = /* @__PURE__ */ new Map();
      this.racers = [];
      this.botSeq = 0;
      this.countdownTimer = 0;
      this.countdownStep = 0;
      this.countdownText = "";
      this.elapsed = 0;
      this.arrestTimer = 0;
      this.roadScroll = 0;
      this.winner = null;
      this.mvp = null;
      this.leaderId = null;
      this.closeCalled = false;
      this.radioText = "\u0426\u0415\u041D\u0422\u0420: \u041F\u043E\u0434\u043A\u043B\u044E\u0447\u0430\u0439\u0442\u0435\u0441\u044C \u043F\u043E QR-\u043A\u043E\u0434\u0443 \u0438 \u0433\u043E\u0442\u043E\u0432\u044C\u0442\u0435\u0441\u044C \u043A \u043F\u0435\u0440\u0435\u0445\u0432\u0430\u0442\u0443!";
      this.radioAt = 0;
      this.rebuildRacers();
    }
    get targetMeters() {
      return (RACE_LENGTHS[this.raceLength] || RACE_LENGTHS.standard).meters;
    }
    setMode(mode) {
      if (this.phase !== "lobby" && this.phase !== "finished") return;
      this.mode = mode === "solo" ? "solo" : "team";
      this.phase = "lobby";
      this.rebuildRacers();
      this.emit("config");
    }
    setTeamCount(n) {
      if (this.phase !== "lobby" && this.phase !== "finished") return;
      this.teamCount = clamp(Number(n) || 4, 2, 4);
      for (const p of this.players.values()) {
        if (p.squadId >= this.teamCount) {
          p.squadId = this.pickSmallestSquad();
        }
      }
      this.rebuildRacers();
      this.emit("config");
    }
    setRaceLength(len) {
      if (!RACE_LENGTHS[len]) return;
      this.raceLength = len;
      this.emit("config");
    }
    emit(type, payload = {}) {
      this.onEvent(type, payload);
    }
    setRadio(text) {
      this.radioText = text;
      this.radioAt = performance.now();
      this.emit("radio", { text });
    }
    pickSmallestSquad() {
      const counts = new Array(this.teamCount).fill(0);
      for (const p of this.players.values()) {
        if (p.squadId >= 0 && p.squadId < this.teamCount) counts[p.squadId]++;
      }
      let best = 0;
      for (let i = 1; i < this.teamCount; i++) {
        if (counts[i] < counts[best]) best = i;
      }
      return best;
    }
    getSquadCounts() {
      const counts = new Array(this.teamCount).fill(0);
      for (const p of this.players.values()) {
        if (p.squadId >= 0 && p.squadId < this.teamCount && (p.connected || p.isBot)) {
          counts[p.squadId]++;
        }
      }
      return counts;
    }
    addPlayer({ id, name, squadId = null, isBot = false }) {
      const cleanName = String(name || "\u0410\u0433\u0435\u043D\u0442").trim().slice(0, 18) || "\u0410\u0433\u0435\u043D\u0442";
      let p = this.players.get(id);
      if (p) {
        p.name = cleanName;
        p.connected = true;
        p.lostAt = 0;
        if (squadId !== null && squadId >= 0 && squadId < this.teamCount) {
          p.squadId = squadId;
        }
        if (this.mode === "solo") {
          const r = this.racers.find((x) => x.playerId === p.id);
          if (r) r.name = cleanName;
        }
        if (this.phase === "lobby") this.rebuildRacers();
        this.emit("roster");
        return p;
      }
      if (this.mode === "solo" && this.players.size >= MAX_SOLO_RACERS) {
        return null;
      }
      const assignedSquad = squadId !== null && squadId >= 0 && squadId < this.teamCount ? squadId : this.pickSmallestSquad();
      const idx = this.players.size;
      p = {
        id,
        name: cleanName,
        squadId: assignedSquad,
        isBot,
        connected: true,
        lostAt: 0,
        color: SOLO_COLORS[idx % SOLO_COLORS.length],
        taps: 0,
        roundTaps: 0,
        tapTimes: [],
        cps: 0,
        peakCps: 0
      };
      this.players.set(id, p);
      if (this.phase === "lobby") {
        this.rebuildRacers();
      } else if (this.mode === "team" && !isBot) {
        const r = this.racers.find((x) => x.squadId === p.squadId);
        if (r) {
          r.isAiDriven = false;
          r.memberCount = [...this.players.values()].filter(
            (m) => m.squadId === r.squadId && (m.connected || m.isBot)
          ).length;
        }
      }
      this.emit("roster");
      return p;
    }
    setPlayerSquad(id, squadId) {
      const p = this.players.get(id);
      if (!p) return false;
      const s = Number(squadId);
      if (Number.isNaN(s) || s < 0 || s >= this.teamCount) return false;
      p.squadId = s;
      if (this.phase === "lobby") this.rebuildRacers();
      this.emit("roster");
      return true;
    }
    removePlayer(id) {
      if (!this.players.has(id)) return;
      this.players.delete(id);
      if (this.phase === "lobby") this.rebuildRacers();
      this.emit("roster");
    }
    addBot() {
      if (this.mode === "solo" && this.players.size >= MAX_SOLO_RACERS) return null;
      const used = new Set([...this.players.values()].map((p) => p.name));
      const name = BOT_NAMES.find((n) => !used.has(n)) || `\u0411\u043E\u0442 #${++this.botSeq}`;
      const id = `bot:${++this.botSeq}`;
      const squadId = this.pickSmallestSquad();
      return this.addPlayer({ id, name, squadId, isBot: true });
    }
    clearBots() {
      for (const [id, p] of [...this.players.entries()]) {
        if (p.isBot) this.players.delete(id);
      }
      if (this.phase === "lobby") this.rebuildRacers();
      this.emit("roster");
    }
    createRacer({ id, name, color, glow, keyCode, keyLabel, squadId, playerId, isAiDriven }) {
      return {
        id,
        name,
        color,
        glow: glow || color,
        keyCode: keyCode || null,
        keyLabel: keyLabel || "",
        squadId: squadId ?? null,
        playerId: playerId ?? null,
        isAiDriven: !!isAiDriven,
        memberCount: 0,
        progress: 0,
        // 0 .. targetMeters
        speed: 0,
        // м/с
        maxSpeed: 0,
        taps: 0,
        tapTimes: [],
        cps: 0,
        peakCps: 0,
        turboCharge: 0,
        // 0 .. 1
        turboTimer: 0,
        // сек
        wheelAngle: Math.random() * Math.PI * 2,
        bouncePhase: Math.random() * Math.PI * 2,
        pitch: 0,
        tapFlash: 0,
        botNextTap: 0.12 + Math.random() * 0.25,
        botBurstTimer: 0,
        botSkill: 0.84 + Math.random() * 0.34,
        finishTime: null,
        place: 1
      };
    }
    rebuildRacers() {
      const list = [];
      if (this.mode === "team") {
        for (let i = 0; i < this.teamCount; i++) {
          const sq = SQUADS[i];
          const members = [...this.players.values()].filter(
            (p) => p.squadId === i && (p.connected || p.isBot)
          );
          const hasHuman = members.some((p) => !p.isBot);
          const hasBot = members.some((p) => p.isBot);
          const r = this.createRacer({
            id: `squad:${i}`,
            name: sq.name,
            color: sq.color,
            glow: sq.glow,
            keyCode: sq.keyCode,
            keyLabel: sq.keyLabel,
            squadId: i,
            isAiDriven: !hasHuman && (hasBot || i > 0)
          });
          r.memberCount = members.length;
          list.push(r);
        }
      } else {
        const players = [...this.players.values()].slice(0, MAX_SOLO_RACERS);
        if (players.length === 0) {
          for (let i = 0; i < 3; i++) {
            const sq = SQUADS[i];
            list.push(
              this.createRacer({
                id: `preview:${i}`,
                name: i === 0 ? "\u0421\u0412\u041E\u0411\u041E\u0414\u041D\u041E (\u041F\u0420\u041E\u0411\u0415\u041B)" : BOT_NAMES[i],
                color: SOLO_COLORS[i],
                glow: SOLO_COLORS[i],
                keyCode: sq.keyCode,
                keyLabel: sq.keyLabel,
                isAiDriven: i > 0
              })
            );
          }
        } else {
          players.forEach((p, idx) => {
            const sq = SQUADS[idx] || null;
            const color = SOLO_COLORS[idx % SOLO_COLORS.length];
            p.color = color;
            list.push(
              this.createRacer({
                id: `solo:${p.id}`,
                name: p.name,
                color,
                glow: color,
                keyCode: sq ? sq.keyCode : null,
                keyLabel: sq ? sq.keyLabel : "",
                playerId: p.id,
                isAiDriven: p.isBot
              })
            );
          });
        }
      }
      this.racers = list;
    }
    getRacerForPlayer(playerId) {
      const p = this.players.get(playerId);
      if (!p) return null;
      if (this.mode === "team") {
        return this.racers.find((r) => r.squadId === p.squadId) || null;
      }
      return this.racers.find((r) => r.playerId === p.id) || null;
    }
    startRace() {
      if (this.phase !== "lobby" && this.phase !== "finished") return;
      if (this.mode === "solo" && this.players.size < 2) {
        while (this.players.size < 3) this.addBot();
      }
      for (const p of this.players.values()) {
        p.roundTaps = 0;
        p.tapTimes = [];
        p.cps = 0;
        p.peakCps = 0;
      }
      this.rebuildRacers();
      if (this.mode === "team") {
        const anyHuman = [...this.players.values()].some((p) => !p.isBot && p.connected);
        for (const r of this.racers) {
          const members = [...this.players.values()].filter(
            (p) => p.squadId === r.squadId && (p.connected || p.isBot)
          );
          const humans = members.filter((p) => !p.isBot);
          r.isAiDriven = anyHuman ? humans.length === 0 : r.squadId !== 0;
          r.memberCount = members.length;
        }
      }
      this.phase = "countdown";
      this.countdownTimer = 3.2;
      this.countdownStep = 4;
      this.countdownText = "3";
      this.elapsed = 0;
      this.arrestTimer = 0;
      this.winner = null;
      this.mvp = null;
      this.leaderId = null;
      this.closeCalled = false;
      this.setRadio(pick(RADIO_LINES.start));
      this.emit("phase", { phase: "countdown" });
    }
    toLobby() {
      this.phase = "lobby";
      this.winner = null;
      this.mvp = null;
      this.rebuildRacers();
      this.setRadio("\u0426\u0415\u041D\u0422\u0420: \u041B\u043E\u0431\u0431\u0438 \u043E\u0442\u043A\u0440\u044B\u0442\u043E \u2014 \u0441\u043A\u0430\u043D\u0438\u0440\u0443\u0439\u0442\u0435 QR-\u043A\u043E\u0434 \u0434\u043B\u044F \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u044F!");
      this.emit("phase", { phase: "lobby" });
    }
    registerPlayerTap(playerId, count = 1) {
      if (this.phase !== "racing") return false;
      const p = this.players.get(playerId);
      if (!p) return false;
      const r = this.getRacerForPlayer(playerId);
      if (!r) return false;
      const taps = clamp(Number(count) || 1, 1, 10);
      const now = performance.now();
      for (let i = 0; i < taps; i++) {
        p.taps++;
        p.roundTaps++;
        p.tapTimes.push(now);
      }
      while (p.tapTimes.length && now - p.tapTimes[0] > 1e3) p.tapTimes.shift();
      p.cps = p.tapTimes.length;
      if (p.cps > p.peakCps) p.peakCps = p.cps;
      let weight = 1;
      if (this.mode === "team") {
        const activeTeam = Math.max(
          1,
          [...this.players.values()].filter(
            (m) => m.squadId === r.squadId && (m.connected || m.isBot)
          ).length
        );
        weight = 1 / Math.pow(activeTeam, 0.78);
      }
      this._applyTapToRacer(r, taps, weight, now);
      return true;
    }
    registerKeyTap(code) {
      if (this.phase !== "racing") return false;
      const r = this.racers.find((x) => x.keyCode === code);
      if (!r) return false;
      r.isAiDriven = false;
      this._applyTapToRacer(r, 1, 1, performance.now());
      return true;
    }
    _applyTapToRacer(r, taps, weight, now) {
      r.taps += taps;
      for (let i = 0; i < taps; i++) r.tapTimes.push(now);
      while (r.tapTimes.length && now - r.tapTimes[0] > 1e3) r.tapTimes.shift();
      r.cps = r.tapTimes.length;
      if (r.cps > r.peakCps) r.peakCps = r.cps;
      const inTurbo = r.turboTimer > 0;
      const impulse = (inTurbo ? 3.55 : 2.65) * weight * taps;
      r.speed = clamp(r.speed + impulse, 0, inTurbo ? 40 : 30.5);
      r.tapFlash = 1;
      r.pitch = clamp(r.pitch - 0.032 * weight, -0.09, 0.04);
      const chargeGain = 0.048 * weight * taps + (r.cps >= 6 ? 0.025 * weight : 0);
      if (!inTurbo) {
        r.turboCharge = clamp(r.turboCharge + chargeGain, 0, 1);
        if (r.turboCharge >= 1) {
          r.turboCharge = 0;
          r.turboTimer = 2.6;
          r.speed = Math.max(r.speed, 34);
          this.setRadio(pick(RADIO_LINES.turbo).replace("{name}", r.name));
          this.emit("turbo", { racer: r });
        }
      }
      this.emit("tap", { racer: r, turbo: inTurbo });
    }
    step(dt, now = performance.now()) {
      const safeDt = clamp(dt || 0, 0, 0.05);
      if (this.phase === "lobby") {
        this.roadScroll += 85 * safeDt;
        for (const r of this.racers) {
          r.wheelAngle += 5.5 * safeDt;
          r.bouncePhase += 6 * safeDt;
        }
        return;
      }
      if (this.phase === "countdown") {
        this.roadScroll += 130 * safeDt;
        this.countdownTimer -= safeDt;
        const sec = Math.ceil(this.countdownTimer);
        if (sec < this.countdownStep && sec >= 1) {
          this.countdownStep = sec;
          this.countdownText = String(sec);
          this.emit("count", { n: sec, go: false });
        }
        if (this.countdownTimer <= 0) {
          this.phase = "racing";
          this.countdownText = "\u041F\u041E\u0415\u0425\u0410\u041B\u0418!";
          this.emit("count", { n: 0, go: true });
          this.emit("phase", { phase: "racing" });
        }
        for (const r of this.racers) {
          r.wheelAngle += 9 * safeDt;
          r.bouncePhase += 10 * safeDt;
        }
        return;
      }
      if (this.phase === "racing") {
        this.elapsed += safeDt;
        const dist = this.targetMeters;
        let maxSpeed = 8;
        for (const r of this.racers) {
          if (r.isAiDriven) {
            r.botNextTap -= safeDt;
            if (r.botBurstTimer > 0) r.botBurstTimer -= safeDt;
            else if (Math.random() < 8e-3) r.botBurstTimer = 0.8 + Math.random() * 1.1;
            if (r.botNextTap <= 0) {
              const burst = r.botBurstTimer > 0 ? 1.38 : 1;
              const rate = (5 + Math.random() * 2.2) * r.botSkill * burst;
              r.botNextTap = 1 / rate;
              this._applyTapToRacer(r, 1, 1, now);
            }
          } else if (this.mode === "team") {
            const teamBots = [...this.players.values()].filter(
              (p) => p.isBot && p.squadId === r.squadId
            );
            if (teamBots.length > 0) {
              r.botNextTap -= safeDt;
              if (r.botNextTap <= 0) {
                const bot = pick(teamBots);
                r.botNextTap = (0.17 + Math.random() * 0.14) / teamBots.length;
                this.registerPlayerTap(bot.id, 1);
              }
            }
          }
          while (r.tapTimes.length && now - r.tapTimes[0] > 1e3) r.tapTimes.shift();
          r.cps = r.tapTimes.length;
          if (r.turboTimer > 0) {
            r.turboTimer = Math.max(0, r.turboTimer - safeDt);
            r.speed = Math.max(r.speed, 26);
          } else {
            r.turboCharge = Math.max(0, r.turboCharge - 0.065 * safeDt);
          }
          const drag = r.turboTimer > 0 ? 4.2 : 7.6;
          r.speed = Math.max(4.5, r.speed - drag * safeDt);
          if (r.speed > r.maxSpeed) r.maxSpeed = r.speed;
          if (r.speed > maxSpeed) maxSpeed = r.speed;
          r.progress = Math.min(dist, r.progress + r.speed * safeDt);
          r.wheelAngle += (6 + r.speed * 0.72) * safeDt;
          r.bouncePhase += (7 + r.speed * 0.45) * safeDt;
          r.pitch += (0 - r.pitch) * Math.min(1, safeDt * 10);
          r.tapFlash = Math.max(0, r.tapFlash - safeDt * 4.5);
        }
        for (const p of this.players.values()) {
          while (p.tapTimes.length && now - p.tapTimes[0] > 1e3) p.tapTimes.shift();
          p.cps = p.tapTimes.length;
        }
        this.roadScroll += (180 + maxSpeed * 18) * safeDt;
        const sorted = [...this.racers].sort((a, b) => b.progress - a.progress);
        sorted.forEach((r, i) => {
          r.place = i + 1;
        });
        const leader = sorted[0];
        if (leader) {
          const rem = Math.max(0, dist - leader.progress);
          if (this.leaderId && this.leaderId !== leader.id && this.elapsed > 2.5) {
            this.setRadio(pick(RADIO_LINES.lead).replace("{name}", leader.name));
          }
          this.leaderId = leader.id;
          if (!this.closeCalled && rem < 85) {
            this.closeCalled = true;
            this.setRadio(pick(RADIO_LINES.close));
          }
          if (leader.progress >= dist) {
            leader.finishTime = this.elapsed;
            this.winner = leader;
            this.mvp = this._computeMvp();
            this.phase = "arrest";
            this.arrestTimer = 1.65;
            this.setRadio(pick(RADIO_LINES.arrest).replace("{name}", leader.name));
            this.emit("arrest", { winner: leader, mvp: this.mvp });
            this.emit("phase", { phase: "arrest" });
          }
        }
        return;
      }
      if (this.phase === "arrest") {
        this.arrestTimer -= safeDt;
        this.roadScroll += 55 * safeDt;
        for (const r of this.racers) {
          r.speed = Math.max(0, r.speed - 22 * safeDt);
          r.wheelAngle += r.speed * 0.4 * safeDt;
          r.pitch += (0 - r.pitch) * Math.min(1, safeDt * 8);
        }
        if (this.arrestTimer <= 0) {
          this.phase = "finished";
          this.emit("finish", { winner: this.winner, mvp: this.mvp });
          this.emit("phase", { phase: "finished" });
        }
        return;
      }
      if (this.phase === "finished") {
        this.roadScroll += 24 * safeDt;
      }
    }
    _computeMvp() {
      const humans = [...this.players.values()].filter((p) => !p.isBot && p.roundTaps > 0);
      const pool = humans.length ? humans : [...this.players.values()].filter((p) => p.roundTaps > 0);
      if (!pool.length) return null;
      pool.sort((a, b) => b.roundTaps - a.roundTaps);
      return pool[0];
    }
    getLeaderboard() {
      const dist = this.targetMeters;
      const sorted = [...this.racers].sort((a, b) => b.progress - a.progress);
      const leadProg = sorted[0] ? sorted[0].progress : 0;
      return sorted.map((r, i) => ({
        id: r.id,
        name: r.name,
        color: r.color,
        place: i + 1,
        progressPct: clamp(r.progress / dist * 100, 0, 100),
        remainingMeters: Math.max(0, Math.round(dist - r.progress)),
        gapMeters: Math.max(0, Math.round(leadProg - r.progress)),
        speedKmh: Math.round(r.speed * 6.8),
        maxSpeedKmh: Math.round(r.maxSpeed * 6.8),
        cps: r.cps,
        peakCps: r.peakCps,
        taps: r.taps,
        turboCharge: r.turboCharge,
        inTurbo: r.turboTimer > 0,
        isAiDriven: r.isAiDriven,
        memberCount: r.memberCount
      }));
    }
  };

  // js/shared.js?v=6
  function clamp2(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  // js/render.js
  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }
  function makeStars(count = 75) {
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: Math.random(),
        y: Math.random() * 0.34,
        r: 0.7 + Math.random() * 1.6,
        phase: Math.random() * Math.PI * 2,
        speed: 1.2 + Math.random() * 2.5
      });
    }
    return arr;
  }
  function makeBuildings(layer) {
    const arr = [];
    const totalW = 2400;
    let x = 0;
    let idx = 0;
    while (x < totalW) {
      const isFar = layer === "far";
      const w = isFar ? 68 + Math.random() * 88 : 88 + Math.random() * 110;
      const h = isFar ? 95 + Math.random() * 155 : 65 + Math.random() * 115;
      let style = "block";
      if (isFar && idx === 3) style = "kremlin";
      else if (isFar && idx === 9) style = "tvtower";
      else if (isFar && idx % 5 === 1) style = "stalin";
      else if (Math.random() < 0.35) style = "modern";
      const cols = Math.max(2, Math.floor(w / 18));
      const rows = Math.max(3, Math.floor(h / 20));
      const windows = [];
      for (let i = 0; i < cols * rows; i++) {
        windows.push(Math.random() < (isFar ? 0.38 : 0.48));
      }
      const accents = ["#38bdf8", "#fbbf24", "#f87171", "#a78bfa", "#34d399"];
      arr.push({
        x,
        w: style === "tvtower" ? 48 : w,
        h: style === "tvtower" ? 255 : style === "kremlin" ? 185 : h,
        style,
        cols,
        rows,
        windows,
        accent: accents[idx % accents.length]
      });
      x += (style === "tvtower" ? 68 : w) + (isFar ? 8 : 14);
      idx++;
    }
    return { list: arr, span: x };
  }
  var ChaseRenderer = class {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.stars = makeStars(85);
      this.farCity = makeBuildings("far");
      this.midCity = makeBuildings("mid");
      this.particles = [];
      this.shake = 0;
      this.arrestFlash = 0;
      this.time = 0;
      this.w = 1600;
      this.h = 900;
      this.dpr = 1;
      this.resize();
      window.addEventListener("resize", () => this.resize());
    }
    resize() {
      const rect = this.canvas.parentElement ? this.canvas.parentElement.getBoundingClientRect() : { width: window.innerWidth, height: window.innerHeight };
      this.w = Math.max(640, Math.floor(rect.width || window.innerWidth));
      this.h = Math.max(360, Math.floor(rect.height || window.innerHeight));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(this.w * this.dpr);
      this.canvas.height = Math.floor(this.h * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    resetFx() {
      this.particles.length = 0;
      if (this._pendingFx) this._pendingFx.length = 0;
      this.shake = 0;
      this.arrestFlash = 0;
    }
    addShake(amount) {
      this.shake = Math.min(18, Math.max(this.shake, amount));
    }
    onTap(racer, inTurbo) {
      this._pendingFx = this._pendingFx || [];
      this._pendingFx.push({ type: "tap", id: racer.id, turbo: inTurbo });
    }
    onTurbo(racer) {
      this.addShake(10);
      this._pendingFx = this._pendingFx || [];
      this._pendingFx.push({ type: "turbo", id: racer.id, color: racer.color });
    }
    onArrest() {
      this.addShake(16);
      this.arrestFlash = 1;
      const colors = ["#38bdf8", "#fbbf24", "#34d399", "#f472b6", "#ef4444", "#ffffff"];
      for (let i = 0; i < 120; i++) {
        this.particles.push({
          kind: "confetti",
          x: this.w * (0.2 + Math.random() * 0.6),
          y: this.h * (0.15 + Math.random() * 0.35),
          vx: (Math.random() - 0.5) * 440,
          vy: -140 - Math.random() * 260,
          size: 6 + Math.random() * 7,
          alpha: 1,
          decay: 0.35 + Math.random() * 0.25,
          color: colors[i % colors.length],
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 11
        });
      }
    }
    _spawnCarFx(kind, x, y, color, scale) {
      if (kind === "tap") {
        for (let i = 0; i < 3; i++) {
          this.particles.push({
            kind: "smoke",
            x: x - 48 * scale + (Math.random() - 0.5) * 8,
            y: y + 12 * scale + (Math.random() - 0.5) * 5,
            vx: -120 - Math.random() * 90,
            vy: (Math.random() - 0.5) * 28 - 10,
            size: (8 + Math.random() * 8) * scale,
            alpha: 0.55,
            decay: 1.5,
            color: "#cbd5e1",
            rot: 0,
            vrot: 0
          });
        }
        this.particles.push({
          kind: "spark",
          x: x - 56 * scale,
          y: y + 8 * scale,
          vx: -210 - Math.random() * 140,
          vy: (Math.random() - 0.5) * 60,
          size: 4 * scale,
          alpha: 0.95,
          decay: 3.2,
          color: "#fbbf24",
          rot: 0,
          vrot: 0
        });
      } else if (kind === "turbo") {
        this.particles.push({
          kind: "ring",
          x,
          y,
          vx: 0,
          vy: 0,
          size: 24 * scale,
          alpha: 0.95,
          decay: 2.1,
          color: color || "#38bdf8",
          rot: 0,
          vrot: 0
        });
        for (let i = 0; i < 16; i++) {
          this.particles.push({
            kind: "flame",
            x: x - 54 * scale,
            y: y + (Math.random() - 0.5) * 14 * scale,
            vx: -260 - Math.random() * 220,
            vy: (Math.random() - 0.5) * 55,
            size: (7 + Math.random() * 9) * scale,
            alpha: 0.95,
            decay: 2.8,
            color: i % 2 === 0 ? "#38bdf8" : "#fef08a",
            rot: 0,
            vrot: 0
          });
        }
      }
    }
    render(game2, dt) {
      const safeDt = clamp2(dt || 0, 0, 0.05);
      if (this.particles.length > 400) {
        this.particles.splice(0, this.particles.length - 400);
      }
      this.time += safeDt;
      const ctx = this.ctx;
      const W = this.w;
      const H = this.h;
      if (this.shake > 0) this.shake = Math.max(0, this.shake - safeDt * 32);
      if (this.arrestFlash > 0) this.arrestFlash = Math.max(0, this.arrestFlash - safeDt * 1.4);
      ctx.save();
      if (this.shake > 0.2) {
        ctx.translate(
          (Math.random() - 0.5) * this.shake,
          (Math.random() - 0.5) * this.shake * 0.7
        );
      }
      const roadTop = H * 0.44;
      const roadBottom = H * 0.94;
      const roadH = roadBottom - roadTop;
      this._drawSky(ctx, W, roadTop);
      this._drawCityLayer(ctx, W, roadTop, this.farCity, game2.roadScroll * 0.14, "#0c1528", "#152544", true);
      this._drawCityLayer(ctx, W, roadTop, this.midCity, game2.roadScroll * 0.34, "#091122", "#1b2c4e", false);
      this._drawHelicopter(ctx, W, H, roadTop, game2);
      this._drawHighway(ctx, W, H, roadTop, roadBottom, game2);
      const racers = game2.racers || [];
      const laneCount = Math.max(2, racers.length);
      const laneH = roadH / laneCount;
      const carScale = clamp2(laneH / 108, 0.58, 1.04);
      const dist = game2.targetMeters || 560;
      const leadProg = racers.reduce((m, r) => Math.max(m, r.progress), 0);
      const leadPct = clamp2(leadProg / dist, 0, 1);
      const crimX = W * (0.87 - leadPct * 0.05);
      const crimLaneIdx = Math.floor(laneCount / 2);
      const crimY = roadTop + (crimLaneIdx + 0.5) * laneH + Math.sin(this.time * 3.1) * Math.min(18, laneH * 0.22);
      const crimScale = clamp2(carScale * 1.02, 0.68, 1.02);
      if (game2.phase === "racing") {
        if (Math.random() < 0.22) {
          this.particles.push({
            kind: "spark",
            x: crimX - 56 * crimScale,
            y: crimY + 10 * crimScale,
            vx: -180 - Math.random() * 140,
            vy: (Math.random() - 0.5) * 40,
            size: 3.5 * crimScale,
            alpha: 0.9,
            decay: 3.4,
            color: "#fb923c",
            rot: 0,
            vrot: 0
          });
        }
        if (leadPct > 0.55 && Math.random() < 0.16) {
          this.particles.push({
            kind: "bill",
            x: crimX - 30 * crimScale,
            y: crimY - 8 * crimScale,
            vx: -140 - Math.random() * 120,
            vy: -25 - Math.random() * 45,
            size: 13 * crimScale,
            alpha: 0.95,
            decay: 0.75,
            color: "#4ade80",
            rot: Math.random() * Math.PI,
            vrot: (Math.random() - 0.5) * 7
          });
        }
      }
      const racerPos = /* @__PURE__ */ new Map();
      const minX = W * 0.12;
      const maxX = crimX - 118 * carScale;
      racers.forEach((r, idx) => {
        const y = roadTop + (idx + 0.5) * laneH;
        const pct = clamp2(r.progress / dist, 0, 1);
        let x;
        if (game2.phase === "lobby") {
          x = W * 0.18 + idx % 2 * 34 + Math.sin(this.time * 1.8 + idx) * 8;
        } else {
          x = minX + pct * (maxX - minX);
        }
        racerPos.set(r.id, { x, y, r });
      });
      if (this._pendingFx && this._pendingFx.length) {
        for (const fx of this._pendingFx) {
          const pos = racerPos.get(fx.id);
          if (pos) this._spawnCarFx(fx.type, pos.x, pos.y, fx.color, carScale);
        }
        this._pendingFx.length = 0;
      }
      if (game2.phase === "racing") {
        for (const { x, y, r } of racerPos.values()) {
          if (r.turboTimer > 0 && Math.random() < 0.75) {
            this.particles.push({
              kind: "flame",
              x: x - 56 * carScale,
              y: y + 8 * carScale + (Math.random() - 0.5) * 6,
              vx: -250 - Math.random() * 140,
              vy: (Math.random() - 0.5) * 28,
              size: (6 + Math.random() * 6) * carScale,
              alpha: 0.9,
              decay: 3.4,
              color: Math.random() < 0.5 ? "#38bdf8" : "#fde047",
              rot: 0,
              vrot: 0
            });
          }
        }
      }
      const remMeters = Math.max(0, Math.round(dist - leadProg));
      this._drawCriminalCar(ctx, crimX, crimY, crimScale, remMeters, game2.phase);
      for (const { x, y, r } of racerPos.values()) {
        this._drawFsbCar(ctx, x, y, carScale, r, laneCount);
      }
      const topSpeed = racers.reduce((m, r) => Math.max(m, r.speed), 0);
      if (game2.phase === "racing" && topSpeed > 18) {
        this._drawSpeedLines(ctx, W, H, roadTop, roadBottom, (topSpeed - 18) / 22);
      }
      this._updateAndDrawParticles(ctx, safeDt);
      if (game2.phase === "arrest" || this.arrestFlash > 0.02) {
        this._drawArrestOverlay(ctx, W, H, game2);
      }
      ctx.restore();
    }
    _drawSky(ctx, W, roadTop) {
      const grad = ctx.createLinearGradient(0, 0, 0, roadTop);
      grad.addColorStop(0, "#040814");
      grad.addColorStop(0.55, "#0b1530");
      grad.addColorStop(1, "#16254a");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, roadTop);
      const moonX = W * 0.82;
      const moonY = roadTop * 0.24;
      const moonGlow = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 150);
      moonGlow.addColorStop(0, "rgba(186, 230, 253, 0.32)");
      moonGlow.addColorStop(0.4, "rgba(56, 189, 248, 0.09)");
      moonGlow.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = moonGlow;
      ctx.beginPath();
      ctx.arc(moonX, moonY, 150, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e0f2fe";
      ctx.beginPath();
      ctx.arc(moonX, moonY, 20, 0, Math.PI * 2);
      ctx.fill();
      for (const s of this.stars) {
        const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(this.time * s.speed + s.phase));
        ctx.fillStyle = `rgba(226, 232, 240, ${a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x * W, s.y * roadTop * 2.2, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      const beams = [
        { bx: W * 0.22, ang: -0.35 + Math.sin(this.time * 0.7) * 0.28, col: "rgba(56,189,248,0.08)" },
        { bx: W * 0.68, ang: 0.25 + Math.cos(this.time * 0.55) * 0.26, col: "rgba(248,113,113,0.06)" }
      ];
      for (const b of beams) {
        ctx.save();
        ctx.translate(b.bx, roadTop);
        ctx.rotate(b.ang);
        const bg = ctx.createLinearGradient(0, 0, 0, -roadTop * 1.15);
        bg.addColorStop(0, b.col);
        bg.addColorStop(1, "rgba(56,189,248,0)");
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.moveTo(-14, 0);
        ctx.lineTo(-95, -roadTop * 1.15);
        ctx.lineTo(95, -roadTop * 1.15);
        ctx.lineTo(14, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
    _drawCityLayer(ctx, W, roadTop, layerData, scroll, fillCol, edgeCol, isFar) {
      const { list, span } = layerData;
      const off = (scroll % span + span) % span;
      for (let rep = -1; rep <= 1; rep++) {
        const baseShift = rep * span - off;
        for (const b of list) {
          const bx = b.x + baseShift;
          if (bx + b.w < -40 || bx > W + 40) continue;
          const by = roadTop - b.h;
          ctx.fillStyle = fillCol;
          ctx.strokeStyle = edgeCol;
          ctx.lineWidth = 1;
          if (b.style === "tvtower") {
            const cx = bx + b.w * 0.5;
            ctx.beginPath();
            ctx.moveTo(cx - 20, roadTop);
            ctx.lineTo(cx - 6, by + 65);
            ctx.lineTo(cx + 6, by + 65);
            ctx.lineTo(cx + 20, roadTop);
            ctx.closePath();
            ctx.fill();
            ctx.fillRect(cx - 14, by + 85, 28, 12);
            ctx.fillRect(cx - 10, by + 60, 20, 10);
            ctx.strokeStyle = "#64748b";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(cx, by + 60);
            ctx.lineTo(cx, by);
            ctx.stroke();
            const blink = Math.sin(this.time * 5.2) > 0;
            ctx.fillStyle = blink ? "#ef4444" : "rgba(239,68,68,0.3)";
            ctx.beginPath();
            ctx.arc(cx, by, blink ? 4.5 : 2.5, 0, Math.PI * 2);
            ctx.fill();
            continue;
          }
          if (b.style === "kremlin") {
            const cx = bx + b.w * 0.5;
            ctx.fillRect(bx + 10, by + 65, b.w - 20, b.h - 65);
            ctx.fillRect(bx + 20, by + 40, b.w - 40, 28);
            ctx.beginPath();
            ctx.moveTo(bx + 18, by + 42);
            ctx.lineTo(cx, by + 6);
            ctx.lineTo(bx + b.w - 18, by + 42);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = "#fef08a";
            ctx.beginPath();
            ctx.arc(cx, by + 84, 9, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#ef4444";
            ctx.shadowColor = "#ef4444";
            ctx.shadowBlur = 12;
            ctx.beginPath();
            ctx.arc(cx, by + 3, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
            continue;
          }
          if (b.style === "stalin") {
            const cx = bx + b.w * 0.5;
            ctx.fillRect(bx, by + 46, b.w, b.h - 46);
            ctx.fillRect(bx + b.w * 0.18, by + 22, b.w * 0.64, 26);
            ctx.beginPath();
            ctx.moveTo(cx - 10, by + 22);
            ctx.lineTo(cx, by - 14);
            ctx.lineTo(cx + 10, by + 22);
            ctx.closePath();
            ctx.fill();
          } else {
            ctx.fillRect(bx, by, b.w, b.h);
            if (b.style === "modern") {
              ctx.fillStyle = b.accent;
              ctx.globalAlpha = 0.55;
              ctx.fillRect(bx, by, b.w, 3);
              ctx.globalAlpha = 1;
            }
          }
          const padX = 7;
          const padY = b.style === "stalin" ? 54 : 10;
          const cellW = (b.w - padX * 2) / b.cols;
          const cellH = Math.max(10, (b.h - padY - 10) / b.rows);
          for (let r = 0; r < b.rows; r++) {
            for (let c = 0; c < b.cols; c++) {
              if (!b.windows[r * b.cols + c]) continue;
              const wx = bx + padX + c * cellW + 2;
              const wy = by + padY + r * cellH + 2;
              if (wy > roadTop - 8) continue;
              ctx.fillStyle = isFar ? (r + c) % 3 === 0 ? "rgba(186,230,253,0.42)" : "rgba(253,224,71,0.34)" : (r + c) % 4 === 0 ? "rgba(56,189,248,0.52)" : "rgba(254,240,138,0.48)";
              ctx.fillRect(wx, wy, Math.max(3, cellW - 5), Math.max(4, cellH - 6));
            }
          }
        }
      }
    }
    _drawHelicopter(ctx, W, H, roadTop, game2) {
      const hx = W * 0.58 + Math.sin(this.time * 0.55) * (W * 0.14);
      const hy = roadTop * 0.34 + Math.cos(this.time * 1.1) * 10;
      const targetX = W * 0.8 + Math.sin(this.time * 1.4) * 55;
      const beamGrad = ctx.createLinearGradient(hx, hy, targetX, roadTop + 140);
      beamGrad.addColorStop(0, "rgba(224, 242, 254, 0.24)");
      beamGrad.addColorStop(0.7, "rgba(56, 189, 248, 0.09)");
      beamGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(hx + 8, hy + 10);
      ctx.lineTo(targetX - 85, roadTop + 190);
      ctx.lineTo(targetX + 85, roadTop + 190);
      ctx.closePath();
      ctx.fill();
      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(0.06);
      ctx.fillStyle = "#0f172a";
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-16, -2);
      ctx.lineTo(-56, -7);
      ctx.lineTo(-56, -1);
      ctx.lineTo(-16, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#94a3b8";
      ctx.beginPath();
      ctx.arc(-56, -4, 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#111827";
      roundRectPath(ctx, -20, -10, 42, 20, 9);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#38bdf8";
      ctx.globalAlpha = 0.65;
      roundRectPath(ctx, 4, -7, 15, 10, 4);
      ctx.fill();
      ctx.globalAlpha = 1;
      const rotorW = 42 + Math.sin(this.time * 42) * 14;
      ctx.strokeStyle = "rgba(226, 232, 240, 0.7)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-rotorW, -14);
      ctx.lineTo(rotorW, -14);
      ctx.stroke();
      if (Math.sin(this.time * 7) > 0) {
        ctx.fillStyle = "#ef4444";
        ctx.beginPath();
        ctx.arc(-54, -9, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    _drawHighway(ctx, W, H, roadTop, roadBottom, game2) {
      const roadH = roadBottom - roadTop;
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(0, roadTop - 10, W, 10);
      ctx.fillStyle = "#38bdf8";
      ctx.globalAlpha = 0.25;
      ctx.fillRect(0, roadTop - 2, W, 2);
      ctx.globalAlpha = 1;
      const asphalt = ctx.createLinearGradient(0, roadTop, 0, roadBottom);
      asphalt.addColorStop(0, "#0f172a");
      asphalt.addColorStop(0.5, "#111827");
      asphalt.addColorStop(1, "#090d16");
      ctx.fillStyle = asphalt;
      ctx.fillRect(0, roadTop, W, roadH);
      ctx.fillStyle = "#060a14";
      ctx.fillRect(0, roadBottom, W, H - roadBottom);
      ctx.fillStyle = "rgba(251, 191, 36, 0.5)";
      ctx.fillRect(0, roadBottom - 3, W, 3);
      const lampSpacing = 260;
      const lampOff = (game2.roadScroll * 0.95 % lampSpacing + lampSpacing) % lampSpacing;
      for (let lx = -lampOff; lx < W + lampSpacing; lx += lampSpacing) {
        ctx.strokeStyle = "#334155";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(lx, roadTop - 8);
        ctx.lineTo(lx, roadTop - 92);
        ctx.lineTo(lx + 24, roadTop - 88);
        ctx.stroke();
        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.arc(lx + 24, roadTop - 86, 4.5, 0, Math.PI * 2);
        ctx.fill();
        const cone = ctx.createRadialGradient(lx + 24, roadTop - 82, 4, lx + 24, roadTop + 20, 125);
        cone.addColorStop(0, "rgba(254, 240, 138, 0.22)");
        cone.addColorStop(0.5, "rgba(254, 240, 138, 0.06)");
        cone.addColorStop(1, "rgba(254, 240, 138, 0)");
        ctx.fillStyle = cone;
        ctx.beginPath();
        ctx.moveTo(lx + 20, roadTop - 84);
        ctx.lineTo(lx - 55, roadTop + 60);
        ctx.lineTo(lx + 105, roadTop + 60);
        ctx.closePath();
        ctx.fill();
        const refl = ctx.createRadialGradient(lx + 24, roadTop + 34, 4, lx + 24, roadTop + 34, 65);
        refl.addColorStop(0, "rgba(254, 240, 138, 0.12)");
        refl.addColorStop(1, "rgba(254, 240, 138, 0)");
        ctx.fillStyle = refl;
        ctx.fillRect(lx - 45, roadTop + 4, 140, 62);
      }
      const laneCount = Math.max(2, game2.racers && game2.racers.length || 4);
      const laneH = roadH / laneCount;
      const dashLen = 58;
      const dashGap = 48;
      const dashPeriod = dashLen + dashGap;
      const dashOff = (game2.roadScroll * 1.15 % dashPeriod + dashPeriod) % dashPeriod;
      ctx.fillStyle = "rgba(226, 232, 240, 0.28)";
      for (let i = 1; i < laneCount; i++) {
        const ly = roadTop + i * laneH;
        for (let dx = -dashOff; dx < W + dashPeriod; dx += dashPeriod) {
          ctx.fillRect(dx, ly - 1.5, dashLen, 3);
        }
      }
    }
    _drawCriminalCar(ctx, x, y, scale, remMeters, phase) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      const bounce = Math.sin(this.time * 18) * 1.6;
      ctx.translate(0, bounce);
      ctx.fillStyle = "rgba(0,0,0,0.55)";
      ctx.beginPath();
      ctx.ellipse(0, 22, 66, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      const hl = ctx.createLinearGradient(56, 4, 175, 4);
      hl.addColorStop(0, "rgba(254, 240, 138, 0.45)");
      hl.addColorStop(1, "rgba(254, 240, 138, 0)");
      ctx.fillStyle = hl;
      ctx.beginPath();
      ctx.moveTo(56, -2);
      ctx.lineTo(175, -24);
      ctx.lineTo(175, 30);
      ctx.lineTo(56, 12);
      ctx.closePath();
      ctx.fill();
      const bodyGrad = ctx.createLinearGradient(0, -24, 0, 18);
      bodyGrad.addColorStop(0, "#f43f5e");
      bodyGrad.addColorStop(0.5, "#be123c");
      bodyGrad.addColorStop(1, "#4c0519");
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(-58, 12);
      ctx.lineTo(-56, -4);
      ctx.lineTo(-32, -8);
      ctx.lineTo(-10, -23);
      ctx.lineTo(24, -22);
      ctx.lineTo(44, -6);
      ctx.lineTo(60, 0);
      ctx.lineTo(58, 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(-62, -16, 14, 4);
      ctx.fillRect(-56, -12, 4, 10);
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.moveTo(-24, -8);
      ctx.lineTo(-7, -20);
      ctx.lineTo(21, -19);
      ctx.lineTo(36, -7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ff2a55";
      ctx.shadowColor = "#ff2a55";
      ctx.shadowBlur = 12;
      ctx.fillRect(-60, -2, 5, 9);
      ctx.shadowBlur = 0;
      this._drawWheel(ctx, -34, 14, 12, this.time * 24, "#f43f5e");
      this._drawWheel(ctx, 35, 14, 12, this.time * 24, "#f43f5e");
      ctx.restore();
      if (phase !== "finished") {
        const pulse = 1 + Math.sin(this.time * 7) * 0.08;
        const r = 46 * scale * pulse;
        ctx.save();
        ctx.translate(x, y - 4 * scale);
        ctx.strokeStyle = "rgba(248, 113, 113, 0.85)";
        ctx.lineWidth = 2;
        const c = 11 * scale;
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => {
          ctx.beginPath();
          ctx.moveTo(sx * r, sy * (r - c));
          ctx.lineTo(sx * r, sy * r);
          ctx.lineTo(sx * (r - c), sy * r);
          ctx.stroke();
        });
        ctx.font = `800 ${Math.max(11, Math.round(12 * scale))}px Unbounded, sans-serif`;
        ctx.textAlign = "center";
        ctx.fillStyle = "#fca5a5";
        ctx.fillText(`\u0426\u0415\u041B\u042C \u2022 ${remMeters}\u043C`, 0, -r - 8);
        ctx.restore();
      }
    }
    _drawFsbCar(ctx, x, y, scale, r, laneCount) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      const bounce = Math.sin(r.bouncePhase) * (1.2 + Math.min(2.2, r.speed * 0.07));
      ctx.translate(0, bounce);
      ctx.rotate(r.pitch);
      const inTurbo = r.turboTimer > 0;
      const redOn = Math.floor(this.time * 12 + (r.squadId || 0)) % 2 === 0;
      const haloCol = redOn ? "rgba(239, 68, 68, 0.24)" : "rgba(56, 189, 248, 0.28)";
      const halo = ctx.createRadialGradient(0, 12, 6, 0, 12, 92);
      halo.addColorStop(0, haloCol);
      halo.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.ellipse(0, 14, 92, 32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(0,0,0,0.6)";
      ctx.beginPath();
      ctx.ellipse(0, 24, 68, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      const beamLen = inTurbo ? 230 : 175;
      const hl = ctx.createLinearGradient(60, 4, 60 + beamLen, 4);
      hl.addColorStop(0, inTurbo ? "rgba(56, 189, 248, 0.55)" : "rgba(224, 242, 254, 0.42)");
      hl.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = hl;
      ctx.beginPath();
      ctx.moveTo(60, -4);
      ctx.lineTo(60 + beamLen, -28);
      ctx.lineTo(60 + beamLen, 32);
      ctx.lineTo(60, 12);
      ctx.closePath();
      ctx.fill();
      if (inTurbo) {
        ctx.strokeStyle = r.color;
        ctx.shadowColor = r.color;
        ctx.shadowBlur = 18;
        ctx.lineWidth = 2.5;
        roundRectPath(ctx, -64, -29, 130, 48, 12);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
      const body = ctx.createLinearGradient(0, -28, 0, 18);
      body.addColorStop(0, "#334155");
      body.addColorStop(0.32, "#111827");
      body.addColorStop(0.85, "#090d16");
      body.addColorStop(1, "#1e293b");
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.moveTo(-60, 14);
      ctx.lineTo(-60, -10);
      ctx.lineTo(-50, -26);
      ctx.lineTo(14, -26);
      ctx.lineTo(32, -10);
      ctx.lineTo(60, -7);
      ctx.lineTo(62, 14);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(62, -6);
      ctx.lineTo(67, -3);
      ctx.lineTo(67, 13);
      ctx.lineTo(61, 14);
      ctx.stroke();
      ctx.fillStyle = "#020617";
      ctx.beginPath();
      ctx.moveTo(-45, -10);
      ctx.lineTo(-39, -22);
      ctx.lineTo(11, -22);
      ctx.lineTo(25, -10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(148, 163, 184, 0.22)";
      ctx.fillRect(-35, -20, 18, 8);
      ctx.fillStyle = r.color;
      ctx.fillRect(-58, 1, 118, 4.5);
      ctx.fillStyle = "#f8fafc";
      ctx.font = "900 11px Unbounded, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("\u0424\u0421\u0411", -10, -1);
      if (r.tapFlash > 0.05) {
        ctx.fillStyle = `rgba(255,255,255,${(r.tapFlash * 0.28).toFixed(2)})`;
        ctx.fillRect(-58, -8, 118, 20);
      }
      ctx.fillStyle = "#1e293b";
      roundRectPath(ctx, -20, -32, 26, 6, 2);
      ctx.fill();
      ctx.fillStyle = redOn ? "#ff3b3b" : "#7f1d1d";
      ctx.shadowColor = "#ef4444";
      ctx.shadowBlur = redOn ? 18 : 0;
      ctx.fillRect(-19, -32, 12, 6);
      ctx.fillStyle = !redOn ? "#38bdf8" : "#0c4a6e";
      ctx.shadowColor = "#38bdf8";
      ctx.shadowBlur = !redOn ? 18 : 0;
      ctx.fillRect(-6, -32, 12, 6);
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#e0f2fe";
      ctx.fillRect(58, -4, 4, 7);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(-61, -5, 4, 8);
      this._drawWheel(ctx, -37, 15, 13, r.wheelAngle, r.color);
      this._drawWheel(ctx, 37, 15, 13, r.wheelAngle, r.color);
      ctx.restore();
      ctx.save();
      const badgeFont = laneCount > 5 ? 11 : 13;
      ctx.font = `800 ${badgeFont}px Unbounded, sans-serif`;
      const shortName = r.name.length > 14 ? r.name.slice(0, 13) + "\u2026" : r.name;
      const label = r.inTurbo || r.turboTimer > 0 ? `\u26A1 ${shortName}` : shortName;
      const tw = ctx.measureText(label).width;
      const bw = tw + 18;
      const bh = laneCount > 5 ? 20 : 24;
      const bx = x - bw / 2;
      const by = y - 48 * scale - bh * 0.4;
      ctx.fillStyle = "rgba(7, 12, 24, 0.86)";
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 1.8;
      roundRectPath(ctx, bx, by, bw, bh, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#f8fafc";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, x, by + bh / 2 + 0.5);
      ctx.restore();
    }
    _drawWheel(ctx, cx, cy, rad, angle, accent) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = "#090d16";
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.rotate(angle);
      ctx.fillStyle = "#94a3b8";
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.56, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * rad * 0.52, Math.sin(a) * rad * 0.52);
        ctx.stroke();
      }
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    _drawSpeedLines(ctx, W, H, roadTop, roadBottom, intensity) {
      const count = Math.floor(8 + intensity * 18);
      ctx.save();
      ctx.strokeStyle = `rgba(186, 230, 253, ${(0.08 + intensity * 0.16).toFixed(2)})`;
      ctx.lineWidth = 2;
      for (let i = 0; i < count; i++) {
        const y = roadTop + (i * 73 + this.time * 40) % (roadBottom - roadTop);
        const x = W - (this.time * (900 + i * 70) + i * 197) % (W + 240);
        const len = 60 + intensity * 110;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + len, y);
        ctx.stroke();
      }
      ctx.restore();
    }
    _updateAndDrawParticles(ctx, dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.alpha -= p.decay * dt;
        if (p.alpha <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;
        if (p.kind === "confetti") p.vy += 380 * dt;
        if (p.kind === "ring") p.size += 180 * dt;
        ctx.save();
        ctx.globalAlpha = clamp2(p.alpha, 0, 1);
        if (p.kind === "smoke" || p.kind === "flame") {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === "spark") {
          ctx.fillStyle = p.color;
          ctx.fillRect(p.x, p.y, p.size * 2.4, p.size * 0.7);
        } else if (p.kind === "ring") {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.stroke();
        } else if (p.kind === "bill" || p.kind === "confetti") {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size * 0.6, -p.size * 0.35, p.size * 1.2, p.size * 0.7);
        }
        ctx.restore();
      }
    }
    _drawArrestOverlay(ctx, W, H, game2) {
      if (this.arrestFlash > 0) {
        ctx.fillStyle = `rgba(255, 255, 255, ${(this.arrestFlash * 0.38).toFixed(2)})`;
        ctx.fillRect(0, 0, W, H);
      }
      if (game2.phase === "arrest") {
        ctx.save();
        ctx.translate(W / 2, H * 0.46);
        ctx.rotate(-0.07);
        ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 6;
        roundRectPath(ctx, -270, -64, 540, 128, 16);
        ctx.fill();
        ctx.stroke();
        ctx.font = "900 58px Unbounded, sans-serif";
        ctx.fillStyle = "#ef4444";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("\u0417\u0410\u0414\u0415\u0420\u0416\u0410\u041D!", 0, -4);
        if (game2.winner) {
          ctx.font = "700 18px Manrope, sans-serif";
          ctx.fillStyle = "#f8fafc";
          ctx.fillText(`\u041F\u0415\u0420\u0412\u042B\u0419 \u041D\u0410 \u041F\u0415\u0420\u0415\u0425\u0412\u0410\u0422\u0415: ${game2.winner.name}`, 0, 40);
        }
        ctx.restore();
      }
    }
  };

  // js/audio.js
  var Sfx = class {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this._lastTapAt = 0;
      this._lastTurboAt = 0;
    }
    unlock() {
      if (this.muted) return;
      try {
        if (!this.ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC) this.ctx = new AC();
        }
        if (this.ctx && this.ctx.state === "suspended") {
          this.ctx.resume().catch(() => {
          });
        }
      } catch (_) {
        this.ctx = null;
      }
    }
    setMuted(m) {
      this.muted = !!m;
    }
    _ready() {
      if (this.muted) return null;
      this.unlock();
      if (!this.ctx || this.ctx.state !== "running") return null;
      return this.ctx;
    }
    join() {
      const ctx = this._ready();
      if (!ctx) return;
      try {
        const t = ctx.currentTime;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "triangle";
        o.frequency.setValueAtTime(520, t);
        o.frequency.exponentialRampToValueAtTime(880, t + 0.09);
        g.gain.setValueAtTime(0.08, t);
        g.gain.exponentialRampToValueAtTime(1e-3, t + 0.13);
        o.connect(g).connect(ctx.destination);
        o.start(t);
        o.stop(t + 0.14);
      } catch (_) {
      }
    }
    count(isGo = false) {
      const ctx = this._ready();
      if (!ctx) return;
      try {
        const t = ctx.currentTime;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = isGo ? "sawtooth" : "square";
        if (isGo) {
          o.frequency.setValueAtTime(660, t);
          o.frequency.exponentialRampToValueAtTime(990, t + 0.22);
          g.gain.setValueAtTime(0.14, t);
          g.gain.exponentialRampToValueAtTime(1e-3, t + 0.36);
          o.connect(g).connect(ctx.destination);
          o.start(t);
          o.stop(t + 0.38);
        } else {
          o.frequency.setValueAtTime(440, t);
          g.gain.setValueAtTime(0.1, t);
          g.gain.exponentialRampToValueAtTime(1e-3, t + 0.16);
          o.connect(g).connect(ctx.destination);
          o.start(t);
          o.stop(t + 0.17);
        }
      } catch (_) {
      }
    }
    tap(turbo = false) {
      const ctx = this._ready();
      if (!ctx) return;
      const now = performance.now();
      if (now - this._lastTapAt < 45) return;
      this._lastTapAt = now;
      try {
        const t = ctx.currentTime;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = turbo ? "sawtooth" : "triangle";
        const base = turbo ? 260 + Math.random() * 90 : 155 + Math.random() * 45;
        o.frequency.setValueAtTime(base, t);
        o.frequency.exponentialRampToValueAtTime(base * 1.45, t + 0.045);
        g.gain.setValueAtTime(turbo ? 0.065 : 0.04, t);
        g.gain.exponentialRampToValueAtTime(1e-3, t + 0.055);
        o.connect(g).connect(ctx.destination);
        o.start(t);
        o.stop(t + 0.06);
      } catch (_) {
      }
    }
    turbo() {
      const ctx = this._ready();
      if (!ctx) return;
      const now = performance.now();
      if (now - this._lastTurboAt < 650) return;
      this._lastTurboAt = now;
      try {
        const t = ctx.currentTime;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "sawtooth";
        o.frequency.setValueAtTime(520, t);
        o.frequency.exponentialRampToValueAtTime(1180, t + 0.22);
        o.frequency.exponentialRampToValueAtTime(680, t + 0.44);
        g.gain.setValueAtTime(0.09, t);
        g.gain.exponentialRampToValueAtTime(1e-3, t + 0.46);
        o.connect(g).connect(ctx.destination);
        o.start(t);
        o.stop(t + 0.48);
      } catch (_) {
      }
    }
    arrest() {
      const ctx = this._ready();
      if (!ctx) return;
      try {
        const t = ctx.currentTime;
        const s = ctx.createOscillator();
        const sg = ctx.createGain();
        s.type = "sawtooth";
        s.frequency.setValueAtTime(600, t);
        s.frequency.linearRampToValueAtTime(1150, t + 0.18);
        s.frequency.linearRampToValueAtTime(620, t + 0.36);
        s.frequency.linearRampToValueAtTime(1200, t + 0.54);
        sg.gain.setValueAtTime(0.08, t);
        sg.gain.exponentialRampToValueAtTime(1e-3, t + 0.58);
        s.connect(sg).connect(ctx.destination);
        s.start(t);
        s.stop(t + 0.6);
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((freq, i) => {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.type = "triangle";
          const st = t + 0.22 + i * 0.08;
          o.frequency.setValueAtTime(freq, st);
          g.gain.setValueAtTime(0.11, st);
          g.gain.exponentialRampToValueAtTime(1e-3, st + 0.65);
          o.connect(g).connect(ctx.destination);
          o.start(st);
          o.stop(st + 0.68);
        });
      } catch (_) {
      }
    }
  };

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
    constructor({ role, room: room2, cid }) {
      super();
      this.role = role;
      this.room = room2;
      this.cid = String(cid || role + "-" + Math.random().toString(36).slice(2, 10)).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40);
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
  var HostLink = class extends Emitter {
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
      this.relay.publish(`${this.relay.base()}/to/${this.cid}`, { f: "host", m: msg });
    }
    close() {
      if (!this.open) return;
      this.open = false;
      this.emit("close");
    }
  };
  function createHostRelay(room2) {
    const relay = new Relay({ role: "host", room: room2 });
    const links = /* @__PURE__ */ new Map();
    relay.on("message", (topic, env) => {
      if (env.f === "host" || !env.c) return;
      let link = links.get(env.c);
      if (env.m && env.m.t === "bye") {
        if (link) {
          link.emit("data", env.m);
          links.delete(env.c);
          link.close();
        }
        return;
      }
      if (!link || !link.open) {
        link = new HostLink(relay, env.c);
        links.set(env.c, link);
        relay.emit("connection", link);
        link.emit("open");
      }
      link.lastSeen = Date.now();
      if (env.m && env.m.t !== "ping") link.emit("data", env.m);
    });
    const sweeper = setInterval(() => {
      const now = Date.now();
      for (const [cid, link] of [...links]) {
        if (now - link.lastSeen > 45e3) {
          links.delete(cid);
          link.close();
        }
      }
    }, 5e3);
    relay.broadcast = (msg) => relay.publish(`${relay.base()}/all`, { f: "host", m: msg });
    const origDestroy = relay.destroy.bind(relay);
    relay.destroy = () => {
      clearInterval(sweeper);
      origDestroy();
    };
    relay.links = links;
    return relay;
  }

  // js/host.js
  var $ = (s) => document.querySelector(s);
  var qs = new URLSearchParams(location.search);
  var sfx = new Sfx();
  var renderer = new ChaseRenderer($("#stage"));
  var conns = /* @__PURE__ */ new Map();
  var peekConns = /* @__PURE__ */ new Set();
  var modernClients = /* @__PURE__ */ new Set();
  var peer = null;
  var savedRoom = "";
  try {
    savedRoom = sessionStorage.getItem("fsbc-room") || "";
  } catch (_) {
  }
  var room = cleanRoom(qs.get("room")) || savedRoom || makeRoomCode(4);
  var hudDirty = true;
  var rosterDirty = true;
  var game = new ChaseGame((type, e) => {
    switch (type) {
      case "config":
        rosterDirty = false;
        hudDirty = true;
        showRoom();
        renderRoster();
        broadcastSnap();
        break;
      case "roster":
        rosterDirty = false;
        hudDirty = true;
        renderRoster();
        broadcastSnap();
        break;
      case "phase":
        onPhaseChange(e.phase);
        broadcastSnap();
        notifyPlayersState();
        break;
      case "count":
        showCountdown(e.go ? "\u041F\u041E\u0415\u0425\u0410\u041B\u0418!" : String(e.n), e.go);
        sfx.count(e.go);
        broadcastSnap();
        notifyPlayersState();
        break;
      case "tap":
        renderer.onTap(e.racer, e.turbo);
        sfx.tap(e.turbo);
        break;
      case "turbo":
        renderer.onTurbo(e.racer);
        sfx.turbo();
        break;
      case "radio":
        updateRadio(e.text);
        break;
      case "arrest":
        renderer.onArrest();
        sfx.arrest();
        break;
      case "finish":
        renderFinish();
        broadcastSnap();
        notifyPlayersState();
        break;
    }
  });
  if (qs.get("mode") === "solo") game.setMode("solo");
  if (qs.get("mode") === "team") game.setMode("team");
  if (qs.has("demo")) {
    for (let i = 0; i < 4; i++) game.addBot();
  }
  var botsParam = parseInt(qs.get("bots") || "0", 10);
  if (botsParam > 0) {
    for (let i = 0; i < Math.min(8, botsParam); i++) game.addBot();
  }
  window.__game = game;
  window.__renderer = renderer;
  var PUBLIC_PLAY_URL = "https://labeevartur.github.io/fsb-chase/play.html";
  function playUrl() {
    return PUBLIC_PLAY_URL + "?v=11&room=" + room + "&mode=" + game.mode;
  }
  function drawQR(canvas, text) {
    if (!canvas || typeof qrcode === "undefined") return;
    const qr = qrcode(0, "M");
    qr.addData(text);
    qr.make();
    const n = qr.getModuleCount();
    const margin = 2;
    const size = Math.min(canvas.width, canvas.height);
    const cell = size / (n + margin * 2);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = "#070c18";
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (qr.isDark(r, c)) {
          ctx.fillRect(
            Math.floor((c + margin) * cell),
            Math.floor((r + margin) * cell),
            Math.ceil(cell),
            Math.ceil(cell)
          );
        }
      }
    }
  }
  function setNet(state, text) {
    const el = $("#netStatus");
    if (!el) return;
    el.className = "net-pill " + state;
    el.querySelector(".net-text").textContent = text;
  }
  function showRoom() {
    try {
      sessionStorage.setItem("fsbc-room", room);
    } catch (_) {
    }
    const url = playUrl();
    drawQR($("#qrCanvas"), url);
    drawQR($("#qrBigCanvas"), url);
    $("#roomCode").textContent = room;
    $("#qrBigRoom").textContent = room;
    $("#roomUrl").textContent = url.replace(/^https?:\/\//, "");
    $("#qrBigUrl").textContent = url.replace(/^https?:\/\//, "");
    try {
      const u = new URL(location.href);
      u.searchParams.set("room", room);
      history.replaceState(null, "", u);
    } catch (_) {
    }
  }
  var peerRetryTimer = 0;
  var hostConnectTimer = 0;
  function startPeer() {
    clearTimeout(peerRetryTimer);
    clearTimeout(hostConnectTimer);
    showRoom();
    setNet("wait", "\u041F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u0435 \u043A \u0441\u0435\u0440\u0432\u0435\u0440\u0443\u2026");
    try {
      if (peer) peer.destroy();
    } catch (_) {
    }
    conns.clear();
    peekConns.clear();
    modernClients.clear();
    const p = peer = createHostRelay(room);
    hostConnectTimer = setTimeout(() => {
      if (peer === p && !p.online) {
        setNet("bad", "\u041D\u0435\u0442 \u0441\u0432\u044F\u0437\u0438 \u0441 \u0441\u0435\u0440\u0432\u0435\u0440\u043E\u043C \u2014 \u043F\u0435\u0440\u0435\u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0430\u0435\u043C\u0441\u044F\u2026");
      }
    }, 1e4);
    p.on("online", () => {
      if (peer !== p) return;
      clearTimeout(hostConnectTimer);
      setNet("ok", "\u041E\u043D\u043B\u0430\u0439\u043D \u2022 \u0441\u0435\u0440\u0432\u0435\u0440 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0451\u043D");
      broadcastSnap();
    });
    p.on("resubscribe", () => {
      if (peer !== p) return;
      broadcastSnap();
    });
    p.on("offline", () => {
      if (peer !== p) return;
      setNet("bad", "\u041D\u0435\u0442 \u0441\u0432\u044F\u0437\u0438 \u0441 \u0441\u0435\u0440\u0432\u0435\u0440\u043E\u043C \u2014 \u043F\u0435\u0440\u0435\u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0430\u0435\u043C\u0441\u044F\u2026");
    });
    p.on("connection", (c) => {
      if (peer !== p) return;
      handleConn(c);
    });
  }
  function ensureHostOnline() {
    if (!peer || peer.destroyed) startPeer();
    else if (typeof peer.poke === "function") peer.poke();
  }
  window.addEventListener("online", ensureHostOnline);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") ensureHostOnline();
  });
  function lobbyPayload() {
    const counts = game.getSquadCounts();
    return {
      t: "lobby",
      mode: game.mode,
      teamCount: game.teamCount,
      phase: game.phase,
      totalPlayers: game.players.size,
      squads: SQUADS.slice(0, game.teamCount).map((s, i) => ({
        id: s.id,
        name: s.name,
        color: s.color,
        count: counts[i] || 0
      }))
    };
  }
  function snapshotPayload() {
    const dist = game.targetMeters;
    const counts = game.getSquadCounts();
    const players = {};
    for (const [pid, p] of game.players.entries()) {
      if (p.isBot) continue;
      const cidKey = pid.startsWith("p:") ? pid.slice(2) : pid;
      const r = game.getRacerForPlayer(pid);
      players[cidKey] = {
        sq: p.squadId,
        t: p.roundTaps,
        cps: p.cps,
        rid: r ? r.id : null,
        mvp: !!(game.mvp && game.mvp.id === pid)
      };
    }
    const racers = game.racers.map((r) => ({
      id: r.id,
      sq: r.squadId,
      n: r.name,
      c: r.color,
      sp: Math.round(r.speed * 6.8),
      cps: r.cps,
      tc: Math.round(r.turboCharge * 100) / 100,
      tb: r.turboTimer > 0 ? 1 : 0,
      pl: r.place,
      rem: Math.max(0, Math.round(dist - r.progress))
    }));
    return {
      t: "snap",
      phase: game.phase,
      mode: game.mode,
      teamCount: game.teamCount,
      totalPlayers: game.players.size,
      countdown: game.countdownText,
      dist,
      totalRacers: game.racers.length,
      winnerId: game.winner ? game.winner.id : null,
      winnerName: game.winner ? game.winner.name : "",
      squads: SQUADS.slice(0, game.teamCount).map((s, i) => ({
        id: s.id,
        name: s.name,
        color: s.color,
        count: counts[i] || 0
      })),
      racers,
      players
    };
  }
  function sendConn(c, msg) {
    if (c && c.open) {
      try {
        c.send(msg);
      } catch (_) {
      }
    }
  }
  var lastSnapAt = 0;
  function broadcastSnap() {
    if (peer && peer.online && typeof peer.broadcast === "function") {
      lastSnapAt = Date.now();
      peer.broadcast(snapshotPayload());
    }
  }
  var lastLegacyStateAt = 0;
  function notifyPlayersState() {
    lastLegacyStateAt = Date.now();
    for (const [pid, c] of conns.entries()) {
      const p = game.players.get(pid);
      if (p && c && c.open) sendConn(c, stateForPlayer(p));
    }
  }
  function notifyLegacyPlayersState() {
    lastLegacyStateAt = Date.now();
    for (const [pid, c] of conns.entries()) {
      if (modernClients.has(pid)) continue;
      const p = game.players.get(pid);
      if (p && c && c.open) sendConn(c, stateForPlayer(p));
    }
  }
  function stateForPlayer(p) {
    const r = game.getRacerForPlayer(p.id);
    const dist = game.targetMeters;
    const leadProg = game.racers.reduce((m, x) => Math.max(m, x.progress), 0);
    const isWinner = !!(game.winner && r && game.winner.id === r.id);
    const isMvp = !!(game.mvp && game.mvp.id === p.id);
    return {
      t: "state",
      phase: game.phase,
      mode: game.mode,
      inRace: !!r,
      countdown: game.countdownText,
      speedKmh: r ? Math.round(r.speed * 6.8) : 0,
      cps: p.cps,
      racerCps: r ? r.cps : 0,
      turboCharge: r ? r.turboCharge : 0,
      inTurbo: r ? r.turboTimer > 0 : false,
      place: r ? r.place : 1,
      totalRacers: game.racers.length,
      gapMeters: r ? Math.max(0, Math.round(leadProg - r.progress)) : 0,
      remainingMeters: r ? Math.max(0, Math.round(dist - r.progress)) : dist,
      myTaps: p.roundTaps,
      racerName: r ? r.name : p.name,
      racerColor: r ? r.color : p.color,
      squadId: p.squadId,
      winnerName: game.winner ? game.winner.name : "",
      isWinner,
      isMvp,
      mvpName: game.mvp ? game.mvp.name : "",
      mvpTaps: game.mvp ? game.mvp.roundTaps : 0
    };
  }
  function handleConn(c) {
    let pid = null;
    const knownPid = "p:" + String(c.peer || "").slice(0, 40);
    const knownPlayer = game.players.get(knownPid);
    if (knownPlayer) {
      pid = knownPid;
      const old = conns.get(pid);
      if (old && old !== c) {
        try {
          old.close();
        } catch (_) {
        }
      }
      conns.set(pid, c);
      knownPlayer.connected = true;
      knownPlayer.lostAt = 0;
      rosterDirty = true;
      sendConn(c, stateForPlayer(knownPlayer));
    } else {
      peekConns.add(c);
      sendConn(c, snapshotPayload());
    }
    c.on("data", (msg) => {
      if (!msg || typeof msg !== "object") return;
      if (msg.t === "peek") {
        sendConn(c, snapshotPayload());
        return;
      }
      if (msg.t === "hello") {
        pid = "p:" + String(msg.cid || c.peer).slice(0, 40);
        peekConns.delete(c);
        const old = conns.get(pid);
        if (old && old !== c) {
          try {
            old.close();
          } catch (_) {
          }
        }
        conns.set(pid, c);
        if (Number(msg.v) >= 10) modernClients.add(pid);
        const squadId = typeof msg.squadId === "number" ? msg.squadId : null;
        const p = game.addPlayer({ id: pid, name: msg.name, squadId, isBot: false });
        if (!p) {
          sendConn(c, { t: "full", max: 8 });
          return;
        }
        if (!msg.rename) sfx.join();
        const r = game.getRacerForPlayer(p.id);
        sendConn(c, {
          ...lobbyPayload(),
          t: "welcome",
          playerId: p.id,
          name: p.name,
          squadId: p.squadId,
          color: r ? r.color : p.color,
          inRace: !!r
        });
        sendConn(c, stateForPlayer(p));
        broadcastSnap();
        return;
      }
      if (!pid) {
        const fallbackPid = "p:" + String(c.peer || "").slice(0, 40);
        if (game.players.has(fallbackPid)) {
          pid = fallbackPid;
          conns.set(pid, c);
        } else {
          return;
        }
      }
      if (msg.t === "rename") {
        const p = game.players.get(pid);
        if (p) {
          game.addPlayer({ id: pid, name: msg.name, squadId: p.squadId, isBot: false });
          sendConn(c, stateForPlayer(p));
          broadcastSnap();
        }
      } else if (msg.t === "squad") {
        game.setPlayerSquad(pid, msg.squadId);
        const p = game.players.get(pid);
        if (p) sendConn(c, stateForPlayer(p));
        broadcastSnap();
      } else if (msg.t === "tap") {
        const p = game.players.get(pid);
        if (p) {
          p.connected = true;
          p.lostAt = 0;
        }
        game.registerPlayerTap(pid, msg.n || 1);
      } else if (msg.t === "bye") {
        conns.delete(pid);
        modernClients.delete(pid);
        game.removePlayer(pid);
      }
    });
    const onDrop = () => {
      peekConns.delete(c);
      if (!pid || conns.get(pid) !== c) return;
      conns.delete(pid);
      const p = game.players.get(pid);
      if (p) {
        p.connected = false;
        p.lostAt = performance.now();
        rosterDirty = true;
      }
    };
    c.on("close", onDrop);
    c.on("error", onDrop);
  }
  var lastStepAt = performance.now();
  function stepGame(now) {
    let elapsed = (now - lastStepAt) / 1e3;
    if (elapsed <= 0) return;
    lastStepAt = now;
    const maxCatchup = game.phase === "countdown" ? 1.2 : 0.5;
    elapsed = Math.min(elapsed, maxCatchup);
    while (elapsed > 5e-4) {
      const dt = Math.min(elapsed, 0.05);
      game.step(dt, now);
      elapsed -= dt;
    }
  }
  setInterval(() => {
    const nowPerf = performance.now();
    if (nowPerf - lastStepAt > 120) {
      stepGame(nowPerf);
    }
    const active = game.phase === "countdown" || game.phase === "racing" || game.phase === "arrest";
    const interval = active ? 220 : 1e3;
    if (Date.now() - lastSnapAt >= interval) {
      broadcastSnap();
    }
    if (active && Date.now() - lastLegacyStateAt >= 900) {
      notifyLegacyPlayersState();
    }
    const now = performance.now();
    for (const [pid, c] of [...conns.entries()]) {
      if (!c || !c.open) {
        conns.delete(pid);
        const p = game.players.get(pid);
        if (p) {
          p.connected = false;
          p.lostAt = p.lostAt || now;
          rosterDirty = true;
        }
      }
    }
    for (const p of [...game.players.values()]) {
      if (!p.isBot && !p.connected && p.lostAt && now - p.lostAt > 6e4 && game.phase === "lobby") {
        game.removePlayer(p.id);
      }
    }
  }, 110);
  function onPhaseChange(phase) {
    if (phase === "countdown" || phase === "lobby") renderer.resetFx();
    document.body.dataset.phase = phase;
    $("#lobbyOverlay").classList.toggle("hidden", phase !== "lobby");
    $("#raceHud").classList.toggle("hidden", phase === "lobby");
    $("#finishOverlay").classList.toggle("hidden", phase !== "finished");
    if (phase !== "countdown") {
      $("#countdownBanner").classList.add("hidden");
    }
  }
  var countHideTimer = 0;
  function showCountdown(text, isGo) {
    const el = $("#countdownBanner");
    el.textContent = text;
    el.className = "countdown-banner" + (isGo ? " go" : "");
    el.classList.remove("hidden");
    clearTimeout(countHideTimer);
    if (isGo) {
      countHideTimer = setTimeout(() => el.classList.add("hidden"), 900);
    }
  }
  function updateRadio(text) {
    const el = $("#radioText");
    if (el) el.textContent = text;
  }
  function syncLobbyControls() {
    document.querySelectorAll("[data-mode]").forEach((b) => {
      b.classList.toggle("active", b.dataset.mode === game.mode);
    });
    document.querySelectorAll("[data-teams]").forEach((b) => {
      b.classList.toggle("active", Number(b.dataset.teams) === game.teamCount);
    });
    document.querySelectorAll("[data-len]").forEach((b) => {
      b.classList.toggle("active", b.dataset.len === game.raceLength);
    });
    $("#teamCountRow").classList.toggle("hidden", game.mode !== "team");
    $("#modeHint").textContent = game.mode === "team" ? "\u0413\u043E\u0441\u0442\u0438 \u0434\u0435\u043B\u044F\u0442\u0441\u044F \u043D\u0430 \u043E\u0442\u0440\u044F\u0434\u044B \u2014 \u043A\u0430\u0436\u0434\u044B\u0439 \u0442\u0430\u043F \u0443\u0441\u043A\u043E\u0440\u044F\u0435\u0442 \u043C\u0430\u0448\u0438\u043D\u0443 \u0441\u0432\u043E\u0435\u0433\u043E \u043E\u0442\u0440\u044F\u0434\u0430 (\u0431\u0430\u043B\u0430\u043D\u0441 \u043F\u0440\u0438 \u043D\u0435\u0440\u0430\u0432\u043D\u044B\u0445 \u0441\u043E\u0441\u0442\u0430\u0432\u0430\u0445)" : "\u041A\u0430\u0436\u0434\u044B\u0439 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0438\u0432\u0448\u0438\u0439\u0441\u044F \u0442\u0435\u043B\u0435\u0444\u043E\u043D \u0443\u043F\u0440\u0430\u0432\u043B\u044F\u0435\u0442 \u0441\u043E\u0431\u0441\u0442\u0432\u0435\u043D\u043D\u043E\u0439 \u043C\u0430\u0448\u0438\u043D\u043E\u0439 \u0424\u0421\u0411 (\u0434\u043E 8 \u043C\u0430\u0448\u0438\u043D)";
  }
  function renderRoster() {
    syncLobbyControls();
    const box = $("#rosterBox");
    const humanCount = [...game.players.values()].filter((p) => !p.isBot && p.connected).length;
    const botCount = [...game.players.values()].filter((p) => p.isBot).length;
    $("#playerCountBadge").textContent = humanCount + botCount === 0 ? "\u041E\u0436\u0438\u0434\u0430\u043D\u0438\u0435 \u0430\u0433\u0435\u043D\u0442\u043E\u0432\u2026" : `\u0410\u0433\u0435\u043D\u0442\u043E\u0432: ${humanCount}${botCount ? ` + ${botCount} \u0418\u0418` : ""}`;
    if (game.mode === "team") {
      let html = '<div class="squad-grid">';
      for (let i = 0; i < game.teamCount; i++) {
        const sq = SQUADS[i];
        const members = [...game.players.values()].filter((p) => p.squadId === i);
        html += `
        <div class="squad-card" style="--accent:${sq.color}">
          <div class="squad-head">
            <span class="squad-dot"></span>
            <span class="squad-name">${sq.name}</span>
            <span class="squad-cnt">${members.length}</span>
          </div>
          <div class="squad-members">
            ${members.length ? members.map(
          (m) => `<span class="chip ${m.isBot ? "bot" : ""} ${!m.connected && !m.isBot ? "lost" : ""}">${escapeHtml(m.name)}${m.isBot ? " \u{1F916}" : ""}</span>`
        ).join("") : '<span class="chip empty">\u0418\u0418-\u044D\u043A\u0438\u043F\u0430\u0436 / ' + sq.keyLabel + "</span>"}
          </div>
        </div>`;
      }
      html += "</div>";
      box.innerHTML = html;
    } else {
      const list = [...game.players.values()];
      if (!list.length) {
        box.innerHTML = '<div class="solo-empty">\u041E\u0442\u0441\u043A\u0430\u043D\u0438\u0440\u0443\u0439 QR-\u043A\u043E\u0434 \u0441 \u0442\u0435\u043B\u0435\u0444\u043E\u043D\u0430 \u0438\u043B\u0438 \u043D\u0430\u0436\u043C\u0438 <b>+ \u0411\u043E\u0442 (B)</b> \u0434\u043B\u044F \u0431\u044B\u0441\u0442\u0440\u043E\u0433\u043E \u0442\u0435\u0441\u0442\u0430. \u041C\u043E\u0436\u043D\u043E \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0434\u043E 8 \u043C\u0430\u0448\u0438\u043D!</div>';
      } else {
        box.innerHTML = '<div class="solo-list">' + list.map(
          (m, i) => `
            <div class="solo-pill" style="--accent:${m.color}">
              <span class="solo-num">#${i + 1}</span>
              <span class="solo-name">${escapeHtml(m.name)}</span>
              ${i >= 8 ? '<span class="solo-tag">\u041E\u0416\u0418\u0414\u0410\u041D\u0418\u0415</span>' : m.isBot ? '<span class="solo-tag">\u0418\u0418</span>' : '<span class="solo-tag live">QR</span>'}
            </div>`
        ).join("") + "</div>";
      }
    }
  }
  function renderHud() {
    const lb = game.getLeaderboard();
    const lead = lb[0];
    $("#hudDist").textContent = lead ? `${lead.remainingMeters} \u043C` : `${game.targetMeters} \u043C`;
    $("#hudTime").textContent = `${game.elapsed.toFixed(1)} \u0441`;
    const strip = $("#hudRacers");
    strip.innerHTML = lb.map(
      (r) => `
      <div class="hud-card ${r.inTurbo ? "turbo" : ""}" style="--accent:${r.color}">
        <div class="hud-top">
          <span class="hud-place">#${r.place}</span>
          <span class="hud-name">${escapeHtml(r.name)}</span>
          <span class="hud-spd">${r.speedKmh} \u043A\u043C/\u0447</span>
        </div>
        <div class="hud-bar">
          <div class="hud-fill" style="width:${r.progressPct.toFixed(1)}%"></div>
        </div>
        <div class="hud-sub">
          <span>${r.cps} \u0442\u0430\u043F/\u0441</span>
          <span>${r.inTurbo ? "\u26A1 \u0422\u0423\u0420\u0411\u041E!" : `\u0417\u0430\u0440\u044F\u0434 ${Math.round(r.turboCharge * 100)}%`}</span>
        </div>
      </div>`
    ).join("");
  }
  function renderFinish() {
    const lb = game.getLeaderboard();
    const w = game.winner;
    $("#winTitle").textContent = w ? `\u041F\u041E\u0411\u0415\u0414\u0418\u0422\u0415\u041B\u042C: ${w.name}` : "\u041F\u0415\u0420\u0415\u0425\u0412\u0410\u0422 \u0417\u0410\u0412\u0415\u0420\u0428\u0401\u041D!";
    $("#winTitle").style.color = w ? w.color : "#38bdf8";
    $("#winMeta").textContent = `\u041F\u0440\u0435\u0441\u0442\u0443\u043F\u043D\u0438\u043A \u0437\u0430\u0434\u0435\u0440\u0436\u0430\u043D \u0437\u0430 ${game.elapsed.toFixed(2)} \u0441\u0435\u043A \u2022 \u0414\u0438\u0441\u0442\u0430\u043D\u0446\u0438\u044F ${game.targetMeters} \u043C`;
    if (game.mvp) {
      $("#mvpBox").classList.remove("hidden");
      $("#mvpName").textContent = game.mvp.name;
      $("#mvpStats").textContent = `${game.mvp.roundTaps} \u043D\u0430\u0436\u0430\u0442\u0438\u0439 \u2022 \u043F\u0438\u043A ${game.mvp.peakCps} \u0442\u0430\u043F/\u0441`;
    } else {
      $("#mvpBox").classList.add("hidden");
    }
    $("#podiumList").innerHTML = lb.map(
      (r, idx) => `
      <div class="podium-row ${idx === 0 ? "first" : ""}" style="--accent:${r.color}">
        <span class="p-rank">${idx === 0 ? "\u{1F947}" : idx === 1 ? "\u{1F948}" : idx === 2 ? "\u{1F949}" : "#" + (idx + 1)}</span>
        <span class="p-name">${escapeHtml(r.name)}</span>
        <span class="p-stat">${r.taps} \u0442\u0430\u043F</span>
        <span class="p-stat">\u043C\u0430\u043A\u0441 ${r.maxSpeedKmh} \u043A\u043C/\u0447</span>
      </div>`
    ).join("");
  }
  function escapeHtml(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  document.querySelectorAll("[data-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      sfx.unlock();
      game.setMode(btn.dataset.mode);
    });
  });
  document.querySelectorAll("[data-teams]").forEach((btn) => {
    btn.addEventListener("click", () => {
      sfx.unlock();
      game.setTeamCount(Number(btn.dataset.teams));
    });
  });
  document.querySelectorAll("[data-len]").forEach((btn) => {
    btn.addEventListener("click", () => {
      sfx.unlock();
      game.setRaceLength(btn.dataset.len);
    });
  });
  $("#btnAddBot").addEventListener("click", () => {
    sfx.unlock();
    game.addBot();
  });
  $("#btnClearBots").addEventListener("click", () => {
    game.clearBots();
  });
  $("#btnStart").addEventListener("click", () => {
    sfx.unlock();
    game.startRace();
  });
  $("#btnRematch").addEventListener("click", () => {
    sfx.unlock();
    game.startRace();
  });
  $("#btnBackLobby").addEventListener("click", () => {
    game.toLobby();
  });
  $("#btnHudLobby").addEventListener("click", () => {
    game.toLobby();
  });
  function toggleMute() {
    sfx.setMuted(!sfx.muted);
    $("#muteIcon").textContent = sfx.muted ? "\u{1F507}" : "\u{1F50A}";
    $("#muteLabel").textContent = sfx.muted ? " \u0417\u0432\u0443\u043A \u0432\u044B\u043A\u043B (M)" : " \u0417\u0432\u0443\u043A \u0432\u043A\u043B (M)";
  }
  $("#btnMute").addEventListener("click", toggleMute);
  var qrBigOpen = false;
  function setQrBig(on) {
    qrBigOpen = !!on;
    const el = $("#qrBig");
    el.classList.toggle("hidden", !qrBigOpen);
    if (qrBigOpen) {
      drawQR($("#qrBigCanvas"), playUrl());
      $("#qrBigRoom").textContent = room;
      $("#qrBigUrl").textContent = playUrl().replace(/^https?:\/\//, "");
    }
  }
  function toggleQrBig() {
    setQrBig(!qrBigOpen);
  }
  $("#qrFrame").addEventListener("click", () => setQrBig(true));
  $("#btnQrZoom").addEventListener("click", () => setQrBig(true));
  $("#btnQrTop").addEventListener("click", () => setQrBig(true));
  $("#btnQrClose").addEventListener("click", (e) => {
    e.stopPropagation();
    setQrBig(false);
  });
  $("#qrBig").addEventListener("click", () => setQrBig(false));
  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {
      });
    } else {
      document.exitFullscreen().catch(() => {
      });
    }
  }
  $("#btnFull").addEventListener("click", toggleFullscreen);
  window.addEventListener("keydown", (e) => {
    if (e.repeat) return;
    if (e.target && ["INPUT", "TEXTAREA"].includes(e.target.tagName)) return;
    if (e.code === "KeyQ") {
      e.preventDefault();
      toggleQrBig();
      return;
    }
    if (qrBigOpen && e.code === "Escape") {
      e.preventDefault();
      setQrBig(false);
      return;
    }
    if (qrBigOpen && e.code === "Space") {
      e.preventDefault();
      setQrBig(false);
      return;
    }
    if (e.code === "KeyF") {
      toggleFullscreen();
      return;
    }
    if (e.code === "KeyM") {
      toggleMute();
      return;
    }
    if (e.code === "KeyB" && game.phase === "lobby") {
      sfx.unlock();
      game.addBot();
      return;
    }
    if (e.code === "Escape" && game.phase !== "lobby") {
      game.toLobby();
      return;
    }
    if (e.code === "KeyL" && game.phase === "finished") {
      game.toLobby();
      return;
    }
    if (e.code === "Space" && (game.phase === "lobby" || game.phase === "finished")) {
      e.preventDefault();
      sfx.unlock();
      game.startRace();
      return;
    }
    if (game.phase === "racing") {
      if (["Space", "Enter", "KeyA", "KeyL"].includes(e.code)) {
        e.preventDefault();
        sfx.unlock();
        game.registerKeyTap(e.code);
      }
    }
  });
  var lastT = performance.now();
  var lastHudT = 0;
  function frame(now) {
    const renderDt = Math.min(Math.max((now - lastT) / 1e3, 0), 0.05);
    lastT = now;
    stepGame(now);
    renderer.render(game, renderDt);
    if (rosterDirty) {
      rosterDirty = false;
      renderRoster();
    }
    if (game.phase === "racing" || game.phase === "countdown" || game.phase === "arrest") {
      if (now - lastHudT > 90) {
        lastHudT = now;
        renderHud();
      }
    }
    requestAnimationFrame(frame);
  }
  onPhaseChange("lobby");
  renderRoster();
  startPeer();
  requestAnimationFrame(frame);
})();
