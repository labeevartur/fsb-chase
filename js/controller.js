// Пульт на телефоне: релей поверх WebSocket + огромная кнопка «ГАЗ! ЖМИ!»
import { SQUADS, cleanRoom } from './shared.js';
import { ClientLink } from './relay.js';

const $ = (s) => document.querySelector(s);
const qs = new URLSearchParams(location.search);

let room = cleanRoom(qs.get('room'));
// Идентификатор хранится отдельно для каждой вкладки, чтобы два пульта
// в одном браузере не сливались в одного игрока; при перезагрузке вкладки он сохраняется.
let cid = '';
try { cid = sessionStorage.getItem('fsbc-cid') || ''; } catch (_) {}
if (!cid) {
  cid = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  try { sessionStorage.setItem('fsbc-cid', cid); } catch (_) {}
}

let savedName = '';
try { savedName = localStorage.getItem('fsbc-name') || ''; } catch (_) {}
$('#nameInput').value = savedName;
if (room) {
  $('#roomInput').value = room;
  $('#roomInputWrap').classList.add('hidden');
  $('#roomBadge').textContent = 'КОМНАТА ' + room;
} else {
  $('#roomBadge').textContent = 'ВВЕДИ КОД КОМНАТЫ';
}

let conn = null;
let connected = false;
let joined = false;
let welcomed = false;
let lastRehelloAt = 0;
let lastStateAt = 0;
let lastRenameAt = 0;
let nameDirty = false;
let nameSavedTimer = 0;
let countdownStartedAt = 0;
let countdownForcedRace = false;
let countdownGuardTimer = 0;
const DEFAULT_WAIT_HINT = 'Смотри на экран проектора — скоро старт погони!<br />Приготовь палец к кнопке «ГАЗ!»';
const initialMode = qs.get('mode') === 'solo' ? 'solo' : 'team';
let lobbyInfo = {
  mode: initialMode,
  teamCount: 4,
  squads: SQUADS.map((s) => ({ id: s.id, name: s.name, color: s.color, count: 0 })),
};
let selectedSquad = null; // null = авто
let myState = {
  name: savedName || 'Агент 007',
  color: '#38bdf8',
  squadId: 0,
  phase: 'lobby',
  localTaps: 0,
  localTapTimes: [],
};

const vib = (pattern) => {
  try {
    if (navigator.vibrate) navigator.vibrate(pattern);
  } catch (_) {}
};

function setConnPill(state, text) {
  const el = $('#connPill');
  el.className = 'conn-pill ' + state;
  el.textContent = text;
}

function showScreen(id) {
  ['screenJoin', 'screenWait', 'screenRace', 'screenFinish'].forEach((sid) => {
    $('#' + sid).classList.toggle('hidden', sid !== id);
  });
}

function renderSquadPicker(container, currentSquad, onPick, allowAuto = true) {
  if (lobbyInfo.mode !== 'team') {
    container.innerHTML = '';
    return;
  }
  const squads = lobbyInfo.squads || SQUADS.slice(0, lobbyInfo.teamCount || 4);
  let html = allowAuto
    ? `
    <button type="button" class="sq-btn ${currentSquad === null ? 'active' : ''}" data-sq="auto" style="--accent:#94a3b8">
      <span class="sq-title">Авто</span>
      <span class="sq-sub">в меньший отряд</span>
    </button>`
    : '';
  for (const s of squads) {
    html += `
      <button type="button" class="sq-btn ${currentSquad === s.id ? 'active' : ''}" data-sq="${s.id}" style="--accent:${s.color}">
        <span class="sq-title">${s.name}</span>
        <span class="sq-sub">${s.count || 0} чел.</span>
      </button>`;
  }
  container.innerHTML = html;
  container.querySelectorAll('.sq-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.sq === 'auto' ? null : Number(btn.dataset.sq);
      onPick(val);
    });
  });
}

function syncJoinUI() {
  const isTeam = lobbyInfo.mode === 'team';
  $('#squadPickerWrap').classList.toggle('hidden', !isTeam);
  $('#modeTag').textContent = isTeam
    ? 'Режим: Команды ФСБ'
    : 'Режим: Каждый за себя • личная машина ФСБ';
  renderSquadPicker($('#squadPicker'), selectedSquad, (val) => {
    selectedSquad = val;
    syncJoinUI();
  });
}

