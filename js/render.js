// 2D Canvas рендерер ночной погони ФСБ для проектора (HiDPI 16:9)
import { clamp } from './shared.js?v=6';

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
      speed: 1.2 + Math.random() * 2.5,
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
    const isFar = layer === 'far';
    const w = isFar ? 68 + Math.random() * 88 : 88 + Math.random() * 110;
    const h = isFar ? 95 + Math.random() * 155 : 65 + Math.random() * 115;
    let style = 'block';
    if (isFar && idx === 3) style = 'kremlin';
    else if (isFar && idx === 9) style = 'tvtower';
    else if (isFar && idx % 5 === 1) style = 'stalin';
    else if (Math.random() < 0.35) style = 'modern';

    const cols = Math.max(2, Math.floor(w / 18));
    const rows = Math.max(3, Math.floor(h / 20));
    const windows = [];
    for (let i = 0; i < cols * rows; i++) {
      windows.push(Math.random() < (isFar ? 0.38 : 0.48));
    }
    const accents = ['#38bdf8', '#fbbf24', '#f87171', '#a78bfa', '#34d399'];
    arr.push({
      x,
      w: style === 'tvtower' ? 48 : w,
      h: style === 'tvtower' ? 255 : style === 'kremlin' ? 185 : h,
      style,
      cols,
      rows,
      windows,
      accent: accents[idx % accents.length],
    });
    x += (style === 'tvtower' ? 68 : w) + (isFar ? 8 : 14);
    idx++;
  }
  return { list: arr, span: x };
}

