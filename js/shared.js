// Общие константы и утилиты для проектора и телефона
export const PEER_PREFIX = 'fsbc-v1-';
export const ROOM_ALPHABET = 'ABCDEFGHJKLMNPRSTUVWXYZ23456789';

export const SQUADS = [
  { id: 0, name: 'АЛЬФА',  color: '#38bdf8', glow: 'rgba(56, 189, 248, 0.55)', keyCode: 'Space', keyLabel: 'ПРОБЕЛ' },
  { id: 1, name: 'ВЫМПЕЛ', color: '#34d399', glow: 'rgba(52, 211, 153, 0.55)', keyCode: 'Enter', keyLabel: 'ENTER' },
  { id: 2, name: 'ГРОМ',   color: '#fbbf24', glow: 'rgba(251, 191, 36, 0.55)', keyCode: 'KeyA',  keyLabel: 'A / Ф' },
  { id: 3, name: 'ЩИТ',    color: '#f472b6', glow: 'rgba(244, 114, 182, 0.55)', keyCode: 'KeyL',  keyLabel: 'L / Д' },
];

export const SOLO_COLORS = [
  '#38bdf8', '#34d399', '#fbbf24', '#f472b6',
  '#a78bfa', '#fb923c', '#2dd4bf', '#f87171',
];

export const MAX_SOLO_RACERS = 8;

export const RACE_LENGTHS = {
  short:    { id: 'short',    meters: 340, label: 'Быстрая',  approx: '~18 с' },
  standard: { id: 'standard', meters: 560, label: 'Стандарт', approx: '~30 с' },
  long:     { id: 'long',     meters: 840, label: 'Длинная',  approx: '~45 с' },
};

export const BOT_NAMES = [
  'Агент Сокол', 'Майор Громов', 'Агент Вихрь', 'Опер Смирнов',
  'Агент Кобра', 'Капитан Орлов', 'Агент Тень', 'Полковник Волк',
];

export const RADIO_LINES = {
  start: [
    'ЦЕНТР: Объект на спорткаре уходит к проспекту! Перехват!',
    'ЦЕНТР: Всем бортам — включить спецсигналы, жмём газ!',
    'ЦЕНТР: План «Перехват» активирован! Не дайте цели уйти!',
  ],
  turbo: [
    'СПЕЦСИГНАЛ! {name} врубает ТУРБО-форсаж!',
    'ФОРСАЖ! {name} летит на максимальных оборотах!',
    'КРАСНЫЙ КОД! {name} резко сокращает дистанцию!',
  ],
  close: [
    'ЦЕНТР: До цели меньше 80 метров — берём в коробочку!',
    'ВНИМАНИЕ: Объект сбрасывает купюры! Финишный рывок!',
    'ВЕРТОЛЁТ: Цель в луче прожектора! Ещё чуть-чуть!',
  ],
  lead: [
    'СМЕНА ЛИДЕРА! Вперёд вырывается {name}!',
    'ОПЕРАТИВНО! {name} захватывает первую позицию!',
  ],
  arrest: [
    'ОБЪЕКТ ЗАДЕРЖАН! Отличная работа, {name}!',
    'ПЕРЕХВАТ ЗАВЕРШЁН! {name} берёт преступника!',
  ],
};

export function makeRoomCode(len = 4) {
  let s = '';
  const a = new Uint32Array(len);
  crypto.getRandomValues(a);
  for (let i = 0; i < len; i++) s += ROOM_ALPHABET[a[i] % ROOM_ALPHABET.length];
  return s;
}

export function cleanRoom(s) {
  return (s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

export function pick(arr) {
  return arr[(Math.random() * arr.length) | 0];
}

// STUN + публичные TURN-сервера PeerJS (UDP и TCP — для офисных сетей)
export const PEER_OPTS = {
  debug: 1,
  config: {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun.cloudflare.com:3478' },
      {
        urls: [
          'turn:eu-0.turn.peerjs.com:3478',
          'turn:us-0.turn.peerjs.com:3478',
          'turn:eu-0.turn.peerjs.com:3478?transport=tcp',
          'turn:us-0.turn.peerjs.com:3478?transport=tcp',
        ],
        username: 'peerjs',
        credential: 'peerjsp',
      },
    ],
    sdpSemantics: 'unified-plan',
  },
};
