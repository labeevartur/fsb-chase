// Проектор: PeerJS WebRTC хост, QR-код, лобби, HUD и игровой цикл
import { ChaseGame } from './game.js';
import { ChaseRenderer } from './render.js';
import { Sfx } from './audio.js';
import {
  SQUADS, RACE_LENGTHS,
  makeRoomCode, cleanRoom,
} from './shared.js';
import { createHostRelay } from './relay.js';

const $ = (s) => document.querySelector(s);
const qs = new URLSearchParams(location.search);

const sfx = new Sfx();
const renderer = new ChaseRenderer($('#stage'));
const conns = new Map(); // playerId -> DataConnection
const peekConns = new Set(); // DataConnections on join screen before hello
const modernClients = new Set(); // playerIds с пультом v10+ (понимают snap)

let peer = null;
let savedRoom = ''; try { savedRoom = sessionStorage.getItem('fsbc-room') || ''; } catch (_) {}
let room = cleanRoom(qs.get('room')) || savedRoom || makeRoomCode(4);
let hudDirty = true;
let rosterDirty = true;

const game = new ChaseGame((type, e) => {
  switch (type) {
    case 'config':
      rosterDirty = false;
      hudDirty = true;
      showRoom();
      renderRoster();
      broadcastSnap();
      break;
    case 'roster':
      rosterDirty = false;
      hudDirty = true;
      renderRoster();
      broadcastSnap();
      break;
    case 'phase':
      onPhaseChange(e.phase);
      broadcastSnap();
      notifyPlayersState();
      break;
    case 'count':
      showCountdown(e.go ? 'ПОЕХАЛИ!' : String(e.n), e.go);
      sfx.count(e.go);
      broadcastSnap();
      notifyPlayersState();
      break;
    case 'tap':
      renderer.onTap(e.racer, e.turbo);
      sfx.tap(e.turbo);
      break;
    case 'turbo':
      renderer.onTurbo(e.racer);
      sfx.turbo();
      break;
    case 'radio':
      updateRadio(e.text);
      break;
    case 'arrest':
      renderer.onArrest();
      sfx.arrest();
      break;
    case 'finish':
      renderFinish();
      broadcastSnap();
      notifyPlayersState();
      break;
  }
});

// URL-параметры для быстрого запуска / тестирования
if (qs.get('mode') === 'solo') game.setMode('solo');
if (qs.get('mode') === 'team') game.setMode('team');
if (qs.has('demo')) {
  for (let i = 0; i < 4; i++) game.addBot();
}
const botsParam = parseInt(qs.get('bots') || '0', 10);
if (botsParam > 0) {
  for (let i = 0; i < Math.min(8, botsParam); i++) game.addBot();
}

window.__game = game;
window.__renderer = renderer;

// ---------- QR-код и PeerJS ----------
// QR-код всегда ведёт на опубликованную страницу пульта в интернете,
// даже если проектор открыт с ноутбука как файл или через localhost.
const PUBLIC_PLAY_URL = 'https://labeevartur.github.io/fsb-chase/play.html';

function playUrl() {
  return PUBLIC_PLAY_URL + '?v=11&room=' + room + '&mode=' + game.mode;
}

function drawQR(canvas, text) {
  if (!canvas || typeof qrcode === 'undefined') return;
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  const margin = 2;
  const size = Math.min(canvas.width, canvas.height);
  const cell = size / (n + margin * 2);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#070c18';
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
  const el = $('#netStatus');
  if (!el) return;
  el.className = 'net-pill ' + state;
  el.querySelector('.net-text').textContent = text;
}

function showRoom() {
  try { sessionStorage.setItem('fsbc-room', room); } catch (_) {}
  const url = playUrl();
  drawQR($('#qrCanvas'), url);
  drawQR($('#qrBigCanvas'), url);
  $('#roomCode').textContent = room;
  $('#qrBigRoom').textContent = room;
  $('#roomUrl').textContent = url.replace(/^https?:\/\//, '');
  $('#qrBigUrl').textContent = url.replace(/^https?:\/\//, '');
  try {
    const u = new URL(location.href);
    u.searchParams.set('room', room);
    history.replaceState(null, '', u);
  } catch (_) {}
}

let peerRetryTimer = 0;
let hostConnectTimer = 0;

function startPeer() {
  clearTimeout(peerRetryTimer);
  clearTimeout(hostConnectTimer);
  showRoom();
  setNet('wait', 'Подключение к серверу…');
  try { if (peer) peer.destroy(); } catch (_) {}
  conns.clear();
  peekConns.clear();
  modernClients.clear();

  const p = (peer = createHostRelay(room));
  hostConnectTimer = setTimeout(() => {
    if (peer === p && !p.online) {
      setNet('bad', 'Нет связи с сервером — переподключаемся…');
    }
  }, 10000);
  p.on('online', () => {
    if (peer !== p) return;
    clearTimeout(hostConnectTimer);
    setNet('ok', 'Онлайн • сервер подключён');
    broadcastSnap();
  });
  p.on('resubscribe', () => {
    if (peer !== p) return;
    broadcastSnap();
  });
  p.on('offline', () => {
    if (peer !== p) return;
    setNet('bad', 'Нет связи с сервером — переподключаемся…');
  });
  p.on('connection', (c) => {
    if (peer !== p) return;
    handleConn(c);
  });
}

function ensureHostOnline() {
  if (!peer || peer.destroyed) startPeer();
  else if (typeof peer.poke === 'function') peer.poke();
}
window.addEventListener('online', ensureHostOnline);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') ensureHostOnline();
});