function syncWaitUI() {
  const isTeam = lobbyInfo.mode === 'team';
  $('#waitSquadWrap').classList.toggle('hidden', !isTeam);
  if (isTeam) {
    const sq = SQUADS[myState.squadId] || SQUADS[0];
    if (sq) $('#waitSquadLabel').textContent = sq.name;
    renderSquadPicker($('#waitSquadPicker'), myState.squadId, (val) => {
      if (val === null) return;
      myState.squadId = val;
      send({ t: 'squad', squadId: val });
      syncWaitUI();
    }, false);
  } else {
    $('#waitSquadLabel').textContent = 'Личная машина ФСБ';
  }
}

function send(msg) {
  if (conn && !conn.closed && (conn.open || conn.serverOnline)) {
    try { conn.sendRaw(msg); } catch (_) {}
  }
}

let helloTimer = 0;
let hostWaitTimer = 0;

function sendHelloOnce() {
  if (!conn || conn.closed || !joined) return;
  lastRehelloAt = Date.now();
  conn.sendRaw({
    t: 'hello',
    v: 11,
    cid,
    name: myState.name,
    squadId: welcomed ? myState.squadId : selectedSquad,
  });
}

function connectPeer() {
  if (!room) return;
  if (conn && !conn.closed && conn.relay.room === room) {
    announce();
    return;
  }
  if (conn) { try { conn.close(); } catch (_) {} }
  connected = false;
  welcomed = false;
  setConnPill('wait', 'Подключение к серверу…');
  const c = (conn = new ClientLink({ room, cid }));

  c.on('server', () => {
    if (conn !== c) return;
    if (!c.open) setConnPill('wait', 'Сервер онлайн • ищем проектор…');
    announce();
  });
  c.on('server-lost', () => {
    if (conn !== c) return;
    connected = false;
    setConnPill('bad', 'Нет связи с сервером — переподключаемся…');
  });
  c.on('open', () => {
    if (conn !== c) return;
    clearTimeout(hostWaitTimer);
    connected = true;
    setConnPill('ok', 'На связи • ' + room);
    if (joined && !welcomed) announce();
  });
  c.on('data', (m) => {
    if (conn !== c) return;
    if (m && m.t === 'welcome') clearInterval(helloTimer);
    onMessage(m);
  });
  c.on('host-lost', () => {
    if (conn !== c) return;
    connected = false;
    setConnPill('bad', c.serverOnline ? 'Проектор не отвечает — ждём…' : 'Нет связи с сервером — переподключаемся…');
  });

  clearTimeout(hostWaitTimer);
  hostWaitTimer = setTimeout(() => {
    if (conn === c && !c.open) {
      setConnPill('bad', c.serverOnline ? 'Комната не найдена — проверь код' : 'Нет связи с сервером — переподключаемся…');
    }
  }, 12000);
}

