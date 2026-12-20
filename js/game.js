// Симуляция погони: режимы «Команды» (2-4 отряда) и «Каждый за себя» (до 8 машин)
import {
  SQUADS, SOLO_COLORS, MAX_SOLO_RACERS, RACE_LENGTHS,
  BOT_NAMES, RADIO_LINES, clamp, pick,
} from './shared.js';

export class ChaseGame {
  constructor(onEvent) {
    this.onEvent = onEvent || (() => {});
    this.mode = 'team';          // 'team' | 'solo'
    this.teamCount = 4;          // 2 | 3 | 4
    this.raceLength = 'standard'; // 'short' | 'standard' | 'long'
    this.phase = 'lobby';        // 'lobby' | 'countdown' | 'racing' | 'arrest' | 'finished'

    this.players = new Map();    // playerId -> Player
    this.racers = [];            // Racer[] (машины на трассе)
    this.botSeq = 0;

    this.countdownTimer = 0;
    this.countdownStep = 0;
    this.countdownText = '';
    this.elapsed = 0;
    this.arrestTimer = 0;
    this.roadScroll = 0;

    this.winner = null;
    this.mvp = null;
    this.leaderId = null;
    this.closeCalled = false;

    this.radioText = 'ЦЕНТР: Подключайтесь по QR-коду и готовьтесь к перехвату!';
    this.radioAt = 0;

    this.rebuildRacers();
  }

  get targetMeters() {
    return (RACE_LENGTHS[this.raceLength] || RACE_LENGTHS.standard).meters;
  }

  setMode(mode) {
    if (this.phase !== 'lobby' && this.phase !== 'finished') return;
    this.mode = mode === 'solo' ? 'solo' : 'team';
    this.phase = 'lobby';
    this.rebuildRacers();
    this.emit('config');
  }

  setTeamCount(n) {
    if (this.phase !== 'lobby' && this.phase !== 'finished') return;
    this.teamCount = clamp(Number(n) || 4, 2, 4);
    // Перераспределяем игроков, оказавшихся за пределами teamCount
    for (const p of this.players.values()) {
      if (p.squadId >= this.teamCount) {
        p.squadId = this.pickSmallestSquad();
      }
    }
    this.rebuildRacers();
    this.emit('config');
  }

  setRaceLength(len) {
    if (!RACE_LENGTHS[len]) return;
    this.raceLength = len;
    this.emit('config');
  }

  emit(type, payload = {}) {
    this.onEvent(type, payload);
  }