function lobbyPayload() {
  const counts = game.getSquadCounts();
  return {
    t: 'lobby',
    mode: game.mode,
    teamCount: game.teamCount,
    phase: game.phase,
    totalPlayers: game.players.size,
    squads: SQUADS.slice(0, game.teamCount).map((s, i) => ({
      id: s.id,
      name: s.name,
      color: s.color,
      count: counts[i] || 0,
    })),
  };
}

function snapshotPayload() {
  const dist = game.targetMeters;
  const counts = game.getSquadCounts();
  const players = {};
  for (const [pid, p] of game.players.entries()) {
    if (p.isBot) continue;
    const cidKey = pid.startsWith('p:') ? pid.slice(2) : pid;
    const r = game.getRacerForPlayer(pid);
    players[cidKey] = {
      sq: p.squadId,
      t: p.roundTaps,
      cps: p.cps,
      rid: r ? r.id : null,
      mvp: !!(game.mvp && game.mvp.id === pid),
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
    rem: Math.max(0, Math.round(dist - r.progress)),
  }));
  return {
    t: 'snap',
    phase: game.phase,
    mode: game.mode,
    teamCount: game.teamCount,
    totalPlayers: game.players.size,
    countdown: game.countdownText,
    dist,
    totalRacers: game.racers.length,
    winnerId: game.winner ? game.winner.id : null,
    winnerName: game.winner ? game.winner.name : '',
    squads: SQUADS.slice(0, game.teamCount).map((s, i) => ({
      id: s.id,
      name: s.name,
      color: s.color,
      count: counts[i] || 0,
    })),
    racers,
    players,
  };
}

function sendConn(c, msg) {
  if (c && c.open) {
    try { c.send(msg); } catch (_) {}
  }
}

let lastSnapAt = 0;
function broadcastSnap() {
  if (peer && peer.online && typeof peer.broadcast === 'function') {
    lastSnapAt = Date.now();
    peer.broadcast(snapshotPayload());
  }
}

// Отправка персонального state при смене фазы (и периодически для старого кэша пульта без snap)
let lastLegacyStateAt = 0;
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
    t: 'state',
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
    winnerName: game.winner ? game.winner.name : '',
    isWinner,
    isMvp,
    mvpName: game.mvp ? game.mvp.name : '',
    mvpTaps: game.mvp ? game.mvp.roundTaps : 0,
  };
}