// Сообщаем проектору о себе; hello повторяется, пока не придёт подтверждение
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
    conn.sendRaw({ t: 'peek', cid });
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
window.addEventListener('online', ensureClientOnline);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') ensureClientOnline();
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
    if (!joined || myState.phase !== 'countdown') {
      clearCountdownGuard();
      return;
    }
    if (Date.now() - countdownStartedAt >= 4300) {
      countdownForcedRace = true;
      clearCountdownGuard();
      myState.phase = 'racing';
      const gasBtn = $('#gasBtn');
      if (gasBtn) gasBtn.classList.remove('locked');
      $('#gasMain').textContent = 'ГАЗ! ЖМИ!';
      $('#gasSub').textContent = 'ТАПАЙ БЫСТРЕЕ!';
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
  if (effectivePhase === 'countdown') {
    if (countdownForcedRace) {
      effectivePhase = 'racing';
    } else if (prevPhase !== 'countdown') {
      countdownStartedAt = Date.now();
      startCountdownGuard();
    }
  } else {
    clearCountdownGuard();
    if (effectivePhase === 'lobby' || effectivePhase === 'finished' || effectivePhase === 'racing') {
      countdownForcedRace = false;
    }
  }
  myState.phase = effectivePhase;
  myState.color = m.racerColor || myState.color;
  if (typeof m.squadId === 'number') myState.squadId = m.squadId;
  document.documentElement.style.setProperty('--accent', myState.color);

  if (!joined) return;

  const waitHintEl = $('#screenWait .wait-hint');

  if (m.phase === 'lobby') {
    myState.localTaps = 0;
    myState.localTapTimes = [];
    document.body.classList.remove('in-turbo');
    $('#waitSquadLabel').textContent = lobbyInfo.mode === 'team' ? m.racerName : 'Личная машина ФСБ';
    if (waitHintEl) {
      waitHintEl.innerHTML = m.inRace === false
        ? 'В режиме «Каждый за себя» сейчас максимум 8 машин — ожидай освобождения места!'
        : DEFAULT_WAIT_HINT;
    }
    syncWaitUI();
    showScreen('screenWait');
    return;
  }

  if (effectivePhase === 'countdown' || effectivePhase === 'racing' || effectivePhase === 'arrest') {
    if (effectivePhase === 'countdown' && prevPhase !== 'countdown') {
      myState.localTaps = 0;
      myState.localTapTimes = [];
    }
    if (m.inRace === false) {
      document.body.classList.remove('in-turbo');
      $('#waitSquadWrap').classList.add('hidden');
      $('#waitSquadLabel').textContent = 'Ожидание следующего раунда';
      if (waitHintEl) {
        waitHintEl.textContent = 'Погоня уже идёт — ты автоматически выйдешь на старт в следующем раунде!';
      }
      showScreen('screenWait');
      return;
    }
    showScreen('screenRace');
    $('#raceAgentName').textContent = myState.name;
    $('#raceSquadName').textContent = m.racerName;
    $('#statSpeed').textContent = `${m.speedKmh}`;
    $('#statCps').textContent = `${Math.max(m.cps, getLocalCps())}`;
    $('#statPlace').textContent = `${m.place} / ${m.totalRacers}`;
    $('#turboFill').style.width = `${Math.round((m.inTurbo ? 1 : m.turboCharge) * 100)}%`;
    $('#turboLabel').textContent = m.inTurbo ? '⚡ ТУРБО АКТИВНО!' : `ТУРБО ${Math.round(m.turboCharge * 100)}%`;
    document.body.classList.toggle('in-turbo', !!m.inTurbo);

    const gasBtn = $('#gasBtn');
    if (effectivePhase === 'countdown') {
      gasBtn.classList.add('locked');
      $('#gasMain').textContent = m.countdown || '3';
      $('#gasSub').textContent = 'ПРИГОТОВЬСЯ!';
    } else if (effectivePhase === 'arrest') {
      gasBtn.classList.add('locked');
      $('#gasMain').textContent = 'ЗАДЕРЖАН!';
      $('#gasSub').textContent = 'ПЕРЕХВАТ ЗАВЕРШЁН';
    } else {
      gasBtn.classList.remove('locked');
      $('#gasMain').textContent = m.inTurbo ? '⚡ ТУРБО!' : 'ГАЗ! ЖМИ!';
      $('#gasSub').textContent = typeof m.remainingMeters === 'number'
        ? `ТАПАЙ БЫСТРЕЕ • ${m.remainingMeters} м до цели`
        : 'ТАПАЙ БЫСТРЕЕ!';
    }
    return;
  }

  if (m.phase === 'finished') {
    document.body.classList.remove('in-turbo');
    showScreen('screenFinish');
    if (m.inRace === false) {
      $('#finBadge').textContent = 'РАУНД ЗАВЕРШЁН';
      $('#finTitle').textContent = `Победил: ${m.winnerName}`;
      $('#finTaps').textContent = '0';
      $('#finMvp').classList.add('hidden');
      return;
    }
    $('#finBadge').textContent = m.isWinner ? '🏆 ПОБЕДА!' : `МЕСТО #${m.place}`;
    $('#finTitle').textContent = m.isWinner
      ? 'ПРЕСТУПНИК ЗАДЕРЖАН!'
      : `Победил: ${m.winnerName}`;
    $('#finTaps').textContent = String(m.myTaps || myState.localTaps);
    $('#finMvp').classList.toggle('hidden', !m.isMvp);
    if (m.isWinner && prevPhase !== 'finished') vib([80, 40, 80, 40, 200]);
  }
}