  setRadio(text) {
    this.radioText = text;
    this.radioAt = performance.now();
    this.emit('radio', { text });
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
    const cleanName = String(name || 'Агент').trim().slice(0, 18) || 'Агент';
    let p = this.players.get(id);
    if (p) {
      p.name = cleanName;
      p.connected = true;
      p.lostAt = 0;
      if (squadId !== null && squadId >= 0 && squadId < this.teamCount) {
        p.squadId = squadId;
      }
      if (this.mode === 'solo') {
        const r = this.racers.find((x) => x.playerId === p.id);
        if (r) r.name = cleanName;
      }
      if (this.phase === 'lobby') this.rebuildRacers();
      this.emit('roster');
      return p;
    }

    if (this.mode === 'solo' && this.players.size >= MAX_SOLO_RACERS) {
      return null;
    }

    const assignedSquad =
      squadId !== null && squadId >= 0 && squadId < this.teamCount
        ? squadId
        : this.pickSmallestSquad();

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
      peakCps: 0,
    };
    this.players.set(id, p);
    if (this.phase === 'lobby') {
      this.rebuildRacers();
    } else if (this.mode === 'team' && !isBot) {
      const r = this.racers.find((x) => x.squadId === p.squadId);
      if (r) {
        r.isAiDriven = false;
        r.memberCount = [...this.players.values()].filter(
          (m) => m.squadId === r.squadId && (m.connected || m.isBot)
        ).length;
      }
    }
    this.emit('roster');
    return p;
  }

  setPlayerSquad(id, squadId) {
    const p = this.players.get(id);
    if (!p) return false;
    const s = Number(squadId);
    if (Number.isNaN(s) || s < 0 || s >= this.teamCount) return false;
    p.squadId = s;
    if (this.phase === 'lobby') this.rebuildRacers();
    this.emit('roster');
    return true;
  }

  removePlayer(id) {
    if (!this.players.has(id)) return;
    this.players.delete(id);
    if (this.phase === 'lobby') this.rebuildRacers();
    this.emit('roster');
  }

  addBot() {
    if (this.mode === 'solo' && this.players.size >= MAX_SOLO_RACERS) return null;
    const used = new Set([...this.players.values()].map((p) => p.name));
    const name = BOT_NAMES.find((n) => !used.has(n)) || `Бот #${++this.botSeq}`;
    const id = `bot:${++this.botSeq}`;
    const squadId = this.pickSmallestSquad();
    return this.addPlayer({ id, name, squadId, isBot: true });
  }

  clearBots() {
    for (const [id, p] of [...this.players.entries()]) {
      if (p.isBot) this.players.delete(id);
    }
    if (this.phase === 'lobby') this.rebuildRacers();
    this.emit('roster');
  }

  createRacer({ id, name, color, glow, keyCode, keyLabel, squadId, playerId, isAiDriven }) {
    return {
      id,
      name,
      color,
      glow: glow || color,
      keyCode: keyCode || null,
      keyLabel: keyLabel || '',
      squadId: squadId ?? null,
      playerId: playerId ?? null,
      isAiDriven: !!isAiDriven,
      memberCount: 0,
      progress: 0,        // 0 .. targetMeters
      speed: 0,           // м/с
      maxSpeed: 0,
      taps: 0,
      tapTimes: [],
      cps: 0,
      peakCps: 0,
      turboCharge: 0,     // 0 .. 1
      turboTimer: 0,      // сек
      wheelAngle: Math.random() * Math.PI * 2,
      bouncePhase: Math.random() * Math.PI * 2,
      pitch: 0,
      tapFlash: 0,
      botNextTap: 0.12 + Math.random() * 0.25,
      botBurstTimer: 0,
      botSkill: 0.84 + Math.random() * 0.34,
      finishTime: null,
      place: 1,
    };
  }

  rebuildRacers() {
    const list = [];
    if (this.mode === 'team') {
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
          isAiDriven: !hasHuman && (hasBot || i > 0),
        });
        r.memberCount = members.length;
        list.push(r);
      }
    } else {
      const players = [...this.players.values()].slice(0, MAX_SOLO_RACERS);
      if (players.length === 0) {
        // Превью-машины в пустом лобби
        for (let i = 0; i < 3; i++) {
          const sq = SQUADS[i];
          list.push(
            this.createRacer({
              id: `preview:${i}`,
              name: i === 0 ? 'СВОБОДНО (ПРОБЕЛ)' : BOT_NAMES[i],
              color: SOLO_COLORS[i],
              glow: SOLO_COLORS[i],
              keyCode: sq.keyCode,
              keyLabel: sq.keyLabel,
              isAiDriven: i > 0,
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
              keyLabel: sq ? sq.keyLabel : '',
              playerId: p.id,
              isAiDriven: p.isBot,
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
    if (this.mode === 'team') {
      return this.racers.find((r) => r.squadId === p.squadId) || null;
    }
    return this.racers.find((r) => r.playerId === p.id) || null;
  }

  startRace() {
    if (this.phase !== 'lobby' && this.phase !== 'finished') return;
    // В одиночном режиме, если игроков < 2, добавим пару ботов для зрелищности
    if (this.mode === 'solo' && this.players.size < 2) {
      while (this.players.size < 3) this.addBot();
    }

    for (const p of this.players.values()) {
      p.roundTaps = 0;
      p.tapTimes = [];
      p.cps = 0;
      p.peakCps = 0;
    }

    this.rebuildRacers();

    // В командном режиме: отряды без живых игроков управляются ИИ-экипажем
    if (this.mode === 'team') {
      const anyHuman = [...this.players.values()].some((p) => !p.isBot && p.connected);
      for (const r of this.racers) {
        const members = [...this.players.values()].filter(
          (p) => p.squadId === r.squadId && (p.connected || p.isBot)
        );
        const humans = members.filter((p) => !p.isBot);
        // Если есть живые игроки вообще, то пустые команды ведёт ИИ;
        // если живых телефонов нет (тест с клавиатуры), 0-й отряд ждёт клавиатуру, остальные — ИИ
        r.isAiDriven = anyHuman ? humans.length === 0 : r.squadId !== 0;
        r.memberCount = members.length;
      }
    }

    this.phase = 'countdown';
    this.countdownTimer = 3.2;
    this.countdownStep = 4;
    this.countdownText = '3';
    this.elapsed = 0;
    this.arrestTimer = 0;
    this.winner = null;
    this.mvp = null;
    this.leaderId = null;
    this.closeCalled = false;

    this.setRadio(pick(RADIO_LINES.start));
    this.emit('phase', { phase: 'countdown' });
  }

  toLobby() {
    this.phase = 'lobby';
    this.winner = null;
    this.mvp = null;
    this.rebuildRacers();
    this.setRadio('ЦЕНТР: Лобби открыто — сканируйте QR-код для подключения!');
    this.emit('phase', { phase: 'lobby' });
  }

  registerPlayerTap(playerId, count = 1) {
    if (this.phase !== 'racing') return false;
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
    while (p.tapTimes.length && now - p.tapTimes[0] > 1000) p.tapTimes.shift();
    p.cps = p.tapTimes.length;
    if (p.cps > p.peakCps) p.peakCps = p.cps;

    // Нормализация ускорения для командного режима
    let weight = 1;
    if (this.mode === 'team') {
      const activeTeam = Math.max(
        1,
        [...this.players.values()].filter(
          (m) => m.squadId === r.squadId && (m.connected || m.isBot)
        ).length
      );
      // 1 / activeTeam^0.78 — справедливо при неравных составах, но даёт лёгкий командный драйв
      weight = 1 / Math.pow(activeTeam, 0.78);
    }

    this._applyTapToRacer(r, taps, weight, now);
    return true;
  }

  registerKeyTap(code) {
    if (this.phase !== 'racing') return false;
    const r = this.racers.find((x) => x.keyCode === code);
    if (!r) return false;
    r.isAiDriven = false; // если хост жмёт клавишу — перехватывает управление
    this._applyTapToRacer(r, 1, 1, performance.now());
    return true;
  }

  _applyTapToRacer(r, taps, weight, now) {
    r.taps += taps;
    for (let i = 0; i < taps; i++) r.tapTimes.push(now);
    while (r.tapTimes.length && now - r.tapTimes[0] > 1000) r.tapTimes.shift();
    r.cps = r.tapTimes.length;
    if (r.cps > r.peakCps) r.peakCps = r.cps;

    const inTurbo = r.turboTimer > 0;
    const impulse = (inTurbo ? 3.55 : 2.65) * weight * taps;
    r.speed = clamp(r.speed + impulse, 0, inTurbo ? 40 : 30.5);
    r.tapFlash = 1;
    r.pitch = clamp(r.pitch - 0.032 * weight, -0.09, 0.04);

    // Заряд ТУРБО при быстром темпе нажатий
    const chargeGain = (0.048 * weight * taps) + (r.cps >= 6 ? 0.025 * weight : 0);
    if (!inTurbo) {
      r.turboCharge = clamp(r.turboCharge + chargeGain, 0, 1);
      if (r.turboCharge >= 1) {
        r.turboCharge = 0;
        r.turboTimer = 2.6;
        r.speed = Math.max(r.speed, 34);
        this.setRadio(pick(RADIO_LINES.turbo).replace('{name}', r.name));
        this.emit('turbo', { racer: r });
      }
    }

    this.emit('tap', { racer: r, turbo: inTurbo });
  }

  step(dt, now = performance.now()) {
    const safeDt = clamp(dt || 0, 0, 0.05);

    if (this.phase === 'lobby') {
      this.roadScroll += 85 * safeDt;
      for (const r of this.racers) {
        r.wheelAngle += 5.5 * safeDt;
        r.bouncePhase += 6 * safeDt;
      }
      return;
    }

    if (this.phase === 'countdown') {
      this.roadScroll += 130 * safeDt;
      this.countdownTimer -= safeDt;
      const sec = Math.ceil(this.countdownTimer);
      if (sec < this.countdownStep && sec >= 1) {
        this.countdownStep = sec;
        this.countdownText = String(sec);
        this.emit('count', { n: sec, go: false });
      }
      if (this.countdownTimer <= 0) {
        this.phase = 'racing';
        this.countdownText = 'ПОЕХАЛИ!';
        this.emit('count', { n: 0, go: true });
        this.emit('phase', { phase: 'racing' });
      }
      for (const r of this.racers) {
        r.wheelAngle += 9 * safeDt;
        r.bouncePhase += 10 * safeDt;
      }
      return;
    }

    if (this.phase === 'racing') {
      this.elapsed += safeDt;
      const dist = this.targetMeters;
      let maxSpeed = 8;

      // ИИ-боты (и для пустых отрядов, и для игроков-ботов)
      for (const r of this.racers) {
        if (r.isAiDriven) {
          r.botNextTap -= safeDt;
          if (r.botBurstTimer > 0) r.botBurstTimer -= safeDt;
          else if (Math.random() < 0.008) r.botBurstTimer = 0.8 + Math.random() * 1.1;

          if (r.botNextTap <= 0) {
            const burst = r.botBurstTimer > 0 ? 1.38 : 1.0;
            const rate = (5.0 + Math.random() * 2.2) * r.botSkill * burst;
            r.botNextTap = 1 / rate;
            this._applyTapToRacer(r, 1, 1, now);
          }
        } else if (this.mode === 'team') {
          // Смешанный отряд: боты внутри команды тоже тапают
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

        // Обновление CPS
        while (r.tapTimes.length && now - r.tapTimes[0] > 1000) r.tapTimes.shift();
        r.cps = r.tapTimes.length;

        // ТУРБО и сопротивление воздуха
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

      // Обновляем CPS у игроков
      for (const p of this.players.values()) {
        while (p.tapTimes.length && now - p.tapTimes[0] > 1000) p.tapTimes.shift();
        p.cps = p.tapTimes.length;
      }

      this.roadScroll += (180 + maxSpeed * 18) * safeDt;

      // Сортируем места
      const sorted = [...this.racers].sort((a, b) => b.progress - a.progress);
      sorted.forEach((r, i) => { r.place = i + 1; });

      const leader = sorted[0];
      if (leader) {
        const rem = Math.max(0, dist - leader.progress);
        if (this.leaderId && this.leaderId !== leader.id && this.elapsed > 2.5) {
          this.setRadio(pick(RADIO_LINES.lead).replace('{name}', leader.name));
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
          this.phase = 'arrest';
          this.arrestTimer = 1.65;
          this.setRadio(pick(RADIO_LINES.arrest).replace('{name}', leader.name));
          this.emit('arrest', { winner: leader, mvp: this.mvp });
          this.emit('phase', { phase: 'arrest' });
        }
      }
      return;
    }

    if (this.phase === 'arrest') {
      this.arrestTimer -= safeDt;
      this.roadScroll += 55 * safeDt;
      for (const r of this.racers) {
        r.speed = Math.max(0, r.speed - 22 * safeDt);
        r.wheelAngle += r.speed * 0.4 * safeDt;
        r.pitch += (0 - r.pitch) * Math.min(1, safeDt * 8);
      }
      if (this.arrestTimer <= 0) {
        this.phase = 'finished';
        this.emit('finish', { winner: this.winner, mvp: this.mvp });
        this.emit('phase', { phase: 'finished' });
      }
      return;
    }

    if (this.phase === 'finished') {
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
      progressPct: clamp((r.progress / dist) * 100, 0, 100),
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
      memberCount: r.memberCount,
    }));
  }
}