function handleConn(c) {
  let pid = null;
  // Автовосстановление привязки, если телефон вернулся после кратковременного обрыва
  const knownPid = 'p:' + String(c.peer || '').slice(0, 40);
  const knownPlayer = game.players.get(knownPid);
  if (knownPlayer) {
    pid = knownPid;
    const old = conns.get(pid);
    if (old && old !== c) { try { old.close(); } catch (_) {} }
    conns.set(pid, c);
    knownPlayer.connected = true;
    knownPlayer.lostAt = 0;
    rosterDirty = true;
    sendConn(c, stateForPlayer(knownPlayer));
  } else {
    peekConns.add(c);
    sendConn(c, snapshotPayload());
  }

  c.on('data', (msg) => {
    if (!msg || typeof msg !== 'object') return;
    if (msg.t === 'peek') {
      sendConn(c, snapshotPayload());
      return;
    }
    if (msg.t === 'hello') {
      pid = 'p:' + String(msg.cid || c.peer).slice(0, 40);
      peekConns.delete(c);
      const old = conns.get(pid);
      if (old && old !== c) { try { old.close(); } catch (_) {} }
      conns.set(pid, c);
      if (Number(msg.v) >= 10) modernClients.add(pid);

      const squadId = typeof msg.squadId === 'number' ? msg.squadId : null;
      const p = game.addPlayer({ id: pid, name: msg.name, squadId, isBot: false });
      if (!p) {
        sendConn(c, { t: 'full', max: 8 });
        return;
      }
      if (!msg.rename) sfx.join();
      const r = game.getRacerForPlayer(p.id);
      sendConn(c, {
        ...lobbyPayload(),
        t: 'welcome',
        playerId: p.id,
        name: p.name,
        squadId: p.squadId,
        color: r ? r.color : p.color,
        inRace: !!r,
      });
      sendConn(c, stateForPlayer(p));
      broadcastSnap();
      return;
    }

    if (!pid) {
      const fallbackPid = 'p:' + String(c.peer || '').slice(0, 40);
      if (game.players.has(fallbackPid)) {
        pid = fallbackPid;
        conns.set(pid, c);
      } else {
        return;
      }
    }

    if (msg.t === 'rename') {
      const p = game.players.get(pid);
      if (p) {
        game.addPlayer({ id: pid, name: msg.name, squadId: p.squadId, isBot: false });
        sendConn(c, stateForPlayer(p));
        broadcastSnap();
      }
    } else if (msg.t === 'squad') {
      game.setPlayerSquad(pid, msg.squadId);
      const p = game.players.get(pid);
      if (p) sendConn(c, stateForPlayer(p));
      broadcastSnap();
    } else if (msg.t === 'tap') {
      const p = game.players.get(pid);
      if (p) {
        p.connected = true;
        p.lostAt = 0;
      }
      game.registerPlayerTap(pid, msg.n || 1);
    } else if (msg.t === 'bye') {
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
  c.on('close', onDrop);
  c.on('error', onDrop);
}

// Один компактный снимок состояния в общий канал: ~4.5 сообщ/с в гонке, 1 сообщ/с в лобби.
// Это исключает перегрузку публичных брокеров при любом числе телефонов.
let lastStepAt = performance.now();
function stepGame(now) {
  let elapsed = (now - lastStepAt) / 1000;
  if (elapsed <= 0) return;
  lastStepAt = now;
  const maxCatchup = game.phase === 'countdown' ? 1.2 : 0.5;
  elapsed = Math.min(elapsed, maxCatchup);
  while (elapsed > 0.0005) {
    const dt = Math.min(elapsed, 0.05);
    game.step(dt, now);
    elapsed -= dt;
  }
}

setInterval(() => {
  const nowPerf = performance.now();
  // Резервный шаг симуляции: даже если вкладка проектора в фоне и requestAnimationFrame
  // приостановлен браузером, обратный отсчёт 3–2–1 и гонка продолжают идти без зависания.
  if (nowPerf - lastStepAt > 120) {
    stepGame(nowPerf);
  }
  const active = game.phase === 'countdown' || game.phase === 'racing' || game.phase === 'arrest';
  const interval = active ? 220 : 1000;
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
    if (!p.isBot && !p.connected && p.lostAt && now - p.lostAt > 60000 && game.phase === 'lobby') {
      game.removePlayer(p.id);
    }
  }
}, 110);

// ---------- Интерфейс проектора ----------
function onPhaseChange(phase) {
  if (phase === 'countdown' || phase === 'lobby') renderer.resetFx();
  document.body.dataset.phase = phase;
  $('#lobbyOverlay').classList.toggle('hidden', phase !== 'lobby');
  $('#raceHud').classList.toggle('hidden', phase === 'lobby');
  $('#finishOverlay').classList.toggle('hidden', phase !== 'finished');
  if (phase !== 'countdown') {
    $('#countdownBanner').classList.add('hidden');
  }
}

let countHideTimer = 0;
function showCountdown(text, isGo) {
  const el = $('#countdownBanner');
  el.textContent = text;
  el.className = 'countdown-banner' + (isGo ? ' go' : '');
  el.classList.remove('hidden');
  clearTimeout(countHideTimer);
  if (isGo) {
    countHideTimer = setTimeout(() => el.classList.add('hidden'), 900);
  }
}

function updateRadio(text) {
  const el = $('#radioText');
  if (el) el.textContent = text;
}

function syncLobbyControls() {
  document.querySelectorAll('[data-mode]').forEach((b) => {
    b.classList.toggle('active', b.dataset.mode === game.mode);
  });
  document.querySelectorAll('[data-teams]').forEach((b) => {
    b.classList.toggle('active', Number(b.dataset.teams) === game.teamCount);
  });
  document.querySelectorAll('[data-len]').forEach((b) => {
    b.classList.toggle('active', b.dataset.len === game.raceLength);
  });
  $('#teamCountRow').classList.toggle('hidden', game.mode !== 'team');
  $('#modeHint').textContent =
    game.mode === 'team'
      ? 'Гости делятся на отряды — каждый тап ускоряет машину своего отряда (баланс при неравных составах)'
      : 'Каждый подключившийся телефон управляет собственной машиной ФСБ (до 8 машин)';
}

function renderRoster() {
  syncLobbyControls();
  const box = $('#rosterBox');
  const humanCount = [...game.players.values()].filter((p) => !p.isBot && p.connected).length;
  const botCount = [...game.players.values()].filter((p) => p.isBot).length;
  $('#playerCountBadge').textContent =
    humanCount + botCount === 0
      ? 'Ожидание агентов…'
      : `Агентов: ${humanCount}${botCount ? ` + ${botCount} ИИ` : ''}`;

  if (game.mode === 'team') {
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
            ${
              members.length
                ? members
                    .map(
                      (m) =>
                        `<span class="chip ${m.isBot ? 'bot' : ''} ${!m.connected && !m.isBot ? 'lost' : ''}">${escapeHtml(m.name)}${m.isBot ? ' 🤖' : ''}</span>`
                    )
                    .join('')
                : '<span class="chip empty">ИИ-экипаж / ' + sq.keyLabel + '</span>'
            }
          </div>
        </div>`;
    }
    html += '</div>';
    box.innerHTML = html;
  } else {
    const list = [...game.players.values()];
    if (!list.length) {
      box.innerHTML =
        '<div class="solo-empty">Отсканируй QR-код с телефона или нажми <b>+ Бот (B)</b> для быстрого теста. Можно подключить до 8 машин!</div>';
    } else {
      box.innerHTML =
        '<div class="solo-list">' +
        list
          .map(
            (m, i) => `
            <div class="solo-pill" style="--accent:${m.color}">
              <span class="solo-num">#${i + 1}</span>
              <span class="solo-name">${escapeHtml(m.name)}</span>
              ${i >= 8 ? '<span class="solo-tag">ОЖИДАНИЕ</span>' : m.isBot ? '<span class="solo-tag">ИИ</span>' : '<span class="solo-tag live">QR</span>'}
            </div>`
          )
          .join('') +
        '</div>';
    }
  }
}

function renderHud() {
  const lb = game.getLeaderboard();
  const lead = lb[0];
  $('#hudDist').textContent = lead ? `${lead.remainingMeters} м` : `${game.targetMeters} м`;
  $('#hudTime').textContent = `${game.elapsed.toFixed(1)} с`;

  const strip = $('#hudRacers');
  strip.innerHTML = lb
    .map(
      (r) => `
      <div class="hud-card ${r.inTurbo ? 'turbo' : ''}" style="--accent:${r.color}">
        <div class="hud-top">
          <span class="hud-place">#${r.place}</span>
          <span class="hud-name">${escapeHtml(r.name)}</span>
          <span class="hud-spd">${r.speedKmh} км/ч</span>
        </div>
        <div class="hud-bar">
          <div class="hud-fill" style="width:${r.progressPct.toFixed(1)}%"></div>
        </div>
        <div class="hud-sub">
          <span>${r.cps} тап/с</span>
          <span>${r.inTurbo ? '⚡ ТУРБО!' : `Заряд ${Math.round(r.turboCharge * 100)}%`}</span>
        </div>
      </div>`
    )
    .join('');
}

function renderFinish() {
  const lb = game.getLeaderboard();
  const w = game.winner;
  $('#winTitle').textContent = w ? `ПОБЕДИТЕЛЬ: ${w.name}` : 'ПЕРЕХВАТ ЗАВЕРШЁН!';
  $('#winTitle').style.color = w ? w.color : '#38bdf8';
  $('#winMeta').textContent = `Преступник задержан за ${game.elapsed.toFixed(2)} сек • Дистанция ${game.targetMeters} м`;

  if (game.mvp) {
    $('#mvpBox').classList.remove('hidden');
    $('#mvpName').textContent = game.mvp.name;
    $('#mvpStats').textContent = `${game.mvp.roundTaps} нажатий • пик ${game.mvp.peakCps} тап/с`;
  } else {
    $('#mvpBox').classList.add('hidden');
  }

  $('#podiumList').innerHTML = lb
    .map(
      (r, idx) => `
      <div class="podium-row ${idx === 0 ? 'first' : ''}" style="--accent:${r.color}">
        <span class="p-rank">${idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : '#' + (idx + 1)}</span>
        <span class="p-name">${escapeHtml(r.name)}</span>
        <span class="p-stat">${r.taps} тап</span>
        <span class="p-stat">макс ${r.maxSpeedKmh} км/ч</span>
      </div>`
    )
    .join('');
}

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ---------- Кнопки и горячие клавиши ----------
document.querySelectorAll('[data-mode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    sfx.unlock();
    game.setMode(btn.dataset.mode);
  });
});

document.querySelectorAll('[data-teams]').forEach((btn) => {
  btn.addEventListener('click', () => {
    sfx.unlock();
    game.setTeamCount(Number(btn.dataset.teams));
  });
});

document.querySelectorAll('[data-len]').forEach((btn) => {
  btn.addEventListener('click', () => {
    sfx.unlock();
    game.setRaceLength(btn.dataset.len);
  });
});

$('#btnAddBot').addEventListener('click', () => {
  sfx.unlock();
  game.addBot();
});

$('#btnClearBots').addEventListener('click', () => {
  game.clearBots();
});

$('#btnStart').addEventListener('click', () => {
  sfx.unlock();
  game.startRace();
});

$('#btnRematch').addEventListener('click', () => {
  sfx.unlock();
  game.startRace();
});

$('#btnBackLobby').addEventListener('click', () => {
  game.toLobby();
});

$('#btnHudLobby').addEventListener('click', () => {
  game.toLobby();
});

function toggleMute() {
  sfx.setMuted(!sfx.muted);
  $('#muteIcon').textContent = sfx.muted ? '🔇' : '🔊';
  $('#muteLabel').textContent = sfx.muted ? ' Звук выкл (M)' : ' Звук вкл (M)';
}
$('#btnMute').addEventListener('click', toggleMute);

// ---------- Увеличение QR-кода ----------
let qrBigOpen = false;
function setQrBig(on) {
  qrBigOpen = !!on;
  const el = $('#qrBig');
  el.classList.toggle('hidden', !qrBigOpen);
  if (qrBigOpen) {
    drawQR($('#qrBigCanvas'), playUrl());
    $('#qrBigRoom').textContent = room;
    $('#qrBigUrl').textContent = playUrl().replace(/^https?:\/\//, '');
  }
}
function toggleQrBig() { setQrBig(!qrBigOpen); }

$('#qrFrame').addEventListener('click', () => setQrBig(true));
$('#btnQrZoom').addEventListener('click', () => setQrBig(true));
$('#btnQrTop').addEventListener('click', () => setQrBig(true));
$('#btnQrClose').addEventListener('click', (e) => { e.stopPropagation(); setQrBig(false); });
$('#qrBig').addEventListener('click', () => setQrBig(false));

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(() => {});
  } else {
    document.exitFullscreen().catch(() => {});
  }
}
$('#btnFull').addEventListener('click', toggleFullscreen);

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;

  if (e.code === 'KeyQ') { e.preventDefault(); toggleQrBig(); return; }
  if (qrBigOpen && e.code === 'Escape') { e.preventDefault(); setQrBig(false); return; }
  if (qrBigOpen && e.code === 'Space') { e.preventDefault(); setQrBig(false); return; }
  if (e.code === 'KeyF') { toggleFullscreen(); return; }
  if (e.code === 'KeyM') { toggleMute(); return; }
  if (e.code === 'KeyB' && game.phase === 'lobby') { sfx.unlock(); game.addBot(); return; }
  if (e.code === 'Escape' && game.phase !== 'lobby') { game.toLobby(); return; }
  if (e.code === 'KeyL' && game.phase === 'finished') { game.toLobby(); return; }

  if (e.code === 'Space' && (game.phase === 'lobby' || game.phase === 'finished')) {
    e.preventDefault();
    sfx.unlock();
    game.startRace();
    return;
  }

  if (game.phase === 'racing') {
    if (['Space', 'Enter', 'KeyA', 'KeyL'].includes(e.code)) {
      e.preventDefault();
      sfx.unlock();
      game.registerKeyTap(e.code);
    }
  }
});

// ---------- Главный цикл ----------
let lastT = performance.now();
let lastHudT = 0;

function frame(now) {
  const renderDt = Math.min(Math.max((now - lastT) / 1000, 0), 0.05);
  lastT = now;

  stepGame(now);
  renderer.render(game, renderDt);

  if (rosterDirty) {
    rosterDirty = false;
    renderRoster();
  }
  if (game.phase === 'racing' || game.phase === 'countdown' || game.phase === 'arrest') {
    if (now - lastHudT > 90) {
      lastHudT = now;
      renderHud();
    }
  }
  requestAnimationFrame(frame);
}

onPhaseChange('lobby');
renderRoster();
startPeer();
requestAnimationFrame(frame);