function onMessage(m) {
  if (!m || !m.t) return;

  if (m.t === 'lobby') {
    lobbyInfo = m;
    syncJoinUI();
    if (!joined) return;
    const phase = m.phase;
    if (phase === 'countdown' || phase === 'racing' || phase === 'arrest') {
      // Совместимость со старым файлом проектора: если персональный state не дошёл,
      // всё равно открываем экран гонки с кнопкой «ГАЗ!» и переподтверждаем игрока.
      if (Date.now() - lastStateAt > 1200) {
        const sq = (m.squads && m.squads.find((s) => s.id === myState.squadId))
          || SQUADS[myState.squadId]
          || SQUADS[0];
        const fallbackInRace = m.mode === 'team' ? true : welcomed;
        applyState({
          phase,
          mode: m.mode || lobbyInfo.mode,
          inRace: fallbackInRace,
          countdown: phase === 'countdown' ? '…' : '',
          speedKmh: 0,
          cps: getLocalCps(),
          racerCps: 0,
          turboCharge: 0,
          inTurbo: false,
          place: 1,
          totalRacers: (m.squads && m.squads.length) || m.teamCount || 4,
          remainingMeters: null,
          myTaps: myState.localTaps,
          racerName: m.mode === 'team' && sq ? sq.name : myState.name,
          racerColor: m.mode === 'team' && sq ? sq.color : myState.color,
          squadId: myState.squadId,
          winnerName: '',
          isWinner: false,
          isMvp: false,
        });
        if (Date.now() - lastRehelloAt > 2000) sendHelloOnce();
      }
    } else if (phase === 'lobby') {
      if (myState.phase !== 'lobby' && Date.now() - lastStateAt > 1200) {
        const sq = (m.squads && m.squads.find((s) => s.id === myState.squadId)) || SQUADS[myState.squadId];
        applyState({
          phase: 'lobby',
          mode: m.mode || lobbyInfo.mode,
          inRace: true,
          racerName: m.mode === 'team' && sq ? sq.name : myState.name,
          racerColor: m.mode === 'team' && sq ? sq.color : myState.color,
          squadId: myState.squadId,
        });
      } else if (myState.phase === 'lobby') {
        syncWaitUI();
      }
    } else if (phase === 'finished') {
      if (myState.phase !== 'finished' && Date.now() - lastStateAt > 1200) {
        applyState({
          phase: 'finished',
          mode: m.mode || lobbyInfo.mode,
          inRace: true,
          myTaps: myState.localTaps,
          place: 1,
          winnerName: 'Гонка завершена',
          isWinner: false,
          isMvp: false,
        });
      }
    } else if (myState.phase === 'lobby') {
      syncWaitUI();
    }
    return;
  }

  if (m.t === 'full') {
    $('#joinErr').textContent = `В режиме «Каждый за себя» уже максимум (${m.max}) машин!`;
    joined = false;
    welcomed = false;
    showScreen('screenJoin');
    return;
  }

  if (m.t === 'welcome') {
    joined = true;
    welcomed = true;
    lobbyInfo = { mode: m.mode, teamCount: m.teamCount, squads: m.squads };
    if (Date.now() - lastRenameAt > 1200 && !nameDirty) {
      myState.name = m.name;
      $('#waitName').textContent = myState.name;
      $('#raceAgentName').textContent = myState.name;
      const wi = $('#waitNameInput');
      if (wi && document.activeElement !== wi) wi.value = myState.name;
    }
    myState.squadId = m.squadId;
    myState.color = m.color || '#38bdf8';
    document.documentElement.style.setProperty('--accent', myState.color);
    syncWaitUI();
    const activePhase = m.phase === 'countdown' || m.phase === 'racing' || m.phase === 'arrest';
    const alreadyActive = myState.phase === 'countdown' || myState.phase === 'racing' || myState.phase === 'arrest';
    if (activePhase && m.inRace !== false) {
      showScreen('screenRace');
      if (m.phase === 'racing') {
        myState.phase = 'racing';
        $('#gasBtn').classList.remove('locked');
        $('#gasMain').textContent = 'ГАЗ! ЖМИ!';
        $('#gasSub').textContent = 'ТАПАЙ БЫСТРЕЕ!';
      }
    } else if ((!m.phase || m.phase === 'lobby' || m.inRace === false) && !alreadyActive) {
      showScreen('screenWait');
    }
    vib(30);
    return;
  }

  if (m.t === 'state') {
    lastStateAt = Date.now();
    applyState(m);
    return;
  }

  if (m.t === 'snap') {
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
      // Проектор не видит нас в списке (после обрыва или перезапуска) — представляемся снова
      sendHelloOnce();
    }

    const racers = Array.isArray(m.racers) ? m.racers : [];
    let r = null;
    if (me && me.rid) {
      r = racers.find((x) => x.id === me.rid) || null;
    } else if (!me && m.mode === 'team') {
      const sq = typeof myState.squadId === 'number' ? myState.squadId : 0;
      r = racers.find((x) => x.sq === sq) || racers[0] || null;
    }

    const inRace = me ? !!r : (m.mode === 'team' ? !!r : false);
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
      remainingMeters: r ? r.rem : (m.dist || 0),
      myTaps: me ? me.t : myState.localTaps,
      racerName: r ? r.n : myState.name,
      racerColor: r ? r.c : myState.color,
      squadId: me ? me.sq : myState.squadId,
      winnerName: m.winnerName || '',
      isWinner,
      isMvp: !!(me && me.mvp),
    });
  }
}