export class ChaseRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.stars = makeStars(85);
    this.farCity = makeBuildings('far');
    this.midCity = makeBuildings('mid');
    this.particles = [];
    this.shake = 0;
    this.arrestFlash = 0;
    this.time = 0;
    this.w = 1600;
    this.h = 900;
    this.dpr = 1;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const rect = this.canvas.parentElement
      ? this.canvas.parentElement.getBoundingClientRect()
      : { width: window.innerWidth, height: window.innerHeight };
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
    this._pendingFx.push({ type: 'tap', id: racer.id, turbo: inTurbo });
  }

  onTurbo(racer) {
    this.addShake(10);
    this._pendingFx = this._pendingFx || [];
    this._pendingFx.push({ type: 'turbo', id: racer.id, color: racer.color });
  }

  onArrest() {
    this.addShake(16);
    this.arrestFlash = 1;
    // Конфетти
    const colors = ['#38bdf8', '#fbbf24', '#34d399', '#f472b6', '#ef4444', '#ffffff'];
    for (let i = 0; i < 120; i++) {
      this.particles.push({
        kind: 'confetti',
        x: this.w * (0.2 + Math.random() * 0.6),
        y: this.h * (0.15 + Math.random() * 0.35),
        vx: (Math.random() - 0.5) * 440,
        vy: -140 - Math.random() * 260,
        size: 6 + Math.random() * 7,
        alpha: 1,
        decay: 0.35 + Math.random() * 0.25,
        color: colors[i % colors.length],
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 11,
      });
    }
  }

  _spawnCarFx(kind, x, y, color, scale) {
    if (kind === 'tap') {
      // Дым из-под колёс + искра
      for (let i = 0; i < 3; i++) {
        this.particles.push({
          kind: 'smoke',
          x: x - 48 * scale + (Math.random() - 0.5) * 8,
          y: y + 12 * scale + (Math.random() - 0.5) * 5,
          vx: -120 - Math.random() * 90,
          vy: (Math.random() - 0.5) * 28 - 10,
          size: (8 + Math.random() * 8) * scale,
          alpha: 0.55,
          decay: 1.5,
          color: '#cbd5e1',
          rot: 0,
          vrot: 0,
        });
      }
      this.particles.push({
        kind: 'spark',
        x: x - 56 * scale,
        y: y + 8 * scale,
        vx: -210 - Math.random() * 140,
        vy: (Math.random() - 0.5) * 60,
        size: 4 * scale,
        alpha: 0.95,
        decay: 3.2,
        color: '#fbbf24',
        rot: 0,
        vrot: 0,
      });
    } else if (kind === 'turbo') {
      this.particles.push({
        kind: 'ring',
        x,
        y,
        vx: 0,
        vy: 0,
        size: 24 * scale,
        alpha: 0.95,
        decay: 2.1,
        color: color || '#38bdf8',
        rot: 0,
        vrot: 0,
      });
      for (let i = 0; i < 16; i++) {
        this.particles.push({
          kind: 'flame',
          x: x - 54 * scale,
          y: y + (Math.random() - 0.5) * 14 * scale,
          vx: -260 - Math.random() * 220,
          vy: (Math.random() - 0.5) * 55,
          size: (7 + Math.random() * 9) * scale,
          alpha: 0.95,
          decay: 2.8,
          color: i % 2 === 0 ? '#38bdf8' : '#fef08a',
          rot: 0,
          vrot: 0,
        });
      }
    }
  }

  render(game, dt) {
    const safeDt = clamp(dt || 0, 0, 0.05);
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

    // 1. Ночное небо + звёзды + прожекторы
    this._drawSky(ctx, W, roadTop);

    // 2. Параллакс-город (Кремль, телебашня, высотки)
    this._drawCityLayer(ctx, W, roadTop, this.farCity, game.roadScroll * 0.14, '#0c1528', '#152544', true);
    this._drawCityLayer(ctx, W, roadTop, this.midCity, game.roadScroll * 0.34, '#091122', '#1b2c4e', false);

    // 3. Тактический вертолёт с лучом прожектора
    this._drawHelicopter(ctx, W, H, roadTop, game);

    // 4. Шоссе, разметка, фонари и отражения на мокром асфальте
    this._drawHighway(ctx, W, H, roadTop, roadBottom, game);

    // 5. Преступник на спорткаре + машины ФСБ
    const racers = game.racers || [];
    const laneCount = Math.max(2, racers.length);
    const laneH = roadH / laneCount;
    const carScale = clamp(laneH / 108, 0.58, 1.04);

    const dist = game.targetMeters || 560;
    const leadProg = racers.reduce((m, r) => Math.max(m, r.progress), 0);
    const leadPct = clamp(leadProg / dist, 0, 1);

    // Преступник впереди справа, приближается по мере погони
    const crimX = W * (0.87 - leadPct * 0.05);
    const crimLaneIdx = Math.floor(laneCount / 2);
    const crimY = roadTop + (crimLaneIdx + 0.5) * laneH + Math.sin(this.time * 3.1) * Math.min(18, laneH * 0.22);
    const crimScale = clamp(carScale * 1.02, 0.68, 1.02);

    // Искры и купюры от преступника при близкой погоне
    if (game.phase === 'racing') {
      if (Math.random() < 0.22) {
        this.particles.push({
          kind: 'spark',
          x: crimX - 56 * crimScale,
          y: crimY + 10 * crimScale,
          vx: -180 - Math.random() * 140,
          vy: (Math.random() - 0.5) * 40,
          size: 3.5 * crimScale,
          alpha: 0.9,
          decay: 3.4,
          color: '#fb923c',
          rot: 0,
          vrot: 0,
        });
      }
      if (leadPct > 0.55 && Math.random() < 0.16) {
        this.particles.push({
          kind: 'bill',
          x: crimX - 30 * crimScale,
          y: crimY - 8 * crimScale,
          vx: -140 - Math.random() * 120,
          vy: -25 - Math.random() * 45,
          size: 13 * crimScale,
          alpha: 0.95,
          decay: 0.75,
          color: '#4ade80',
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 7,
        });
      }
    }

    // Позиции машин на экране
    const racerPos = new Map();
    const minX = W * 0.12;
    const maxX = crimX - 118 * carScale;

    racers.forEach((r, idx) => {
      const y = roadTop + (idx + 0.5) * laneH;
      const pct = clamp(r.progress / dist, 0, 1);
      // В лобби машины красиво выстроены в шахматном порядке слева
      let x;
      if (game.phase === 'lobby') {
        x = W * 0.18 + (idx % 2) * 34 + Math.sin(this.time * 1.8 + idx) * 8;
      } else {
        x = minX + pct * (maxX - minX);
      }
      racerPos.set(r.id, { x, y, r });
    });

    // Обработка отложенных эффектов
    if (this._pendingFx && this._pendingFx.length) {
      for (const fx of this._pendingFx) {
        const pos = racerPos.get(fx.id);
        if (pos) this._spawnCarFx(fx.type, pos.x, pos.y, fx.color, carScale);
      }
      this._pendingFx.length = 0;
    }

    // Постоянное пламя при ТУРБО
    if (game.phase === 'racing') {
      for (const { x, y, r } of racerPos.values()) {
        if (r.turboTimer > 0 && Math.random() < 0.75) {
          this.particles.push({
            kind: 'flame',
            x: x - 56 * carScale,
            y: y + 8 * carScale + (Math.random() - 0.5) * 6,
            vx: -250 - Math.random() * 140,
            vy: (Math.random() - 0.5) * 28,
            size: (6 + Math.random() * 6) * carScale,
            alpha: 0.9,
            decay: 3.4,
            color: Math.random() < 0.5 ? '#38bdf8' : '#fde047',
            rot: 0,
            vrot: 0,
          });
        }
      }
    }

    // Рисуем спорткар преступника + прицел «ЦЕЛЬ»
    const remMeters = Math.max(0, Math.round(dist - leadProg));
    this._drawCriminalCar(ctx, crimX, crimY, crimScale, remMeters, game.phase);

    // Рисуем все машины ФСБ (сверху вниз по полосам)
    for (const { x, y, r } of racerPos.values()) {
      this._drawFsbCar(ctx, x, y, carScale, r, laneCount);
    }

    // 6. Линии скорости (при высокой скорости)
    const topSpeed = racers.reduce((m, r) => Math.max(m, r.speed), 0);
    if (game.phase === 'racing' && topSpeed > 18) {
      this._drawSpeedLines(ctx, W, H, roadTop, roadBottom, (topSpeed - 18) / 22);
    }

    // 7. Частицы (дым, искры, пламя, купюры, кольца, конфетти)
    this._updateAndDrawParticles(ctx, safeDt);

    // 8. Вспышка и штамп «ЗАДЕРЖАН!»
    if (game.phase === 'arrest' || this.arrestFlash > 0.02) {
      this._drawArrestOverlay(ctx, W, H, game);
    }

    ctx.restore();
  }

  _drawSky(ctx, W, roadTop) {
    const grad = ctx.createLinearGradient(0, 0, 0, roadTop);
    grad.addColorStop(0, '#040814');
    grad.addColorStop(0.55, '#0b1530');
    grad.addColorStop(1, '#16254a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, roadTop);

    // Лунное сияние
    const moonX = W * 0.82;
    const moonY = roadTop * 0.24;
    const moonGlow = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 150);
    moonGlow.addColorStop(0, 'rgba(186, 230, 253, 0.32)');
    moonGlow.addColorStop(0.4, 'rgba(56, 189, 248, 0.09)');
    moonGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = moonGlow;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 150, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 20, 0, Math.PI * 2);
    ctx.fill();

    // Звёзды
    for (const s of this.stars) {
      const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(this.time * s.speed + s.phase));
      ctx.fillStyle = `rgba(226, 232, 240, ${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x * W, s.y * roadTop * 2.2, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ночные прожекторы в небе
    const beams = [
      { bx: W * 0.22, ang: -0.35 + Math.sin(this.time * 0.7) * 0.28, col: 'rgba(56,189,248,0.08)' },
      { bx: W * 0.68, ang: 0.25 + Math.cos(this.time * 0.55) * 0.26, col: 'rgba(248,113,113,0.06)' },
    ];
    for (const b of beams) {
      ctx.save();
      ctx.translate(b.bx, roadTop);
      ctx.rotate(b.ang);
      const bg = ctx.createLinearGradient(0, 0, 0, -roadTop * 1.15);
      bg.addColorStop(0, b.col);
      bg.addColorStop(1, 'rgba(56,189,248,0)');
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
    const off = ((scroll % span) + span) % span;

    for (let rep = -1; rep <= 1; rep++) {
      const baseShift = rep * span - off;
      for (const b of list) {
        const bx = b.x + baseShift;
        if (bx + b.w < -40 || bx > W + 40) continue;
        const by = roadTop - b.h;

        ctx.fillStyle = fillCol;
        ctx.strokeStyle = edgeCol;
        ctx.lineWidth = 1;

        if (b.style === 'tvtower') {
          // Останкинская телебашня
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
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cx, by + 60);
          ctx.lineTo(cx, by);
          ctx.stroke();
          // Мигающий красный маячок
          const blink = Math.sin(this.time * 5.2) > 0;
          ctx.fillStyle = blink ? '#ef4444' : 'rgba(239,68,68,0.3)';
          ctx.beginPath();
          ctx.arc(cx, by, blink ? 4.5 : 2.5, 0, Math.PI * 2);
          ctx.fill();
          continue;
        }

        if (b.style === 'kremlin') {
          // Спасская башня с рубиновой звездой
          const cx = bx + b.w * 0.5;
          ctx.fillRect(bx + 10, by + 65, b.w - 20, b.h - 65);
          ctx.fillRect(bx + 20, by + 40, b.w - 40, 28);
          ctx.beginPath();
          ctx.moveTo(bx + 18, by + 42);
          ctx.lineTo(cx, by + 6);
          ctx.lineTo(bx + b.w - 18, by + 42);
          ctx.closePath();
          ctx.fill();
          // Куранты
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(cx, by + 84, 9, 0, Math.PI * 2);
          ctx.fill();
          // Рубиновая звезда
          ctx.fillStyle = '#ef4444';
          ctx.shadowColor = '#ef4444';
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.arc(cx, by + 3, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
          continue;
        }

        if (b.style === 'stalin') {
          // Сталинская высотка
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
          if (b.style === 'modern') {
            ctx.fillStyle = b.accent;
            ctx.globalAlpha = 0.55;
            ctx.fillRect(bx, by, b.w, 3);
            ctx.globalAlpha = 1;
          }
        }

        // Светящиеся окна
        const padX = 7;
        const padY = b.style === 'stalin' ? 54 : 10;
        const cellW = (b.w - padX * 2) / b.cols;
        const cellH = Math.max(10, (b.h - padY - 10) / b.rows);
        for (let r = 0; r < b.rows; r++) {
          for (let c = 0; c < b.cols; c++) {
            if (!b.windows[r * b.cols + c]) continue;
            const wx = bx + padX + c * cellW + 2;
            const wy = by + padY + r * cellH + 2;
            if (wy > roadTop - 8) continue;
            ctx.fillStyle = isFar
              ? ((r + c) % 3 === 0 ? 'rgba(186,230,253,0.42)' : 'rgba(253,224,71,0.34)')
              : ((r + c) % 4 === 0 ? 'rgba(56,189,248,0.52)' : 'rgba(254,240,138,0.48)');
            ctx.fillRect(wx, wy, Math.max(3, cellW - 5), Math.max(4, cellH - 6));
          }
        }
      }
    }
  }

  _drawHelicopter(ctx, W, H, roadTop, game) {
    const hx = W * 0.58 + Math.sin(this.time * 0.55) * (W * 0.14);
    const hy = roadTop * 0.34 + Math.cos(this.time * 1.1) * 10;

    // Луч прожектора на дорогу
    const targetX = W * 0.8 + Math.sin(this.time * 1.4) * 55;
    const beamGrad = ctx.createLinearGradient(hx, hy, targetX, roadTop + 140);
    beamGrad.addColorStop(0, 'rgba(224, 242, 254, 0.24)');
    beamGrad.addColorStop(0.7, 'rgba(56, 189, 248, 0.09)');
    beamGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(hx + 8, hy + 10);
    ctx.lineTo(targetX - 85, roadTop + 190);
    ctx.lineTo(targetX + 85, roadTop + 190);
    ctx.closePath();
    ctx.fill();

    // Корпус вертолёта
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(0.06);
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;

    // Хвостовая балка
    ctx.beginPath();
    ctx.moveTo(-16, -2);
    ctx.lineTo(-56, -7);
    ctx.lineTo(-56, -1);
    ctx.lineTo(-16, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Хвостовой винт
    ctx.strokeStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(-56, -4, 6, 0, Math.PI * 2);
    ctx.stroke();

    // Кабина
    ctx.fillStyle = '#111827';
    roundRectPath(ctx, -20, -10, 42, 20, 9);
    ctx.fill();
    ctx.stroke();

    // Стекло кабины
    ctx.fillStyle = '#38bdf8';
    ctx.globalAlpha = 0.65;
    roundRectPath(ctx, 4, -7, 15, 10, 4);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Несущий винт
    const rotorW = 42 + Math.sin(this.time * 42) * 14;
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.7)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-rotorW, -14);
    ctx.lineTo(rotorW, -14);
    ctx.stroke();

    // Мигающий красный огонёк
    if (Math.sin(this.time * 7) > 0) {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(-54, -9, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawHighway(ctx, W, H, roadTop, roadBottom, game) {
    const roadH = roadBottom - roadTop;

    // Бордюр / отбойник
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, roadTop - 10, W, 10);
    ctx.fillStyle = '#38bdf8';
    ctx.globalAlpha = 0.25;
    ctx.fillRect(0, roadTop - 2, W, 2);
    ctx.globalAlpha = 1;

    // Мокрый ночной асфальт
    const asphalt = ctx.createLinearGradient(0, roadTop, 0, roadBottom);
    asphalt.addColorStop(0, '#0f172a');
    asphalt.addColorStop(0.5, '#111827');
    asphalt.addColorStop(1, '#090d16');
    ctx.fillStyle = asphalt;
    ctx.fillRect(0, roadTop, W, roadH);

    // Нижняя обочина
    ctx.fillStyle = '#060a14';
    ctx.fillRect(0, roadBottom, W, H - roadBottom);
    ctx.fillStyle = 'rgba(251, 191, 36, 0.5)';
    ctx.fillRect(0, roadBottom - 3, W, 3);

    // Фонари вдоль проспекта + световые конусы и отражения
    const lampSpacing = 260;
    const lampOff = ((game.roadScroll * 0.95) % lampSpacing + lampSpacing) % lampSpacing;
    for (let lx = -lampOff; lx < W + lampSpacing; lx += lampSpacing) {
      // Столб
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(lx, roadTop - 8);
      ctx.lineTo(lx, roadTop - 92);
      ctx.lineTo(lx + 24, roadTop - 88);
      ctx.stroke();

      // Светильник
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(lx + 24, roadTop - 86, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Конус света
      const cone = ctx.createRadialGradient(lx + 24, roadTop - 82, 4, lx + 24, roadTop + 20, 125);
      cone.addColorStop(0, 'rgba(254, 240, 138, 0.22)');
      cone.addColorStop(0.5, 'rgba(254, 240, 138, 0.06)');
      cone.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(lx + 20, roadTop - 84);
      ctx.lineTo(lx - 55, roadTop + 60);
      ctx.lineTo(lx + 105, roadTop + 60);
      ctx.closePath();
      ctx.fill();

      // Отражение на мокром асфальте
      const refl = ctx.createRadialGradient(lx + 24, roadTop + 34, 4, lx + 24, roadTop + 34, 65);
      refl.addColorStop(0, 'rgba(254, 240, 138, 0.12)');
      refl.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = refl;
      ctx.fillRect(lx - 45, roadTop + 4, 140, 62);
    }

    // Разметка полос (адаптируется под 2..8 полос)
    const laneCount = Math.max(2, (game.racers && game.racers.length) || 4);
    const laneH = roadH / laneCount;
    const dashLen = 58;
    const dashGap = 48;
    const dashPeriod = dashLen + dashGap;
    const dashOff = ((game.roadScroll * 1.15) % dashPeriod + dashPeriod) % dashPeriod;

    ctx.fillStyle = 'rgba(226, 232, 240, 0.28)';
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

    // Тень
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    ctx.ellipse(0, 22, 66, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Фары вперёд
    const hl = ctx.createLinearGradient(56, 4, 175, 4);
    hl.addColorStop(0, 'rgba(254, 240, 138, 0.45)');
    hl.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = hl;
    ctx.beginPath();
    ctx.moveTo(56, -2);
    ctx.lineTo(175, -24);
    ctx.lineTo(175, 30);
    ctx.lineTo(56, 12);
    ctx.closePath();
    ctx.fill();

    // Спорткар кузов (алый металлик)
    const bodyGrad = ctx.createLinearGradient(0, -24, 0, 18);
    bodyGrad.addColorStop(0, '#f43f5e');
    bodyGrad.addColorStop(0.5, '#be123c');
    bodyGrad.addColorStop(1, '#4c0519');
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

    // Спойлер
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-62, -16, 14, 4);
    ctx.fillRect(-56, -12, 4, 10);

    // Стёкла
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(-24, -8);
    ctx.lineTo(-7, -20);
    ctx.lineTo(21, -19);
    ctx.lineTo(36, -7);
    ctx.closePath();
    ctx.fill();

    // Стоп-сигналы
    ctx.fillStyle = '#ff2a55';
    ctx.shadowColor = '#ff2a55';
    ctx.shadowBlur = 12;
    ctx.fillRect(-60, -2, 5, 9);
    ctx.shadowBlur = 0;

    // Колёса
    this._drawWheel(ctx, -34, 14, 12, this.time * 24, '#f43f5e');
    this._drawWheel(ctx, 35, 14, 12, this.time * 24, '#f43f5e');

    ctx.restore();

    // Тактический прицел «ЦЕЛЬ»
    if (phase !== 'finished') {
      const pulse = 1 + Math.sin(this.time * 7) * 0.08;
      const r = 46 * scale * pulse;
      ctx.save();
      ctx.translate(x, y - 4 * scale);
      ctx.strokeStyle = 'rgba(248, 113, 113, 0.85)';
      ctx.lineWidth = 2;

      // Уголки прицела
      const c = 11 * scale;
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => {
        ctx.beginPath();
        ctx.moveTo(sx * r, sy * (r - c));
        ctx.lineTo(sx * r, sy * r);
        ctx.lineTo(sx * (r - c), sy * r);
        ctx.stroke();
      });

      // Подпись ЦЕЛЬ + метры
      ctx.font = `800 ${Math.max(11, Math.round(12 * scale))}px Unbounded, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fca5a5';
      ctx.fillText(`ЦЕЛЬ • ${remMeters}м`, 0, -r - 8);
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

    // Световой ореол мигалок на мокром асфальте
    const haloCol = redOn ? 'rgba(239, 68, 68, 0.24)' : 'rgba(56, 189, 248, 0.28)';
    const halo = ctx.createRadialGradient(0, 12, 6, 0, 12, 92);
    halo.addColorStop(0, haloCol);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.ellipse(0, 14, 92, 32, 0, 0, Math.PI * 2);
    ctx.fill();

    // Тень под внедорожником
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.beginPath();
    ctx.ellipse(0, 24, 68, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // LED-фары (конусы света)
    const beamLen = inTurbo ? 230 : 175;
    const hl = ctx.createLinearGradient(60, 4, 60 + beamLen, 4);
    hl.addColorStop(0, inTurbo ? 'rgba(56, 189, 248, 0.55)' : 'rgba(224, 242, 254, 0.42)');
    hl.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = hl;
    ctx.beginPath();
    ctx.moveTo(60, -4);
    ctx.lineTo(60 + beamLen, -28);
    ctx.lineTo(60 + beamLen, 32);
    ctx.lineTo(60, 12);
    ctx.closePath();
    ctx.fill();

    // Нитро-аура при ТУРБО
    if (inTurbo) {
      ctx.strokeStyle = r.color;
      ctx.shadowColor = r.color;
      ctx.shadowBlur = 18;
      ctx.lineWidth = 2.5;
      roundRectPath(ctx, -64, -29, 130, 48, 12);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    // Бронированный кузов внедорожника ФСБ
    const body = ctx.createLinearGradient(0, -28, 0, 18);
    body.addColorStop(0, '#334155');
    body.addColorStop(0.32, '#111827');
    body.addColorStop(0.85, '#090d16');
    body.addColorStop(1, '#1e293b');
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
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Кенгурятник (bullbar) спереди
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(62, -6);
    ctx.lineTo(67, -3);
    ctx.lineTo(67, 13);
    ctx.lineTo(61, 14);
    ctx.stroke();

    // Тонированные стёкла
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.moveTo(-45, -10);
    ctx.lineTo(-39, -22);
    ctx.lineTo(11, -22);
    ctx.lineTo(25, -10);
    ctx.closePath();
    ctx.fill();
    // Блик на стекле
    ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.fillRect(-35, -20, 18, 8);

    // Цветная тактическая полоса отряда/игрока
    ctx.fillStyle = r.color;
    ctx.fillRect(-58, 1, 118, 4.5);

    // Белая надпись «ФСБ» на борту
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 11px Unbounded, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ФСБ', -10, -1);

    // Вспышка при нажатии ГАЗ
    if (r.tapFlash > 0.05) {
      ctx.fillStyle = `rgba(255,255,255,${(r.tapFlash * 0.28).toFixed(2)})`;
      ctx.fillRect(-58, -8, 118, 20);
    }

    // Красно-синяя мигалка на крыше
    ctx.fillStyle = '#1e293b';
    roundRectPath(ctx, -20, -32, 26, 6, 2);
    ctx.fill();

    ctx.fillStyle = redOn ? '#ff3b3b' : '#7f1d1d';
    ctx.shadowColor = '#ef4444';
    ctx.shadowBlur = redOn ? 18 : 0;
    ctx.fillRect(-19, -32, 12, 6);

    ctx.fillStyle = !redOn ? '#38bdf8' : '#0c4a6e';
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = !redOn ? 18 : 0;
    ctx.fillRect(-6, -32, 12, 6);
    ctx.shadowBlur = 0;

    // Передняя фара + задний габарит
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(58, -4, 4, 7);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-61, -5, 4, 8);

    // Литые колёса
    this._drawWheel(ctx, -37, 15, 13, r.wheelAngle, r.color);
    this._drawWheel(ctx, 37, 15, 13, r.wheelAngle, r.color);

    ctx.restore();

    // Чёткий бейдж позывного над/рядом с машиной (читается с проектора даже при 8 полосах!)
    ctx.save();
    const badgeFont = laneCount > 5 ? 11 : 13;
    ctx.font = `800 ${badgeFont}px Unbounded, sans-serif`;
    const shortName = r.name.length > 14 ? r.name.slice(0, 13) + '…' : r.name;
    const label = r.inTurbo || r.turboTimer > 0 ? `⚡ ${shortName}` : shortName;
    const tw = ctx.measureText(label).width;
    const bw = tw + 18;
    const bh = laneCount > 5 ? 20 : 24;
    const bx = x - bw / 2;
    const by = y - 48 * scale - bh * 0.4;

    ctx.fillStyle = 'rgba(7, 12, 24, 0.86)';
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 1.8;
    roundRectPath(ctx, bx, by, bw, bh, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, by + bh / 2 + 0.5);
    ctx.restore();
  }

  _drawWheel(ctx, cx, cy, rad, angle, accent) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.rotate(angle);
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(0, 0, rad * 0.56, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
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
      const y = roadTop + ((i * 73 + this.time * 40) % (roadBottom - roadTop));
      const x = W - ((this.time * (900 + i * 70) + i * 197) % (W + 240));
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

      if (p.kind === 'confetti') p.vy += 380 * dt;
      if (p.kind === 'ring') p.size += 180 * dt;

      ctx.save();
      ctx.globalAlpha = clamp(p.alpha, 0, 1);
      if (p.kind === 'smoke' || p.kind === 'flame') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'spark') {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size * 2.4, p.size * 0.7);
      } else if (p.kind === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'bill' || p.kind === 'confetti') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 0.6, -p.size * 0.35, p.size * 1.2, p.size * 0.7);
      }
      ctx.restore();
    }
  }

  _drawArrestOverlay(ctx, W, H, game) {
    if (this.arrestFlash > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${(this.arrestFlash * 0.38).toFixed(2)})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (game.phase === 'arrest') {
      ctx.save();
      ctx.translate(W / 2, H * 0.46);
      ctx.rotate(-0.07);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 6;
      roundRectPath(ctx, -270, -64, 540, 128, 16);
      ctx.fill();
      ctx.stroke();

      ctx.font = '900 58px Unbounded, sans-serif';
      ctx.fillStyle = '#ef4444';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('ЗАДЕРЖАН!', 0, -4);

      if (game.winner) {
        ctx.font = '700 18px Manrope, sans-serif';
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(`ПЕРВЫЙ НА ПЕРЕХВАТЕ: ${game.winner.name}`, 0, 40);
      }
      ctx.restore();
    }
  }
}