function getLocalCps() {
  const now = performance.now();
  while (myState.localTapTimes.length && now - myState.localTapTimes[0] > 1000) {
    myState.localTapTimes.shift();
  }
  return myState.localTapTimes.length;
}

// ---------- Автоподключение при вводе 4-значного кода комнаты вручную ----------
$('#roomInput').addEventListener('input', (e) => {
  const val = cleanRoom(e.target.value);
  if (e.target.value !== val) e.target.value = val;
  if (val.length >= 4 && val !== room) {
    room = val;
    connected = false;
    welcomed = false;
    $('#roomBadge').textContent = 'КОМНАТА ' + room;
    $('#joinErr').textContent = '';
    connectPeer();
  }
});

// ---------- Подключение ----------
$('#joinForm').addEventListener('submit', (e) => {
  e.preventDefault();
  $('#joinErr').textContent = '';

  if (!room) {
    const entered = cleanRoom($('#roomInput').value);
    if (entered.length < 3) {
      $('#joinErr').textContent = 'Введи код комнаты с экрана проектора';
      return;
    }
    room = entered;
    $('#roomBadge').textContent = 'КОМНАТА ' + room;
    connectPeer();
  }

  const name = ($('#nameInput').value || '').trim().slice(0, 18) || 'Агент 007';
  try { localStorage.setItem('fsbc-name', name); } catch (_) {}
  myState.name = name;
  joined = true;
  welcomed = false;

  if (conn && !conn.closed) {
    announce();
  } else {
    connectPeer();
  }
  // Показываем экран ожидания сразу (как только придёт welcome/snap — обновится)
  $('#waitName').textContent = name;
  const wi = $('#waitNameInput');
  if (wi) wi.value = name;
  showScreen('screenWait');
});

// ---------- Смена позывного / имени на экране ожидания ----------
function commitWaitName(showFeedback = true) {
  const input = $('#waitNameInput');
  if (!input) return;
  const raw = (input.value || '').trim().slice(0, 18);
  if (!raw) {
    input.value = myState.name;
    nameDirty = false;
    return;
  }
  const changed = raw !== myState.name;
  myState.name = raw;
  nameDirty = false;
  lastRenameAt = Date.now();
  try { localStorage.setItem('fsbc-name', raw); } catch (_) {}
  $('#waitName').textContent = raw;
  $('#raceAgentName').textContent = raw;
  $('#nameInput').value = raw;
  input.value = raw;

  if (joined && (changed || showFeedback)) {
    // Повторный hello обновляет имя и на новом, и на старом файле проектора
    send({
      t: 'hello',
      v: 10,
      cid,
      name: raw,
      squadId: welcomed ? myState.squadId : selectedSquad,
      rename: true,
    });
  }
  if (showFeedback) {
    const badge = $('#waitNameSaved');
    if (badge) {
      badge.classList.remove('hidden');
      clearTimeout(nameSavedTimer);
      nameSavedTimer = setTimeout(() => badge.classList.add('hidden'), 1800);
    }
  }
}

const waitNameForm = $('#waitNameForm');
const waitNameInput = $('#waitNameInput');
if (waitNameInput) {
  waitNameInput.addEventListener('input', () => {
    nameDirty = true;
    const badge = $('#waitNameSaved');
    if (badge) badge.classList.add('hidden');
  });
  waitNameInput.addEventListener('blur', () => {
    if (nameDirty) commitWaitName(true);
  });
}
if (waitNameForm) {
  waitNameForm.addEventListener('submit', (e) => {
    e.preventDefault();
    commitWaitName(true);
    if (waitNameInput) waitNameInput.blur();
  });
}

// ---------- Кнопка ГАЗ! ЖМИ! (батчинг тапов, чтобы не упираться в лимиты брокера) ----------
const gasBtn = $('#gasBtn');
const fxLayer = $('#tapFx');
let pendingTaps = 0;
let tapFlushTimer = 0;
let lastTapSendAt = 0;

function flushTaps() {
  clearTimeout(tapFlushTimer);
  tapFlushTimer = 0;
  if (pendingTaps <= 0) return;
  const n = Math.min(pendingTaps, 10);
  pendingTaps -= n;
  lastTapSendAt = performance.now();
  send({ t: 'tap', n });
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

  const rip = document.createElement('span');
  rip.className = 'tap-ripple';
  rip.style.left = x + 'px';
  rip.style.top = y + 'px';
  fxLayer.appendChild(rip);
  setTimeout(() => rip.remove(), 420);

  const pop = document.createElement('span');
  pop.className = 'tap-pop';
  pop.textContent = document.body.classList.contains('in-turbo') ? '⚡+1' : '+1';
  pop.style.left = x + (Math.random() - 0.5) * 34 + 'px';
  pop.style.top = y - 10 + 'px';
  fxLayer.appendChild(pop);
  setTimeout(() => pop.remove(), 500);
}

gasBtn.addEventListener('contextmenu', (e) => e.preventDefault());
gasBtn.addEventListener('dblclick', (e) => e.preventDefault());

gasBtn.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (myState.phase !== 'racing' && !qs.has('preview')) return;

  const now = performance.now();
  myState.localTaps++;
  myState.localTapTimes.push(now);
  $('#statCps').textContent = String(getLocalCps());

  gasBtn.classList.add('pressed');
  setTimeout(() => gasBtn.classList.remove('pressed'), 85);

  spawnRipple(e.clientX, e.clientY);
  vib(15);
  queueTap();
});

// Превью-режим ?preview=race для быстрой проверки UI пульта
if (qs.get('preview') === 'race') {
  joined = true;
  myState.phase = 'racing';
  myState.name = 'Агент 007';
  $('#raceAgentName').textContent = 'Агент 007';
  $('#raceSquadName').textContent = 'АЛЬФА';
  $('#statSpeed').textContent = '194';
  $('#statCps').textContent = '8';
  $('#statPlace').textContent = '1 / 4';
  $('#turboFill').style.width = '78%';
  $('#turboLabel').textContent = 'ТУРБО 78%';
  $('#gasMain').textContent = 'ГАЗ! ЖМИ!';
  $('#gasSub').textContent = 'ТАПАЙ БЫСТРЕЕ • 142 м до цели';
  setConnPill('ok', 'На связи • DEMO');
  showScreen('screenRace');
} else {
  syncJoinUI();
  showScreen('screenJoin');
  if (room) {
    connectPeer();
    // После сканирования QR-кода гость сразу входит в игру без лишних нажатий
    if (qs.get('autojoin') !== '0') {
      const name = (savedName || '').trim().slice(0, 18) || ('Агент ' + String(Math.floor(100 + Math.random() * 900)));
      myState.name = name;
      $('#nameInput').value = name;
      joined = true;
      $('#waitName').textContent = name;
      if (waitNameInput) waitNameInput.value = name;
      showScreen('screenWait');
      announce();
    }
  }
}

window.__ctrl = { getState: () => myState, showScreen };
