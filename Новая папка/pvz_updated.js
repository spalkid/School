(() => {
  'use strict';

  // ================= ОГОРОД ЛЕТУНОВА =================
  // Мини-игра в духе Plants vs. Zombies с героями городка.
  // Защитники — герои, враги — их зомби-двойники.

  const W = 1280;
  const H = 720;
  const TAU = Math.PI * 2;

  const INK = '#261419';
  const INK_SOFT = '#4a2a25';
  const CREAM = '#f3e3bd';
  const PAPER = '#e8d0a4';
  const RED = '#ad3628';
  const RED_DEEP = '#6d1c27';
  const RUST = '#c95937';
  const TEAL = '#2b625c';
  const GOLD = '#d3a04a';
  const GOLD_BRIGHT = '#f0c877';
  const PLUM = '#76364b';
  const GREEN = '#3f6b3e';
  const GREEN_DARK = '#2e5429';
  const WHITE = '#fff8e8';
  const SKIN = '#e8b48f';
  const SKIN_ZOMBIE = '#a5c47f';
  const FONT_DISPLAY = '"Rockwell", "Bookman Old Style", Georgia, "Times New Roman", serif';
  const FONT_UI = 'Verdana, Geneva, sans-serif';

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const startScreen = document.getElementById('startScreen');
  const pauseScreen = document.getElementById('pauseScreen');
  const resultScreen = document.getElementById('resultScreen');
  const startButton = document.getElementById('startButton');
  const resumeButton = document.getElementById('resumeButton');
  const restartButton = document.getElementById('restartButton');
  const retryButton = document.getElementById('retryButton');
  const mapHud = document.getElementById('mapHud');
  const mapProgress = document.getElementById('mapProgress');
  const endlessButton = document.getElementById('endlessButton');
  const mapButton = document.getElementById('mapButton');
  const nextLevelButton = document.getElementById('nextLevelButton');
  const pauseMapButton = document.getElementById('pauseMapButton');
  const levelScreen = document.getElementById('levelScreen');
  const levelKicker = document.getElementById('levelKicker');
  const levelLocationTitle = document.getElementById('levelLocationTitle');
  const levelLocationCopy = document.getElementById('levelLocationCopy');
  const levelGrid = document.getElementById('levelGrid');
  const levelSelectionInfo = document.getElementById('levelSelectionInfo');
  const levelReward = document.getElementById('levelReward');
  const playLevelButton = document.getElementById('playLevelButton');
  const levelBackButton = document.getElementById('levelBackButton');
  const resultReward = document.getElementById('resultReward');
  const rosterScreen = document.getElementById('rosterScreen');
  const rosterGrid = document.getElementById('rosterGrid');
  const rosterInfo = document.getElementById('rosterInfo');
  const rosterStartButton = document.getElementById('rosterStartButton');
  let rosterSelection = [];
  let rosterPending = false;

  // ---------- мелкие помощники ----------

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const randInt = (a, b) => Math.floor(rand(a, b + 1));
  const pick = (list) => list[(Math.random() * list.length) | 0];
  const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const easeInOut = (t) => {
    t = clamp(t, 0, 1);
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  };

  function roundRect(g, x, y, w, h, r) {
    const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    g.beginPath();
    g.moveTo(x + rr, y);
    g.lineTo(x + w - rr, y);
    g.quadraticCurveTo(x + w, y, x + w, y + rr);
    g.lineTo(x + w, y + h - rr);
    g.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    g.lineTo(x + rr, y + h);
    g.quadraticCurveTo(x, y + h, x, y + h - rr);
    g.lineTo(x, y + rr);
    g.quadraticCurveTo(x, y, x + rr, y);
    g.closePath();
  }

  function paint(g, fill, stroke, lw) {
    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = lw === undefined ? 3 : lw;
      g.stroke();
    }
  }

  function circle(g, x, y, r, fill, stroke, lw) {
    g.beginPath();
    g.arc(x, y, Math.max(0.1, r), 0, TAU);
    paint(g, fill, stroke, lw);
  }

  function ellipsePath(g, x, y, rx, ry, rot) {
    g.beginPath();
    g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU);
  }

  function starPath(g, x, y, points, outer, inner, rot) {
    g.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 ? inner : outer;
      const a = (rot || 0) + (i * Math.PI) / points;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.closePath();
  }

  function drawText(g, text, x, y, size, color, align, weight) {
    g.font = (weight || 900) + ' ' + size + 'px ' + FONT_DISPLAY;
    g.textAlign = align || 'center';
    g.textBaseline = 'middle';
    g.fillStyle = color;
    g.fillText(text, x, y);
  }

  function drawLabel(g, text, x, y, size, color, align) {
    g.font = '700 ' + size + 'px ' + FONT_UI;
    g.textAlign = align || 'center';
    g.textBaseline = 'middle';
    g.fillStyle = color;
    g.fillText(text, x, y);
  }

  // ---------- звук ----------

  const AudioFX = {
    ctx: null,
    muted: false,
    last: {},
    init() {
      try {
        this.muted = localStorage.getItem('letunov-pvz-muted') === '1';
      } catch (e) {
        this.muted = false;
      }
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) {
          try {
            this.ctx = new AC();
          } catch (e) {
            this.ctx = null;
          }
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    },
    tone(freq, dur, type, vol, slide, delay) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime + (delay || 0);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'square';
      osc.frequency.setValueAtTime(Math.max(30, freq), now);
      if (slide) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), now + dur);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol || 0.04), now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    },
    noise(dur, vol, freq) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = freq || 800;
      filter.Q.value = 0.8;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol || 0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(now);
    },
    play(name) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const last = this.last[name] || -99;
      if (now - last < 0.055 && name !== 'star' && name !== 'boss') return;
      this.last[name] = now;
      switch (name) {
        case 'click':
          this.tone(520, 0.06, 'square', 0.03, -140);
          break;
        case 'plant':
          this.tone(240, 0.1, 'triangle', 0.055, 180);
          this.tone(480, 0.08, 'sine', 0.03, 120, 0.03);
          break;
        case 'shoot':
          this.tone(760, 0.045, 'square', 0.014, -300);
          break;
        case 'hit':
          this.noise(0.05, 0.022, 1300);
          break;
        case 'chomp':
          this.noise(0.06, 0.02, 500);
          break;
        case 'star':
          this.tone(880, 0.09, 'sine', 0.045, 160);
          this.tone(1320, 0.12, 'sine', 0.03, 120, 0.05);
          break;
        case 'mower':
          this.tone(1200, 0.09, 'triangle', 0.05, 300);
          this.tone(1500, 0.12, 'triangle', 0.04, -200, 0.08);
          break;
        case 'wave':
          this.tone(180, 0.22, 'sawtooth', 0.035, 120);
          this.tone(240, 0.26, 'triangle', 0.025, 80, 0.08);
          break;
        case 'boss':
          this.tone(90, 0.5, 'sawtooth', 0.06, -30);
          this.noise(0.4, 0.05, 240);
          break;
        case 'zap':
          this.noise(0.1, 0.03, 2400);
          this.tone(900, 0.08, 'square', 0.02, -500);
          break;
        case 'throw':
          this.tone(320, 0.08, 'triangle', 0.03, 160);
          break;
        case 'error':
          this.tone(180, 0.09, 'square', 0.03, -40);
          break;
        case 'lose':
          this.tone(300, 0.24, 'sawtooth', 0.05, -120);
          this.tone(220, 0.32, 'sawtooth', 0.045, -100, 0.22);
          this.tone(140, 0.5, 'sawtooth', 0.04, -50, 0.48);
          break;
        case 'win':
          [523, 659, 784, 1046].forEach((f, i) => {
            this.tone(f, 0.22, 'triangle', 0.05, 0, i * 0.14);
          });
          break;
        default:
          break;
      }
    },
  };

  // ---------- поле и карты ----------

  const BOARD = {
    left: 350,
    top: 158,
    cols: 9,
    rows: 5,
    cw: 98,
    ch: 94,
  };
  BOARD.right = BOARD.left + BOARD.cols * BOARD.cw;
  BOARD.bottom = BOARD.top + BOARD.rows * BOARD.ch;

  const laneY = (row) => BOARD.top + row * BOARD.ch + BOARD.ch * 0.5;
  const colX = (col) => BOARD.left + col * BOARD.cw + BOARD.cw * 0.5;
  const unitScale = (row) => 0.74 + row * 0.045;

  const PLANTS = [
    { id: 'letunov', name: 'ЛЕТУНОВ', role: 'ЗВЁЗДЫ', cost: 50, cd: 5, hp: 260, color: '#ad3628', hint: 'Даёт звёзды', unlock: null },
    { id: 'denis', name: 'ДЕНИС', role: 'ПАРТА', cost: 50, cd: 7, hp: 1450, color: '#8c6a42', hint: 'Держит удар', unlock: { type: 'hero', id: 'denis', hint: 'Школа · уровень 2', short: 'ШКОЛА · 2' } },
    { id: 'nikita', name: 'НИКИТА', role: 'ТЕЛЕФОН', cost: 100, cd: 5, hp: 300, color: '#3d5a7a', hint: 'Стреляет', unlock: null },
    { id: 'elena', name: 'ЕЛЕНА', role: 'ЛИНЕЙКА', cost: 150, cd: 8, hp: 320, color: '#76364b', hint: 'Замедляет', unlock: { type: 'hero', id: 'elena', hint: 'Школа · уровень 5', short: 'ШКОЛА · 5' } },
    { id: 'belly', name: 'БРЮХО', role: 'ТАРАН', cost: 150, cd: 12, hp: 1050, color: '#b84330', hint: 'Редкий мощный удар пузом', unlock: { type: 'belly', id: 'belly', hint: 'Цирк · уровень 3', short: 'ЦИРК · 3' } },
    { id: 'stepa', name: 'СТЕПА', role: 'МОЛНИЯ', cost: 175, cd: 10, hp: 360, color: '#2b625c', hint: 'Рикошет молнии', unlock: { type: 'hero', id: 'stepa', hint: 'Скейт-парк · уровень 4', short: 'СКЕЙТ · 4' } },
    { id: 'egor', name: 'ЕГОР', role: 'КОКОС', cost: 200, cd: 12, hp: 340, color: '#3f6b3e', hint: 'Взрыв по площади', unlock: { type: 'hero', id: 'egor', hint: 'Лес · уровень 4', short: 'ЛЕС · 4' } },
    { id: 'ksyusha', name: 'КСЮША', role: 'ВОЛОСЫ', cost: 200, cd: 8, hp: 420, color: '#a66f4c', hint: '50 урона каждые 0,5 с · радиус 3 клетки', unlock: { type: 'hero', id: 'ksyusha', hint: 'Цирк · после босса', short: 'ЦИРК · БОСС' } },
    { id: 'mine', name: 'МИНА', role: 'КАРТОФЕЛЬ', cost: 75, cd: 20, hp: 1, color: '#a77b45', hint: 'Через 7 с картошка взрывается · 750 урона', unlock: { type: 'hero', id: 'mine', hint: 'Школа · уровень 3', short: 'ШКОЛА · 3' } },
    { id: 'tatiana', name: 'ТАТЬЯНА', role: 'ПРЫЖОК', cost: 300, cd: 12, hp: 900, color: '#76534a', hint: '200 урона и отталкивание в зоне 3×3', unlock: { type: 'hero', id: 'tatiana', hint: 'Школа · после босса', short: 'ШКОЛА · БОСС' } },
    { id: 'matvey', name: 'МАТВЕЙ', role: 'ЗОМБИ-ВОИН', cost: 200, cd: 18, hp: 420, color: '#68718d', hint: 'Каждые 20 с призывает зомби; 20% — рыцарь', unlock: { type: 'hero', id: 'matvey', hint: 'Тёмный замок · уровень 5', short: 'ЗАМОК · 5' } },
    { id: 'coconutbomb', name: 'КОКОС-БОМБА', role: 'ВЗРЫВ 3×3', cost: 200, cd: 45, hp: 1, color: '#8b5a2b', hint: '1500 урона всем в зоне 3×3 · перезарядка 45 с', unlock: { type: 'hero', id: 'coconutbomb', hint: 'Лес · уровень 5', short: 'ЛЕС · 5' } },
  ];
  const PLANT_BY_ID = {};
  for (const p of PLANTS) PLANT_BY_ID[p.id] = p;

  // art — как рисовать, vehicle — транспорт, ability — дальняя атака,
  // ignorePlants — проходит сквозь растения (птицы и скейтеры).
  const ZOMBIES = {
    student: { hp: 500, speed: 18, dmg: 45, scale: 0.94, art: 'nikita', name: 'ЗОМБИ-УЧЕНИК' },
    teacher: { hp: 750, speed: 12, dmg: 50, scale: 1.0, art: 'elena', name: 'ЗОМБИ-УЧИТЕЛЬ' },
    bully: { hp: 1200, speed: 9, dmg: 60, scale: 1.08, art: 'denis', name: 'ЗОМБИ-СТАРШЕКЛАССНИК' },
    ruler: { hp: 1400, speed: 7, dmg: 90, scale: 1.05, art: 'elena', variant: 'ruler', name: 'ЗОМБИ-УЧИТЕЛЬНИЦА' },
    director: { hp: 5000, speed: 7, dmg: 110, scale: 1.32, art: 'denis', variant: 'director', name: 'ЗОМБИ-ДИРЕКТОР', boss: true, summonPool: ['student', 'teacher'] },

    clown: { hp: 500, speed: 13, dmg: 50, scale: 1.0, art: 'clown', name: 'ЗОМБИ-КЛОУН' },
    acrobat: { hp: 300, speed: 30, dmg: 40, scale: 0.9, art: 'clown', variant: 'acrobat', name: 'ЗОМБИ-АКРОБАТ', dodge: 0.18 },
    strongman: { hp: 1500, speed: 9, dmg: 70, scale: 1.22, art: 'denis', variant: 'strongman', name: 'ЗОМБИ-СИЛАЧ' },
    jester: { hp: 680, speed: 14, dmg: 55, scale: 1.02, art: 'clown', variant: 'jester', name: 'ЗОМБИ-ШУТ', reflect: true },
    ringmaster: { hp: 5500, speed: 7, dmg: 120, scale: 1.5, art: 'clown', variant: 'ringmaster', name: 'КЛОУН-ШОУМЕН', boss: true, summonPool: ['clown', 'acrobat'] },

    biker: { hp: 300, speed: 30, dmg: 45, scale: 0.95, art: 'stepa', vehicle: 'bike', name: 'ЗОМБИ-БАЙКЕР' },
    scooter: { hp: 560, speed: 20, dmg: 55, scale: 0.98, art: 'nikita', vehicle: 'scooter', turbo: true, name: 'ЗОМБИ-САМОКАТЧИК' },
    boarder: { hp: 360, speed: 28, dmg: 50, scale: 0.95, art: 'egor', vehicle: 'board', name: 'ЗОМБИ-СКЕЙТЕР' },
    motoking: { hp: 6500, speed: 9, dmg: 140, scale: 1.4, art: 'stepa', vehicle: 'bike', name: 'МОТО-КОРОЛЬ', boss: true, summonPool: ['biker', 'scooter', 'boarder'] },

    crow: { hp: 220, speed: 22, dmg: 40, scale: 0.95, art: 'crow', flying: true, ignorePlants: true, name: 'ЗОМБИ-ВОРОНА' },
    snake: { hp: 320, speed: 27, dmg: 38, scale: 0.88, art: 'snake', name: 'ЗОМБИ-ЗМЕЯ', dodge: 0.12 },
    boar: { hp: 950, speed: 14, dmg: 75, scale: 1.14, art: 'boar', turbo: true, name: 'ЗОМБИ-КАБАН' },
    wolf: { hp: 600, speed: 25, dmg: 55, scale: 1.0, art: 'wolf', name: 'ЗОМБИ-ВОЛК' },
    bear: { hp: 2100, speed: 10, dmg: 85, scale: 1.25, art: 'bear', name: 'ЗОМБИ-МЕДВЕДЬ' },
    bearboss: { hp: 9000, speed: 7, dmg: 160, scale: 1.8, art: 'bear', variant: 'shaman', name: 'МЕДВЕДЬ-ШАМАН', boss: true, summonPool: ['wolf', 'crow'] },

    zombieletunov: { hp: 11000, speed: 6, dmg: 160, scale: 1.5, art: 'letunov', name: 'ЗОМБИ-ЛЕТУНОВ', boss: true, summonPool: ['student', 'clown', 'biker', 'wolf'] },
    castleghoul: { hp: 850, speed: 11, dmg: 65, scale: 1.0, art: 'denis', variant: 'knight', name: 'ЗОМБИ-РЫЦАРЬ' },
    darkknight: { hp: 8200, speed: 7, dmg: 145, scale: 1.48, art: 'denis', variant: 'knight', name: 'ЧЁРНЫЙ РЫЦАРЬ', boss: true, summonPool: ['castleghoul', 'castleghoul', 'darkguard'] },
    darkguard: { hp: 1450, speed: 8, dmg: 90, scale: 1.1, art: 'denis', variant: 'director', name: 'ЗОМБИ-СТРАЖ' },
    zombielord: { hp: 10500, speed: 6, dmg: 165, scale: 1.58, art: 'letunov', variant: 'king', name: 'КОРОЛЬ-ЗОМБИ', boss: true, summonPool: ['darkguard', 'castleghoul'] },
    matveyking: { hp: 18000, speed: 5, dmg: 190, scale: 1.72, art: 'letunov', variant: 'king', name: 'КОРОЛЬ ЗОМБИ МАТВЕЙ', boss: true, summonPool: ['darkguard', 'castleghoul', 'darkknight'] },
    allyzombie: { hp: 620, speed: 20, dmg: 90, scale: 0.92, art: 'nikita', name: 'СВОЙ ЗОМБИ', ally: true },
    allyknight: { hp: 1450, speed: 15, dmg: 170, scale: 1.08, art: 'denis', variant: 'knight', name: 'СВОЙ ЗОМБИ-РЫЦАРЬ', ally: true },
  };

  const LOCATIONS = [
    {
      id: 'school',
      name: 'ШКОЛА',
      mapName: 'ШКОЛА №53',
      kicker: 'Начальная локация',
      levels: 10,
      x: 256,
      y: 508,
      color: '#b98b58',
      accent: '#8c6a42',
      copy: 'Звонок захвачен. По двору бродят зомби-ученики, учителя и строгая учительница с линейкой, а на колокольне уселся директор. Это начальная локация: здесь открываются Денис и Елена Гурьевна.',
      pool: ['student', 'teacher', 'bully', 'ruler'],
      boss: 'director',
      waveNames: ['ПЕРВАЯ ПЕРЕМЕНА', 'ШКОЛЬНЫЙ ДВОР', 'УЧИТЕЛЬСКАЯ', 'БОЛЬШАЯ ПЕРЕМЕНА', 'ПОСЛЕДНИЙ ЗВОНОК'],
    },
    {
      id: 'circus',
      name: 'ЦИРК',
      mapName: 'ЦИРК ЛЕТУНОВА',
      kicker: 'Самая короткая кампания · 6 уровней',
      levels: 6,
      x: 520,
      y: 414,
      color: '#a5332c',
      accent: '#d3a04a',
      copy: 'Здесь хранилась звезда. Теперь арена захвачена клоунами, акробатами и силачами, а на арену выкатился зомби-шут: он крутится и отражает выстрелы обратно в растения. Награда за цирк — ускоренные звёзды и новая карта «Брюхо».',
      pool: ['clown', 'acrobat', 'strongman', 'jester'],
      boss: 'ringmaster',
      waveNames: ['ПРЕДСТАВЛЕНИЕ', 'АРЕНА СМЕХА', 'СМЕРТЕЛЬНЫЙ НОМЕР', 'ФИНАЛЬНЫЙ ПОКЛОН'],
    },
    {
      id: 'skate',
      name: 'СКЕЙТ-ПАРК',
      mapName: 'СКЕЙТ-ПАРК',
      kicker: 'Скорость и транспорт · 10 уровней',
      levels: 10,
      x: 812,
      y: 516,
      color: '#2b625c',
      accent: '#6f9a8c',
      copy: 'Следы звезды ведут через рампы. Байкеры, самокатчики и скейтеры несутся к школе. Пройди парк и открой Степу с рикошетной молнией.',
      pool: ['biker', 'scooter', 'boarder'],
      boss: 'motoking',
      waveNames: ['РАЗМИНКА', 'СКОРОСТНОЙ СПУСК', 'ТРАССА', 'ФИНИШНАЯ ПРЯМАЯ', 'ГРАН-ПРИ'],
    },
    {
      id: 'forest',
      name: 'ЛЕС',
      mapName: 'ЛЕС ЕГОРА',
      kicker: 'Финал кампании · 10 уровней',
      levels: 10,
      x: 1084,
      y: 388,
      color: '#3f6b3e',
      accent: '#6c9a5e',
      copy: 'Звезда упала где-то здесь. Вороны, змеи, кабаны, волки и медведи охраняют её гнездо. Открой Егора с кокосами, сними медведя-шамана и запусти бесконечный режим.',
      pool: ['crow', 'snake', 'boar', 'wolf', 'bear'],
      boss: 'bearboss',
      waveNames: ['ТИХАЯ ЧАЩА', 'ВОРОНЬЯ СТАЯ', 'ВОЛЧЬЯ ТРОПА', 'БЕРЛОГА', 'ЗВЁЗДНОЕ ГНЕЗДО'],
    },
    {
      id: 'darkcastle',
      name: 'ТЁМНЫЙ ЗАМОК',
      mapName: 'ЗАМОК МАТВЕЯ',
      kicker: 'Последняя локация · 15 уровней',
      levels: 15,
      x: 1110,
      y: 170,
      color: '#45465c',
      accent: '#a5a0c9',
      copy: 'За чёрными стенами живёт король зомби Матвей. Его охраняют рыцари, стражи и короли. На 5 уровне ждёт Чёрный рыцарь, на 10 — Король зомби, а на 15 — сам Матвей.',
      pool: ['castleghoul', 'darkguard', 'wolf', 'bear'],
      boss: 'matveyking',
      waveNames: ['ЗАМКОВЫЙ ДВОР', 'ТЁМНЫЕ КАЗЕМАТЫ', 'РЫЦАРСКИЙ ЗАЛ', 'КОРОЛЕВСКАЯ СТРАЖА'],
    },
  ];
  const LOCATION_BY_ID = {};
  for (const loc of LOCATIONS) LOCATION_BY_ID[loc.id] = loc;

  const ENDLESS_BOSSES = ['director', 'ringmaster', 'motoking', 'bearboss', 'zombieletunov'];
  const STAR_INTERVALS = [10.6, 9.0, 7.6];

  // Награды за конкретные уровни. Финалы локаций отдельно открывают следующую локацию.
  const LEVEL_REWARDS = {
    'school:2': 'Новый герой: Денис — парта-щит.',
    'school:3': 'Новый герой: Мина — картофельная ловушка.',
    'school:5': 'Новый герой: Елена Гурьевна — линейка с замедлением.',
    'school:10': 'Босс повержен! Открыты Летунов и Татьяна. Открыта локация «Цирк».',
    'circus:2': 'Улучшение Летунова: звёзды появляются чаще (1/2).',
    'circus:3': 'Новая карта: Летунов-брюхо. Редкий удар пузом с большим уроном.',
    'circus:4': 'Улучшение Летунова: звёзды появляются ещё чаще (2/2).',
    'circus:6': 'Босс цирка повержен! Открыта Ксюша. Открыта локация «Скейт-парк».',
    'skate:4': 'Новый герой: Степа — молния с рикошетом.',
    'skate:10': 'Открыта локация «Лес».',
    'forest:4': 'Новый герой: Егор — кокосы со взрывом и сплешем.',
    'forest:5': 'Открыта кокосовая бомба — 1500 урона в зоне 3×3.',
    'forest:10': 'Открыт бесконечный режим. Кампания пройдена!',
    'darkcastle:5': 'Новый защитник: Матвей призывает зомби на свою сторону.',
    'darkcastle:15': 'Король зомби Матвей повержен! Кампания завершена.',
  };

  const CARD = { x: 14, y: 10, w: 58, h: 104, gap: 3 };
  const DEFAULT_DECK_SIZE = 4;
  function deckLimit() { return locationUnlocked('skate') ? 5 : DEFAULT_DECK_SIZE; }
  const cardRect = (i) => ({ x: CARD.x + i * (CARD.w + CARD.gap), y: CARD.y, w: CARD.w, h: CARD.h });
  const SHOVEL = { x: 620, y: 20, w: 48, h: 62 };
  const STAR_PANEL = { x: 1016, y: 14, w: 162, h: 86 };
  const PAUSE_BTN = { x: 1190, y: 18, w: 34, h: 34 };
  const MUTE_BTN = { x: 1230, y: 18, w: 34, h: 34 };
  const SPEED_BTN = { x: 1110, y: 106, w: 68, h: 30 };

  // ---------- прогресс кампании ----------

  const SAVE_KEY = 'letunov-pvz-campaign-v1';
  const DEFAULT_PROGRESS = {
    best: { school: 0, circus: 0, skate: 0, forest: 0, darkcastle: 0 },
    heroes: { letunov: false, nikita: true },
    belly: false,
    starUpgrade: 0,
    endless: false,
    endlessBest: 0,
  };

  function loadProgress() {
    const data = JSON.parse(JSON.stringify(DEFAULT_PROGRESS));
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return data;
      const saved = JSON.parse(raw);
      if (saved && saved.best) {
        for (const loc of LOCATIONS) {
          const v = parseInt(saved.best[loc.id], 10);
          data.best[loc.id] = clamp(Number.isFinite(v) ? v : 0, 0, loc.levels);
        }
      }
      if (saved && saved.heroes) {
        for (const id of ['letunov','nikita','denis','elena','stepa','egor','ksyusha','mine','tatiana','matvey','coconutbomb']) {
          if (saved.heroes[id]) data.heroes[id] = true;
        }
      }
      data.belly = !!(saved && saved.belly);
      data.starUpgrade = clamp(parseInt(saved && saved.starUpgrade, 10) || 0, 0, 2);
      data.endlessBest = Math.max(0, parseInt(saved && saved.endlessBest, 10) || 0);
      data.endless = !!(saved && saved.endless);
    } catch (e) {
      // битое сохранение — начинаем кампанию заново
    }
    return data;
  }

  let progress = loadProgress();

  function saveProgress() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(progress));
    } catch (e) {
      // без сохранения
    }
  }

  function locationUnlocked(id) {
    const index = LOCATIONS.findIndex((loc) => loc.id === id);
    if (index <= 0) return true;
    const prev = LOCATIONS[index - 1];
    return progress.best[prev.id] >= prev.levels;
  }

  function plantUnlocked(def) {
    if (!def) return false;
    if (!def.unlock) return true;
    if (def.unlock.type === 'hero') return !!progress.heroes[def.unlock.id];
    if (def.unlock.type === 'belly') return progress.belly;
    return false;
  }

  function levelUnlocked(loc, level) {
    if (!locationUnlocked(loc.id)) return false;
    return level <= Math.min(loc.levels, progress.best[loc.id] + 1);
  }

  function rewardTextFor(loc, level) {
    return LEVEL_REWARDS[loc.id + ':' + level] || '';
  }

  function refreshProgressUnlocks() {
    const bestSchool = progress.best.school;
    const bestCircus = progress.best.circus;
    const bestSkate = progress.best.skate;
    const bestForest = progress.best.forest;
    if (bestSchool >= 2) progress.heroes.denis = true;
    progress.heroes.mine = bestSchool >= 3;
    progress.heroes.letunov = bestSchool >= 10;
    progress.heroes.tatiana = bestSchool >= 10;
    if (bestSchool >= 5) progress.heroes.elena = true;
    progress.heroes.ksyusha = bestCircus >= 6;
    if (bestCircus >= 2) progress.starUpgrade = Math.max(progress.starUpgrade, 1);
    if (bestCircus >= 3) progress.belly = true;
    if (bestCircus >= 4) progress.starUpgrade = Math.max(progress.starUpgrade, 2);
    if (bestSkate >= 4) progress.heroes.stepa = true;
    if (bestForest >= 4) progress.heroes.egor = true;
    if (bestForest >= 10) progress.endless = true;
    if (bestForest >= 5) progress.heroes.coconutbomb = true;
    if ((progress.best.darkcastle || 0) >= 5) progress.heroes.matvey = true;
    saveProgress();
  }
  refreshProgressUnlocks();

  // ---------- состояние карты ----------

  let SCREEN = 'start';
  let currentLocId = null;
  let selectedLocId = 'school';
  let selectedLevel = 1;
  let lastRun = null;
  const MAP_KEYS = Object.create(null);
  const MAP = {
    hero: { x: 342, y: 586 },
    target: null,
    targetNode: null,
    facing: 1,
    moving: false,
    near: null,
    hover: null,
    enabled: false,
    t: 0,
    toast: null,
  };

  function showToast(text, life) {
    MAP.toast = { text: text, t: 0, life: life || 3.6 };
  }

  function clearedLevels() {
    let total = 0;
    for (const loc of LOCATIONS) total += progress.best[loc.id];
    return total;
  }

  function updateMapHud() {
    if (!mapProgress) return;
    const heroCount = Object.keys(progress.heroes).filter((id) => progress.heroes[id]).length;
    const total = LOCATIONS.reduce((sum, loc) => sum + loc.levels, 0);
    let text = 'Герои: <b>' + heroCount + ' / 6</b> · уровни: <b>' + clearedLevels() + ' / ' + total + '</b>';
    if (progress.endless) text += ' · рекорд ∞: <b>' + (progress.endlessBest || 0) + '</b>';
    text += '<br>' + LOCATIONS.map((loc) =>
      (locationUnlocked(loc.id) ? '' : '🔒') + loc.name + ' ' + progress.best[loc.id] + '/' + loc.levels
    ).join(' · ');
    mapProgress.innerHTML = text;
    if (endlessButton) endlessButton.hidden = !progress.endless;
  }

  function enterMap(locId) {
    SCREEN = 'map';
    hideOverlays();
    if (G) {
      G.started = false;
      G.paused = false;
    }
    if (mapHud) mapHud.hidden = false;
    MAP.enabled = true;
    MAP.target = null;
    MAP.targetNode = null;
    MAP.moving = false;
    MAP.near = null;
    MAP.hover = null;
    for (const key of Object.keys(MAP_KEYS)) MAP_KEYS[key] = false;
    if (locId) {
      const loc = LOCATION_BY_ID[locId];
      if (loc) {
        currentLocId = loc.id;
        MAP.hero.x = clamp(loc.x + 104, 70, 1210);
        MAP.hero.y = clamp(loc.y + 30, 286, 646);
      }
    }
    updateMapHud();
    canvas.style.cursor = 'default';
  }

  function startCampaign() {
    AudioFX.init();
    enterMap();
    AudioFX.play('wave');
    if (!progress.best.school && !progress.best.circus && !progress.best.skate && !progress.best.forest) {
      showToast('Звезда упала у школы. Начни с первого уровня — там открываются Денис и Елена.', 5);
    } else {
      showToast('Поход продолжается. Выбери локацию и уровень.', 3.6);
    }
  }

  function openLevelSelect(locId) {
    const loc = LOCATION_BY_ID[locId];
    if (!loc) return;
    if (!locationUnlocked(loc.id)) {
      const index = LOCATIONS.findIndex((l) => l.id === loc.id);
      const prev = LOCATIONS[index - 1];
      showToast('«' + loc.name + '» закрыта. Сначала пройди «' + prev.name + '».', 3.4);
      AudioFX.play('error');
      return;
    }
    selectedLocId = loc.id;
    const best = progress.best[loc.id];
    selectedLevel = best >= loc.levels ? loc.levels : best + 1;
    SCREEN = 'levels';
    hideOverlays();
    if (mapHud) mapHud.hidden = true;
    if (levelScreen) levelScreen.classList.remove('hidden');
    levelKicker.textContent = loc.kicker;
    levelLocationTitle.textContent = loc.mapName;
    levelLocationCopy.textContent = loc.copy;
    renderLevelGrid();
    AudioFX.play('click');
  }

  function selectLevel(level) {
    const loc = LOCATION_BY_ID[selectedLocId];
    if (!loc) return;
    if (!levelUnlocked(loc, level)) {
      AudioFX.play('error');
      return;
    }
    selectedLevel = level;
    renderLevelGrid();
    AudioFX.play('click');
  }

  function levelEnemyLine(loc, level) {
    const waves = buildLevelWaves(loc, level);
    const seen = [];
    for (const wave of waves) {
      for (const id of wave.pool) {
        if (seen.indexOf(id) === -1) seen.push(id);
      }
    }
    const names = seen.map((id) => ZOMBIES[id].name).join(' · ');
    const bossKind = loc.id === 'darkcastle' ? (level === 5 ? 'darkknight' : level === 10 ? 'zombielord' : level === 15 ? 'matveyking' : null) : (level === loc.levels ? loc.boss : null);
    const boss = bossKind ? ' БОСС: ' + ZOMBIES[bossKind].name + '.' : '';
    return 'Враги: ' + names + '. Волн: ' + waves.length + '.' + boss;
  }

  function renderLevelGrid() {
    if (!levelGrid) return;
    const loc = LOCATION_BY_ID[selectedLocId];
    if (!loc) return;
    levelGrid.innerHTML = '';
    for (let level = 1; level <= loc.levels; level++) {
      const unlocked = levelUnlocked(loc, level);
      const done = level <= progress.best[loc.id];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'level-node' +
        (done ? ' is-done' : '') +
        (level === selectedLevel ? ' is-selected' : '') +
        (unlocked ? '' : ' is-locked') +
        (level === loc.levels ? ' is-boss' : '');
      btn.disabled = !unlocked;
      btn.setAttribute('aria-label', 'Уровень ' + level + (unlocked ? '' : ' закрыт'));
      const mark = document.createElement('span');
      mark.className = 'level-mark';
      mark.textContent = done ? 'ПРОЙДЕН' : level === loc.levels ? 'БОСС' : unlocked ? 'УРОВЕНЬ' : 'ЗАКРЫТ';
      btn.appendChild(document.createTextNode(String(level)));
      btn.appendChild(mark);
      btn.addEventListener('click', () => selectLevel(level));
      levelGrid.appendChild(btn);
    }
    const boss = selectedLevel === loc.levels;
    levelSelectionInfo.innerHTML = '<b>Уровень ' + selectedLevel + (boss ? ' · босс' : '') + '</b>' + levelEnemyLine(loc, selectedLevel);
    const reward = rewardTextFor(loc, selectedLevel);
    if (!levelUnlocked(loc, selectedLevel)) {
      levelReward.textContent = 'Уровень закрыт: пройди предыдущий.';
      playLevelButton.disabled = true;
    } else if (selectedLevel <= progress.best[loc.id]) {
      levelReward.textContent = reward ? 'Награда уже получена: ' + reward : 'Уровень уже пройден. Можно переиграть.';
      playLevelButton.disabled = false;
    } else {
      levelReward.textContent = reward ? 'Награда: ' + reward : 'Без особой награды, но путь к финалу локации стал короче.';
      playLevelButton.disabled = false;
    }
  }

  function playSelectedLevel() {
    const loc = LOCATION_BY_ID[selectedLocId];
    if (!loc || !levelUnlocked(loc, selectedLevel)) {
      AudioFX.play('error');
      return;
    }
    startBattle(loc.id, selectedLevel, 'campaign');
  }

  function restartBattle() {
    if (!lastRun) {
      enterMap();
      return;
    }
    if (lastRun.mode === 'endless') startEndless();
    else startBattle(lastRun.locId, lastRun.level, 'campaign');
  }

  function gameWaveCount() {
    return G.mode === 'endless' ? Infinity : G.waves.length;
  }

  function saveBestEndless(wave) {
    if (wave > progress.endlessBest) {
      progress.endlessBest = wave;
      saveProgress();
      updateMapHud();
    }
  }

  function emptyGame() {
    return {
      started: false,
      paused: false,
      over: false,
      won: false,
      resultShown: false,
      resultT: 0,
      time: 0,
      stars: 100,
      kills: 0,
      prep: 12,
      wave: -1,
      waveActive: false,
      waveLabel: '',
      between: 0,
      banner: null,
      plants: [],
      zombies: [],
      shots: [],
      effects: [],
      particles: [],
      drops: [],
      texts: [],
      mowers: [],
      selected: null,
      shovel: false,
      hover: { row: -1, col: -1 },
      deny: null,
      toast: null,
      cooldowns: {},
      spawnQueue: [],
      spawnT: 0,
      skyT: 5,
      boss: null,
      shake: 0,
      flash: 0,
      resultStats: null,
      mouse: { x: -99, y: -99 },
      mode: 'campaign',
      locId: 'school',
      level: 1,
      waves: [],
      enemyHpMul: 1,
      enemySpeedMul: 1,
      rewards: [],
      nextLevel: null,
      nextLocId: null,
      currentBossKind: null,
      deckIds: [],
      waveTimer: 0,
      waveTime: 0,
      stallTime: 0,
      speedMultiplier: 1,
    };
  }

  // ---------- состояние боя ----------

  let G = emptyGame();

  function newGame(config) {
    const cfg = config || {};
    const loc = LOCATION_BY_ID[cfg.locId] || LOCATIONS[0];
    const level = clamp(cfg.level || 1, 1, loc.levels);
    G = emptyGame();
    G.mode = cfg.mode || 'campaign';
    G.locId = loc.id;
    G.level = level;
    G.prep = 20;
    G.stars = cfg.mode === 'endless' ? 150 : 100 + (level - 1) * 14;
    G.waves = cfg.mode === 'endless' ? [] : buildLevelWaves(loc, level);
    const locTier = Math.max(0, LOCATIONS.findIndex((l) => l.id === loc.id));
    const locProgress = clamp((level - 1) / Math.max(1, loc.levels - 1), 0, 1);
    // HP и скорость врагов растут и от уровня, и от номера локации.
    G.enemyHpMul = cfg.mode === 'endless' ? 1
      : 1 + (level - 1) * 0.07 + Math.pow(locProgress, 1.35) * (0.35 + locTier * 0.18);
    G.enemySpeedMul = cfg.mode === 'endless' ? 1
      : 1 + (level - 1) * 0.01 + locProgress * locTier * 0.012;
    for (const p of PLANTS) G.cooldowns[p.id] = 0;
    for (let r = 0; r < BOARD.rows; r++) {
      G.mowers.push({ row: r, x: 340, active: false, used: false, t: 0 });
    }
    return G;
  }

  function startBattle(locId, level, mode) {
    AudioFX.init();
    currentLocId = locId;
    lastRun = { locId: locId, level: level, mode: mode || 'campaign' };
    newGame({ locId: locId, level: level, mode: mode || 'campaign' });
    G.started = false;
    G.skyT = 4.5;
    SCREEN = 'battle';
    hideOverlays();
    if (mapHud) mapHud.hidden = true;
    if (lastRun && lastRun.deckIds) G.deckIds = lastRun.deckIds.slice();
    openRosterSelection();
    const loc = LOCATION_BY_ID[locId] || LOCATIONS[0];
    if (G.mode === 'endless') {
      showBanner('БЕСКОНЕЧНЫЙ РЕЖИМ', 'ДЕРЖИСЬ КАК МОЖНО ДОЛЬШЕ', 2.8);
    } else {
      showBanner(loc.name + ' · УРОВЕНЬ ' + level, loc.waveNames[0] || 'ОБОРОНА', 2.6);
    }
    AudioFX.play('wave');
  }

  function openRosterSelection() {
    if (!rosterScreen || !rosterGrid) { G.started = true; return; }
    rosterPending = true;
    const maxSlots = deckLimit();
    const unlocked = PLANTS.filter(plantUnlocked);
    const defaults = (G.deckIds && G.deckIds.length ? G.deckIds : unlocked.slice(0, maxSlots).map(p => p.id))
      .filter(id => unlocked.some(p => p.id === id)).slice(0, maxSlots);
    rosterSelection = defaults.length ? defaults : unlocked.slice(0, maxSlots).map(p => p.id);
    rosterGrid.innerHTML = '';
    for (const def of PLANTS) {
      const available = plantUnlocked(def);
      const chosen = rosterSelection.includes(def.id);
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'roster-choice' + (chosen ? ' is-picked' : '') + (!available ? ' is-locked' : '');
      item.disabled = !available;
      item.innerHTML = '<strong>' + def.name + '</strong><span>' + (available ? def.role + ' · ' + def.cost + '★' : (def.unlock?.hint || 'ЗАКРЫТО')) + '</span>';
      item.addEventListener('click', () => {
        if (rosterSelection.includes(def.id)) rosterSelection = rosterSelection.filter(id => id !== def.id);
        else if (rosterSelection.length < maxSlots) rosterSelection.push(def.id);
        else { rosterInfo.textContent = 'Можно выбрать максимум ' + maxSlots + ' персонажей.'; AudioFX.play('error'); return; }
        openRosterSelectionRender(maxSlots);
      });
      rosterGrid.appendChild(item);
    }
    rosterInfo.textContent = 'Выбрано ' + rosterSelection.length + ' / ' + maxSlots + ' · ' + (maxSlots === 5 ? '5-й слот открыт в скейт-парке' : 'Ещё один слот откроется в скейт-парке');
    rosterScreen.classList.remove('hidden');
    openRosterSelectionRender(maxSlots);
  }

  function openRosterSelectionRender(maxSlots) {
    if (!rosterGrid) return;
    const buttons = rosterGrid.querySelectorAll('.roster-choice');
    buttons.forEach((button, index) => {
      const def = PLANTS[index];
      button.classList.toggle('is-picked', rosterSelection.includes(def.id));
    });
    rosterInfo.textContent = 'Выбрано ' + rosterSelection.length + ' / ' + maxSlots + ' · ' + (maxSlots === 5 ? '5-й слот открыт в скейт-парке' : '5-й слот откроется в скейт-парке');
    if (rosterStartButton) rosterStartButton.disabled = rosterSelection.length === 0;
  }

  function confirmRoster() {
    if (!rosterSelection.length) return;
    G.deckIds = rosterSelection.slice();
    if (lastRun) lastRun.deckIds = G.deckIds.slice();
    G.started = true;
    rosterPending = false;
    rosterScreen.classList.add('hidden');
    showBanner('ОТРЯД СОБРАН', G.deckIds.length + ' ПЕРСОНАЖА В КОМАНДЕ', 2.2);
    AudioFX.play('wave');
  }

  function startEndless() {
    if (!progress.endless) {
      showToast('Бесконечный режим откроется после леса.', 3);
      AudioFX.play('error');
      return;
    }
    startBattle(currentLocId || 'forest', 1, 'endless');
  }

  function buildLevelWaves(loc, level) {
    const locTier = Math.max(0, LOCATIONS.findIndex((l) => l.id === loc.id));
    const bossLevel = loc.id === 'darkcastle' ? level % 5 === 0 : level === loc.levels;
    const wavesCount = bossLevel ? 4 : level <= 3 ? 3 : 4;
    const levelProgress = clamp((level - 1) / Math.max(1, loc.levels - 1), 0, 1);

    // Чем дальше локация и чем выше уровень, тем больше зомби в волне.
    // На первом уровне каждой локации бонуса нет — он остаётся лёгким.
    const levelBonus = Math.round((level - 1) * (0.5 + locTier * 0.1));
    const lateBonus = Math.round(Math.pow(levelProgress, 1.4) * (1 + locTier * 1.3));
    const bonus = levelBonus + lateBonus;

    // Слабые зомби появляются первыми, сильные — только на поздних уровнях.
    // В цирке шут появляется с 4 уровня, в лесу новые звери — постепенно.
    let poolLimit;
    if (level <= 1) poolLimit = 1;
    else if (level <= 3) poolLimit = 2;
    else if (loc.id === 'forest') poolLimit = level <= 6 ? 4 : loc.pool.length;
    else if (loc.id === 'circus') poolLimit = loc.pool.length;
    else poolLimit = level <= 6 ? Math.min(3, loc.pool.length) : loc.pool.length;
    const pool = loc.pool.slice(0, Math.max(1, poolLimit));

    // Базовое число зомби в волнах. Первые волны всегда разбиты на отряды:
    // 2 зомби → пауза 10 секунд → ещё 2 зомби.
    const baseTotals = [4, 4, 6, 8];
    const waves = [];
    for (let i = 0; i < wavesCount; i++) {
      const bossWave = bossLevel && i === wavesCount - 1;
      // Первая волна всегда лёгкая и даёт время «раскачаться»: 2 зомби,
      // через 10 секунд ещё 2. Бонус сложности идёт только в следующие волны.
      const waveBonusShare = [0, 0.2, 0.8, 1.15][Math.min(i, 3)];
      let total = baseTotals[Math.min(i, baseTotals.length - 1)] + Math.round(bonus * waveBonusShare);
      // На босс-волне часть слотов занимает сам босс.
      if (bossWave) total = Math.max(4, Math.round(total * 0.7) + 2);
      const gap = clamp(2.7 - level * 0.05 - i * 0.06, 1.5, 2.7);
      const groupDelay = i === 0 ? 10
        : clamp(10 - i * 0.8 - Math.max(0, level - 3) * 0.15, 5.5, 10);

      let parts;
      if (i >= 2) {
        // 3-я и 4-я волны идут плавным потоком: тройка зомби,
        // через ~2 секунды ещё тройка, потом ещё — без длинных пауз.
        const counts = [];
        let left = total;
        while (left > 0) {
          const take = Math.min(3, left);
          counts.push(take);
          left -= take;
        }
        parts = counts.map((count, g) => ({
          pool: g === 0 ? [pool[0]] : pool,
          count: count,
          gap: 0.9,
          delay: g === 0 ? 0 : 2.2,
        }));
      } else {
        // 1-я волна — 2 + 2 с паузой 10 секунд, 2-я — два отряда поменьше.
        const groups = 2;
        const counts = [];
        let left = total;
        for (let g = 0; g < groups; g++) {
          const remain = groups - g;
          const take = g === groups - 1 ? left : Math.max(1, Math.round(left / remain));
          counts.push(take);
          left -= take;
        }
        parts = counts.map((count, g) => ({
          pool: i === 0 ? [pool[0]] : g === 0 ? [pool[0]] : pool,
          count: count,
          gap: gap,
          delay: g === 0 ? 0 : groupDelay,
        }));
      }

      const bossKind = !bossWave ? null
        : loc.id === 'darkcastle'
          ? (level === 5 ? 'darkknight' : level === 10 ? 'zombielord' : 'matveyking')
          : loc.boss;
      waves.push({
        label: loc.waveNames[i % loc.waveNames.length],
        pool: pool,
        count: total,
        gap: gap,
        parts: parts,
        boss: bossKind,
        bossName: bossKind ? ZOMBIES[bossKind].name : null,
      });
    }
    return waves;
  }

  function buildEndlessWave(index) {
    const pools = ['student', 'teacher', 'bully', 'ruler', 'clown', 'acrobat', 'strongman', 'jester', 'biker', 'scooter', 'boarder', 'crow', 'snake', 'boar', 'wolf', 'bear'];
    const bossWave = index > 0 && index % 5 === 4;
    const poolSize = Math.min(pools.length, 3 + Math.floor(index / 2));
    const pool = pools.slice(0, poolSize);
    const count = index === 0 ? 2 : index === 1 ? 3 : Math.min(18, 4 + Math.floor(index * 1.2));
    const gap = clamp(3.2 - index * 0.06, 1.4, 3.2);
    const parts = index >= 2
      ? [
          { pool: [pool[0]], count: Math.max(1, Math.floor(count * 0.35)), gap: gap * 1.08 },
          { pool: pool.slice(1), count: Math.max(1, count - Math.floor(count * 0.35)), gap: gap },
        ]
      : [{ pool: pool, count: count, gap: gap }];
    return {
      label: 'ВОЛНА ' + (index + 1),
      pool: pool,
      count: count,
      gap: gap,
      parts: parts,
      boss: bossWave ? ENDLESS_BOSSES[Math.floor(index / 5) % ENDLESS_BOSSES.length] : null,
      bossName: bossWave ? ZOMBIES[ENDLESS_BOSSES[Math.floor(index / 5) % ENDLESS_BOSSES.length]].name : null,
      endless: true,
    };
  }

  function letunovStarInterval() {
    return STAR_INTERVALS[clamp(progress.starUpgrade, 0, 2)] || STAR_INTERVALS[0];
  }


  function hideOverlays() {
    startScreen.classList.add('hidden');
    if (rosterScreen) rosterScreen.classList.add('hidden');
    pauseScreen.classList.add('hidden');
    resultScreen.classList.add('hidden');
    const levelScreen = document.getElementById('levelScreen');
    if (levelScreen) levelScreen.classList.add('hidden');
  }

  function showBanner(title, sub, life) {
    G.banner = {
      title: title,
      sub: sub || '',
      t: 0,
      life: life || 2.6,
    };
  }

  function formatTime(seconds) {
    const s = Math.max(0, Math.floor(seconds));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }

  // ---------- волны ----------

  function startWave(index) {
    if (!G || G.over) return;
    const def = G.mode === 'endless' ? buildEndlessWave(index) : G.waves[index];
    if (!def) return;
    G.wave = index;
    G.waveActive = true;
    G.waveLabel = def.label;
    G.prep = 0;
    G.between = 0;
    G.waveTimer = 0;
    G.waveTime = 0;
    G.stallTime = 0;
    G.spawnQueue = [];
    G.spawnT = 1.15;
    if (def.boss) {
      showBanner(def.bossName || 'БОСС', 'ПОСЛЕДНЯЯ ВОЛНА', 3.4);
      AudioFX.play('boss');
      spawnZombie(def.boss, 2, 1270);
    } else {
      showBanner(G.mode === 'endless' ? 'ВОЛНА ' + (index + 1) : 'ВОЛНА ' + (index + 1), def.label, 2.4);
      AudioFX.play('wave');
    }
    const parts = def.parts || [{ pool: def.pool, count: def.count, gap: def.gap }];
    let n = 0;
    let prevEntry = null;
    for (const part of parts) {
      // part.delay — пауза после предыдущего отряда (например, 10 секунд
      // перед второй группой зомби), а не между зомби внутри отряда.
      if (prevEntry && part.delay) prevEntry.gap = part.delay * rand(0.94, 1.06);
      for (let k = 0; k < part.count; k++) {
        const kind = pick(part.pool);
        const row = (n * 2 + randInt(0, 1)) % BOARD.rows;
        const entry = {
          kind: kind,
          row: row,
          gap: part.gap * rand(0.78, 1.18),
        };
        G.spawnQueue.push(entry);
        prevEntry = entry;
        n++;
      }
    }
  }

  function updateSpawner(dt) {
    if (!G.spawnQueue.length) return;
    G.spawnT -= dt;
    if (G.spawnT > 0) return;
    const next = G.spawnQueue.shift();
    spawnZombie(next.kind, next.row, 1272 + rand(0, 60));
    G.spawnT = next.gap;
  }

  const WAVE_STALL_LIMIT = 30;      // секунд после выхода всех зомби
  const EARLY_ADVANCE_ENEMIES = 3;  // осталось 2-3 врага — пора выпускать следующую волну

  function checkWaveEnd() {
    if (!G.started || G.over || !G.waveActive) return;
    // Волна не может закончиться, пока не вышли все запланированные зомби.
    if (G.spawnQueue.length) return;
    const living = G.zombies.filter((z) => !z.ally && z.dying <= 0);

    if (!living.length) {
      // Полная зачистка волны — обычный сценарий.
      G.waveActive = false;
      G.between = 0;
      if (G.mode === 'endless') {
        G.stars = Math.min(999, G.stars + 30);
        showBanner('ВОЛНА ' + (G.wave + 1) + ' ОТБИТА', '+30 ЗВЁЗД · СЛЕДУЮЩАЯ ВОЛНА!', 2.0);
        AudioFX.play('star');
        return;
      }
      if (G.wave >= G.waves.length - 1) {
        endGame(true);
        return;
      }
      G.stars = Math.min(999, G.stars + 25);
      showBanner('ВОЛНА ' + (G.wave + 1) + ' ЗАЧИЩЕНА', '+25 ЗВЁЗД · СЛЕДУЮЩАЯ ВОЛНА!', 2.0);
      AudioFX.play('star');
      return;
    }

    // Последнюю волну нельзя «пропустить»: уровень завершается только
    // когда поле полностью очищено (и босс побеждён).
    if (G.mode !== 'endless' && G.wave >= G.waves.length - 1) return;
    // Пока жив босс, следующую волну не запускаем — иначе босс-волна
    // наложится на следующую и уровень станет нечестным.
    if (living.some((z) => z.boss)) return;

    // Следующая волна стартует, если осталось 2-3 врага или бой затянулся.
    const earlyAdvance = living.length <= EARLY_ADVANCE_ENEMIES || G.stallTime >= WAVE_STALL_LIMIT;
    if (!earlyAdvance) return;

    G.waveActive = false;
    G.between = 0;
    // Небольшая компенсация за то, что волна не была добита до конца.
    G.stars = Math.min(999, G.stars + 10);
  }

  // ---------- юниты ----------

  function spawnZombie(kind, row, x) {
    if (!G || G.over) return null;
    if (G.zombies.length > 52) return null;
    const def = ZOMBIES[kind];
    if (!def) return null;
    const hpMul = G.mode === 'endless' ? 1 + G.wave * 0.11 : G.enemyHpMul;
    const speedMul = G.mode === 'endless' ? 1 + G.wave * 0.006 : G.enemySpeedMul;
    const hp = Math.round(def.hp * hpMul * (def.boss ? 1.05 : 1));
    const z = {
      kind: kind,
      art: def.art || kind,
      variant: def.variant || null,
      vehicle: def.vehicle || null,
      flying: !!def.flying,
      ignorePlants: !!def.ignorePlants,
      ability: def.ability || null,
      dodge: def.dodge || 0,
      name: def.name || kind,
      row: clamp(row | 0, 0, BOARD.rows - 1),
      x: x === undefined ? 1272 : x,
      hp: hp,
      maxHp: hp,
      speed: def.speed * speedMul * rand(0.9, 1.12),
      baseDmg: def.dmg,
      scale: def.scale,
      t: rand(0, 10),
      walk: rand(0, 10),
      slow: 0,
      dying: 0,
      hitFlash: 0,
      eat: null,
      reflect: !!def.reflect,
      spin: 0,
      spinT: def.reflect ? rand(2.4, 4.4) : 0,
      attackT: def.boss ? 3.6 : rand(2.2, 4.2),
      summonT: def.boss ? 7.5 : 0,
      warn: 0,
      deadDropped: false,
      boss: !!def.boss,
      ally: !!def.ally,
      summonPool: def.summonPool || null,
      turboT: def.turbo ? rand(1.4, 4.2) : 0,
      turbo: 0,
      hop: 0,
      hover: def.flying ? 30 : 0,
    };
    G.zombies.push(z);
    if (z.boss) {
      G.boss = z;
      G.shake = Math.max(G.shake, 10);
      spawnRing(z.x, laneY(z.row) - 60, GOLD_BRIGHT, 70);
    }
    return z;
  }

  function plantAt(row, col) {
    for (const p of G.plants) {
      if (!p.dead && p.row === row && p.col === col) return p;
    }
    return null;
  }

  function canPlace(id, row, col) {
    if (!G || !G.started || G.over) return false;
    if (row < 0 || row >= BOARD.rows || col < 0 || col >= BOARD.cols) return false;
    if (plantAt(row, col)) return false;
    const def = PLANT_BY_ID[id];
    if (!def) return false;
    if (!plantUnlocked(def)) return false;
    if ((G.cooldowns[id] || 0) > 0) return false;
    if (G.stars < def.cost) return false;
    return true;
  }

  function placePlant(id, row, col) {
    if (!canPlace(id, row, col)) {
      AudioFX.play('error');
      G.deny = { row: row, col: col, t: 0.35 };
      return null;
    }
    const def = PLANT_BY_ID[id];
    G.stars -= def.cost;
    G.cooldowns[id] = def.cd;
    const p = {
      id: id,
      kind: id,
      row: row,
      col: col,
      x: colX(col),
      y: laneY(row) + 24,
      hp: def.hp,
      maxHp: def.hp,
      t: rand(0, 10),
      fireT: id === 'nikita' ? 0.5 : id === 'elena' ? rand(1.2, 2) : id === 'egor' ? rand(2.4, 3.2) : id === 'stepa' ? 1.8 : id === 'belly' ? 2.4 : id === 'ksyusha' ? 0.5 : id === 'tatiana' ? 3.5 : 0,
      armed: id === 'mine' ? false : undefined,
      armT: id === 'mine' ? 7 : 0,
      produceT: id === 'letunov' ? 4.2 : id === 'matvey' ? 20 : 0,
      bumpT: 0,
      stun: 0,
      hitFlash: 0,
      dead: false,
      deadT: 0,
    };
    G.plants.push(p);
    spawnDust(p.x, p.y + 2, 8, '#d9c58e');
    spawnText(p.x, p.y - 110, def.name, GOLD_BRIGHT, 15);
    AudioFX.play('plant');
    G.selected = null;
    return p;
  }

  function activeDeckIds() {
    if (G && G.deckIds && G.deckIds.length) return G.deckIds;
    return PLANTS.filter(plantUnlocked).slice(0, DEFAULT_DECK_SIZE).map((p) => p.id);
  }

  // Выбор карты именно из собранного отряда, а не из общего списка героев.
  function selectDeckSlot(slot) {
    const deck = activeDeckIds();
    const id = deck[slot];
    if (!id) return;
    const index = PLANTS.findIndex((def) => def.id === id);
    if (index >= 0) selectCard(index);
  }

  function selectCard(index) {
    const def = PLANTS[index];
    if (!def) return;
    if (!plantUnlocked(def)) {
      G.toast = { text: 'ЗАКРЫТО · ' + (def.unlock ? def.unlock.hint : 'ПРОЙДИ КАМПАНИЮ'), t: 0, life: 2.6 };
      AudioFX.play('error');
      return;
    }
    if (G.selected === def.id) {
      G.selected = null;
      return;
    }
    if ((G.cooldowns[def.id] || 0) > 0) {
      AudioFX.play('error');
      return;
    }
    G.selected = def.id;
    G.shovel = false;
    AudioFX.play('click');
  }

  function killPlant(p) {
    if (p.dead) return;
    p.dead = true;
    p.deadT = 0;
    spawnDust(p.x, p.y, 10, '#b7a06c');
    spawnText(p.x, p.y - 70, 'ОЙ!', '#ffb08e', 16);
    AudioFX.play('hit');
    for (const z of G.zombies) {
      if (z.eat === p) z.eat = null;
    }
  }

  // ---------- обновление ----------

  function update(dt) {
    if (!G || !G.started || G.over) return;
    G.time += dt;
    G.shake = Math.max(0, G.shake - dt * 26);
    G.flash = Math.max(0, G.flash - dt * 2.4);

    if (G.banner) {
      G.banner.t += dt;
      if (G.banner.t >= G.banner.life) G.banner = null;
    }
    if (G.deny) {
      G.deny.t -= dt;
      if (G.deny.t <= 0) G.deny = null;
    }
    if (G.toast) {
      G.toast.t += dt;
      if (G.toast.t >= G.toast.life) G.toast = null;
    }
    for (const def of PLANTS) {
      if (G.cooldowns[def.id] > 0) G.cooldowns[def.id] = Math.max(0, G.cooldowns[def.id] - dt);
    }

    G.skyT -= dt;
    if (G.skyT <= 0) {
      G.skyT = 10.5 * rand(0.9, 1.1);
      spawnDrop(rand(400, 1190), -30, rand(210, 585), 25);
    }

    if (G.prep > 0) {
      G.prep -= dt;
      if (G.prep <= 0) startWave(0);
    } else if (G.waveActive) {
      updateSpawner(dt);
      G.waveTime += dt;
      // «Затянувшаяся» волна: все зомби уже вышли, но бой слишком долго
      // не заканчивается. Тогда следующая волна начнётся принудительно.
      if (G.spawnQueue.length) G.stallTime = 0;
      else G.stallTime += dt;
    } else if (G.wave >= 0) {
      const next = G.wave + 1;
      if (G.mode === 'endless' || next < G.waves.length) startWave(next);
    }

    updatePlants(dt);
    updateZombies(dt);
    updateShots(dt);
    updateDrops(dt);
    updateMowers(dt);
    updateEffects(dt);
    updateParticles(dt);
    checkWaveEnd();
  }

  function frontZombies(row, minX, maxCount) {
    const list = [];
    for (const z of G.zombies) {
      if (z.dying > 0) continue;
      if (z.row !== row && !z.boss) continue;
      if (z.x < minX) continue;
      list.push(z);
    }
    list.sort((a, b) => a.x - b.x);
    return list.slice(0, maxCount || 1);
  }

  function updatePlants(dt) {
    for (let i = G.plants.length - 1; i >= 0; i--) {
      const p = G.plants[i];
      p.t += dt;
      p.hitFlash = Math.max(0, p.hitFlash - dt);
      if (p.dead) {
        p.deadT += dt;
        if (p.deadT > 0.6) G.plants.splice(i, 1);
        continue;
      }
      if (p.stun > 0) {
        p.stun -= dt;
        continue;
      }
      if (p.id === 'letunov') {
        p.produceT -= dt;
        if (p.produceT <= 0) {
          p.produceT = letunovStarInterval() * rand(0.94, 1.06);
          spawnDrop(p.x + rand(-16, 16), p.y - 96, p.y - 4, 25);
          spawnRing(p.x, p.y - 60, GOLD_BRIGHT, 22);
        }
        continue;
      }
      if (p.id === 'denis') continue;
      if (p.id === 'matvey') {
        p.produceT -= dt;
        if (p.produceT <= 0) {
          p.produceT = 20;
          const knight = Math.random() < 0.20;
          const ally = spawnZombie(knight ? 'allyknight' : 'allyzombie', p.row, p.x + 42);
          if (ally) spawnText(p.x, p.y - 112, knight ? 'РЫЦАРЬ!' : 'ЗОМБИ!', GOLD_BRIGHT, 16);
          AudioFX.play('boss');
        }
        continue;
      }
      if (p.id === 'coconutbomb') {
        for (const z of G.zombies) {
          if (z.ally || z.dying > 0) continue;
          if (Math.abs(z.row - p.row) <= 1 && Math.abs(z.x - p.x) <= BOARD.cw * 1.5) damageZombie(z, 1500);
        }
        G.effects.push({ kind: 'mineblast', x: p.x, y: p.y - 18, row: p.row, life: 0.8, maxLife: 0.8 });
        spawnRing(p.x, p.y - 18, '#ffb35b', 150);
        G.shake = Math.max(G.shake, 15);
        spawnText(p.x, p.y - 112, 'БУМ! 1500', GOLD_BRIGHT, 20);
        p.dead = true; p.deadT = 0;
        AudioFX.play('boss');
        continue;
      }
      if (p.id === 'mine') {
        if (!p.armed) { p.armT -= dt; if (p.armT <= 0) { p.armed = true; spawnText(p.x, p.y - 78, 'ГОТОВО!', GOLD_BRIGHT, 15); spawnRing(p.x, p.y - 8, '#d6a35c', 34); } }
        else { for (const z of G.zombies) { if (z.dying > 0 || z.row !== p.row) continue; if (Math.abs(z.x-p.x) <= BOARD.cw*0.48) { damageZombie(z,750); G.effects.push({kind:'mineblast',x:p.x,y:p.y-18,row:p.row,life:0.55,maxLife:0.55}); spawnRing(p.x,p.y-18,'#ffb35b',80); G.shake=Math.max(G.shake,9); spawnText(p.x,p.y-100,'БА-БАХ! 750',GOLD_BRIGHT,19); p.dead=true; p.deadT=0; AudioFX.play('boss'); break; } } }
        continue;
      }
      p.fireT -= dt;
      p.bumpT = Math.max(0, p.bumpT - dt);
      if (p.fireT > 0) continue;
      if (p.id === 'nikita') {
        const target = frontZombies(p.row, p.x + 10, 1)[0];
        if (!target) {
          p.fireT = 0.3;
          continue;
        }
        shootPhone(p, target);
        p.fireT = 1.5;
      } else if (p.id === 'elena') {
        const target = frontZombies(p.row, p.x + 10, 1)[0];
        if (!target) {
          p.fireT = 0.4;
          continue;
        }
        shootRuler(p);
        p.fireT = 2.0;
      } else if (p.id === 'egor') {
        const target = frontZombies(p.row, p.x + 10, 1)[0];
        if (!target) {
          p.fireT = 0.5;
          continue;
        }
        shootCoconut(p, target);
        p.fireT = 3.5;
      } else if (p.id === 'stepa') {
        const targets = frontZombies(p.row, p.x + 10, 4);
        if (!targets.length) {
          p.fireT = 0.5;
          continue;
        }
        chainLightning(p, targets);
        p.fireT = 2.0;
      } else if (p.id === 'belly') {
        const target = frontZombies(p.row, p.x + 10, 1)[0];
        if (!target || target.x - p.x > 180) {
          p.fireT = 0.6;
          continue;
        }
        bellyBump(p, target);
        p.fireT = 2.0;
      } else if (p.id === 'ksyusha') {
        const targets=G.zombies.filter(z=>z.dying<=0 && z.row===p.row && Math.abs(z.x-p.x)<=BOARD.cw*3);
        if(!targets.length){p.fireT=0.12;continue;}
        for(const z of targets) damageZombie(z,50);
        p.bumpT=0.18; G.effects.push({kind:'hair',x:p.x,y:p.y-65,row:p.row,life:0.24,maxLife:0.24});
        spawnText(p.x,p.y-126,'ВОЛОСЫ!','#f2d2a7',14); AudioFX.play('hit'); p.fireT=0.5;
      } else if (p.id === 'tatiana') {
        const targets=G.zombies.filter(z=>z.dying<=0 && Math.abs(z.row-p.row)<=1 && Math.abs(z.x-p.x)<=BOARD.cw*1.5);
        if(!targets.length){p.fireT=0.25;continue;}
        for(const z of targets){damageZombie(z,200);if(z.dying<=0)z.x=Math.min(BOARD.right+40,z.x+62);}
        p.bumpT=0.7; G.effects.push({kind:'slam',x:p.x,row:p.row,life:0.55,maxLife:0.55,wide:true});
        G.shake=Math.max(G.shake,8); spawnText(p.x,p.y-140,'ПРЫЖОК!',GOLD_BRIGHT,18); AudioFX.play('boss'); p.fireT=3.5;
      }
    }
  }

  function bellyBump(p, target) {
    p.bumpT = 0.55;
    damageZombie(target, 150);
    if (target.dying <= 0) target.x += 14;
    for (const z of G.zombies) {
      if (z === target || z.row !== p.row || z.dying > 0) continue;
      if (Math.abs(z.x - target.x) < 95) {
        damageZombie(z, 50);
        if (z.dying <= 0) z.x += 6;
      }
    }
    G.effects.push({
      kind: 'belly',
      x: p.x + 40,
      y: laneY(p.row) + 6,
      row: p.row,
      life: 0.5,
      maxLife: 0.5,
    });
    G.shake = Math.max(G.shake, 6);
    spawnText(p.x + 46, p.y - 108, 'БУМ!', GOLD_BRIGHT, 22);
    AudioFX.play('hit');
  }

  function updateZombies(dt) {
    for (let i = G.zombies.length - 1; i >= 0; i--) {
      const z = G.zombies[i];
      z.t += dt;
      z.walk += dt * (5.4 + z.speed * 0.075);
      z.hitFlash = Math.max(0, z.hitFlash - dt);
      if (z.dying > 0) {
        z.dying += dt;
        if (z.dying > 1.15) G.zombies.splice(i, 1);
        continue;
      }
      if (z.slow > 0) z.slow = Math.max(0, z.slow - dt);
      if (z.ally) {
        let enemy = null, best = Infinity;
        for (const other of G.zombies) {
          if (other === z || other.ally || other.dying > 0 || other.row !== z.row) continue;
          const d = other.x - z.x;
          if (d >= -10 && d < best) { best = d; enemy = other; }
        }
        if (enemy && best <= 48) {
          enemy.hp -= z.baseDmg * dt;
          enemy.hitFlash = Math.max(enemy.hitFlash, 0.1);
          if (enemy.hp <= 0) damageZombie(enemy, 0);
        } else {
          z.x += z.speed * dt;
        }
        if (z.x > BOARD.right + 40) G.zombies.splice(i, 1);
        continue;
      }
      // Зомби-шут периодически крутится и отражает прямые выстрелы.
      if (z.reflect) {
        if (z.spin > 0) {
          z.spin = Math.max(0, z.spin - dt);
        } else {
          z.spinT -= dt;
          if (z.spinT <= 0) {
            z.spin = 1.5;
            z.spinT = rand(4.6, 6.4);
            spawnText(z.x, laneY(z.row) - 120 * z.scale, 'КРУЖУСЬ!', '#ffe27a', 14);
            spawnRing(z.x, laneY(z.row) - 55, '#ffd166', 30);
          }
        }
      }
      const slowK = z.slow > 0 ? 0.46 : 1;

      if (z.x < 432) {
        const mower = G.mowers[z.row];
        if (mower && !mower.used && !mower.active) activateMower(mower);
      }
      if (z.x < 324) {
        const mower = G.mowers[z.row];
        if (!mower || mower.used) {
          endGame(false);
          return;
        }
      }

      if (z.turboT > 0) {
        z.turboT -= dt;
        if (z.turboT <= 0) {
          z.turboT = rand(5.2, 7.6);
          z.turbo = 1.55;
          spawnDust(z.x + 18, laneY(z.row) + 12, 4, '#d9c58e');
        }
      } else if (z.turbo > 0) {
        z.turbo = Math.max(0, z.turbo - dt);
      }
      const speedK = slowK * (z.turbo > 0 ? 1.6 : 1);

      let target = null;
      if (!z.ignorePlants) {
        for (const p of G.plants) {
          if (p.dead || p.id === 'mine' || p.row !== z.row) continue;
          if (p.x > z.x + 18) continue;
          if (p.x < BOARD.left - 30) continue;
          if (!target || p.x > target.x) target = p;
        }
      }
      const dist = target ? z.x - target.x : Infinity;

      if (z.boss) {
        updateBossZombie(z, target, dist, dt, slowK);
        continue;
      }

      if (target && dist <= 50) {
        z.eat = target;
        target.hp -= z.baseDmg * slowK * dt;
        target.hitFlash = Math.max(target.hitFlash, 0.1);
        if (Math.random() < dt * 8) {
          spawnDust(target.x + 12, target.y - 34, 1, '#c8b078');
          AudioFX.play('chomp');
        }
        if (target.hp <= 0) killPlant(target);
      } else {
        z.eat = null;
        z.x -= z.speed * speedK * dt;
      }
    }
  }

  function updateBossZombie(z, target, dist, dt, slowK) {
    z.x -= z.speed * slowK * dt;
    z.attackT -= dt;
    z.warn = z.attackT < 0.8 ? 1 : Math.max(0, z.warn - dt * 2);
    if (z.attackT <= 0) {
      z.attackT = 4.9;
      z.warn = 0;
      G.shake = Math.max(G.shake, 12);
      spawnRing(z.x, laneY(z.row) - 30, '#ff9a6e', 100);
      G.effects.push({ kind: 'slam', x: z.x, row: z.row, life: 0.5, maxLife: 0.5 });
      AudioFX.play('boss');
      for (const p of G.plants) {
        if (p.row !== z.row || p.dead) continue;
        if (p.x > z.x + 10 || z.x - p.x > 340) continue;
        damagePlant(p, 190);
      }
    }
    z.summonT -= dt;
    if (z.summonT <= 0) {
      z.summonT = 10.8;
      const rows = [randInt(0, 4), randInt(0, 4)];
      const pool = z.summonPool || ['student', 'student'];
      for (const row of rows) spawnZombie(pick(pool), row, 1268);
      spawnText(z.x, laneY(z.row) - 170, 'ПОМОЩНИКИ!', '#ffb08e', 18);
      AudioFX.play('boss');
    }
    if (target && dist <= 62) {
      target.hp -= z.baseDmg * slowK * dt;
      target.hitFlash = Math.max(target.hitFlash, 0.12);
      if (target.hp <= 0) killPlant(target);
    }
  }

  function damagePlant(p, dmg) {
    if (!p || p.dead) return;
    p.hp -= dmg;
    p.hitFlash = Math.max(p.hitFlash, 0.16);
    if (p.hp <= 0) killPlant(p);
  }

  function damageZombie(z, dmg, opts) {
    if (!z || z.dying > 0) return;
    z.hp -= dmg;
    z.hitFlash = 0.12;
    if (opts && opts.slow) z.slow = Math.max(z.slow, opts.slow);
    if (z.hp > 0) {
      if (Math.random() < 0.4) spawnDust(z.x, laneY(z.row) - 40, 1, '#8fae6e');
      AudioFX.play('hit');
      return;
    }
    z.dying = 0.001;
    G.kills++;
    AudioFX.play('hit');
    spawnDust(z.x, laneY(z.row) - 10, 8, '#9fbf7d');
    if (z.boss) {
      G.shake = Math.max(G.shake, 18);
      G.flash = 0.4;
      spawnRing(z.x, laneY(z.row) - 60, GOLD_BRIGHT, 120);
      spawnRing(z.x, laneY(z.row) - 60, '#ff9a6e', 80);
      showBanner((z.name || 'БОСС') + ' ПОВЕРЖЕН', G.mode === 'endless' ? 'ВОЛНА ОТБИТА' : 'ЛОКАЦИЯ ЗАЧИЩЕНА', 3.2);
      G.boss = null;
      AudioFX.play('win');
    } else if (Math.random() < 0.22) {
      spawnDrop(z.x, laneY(z.row) - 50, laneY(z.row) + 8, 25);
    }
  }

  // ---------- выстрелы и способности ----------

  function reflectShot(source, z) {
    G.shots.push({
      kind: 'reflected',
      x: z.x - 16,
      y: laneY(z.row) - 60,
      vx: -500,
      row: z.row,
      dmg: Math.max(30, Math.round((source.dmg || 60) * 0.55)),
      rot: 0,
      life: 2.6,
    });
    spawnRing(z.x - 10, laneY(z.row) - 52, '#ffd166', 26);
    AudioFX.play('throw');
  }

  function shootPhone(p, target) {
    G.shots.push({
      kind: 'phone',
      x: p.x + 22,
      y: p.y - 62,
      vx: 640,
      row: p.row,
      dmg: 100,
      rot: 0,
      life: 3,
    });
    AudioFX.play('shoot');
    spawnDust(p.x + 24, p.y - 62, 2, '#bfe0e8');
  }

  function shootRuler(p) {
    G.shots.push({
      kind: 'ruler',
      x: p.x + 24,
      y: p.y - 68,
      vx: 560,
      row: p.row,
      dmg: 80,
      rot: 0,
      life: 3,
      hits: 0,
      hitSet: [],
    });
    AudioFX.play('shoot');
  }

  function shootCoconut(p, target) {
    G.shots.push({
      kind: 'coconut',
      x0: p.x + 18,
      x1: target.x,
      y0: p.y - 88,
      y: p.y - 88,
      t: 0,
      dur: clamp((target.x - p.x) / 540, 0.46, 1.05),
      row: p.row,
      dmg: 250,
      shard: 50,
      target: target,
      splash: 100,
      rot: 0,
      life: 4,
    });
    AudioFX.play('throw');
  }

  function chainLightning(p, targets) {
    const points = [{ x: p.x + 12, y: p.y - 82 }];
    targets.forEach((z, i) => {
      const dmg = Math.round(120 * Math.pow(0.85, i));
      damageZombie(z, dmg);
      points.push({ x: z.x - 8, y: laneY(z.row) - 58 });
    });
    G.effects.push({
      kind: 'bolt',
      points: points,
      life: 0.3,
      maxLife: 0.3,
      color: '#9ce8ff',
    });
    AudioFX.play('zap');
  }

  function throwPie(z, target) {
    G.shots.push({
      kind: 'pie',
      x0: z.x - 12,
      x1: target.x,
      y0: laneY(z.row) - 64,
      y: laneY(z.row) - 64,
      t: 0,
      dur: 0.85,
      row: z.row,
      dmg: 60,
      target: target,
      rot: 0,
      life: 4,
    });
    AudioFX.play('throw');
  }

  function throwBanana(z, target) {
    G.shots.push({
      kind: 'banana',
      x0: z.x - 12,
      x1: target.x,
      y0: laneY(z.row) - 64,
      y: laneY(z.row) - 64,
      t: 0,
      dur: 0.8,
      row: z.row,
      dmg: 75,
      target: target,
      rot: 0,
      life: 4,
    });
    AudioFX.play('throw');
  }

  function chalkStun(z, target) {
    damagePlant(target, 8);
    target.stun = Math.max(target.stun, 2.3);
    G.effects.push({
      kind: 'chalk',
      x1: z.x - 20,
      y1: laneY(z.row) - 70,
      x2: target.x,
      y2: target.y - 50,
      life: 0.4,
      maxLife: 0.4,
    });
    spawnText(target.x, target.y - 98, 'НЕ ШУМИ!', '#e8d0a4', 14);
    AudioFX.play('throw');
  }

  function zapPlant(z, target) {
    damagePlant(target, 80);
    G.effects.push({
      kind: 'bolt',
      points: [
        { x: z.x - 20, y: laneY(z.row) - 92 },
        { x: target.x, y: target.y - 56 },
      ],
      life: 0.26,
      maxLife: 0.26,
      color: '#b8f0ff',
    });
    AudioFX.play('zap');
  }

  function updateShots(dt) {
    for (let i = G.shots.length - 1; i >= 0; i--) {
      const s = G.shots[i];
      s.life -= dt;
      if (s.life <= 0) {
        G.shots.splice(i, 1);
        continue;
      }
      if (s.kind === 'reflected') {
        s.x += s.vx * dt;
        s.rot += dt * 11;
        let victim = null;
        for (const p of G.plants) {
          if (p.dead || p.row !== s.row) continue;
          if (Math.abs(p.x - s.x) < 34 && (!victim || p.x > victim.x)) victim = p;
        }
        if (victim) {
          damagePlant(victim, s.dmg);
          spawnDust(victim.x, victim.y - 40, 5, '#ffcf7a');
          spawnText(victim.x, victim.y - 104, 'ОЙ!', '#ffb08e', 14);
          G.shots.splice(i, 1);
          continue;
        }
        if (s.x < BOARD.left - 40) G.shots.splice(i, 1);
      } else if (s.kind === 'phone') {
        s.x += s.vx * dt;
        s.rot += dt * 11;
        let hit = null;
        for (const z of G.zombies) {
          if ((z.row !== s.row && !z.boss) || z.dying > 0) continue;
          if (Math.abs(z.x - s.x) < 24 * z.scale + 10) {
            hit = z;
            break;
          }
        }
        if (hit) {
          if (hit.spin > 0) {
            reflectShot(s, hit);
            spawnText(hit.x, laneY(hit.row) - 100, 'ОТРАЖЕНО!', '#ffd166', 16);
            spawnDust(s.x, s.y, 6, '#ffe4a8');
            G.shots.splice(i, 1);
            continue;
          }
          if (hit.dodge && Math.random() < hit.dodge) {
            spawnText(hit.x, laneY(hit.row) - 96, 'ОП!', '#e8d0a4', 15);
            spawnDust(hit.x, laneY(hit.row) - 40, 3, '#c9e4ea');
            AudioFX.play('hit');
          } else {
            damageZombie(hit, s.dmg);
          }
          spawnDust(s.x, s.y, 4, '#ffe4a8');
          G.shots.splice(i, 1);
          continue;
        }
        if (s.x > 1330) G.shots.splice(i, 1);
      } else if (s.kind === 'ruler') {
        s.x += s.vx * dt;
        s.rot += dt * 13;
        let deflected = false;
        for (const z of G.zombies) {
          if ((z.row !== s.row && !z.boss) || z.dying > 0) continue;
          if (s.hitSet.indexOf(z) >= 0) continue;
          if (Math.abs(z.x - s.x) < 30 * z.scale + 6) {
            if (z.spin > 0) {
              reflectShot(s, z);
              spawnText(z.x, laneY(z.row) - 100, 'ОТРАЖЕНО!', '#ffd166', 16);
              spawnDust(z.x, laneY(z.row) - 52, 4, '#ffe4a8');
              deflected = true;
              break;
            }
            s.hitSet.push(z);
            s.hits++;
            if (z.dodge && Math.random() < z.dodge) {
              spawnText(z.x, laneY(z.row) - 96, 'ОП!', '#e8d0a4', 15);
            } else {
              damageZombie(z, s.dmg, { slow: 3.4 });
            }
            spawnDust(z.x, laneY(z.row) - 52, 4, '#c9e4ea');
            if (s.hits >= 3) break;
          }
        }
        if (deflected) {
          G.shots.splice(i, 1);
          continue;
        }
        if (s.hits >= 3 || s.x > 1330) G.shots.splice(i, 1);
      } else if (s.kind === 'coconut' || s.kind === 'banana' || s.kind === 'pie') {
        s.t += dt / s.dur;
        s.rot += dt * 9;
        const x = lerp(s.x0, s.x1, clamp(s.t, 0, 1));
        const yBase = s.kind === 'coconut'
          ? lerp(s.y0, laneY(s.row) + 6, clamp(s.t, 0, 1))
          : lerp(s.y0, laneY(s.row) - 34, clamp(s.t, 0, 1));
        const arc = s.kind === 'coconut' ? 140 : 90;
        s.x = x;
        s.y = yBase - Math.sin(clamp(s.t, 0, 1) * Math.PI) * arc;
        if (s.t >= 1) {
          if (s.kind === 'coconut') {
            let primary = s.target && s.target.dying <= 0 ? s.target : null;
            if (primary && Math.abs(primary.x - s.x1) > s.splash) primary = null;
            if (!primary) {
              let bestDist = Infinity;
              for (const z of G.zombies) {
                if (z.dying > 0) continue;
                if (!z.boss && Math.abs(z.row - s.row) > 1) continue;
                const d = Math.abs(z.x - s.x1);
                if (d <= s.splash && d < bestDist) {
                  bestDist = d;
                  primary = z;
                }
              }
            }
            for (const z of G.zombies) {
              if (z.dying > 0) continue;
              if (!z.boss && Math.abs(z.row - s.row) > 1) continue;
              if (Math.abs(z.x - s.x1) <= s.splash) {
                damageZombie(z, z === primary ? s.dmg : s.shard);
              }
            }
            spawnDust(s.x1, laneY(s.row) + 2, 12, '#d8bd83');
            spawnRing(s.x1, laneY(s.row) - 10, '#e8c88e', 34);
            AudioFX.play('hit');
          } else {
            let victim = s.target;
            if (!victim || victim.dead) {
              victim = null;
              for (const p of G.plants) {
                if (p.row !== s.row || p.dead) continue;
                if (Math.abs(p.x - s.x1) < 55 && (!victim || p.x > victim.x)) victim = p;
              }
            }
            if (victim) {
              damagePlant(victim, s.dmg);
              if (s.kind === 'pie') {
                victim.stun = Math.max(victim.stun, 1.2);
                spawnText(victim.x, victim.y - 104, 'ПИРОГ!', '#f4ead0', 15);
              }
              spawnDust(victim.x, victim.y - 44, 6, '#c9b078');
            }
          }
          G.shots.splice(i, 1);
        }
      }
    }
  }

  // ---------- звёзды ----------

  function spawnDrop(x, y, targetY, value) {
    G.drops.push({
      x: x,
      y: y,
      targetY: targetY,
      vy: 70,
      landed: false,
      life: 10,
      value: value || 25,
      phase: rand(0, TAU),
    });
  }

  function updateDrops(dt) {
    for (let i = G.drops.length - 1; i >= 0; i--) {
      const d = G.drops[i];
      if (!d.landed) {
        d.vy += 160 * dt;
        d.y += d.vy * dt;
        if (d.y >= d.targetY) {
          d.y = d.targetY;
          d.landed = true;
          spawnDust(d.x, d.y + 4, 4, '#ffe8a0');
        }
      } else {
        d.life -= dt;
        if (d.life <= 0) {
          G.drops.splice(i, 1);
          continue;
        }
      }
    }
  }

  function tryCollectStar(x, y) {
    for (let i = G.drops.length - 1; i >= 0; i--) {
      const d = G.drops[i];
      if (Math.hypot(d.x - x, d.y - y) > 46) continue;
      G.drops.splice(i, 1);
      G.stars = Math.min(999, G.stars + d.value);
      spawnText(d.x, d.y - 24, '+' + d.value, GOLD_BRIGHT, 18);
      spawnRing(d.x, d.y, GOLD_BRIGHT, 26);
      for (let k = 0; k < 8; k++) {
        G.particles.push({
          x: d.x,
          y: d.y,
          vx: rand(-90, 90),
          vy: rand(-130, -20),
          life: rand(0.25, 0.55),
          maxLife: 0.55,
          size: rand(1.5, 3.6),
          color: pick([GOLD_BRIGHT, CREAM, '#ffe6a0']),
          grav: 180,
          rot: 0,
          vr: 0,
        });
      }
      AudioFX.play('star');
      return true;
    }
    return false;
  }

  // ---------- звонки-газонокосилки ----------

  function activateMower(m) {
    if (!m || m.used || m.active) return;
    m.active = true;
    m.t = 0;
    AudioFX.play('mower');
    G.shake = Math.max(G.shake, 7);
    spawnText(m.x, laneY(m.row) - 64, 'ДЗЫНЬ!', GOLD_BRIGHT, 22);
  }

  function updateMowers(dt) {
    for (const m of G.mowers) {
      if (!m.active) continue;
      m.t += dt;
      m.x += 980 * dt;
      for (const z of G.zombies) {
        if (z.row !== m.row || z.dying > 0) continue;
        if (Math.abs(z.x - m.x) < 56) {
          damageZombie(z, 9999);
          spawnDust(z.x, laneY(z.row) - 30, 6, '#ffe1a0');
        }
      }
      if (Math.random() < dt * 30) spawnDust(m.x - 20, laneY(m.row) + 18, 2, '#c9b078');
      if (m.x > 1340) {
        m.active = false;
        m.used = true;
      }
    }
  }

  // ---------- эффекты и частицы ----------

  function spawnRing(x, y, color, radius) {
    G.effects.push({
      kind: 'ring',
      x: x,
      y: y,
      color: color || GOLD_BRIGHT,
      radius: radius || 30,
      life: 0.35,
      maxLife: 0.35,
    });
  }

  function spawnText(x, y, text, color, size) {
    G.texts.push({
      x: x,
      y: y,
      text: text,
      color: color || CREAM,
      size: size || 16,
      life: 0.95,
      maxLife: 0.95,
    });
  }

  function spawnDust(x, y, count, color) {
    const n = Math.max(1, count || 4);
    for (let i = 0; i < n; i++) {
      G.particles.push({
        x: x + rand(-6, 6),
        y: y + rand(-6, 4),
        vx: rand(-70, 70),
        vy: rand(-90, -10),
        life: rand(0.2, 0.5),
        maxLife: 0.5,
        size: rand(1.5, 4),
        color: color || '#c9b078',
        grav: 180,
        rot: rand(0, TAU),
        vr: rand(-6, 6),
      });
    }
  }

  function updateEffects(dt) {
    for (let i = G.effects.length - 1; i >= 0; i--) {
      const e = G.effects[i];
      e.life -= dt;
      if (e.life <= 0) G.effects.splice(i, 1);
    }
    for (let i = G.texts.length - 1; i >= 0; i--) {
      const t = G.texts[i];
      t.life -= dt;
      t.y -= dt * 34;
      if (t.life <= 0) G.texts.splice(i, 1);
    }
  }

  function updateParticles(dt) {
    for (let i = G.particles.length - 1; i >= 0; i--) {
      const p = G.particles[i];
      p.life -= dt;
      p.vy += (p.grav || 0) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += (p.vr || 0) * dt;
      if (p.life <= 0) G.particles.splice(i, 1);
    }
  }

  function endGame(won) {
    if (!G || G.over) return;
    G.over = true;
    G.won = won;
    G.paused = false;
    G.resultT = 1.05;
    G.resultShown = false;
    const cleared = G.mode === 'endless'
      ? Math.max(0, G.wave + (G.waveActive ? 0 : 1))
      : (won ? G.waves.length : Math.max(0, G.wave + 1));
    G.resultStats = {
      waves: cleared,
      kills: G.kills,
      time: G.time,
    };
    G.rewards = [];

    if (G.mode === 'campaign') {
      const loc = LOCATION_BY_ID[G.locId] || LOCATIONS[0];
      const prevBest = progress.best[loc.id];
      if (won && G.level > prevBest) {
        progress.best[loc.id] = G.level;
        const beforeHeroes = Object.assign({}, progress.heroes);
        const beforeBelly = progress.belly;
        const beforeUpgrade = progress.starUpgrade;
        const beforeEndless = progress.endless;
        refreshProgressUnlocks();
        const labels = { denis: 'ДЕНИС', elena: 'ЕЛЕНА', stepa: 'СТЕПА', egor: 'ЕГОР' };
        for (const id of Object.keys(labels)) {
          if (!beforeHeroes[id] && progress.heroes[id]) {
            G.rewards.push('Новый герой: ' + labels[id] + '.');
          }
        }
        if (!beforeBelly && progress.belly) G.rewards.push('Новая карта: ЛЕТУНОВ-БРЮХО.');
        if (progress.starUpgrade > beforeUpgrade) {
          G.rewards.push('Летунов даёт звёзды чаще (уровень ' + progress.starUpgrade + '/2).');
        }
        if (!beforeEndless && progress.endless) G.rewards.push('Открыт бесконечный режим!');
        const locIndex = LOCATIONS.findIndex((l) => l.id === loc.id);
        const nextLoc = LOCATIONS[locIndex + 1];
        if (nextLoc && progress.best[loc.id] >= loc.levels) {
          G.rewards.push('Открыта локация «' + nextLoc.name + '».');
        }
        saveProgress();
      }
      const locIndex = LOCATIONS.findIndex((l) => l.id === loc.id);
      const nextLoc = LOCATIONS[locIndex + 1];
      if (won) {
        if (G.level < loc.levels) {
          G.nextLevel = G.level + 1;
          G.nextLocId = loc.id;
        } else if (nextLoc) {
          G.nextLevel = 1;
          G.nextLocId = nextLoc.id;
        }
      }
      saveProgress();
      updateMapHud();
    } else {
      const reached = Math.max(1, G.wave + 1);
      saveBestEndless(reached);
    }

    G.resultStats.waves = G.resultStats.waves > 0 ? G.resultStats.waves : Math.max(1, G.wave + 1);
    AudioFX.play(won ? 'win' : 'lose');
    if (won) {
      G.flash = 0.35;
      spawnRing(W / 2, 320, GOLD_BRIGHT, 160);
    }
  }

  // ---------- рисование героев ----------

  function drawShoe(g, x, y, color) {
    g.save();
    g.translate(x, y);
    roundRect(g, -4, -4, 22, 9, 4);
    paint(g, color || '#241b18', INK, 2.2);
    g.restore();
  }

  function drawLegs(g, walk, pants, shoe) {
    const sw = walk ? Math.sin(walk) * 6 : 0;
    g.lineCap = 'round';
    g.strokeStyle = INK;
    g.lineWidth = 15;
    g.beginPath();
    g.moveTo(-9, -34);
    g.lineTo(-10 + sw, -6);
    g.moveTo(9, -34);
    g.lineTo(10 - sw, -6);
    g.stroke();
    g.strokeStyle = pants || '#3a3432';
    g.lineWidth = 10;
    g.stroke();
    drawShoe(g, -10 + sw, -5, shoe);
    drawShoe(g, 10 - sw, -5, shoe);
  }

  function drawEars(g, x, y, r, skin) {
    circle(g, x - r + 2, y + 3, r * 0.22, skin, INK, 2.2);
    circle(g, x + r - 2, y + 3, r * 0.22, skin, INK, 2.2);
  }

  function drawHeadBase(g, x, y, r, skin) {
    drawEars(g, x, y, r, skin);
    circle(g, x, y, r, skin, INK, 3.4);
    g.fillStyle = 'rgba(255, 246, 225, 0.2)';
    ellipsePath(g, x - r * 0.35, y - r * 0.4, r * 0.38, r * 0.3, -0.4);
    g.fill();
  }

  function drawEyesThemed(g, x, y, dx, zombie) {
    const white = zombie ? '#f7edb0' : CREAM;
    const pupil = zombie ? '#b8202a' : INK;
    ellipsePath(g, x - dx, y, 5.4, 6.2);
    paint(g, white, null, 0);
    ellipsePath(g, x + dx, y, 5.4, 6.2);
    paint(g, white, null, 0);
    circle(g, x - dx - 1, y + 1, 2.4, pupil, null, 0);
    circle(g, x + dx + 1, y + 1, 2.4, pupil, null, 0);
  }

  function drawZombieArms(g, skin, y) {
    const yy = y === undefined ? -60 : y;
    g.lineCap = 'round';
    g.strokeStyle = INK;
    g.lineWidth = 13;
    g.beginPath();
    g.moveTo(-12, yy);
    g.lineTo(20, yy - 5);
    g.moveTo(-8, yy + 9);
    g.lineTo(26, yy + 8);
    g.stroke();
    g.strokeStyle = skin;
    g.lineWidth = 8;
    g.stroke();
    circle(g, 23, yy - 5, 5.5, skin, INK, 2);
    circle(g, 29, yy + 8, 5.5, skin, INK, 2);
  }

  function drawArm(g, x1, y1, x2, y2, sleeve, skin) {
    g.lineCap = 'round';
    g.strokeStyle = INK;
    g.lineWidth = 12;
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.stroke();
    g.strokeStyle = sleeve || skin;
    g.lineWidth = 7;
    g.stroke();
    circle(g, x2, y2, 5, skin, INK, 1.8);
  }

  function drawLetunovArt(g, t, o) {
    const z = !!o.zombie;
    const skin = z ? SKIN_ZOMBIE : SKIN;
    const skinShade = z ? '#87a862' : '#d09a76';
    const jacket = z ? '#7c3a32' : '#ad3628';
    const wheelTurn = (o.walk || 0) * 0.8;

    // кресло-каталка
    g.save();
    circle(g, -20, -37, 25, '#3a3134', INK, 3.6);
    circle(g, -20, -37, 17, null, 'rgba(243, 227, 189, 0.45)', 2);
    for (let i = 0; i < 6; i++) {
      const a = wheelTurn + (i * TAU) / 6;
      g.strokeStyle = 'rgba(243, 227, 189, 0.42)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(-20, -37);
      g.lineTo(-20 + Math.cos(a) * 16, -37 + Math.sin(a) * 16);
      g.stroke();
    }
    circle(g, 27, -8, 9, '#2d2628', INK, 3);
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(-20, -37);
    g.lineTo(21, -22);
    g.lineTo(27, -9);
    g.stroke();
    g.restore();

    // большое пузо в цирковом пиджаке
    ellipsePath(g, 0, -56, 35, 31);
    paint(g, jacket, INK, 4);
    g.fillStyle = 'rgba(255, 237, 207, 0.18)';
    ellipsePath(g, -9, -65, 13, 17);
    g.fill();
    g.fillStyle = GOLD_BRIGHT;
    for (let i = 0; i < 3; i++) circle(g, 0, -63 + i * 13, 2.4, GOLD_BRIGHT, INK, 1);
    g.strokeStyle = 'rgba(96, 30, 26, 0.6)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-2, -82);
    g.lineTo(-2, -32);
    g.stroke();

    if (z) {
      drawZombieArms(g, skin, -64);
    } else {
      drawArm(g, 28, -68, 38, -50, jacket, skin);
      drawArm(g, -28, -68, -34, -48, jacket, skin);
      // звезда на палке
      g.strokeStyle = '#8a5a32';
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(36, -52);
      g.lineTo(46, -118);
      g.stroke();
      const glow = g.createRadialGradient(47, -122, 2, 47, -122, 22);
      glow.addColorStop(0, 'rgba(255, 232, 150, 0.55)');
      glow.addColorStop(1, 'rgba(255, 232, 150, 0)');
      g.fillStyle = glow;
      g.beginPath();
      g.arc(47, -122, 22, 0, TAU);
      g.fill();
      starPath(g, 47, -122, 5, 13, 5.4, -Math.PI / 2 + t * 1.4);
      paint(g, GOLD_BRIGHT, INK, 2.4);
    }

    // голова
    const hy = -102;
    drawHeadBase(g, 0, hy, 23, skin);
    g.beginPath();
    g.moveTo(-23, hy - 3);
    g.quadraticCurveTo(-25, hy - 29, 0, hy - 28);
    g.quadraticCurveTo(25, hy - 29, 23, hy - 3);
    g.quadraticCurveTo(12, hy - 15, 0, hy - 15);
    g.quadraticCurveTo(-12, hy - 15, -23, hy - 3);
    g.closePath();
    paint(g, z ? '#3a2b22' : '#5b3d2d', INK, 3);
    // чёрная полоса вместо глаз
    roundRect(g, -23, hy - 8, 46, 13, 6);
    paint(g, '#111013', INK, 2);
    if (z) {
      circle(g, -10, hy - 1.5, 2.6, '#ff5a4e', null, 0);
      circle(g, 10, hy - 1.5, 2.6, '#ff5a4e', null, 0);
    } else {
      g.fillStyle = 'rgba(255, 255, 255, 0.1)';
      roundRect(g, -18, hy - 6, 36, 2.5, 1.2);
      g.fill();
    }
    ellipsePath(g, 0, hy + 10, 5, 4);
    paint(g, skinShade, INK, 1.6);
    const hairColor = z ? '#4a3b30' : '#4c3326';
    ellipsePath(g, -8, hy + 17, 9, 4.4);
    paint(g, hairColor, INK, 1.4);
    ellipsePath(g, 8, hy + 17, 9, 4.4);
    paint(g, hairColor, INK, 1.4);
    g.strokeStyle = INK;
    g.lineWidth = 2;
    g.beginPath();
    g.arc(0, hy + 21, 6, 0.15, Math.PI - 0.15);
    g.stroke();
    if (z) {
      g.strokeStyle = 'rgba(120, 180, 100, 0.75)';
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(7, hy + 24);
      g.lineTo(9, hy + 31);
      g.stroke();
    }
  }

  function drawDenisArt(g, t, o) {
    const z = !!o.zombie;
    const skin = z ? SKIN_ZOMBIE : '#efc09a';
    const shirt = z ? '#cdc4a8' : '#f3eee0';
    const vest = z ? '#5b4636' : '#6d4a33';
    drawLegs(g, o.walk || 0, z ? '#3a3a30' : '#3a3432', '#241b18');

    roundRect(g, -18, -88, 36, 48, 10);
    paint(g, shirt, INK, 3.5);
    // жилет
    g.beginPath();
    g.moveTo(-18, -86);
    g.lineTo(-6, -78);
    g.lineTo(-6, -42);
    g.lineTo(-18, -40);
    g.closePath();
    paint(g, vest, INK, 2.2);
    g.beginPath();
    g.moveTo(18, -86);
    g.lineTo(6, -78);
    g.lineTo(6, -42);
    g.lineTo(18, -40);
    g.closePath();
    paint(g, vest, INK, 2.2);
    // галстук
    g.beginPath();
    g.moveTo(-5, -82);
    g.lineTo(5, -82);
    g.lineTo(7, -58);
    g.lineTo(0, -50);
    g.lineTo(-7, -58);
    g.closePath();
    paint(g, z ? '#7e3a32' : '#a5332c', INK, 1.6);

    if (z) {
      drawZombieArms(g, skin, -64);
    } else {
      drawArm(g, -16, -74, -30, -52, shirt, skin);
      drawArm(g, 16, -74, 30, -48, shirt, skin);
    }

    // голова
    const hy = -106;
    drawHeadBase(g, 0, hy, 20, skin);
    g.beginPath();
    g.moveTo(-20, hy - 4);
    g.bezierCurveTo(-22, hy - 25, -10, hy - 30, 4, hy - 28);
    g.bezierCurveTo(17, hy - 27, 22, hy - 18, 20, hy - 4);
    g.bezierCurveTo(12, hy - 15, 2, hy - 16, -6, hy - 12);
    g.bezierCurveTo(-12, hy - 9, -16, hy - 7, -20, hy - 4);
    g.closePath();
    paint(g, z ? '#4a3b2d' : '#5b3b25', INK, 3);
    drawEyesThemed(g, 0, hy + 1, 9, z);
    // очки
    g.strokeStyle = INK;
    g.lineWidth = 2.6;
    circle(g, -10, hy + 1, 8, null, INK, 2.4);
    circle(g, 10, hy + 1, 8, null, INK, 2.4);
    g.beginPath();
    g.moveTo(-2, hy + 1);
    g.lineTo(2, hy + 1);
    g.stroke();
    if (z) {
      g.beginPath();
      g.moveTo(-17, hy - 6);
      g.lineTo(-5, hy + 6);
      g.stroke();
    }
    ellipsePath(g, 0, hy + 12, 4, 3.4);
    paint(g, z ? '#87a862' : '#d8a17d', INK, 1.4);
    g.strokeStyle = INK;
    g.lineWidth = 2;
    g.beginPath();
    if (z) g.arc(0, hy + 17, 6, 0, Math.PI);
    else g.arc(0, hy + 17, 5, 0.2, Math.PI - 0.2);
    g.stroke();

    // парта-щит
    if (!z) {
      g.save();
      g.translate(26, -40);
      g.rotate(-0.07);
      roundRect(g, -7, -34, 15, 62, 3);
      paint(g, '#b98b58', INK, 3);
      g.fillStyle = 'rgba(255, 236, 196, 0.28)';
      g.fillRect(-4, -29, 8, 3);
      g.fillStyle = '#7c5734';
      g.fillRect(8, -20, 4, 43);
      g.strokeStyle = INK;
      g.lineWidth = 2;
      g.strokeRect(8, -20, 4, 43);
      g.restore();
    }

    if (o.variant === 'director') {
      g.save();
      g.translate(0, hy - 25);
      g.rotate(-0.07);
      g.beginPath();
      g.moveTo(-25, -3);
      g.lineTo(0, -12);
      g.lineTo(25, -3);
      g.lineTo(0, 5);
      g.closePath();
      paint(g, '#2b2727', INK, 2.4);
      roundRect(g, -13, -4, 26, 7, 2);
      paint(g, '#3a3432', INK, 1.8);
      g.strokeStyle = GOLD_BRIGHT;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(15, 2, 19, 10);
      g.stroke();
      circle(g, 19, 11, 2.6, GOLD_BRIGHT, INK, 1);
      g.restore();
      drawLabel(g, 'ДИРЕКТОР', 0, hy - 42, 5, 'rgba(243, 227, 189, 0.7)');
    } else if (o.variant === 'strongman') {
      g.strokeStyle = z ? '#3b2d27' : INK;
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(-12, hy + 16);
      g.quadraticCurveTo(-6, hy + 10, 0, hy + 15);
      g.quadraticCurveTo(6, hy + 10, 12, hy + 16);
      g.stroke();
      g.fillStyle = '#a5332c';
      g.fillRect(-3, hy + 21, 6, 4);
    }
  }

  function drawBellyLetunovArt(g, t, o) {
    const bump = clamp(o.bump || 0, 0, 1);
    const lean = Math.sin(bump * Math.PI) * 16;
    drawLegs(g, 0, '#3a3432', '#241b18');

    g.save();
    g.translate(lean, 0);
    g.rotate(bump * 0.07);
    // огромное пузо
    ellipsePath(g, 2, -58, 44, 38);
    paint(g, '#ad3628', INK, 4);
    g.fillStyle = 'rgba(255, 237, 207, 0.16)';
    ellipsePath(g, -9, -72, 16, 20);
    g.fill();
    // жилет и пуговицы
    g.strokeStyle = 'rgba(96, 30, 26, 0.6)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(2, -92);
    g.lineTo(2, -24);
    g.stroke();
    for (let i = 0; i < 3; i++) circle(g, 4, -70 + i * 14, 2.8, GOLD_BRIGHT, INK, 1);
    // руки: при ударе выносит пузо и руку вперёд
    drawArm(g, 32, -74, 42 + bump * 22, -56, '#ad3628', SKIN);
    drawArm(g, -32, -74, -40 - bump * 6, -52, '#ad3628', SKIN);

    // голова
    const hy = -108;
    drawHeadBase(g, 0, hy, 23, SKIN);
    g.beginPath();
    g.moveTo(-23, hy - 3);
    g.quadraticCurveTo(-25, hy - 29, 0, hy - 28);
    g.quadraticCurveTo(25, hy - 29, 23, hy - 3);
    g.quadraticCurveTo(12, hy - 15, 0, hy - 15);
    g.quadraticCurveTo(-12, hy - 15, -23, hy - 3);
    g.closePath();
    paint(g, '#5b3d2d', INK, 3);
    roundRect(g, -23, hy - 8, 46, 13, 6);
    paint(g, '#111013', INK, 2);
    g.fillStyle = 'rgba(255, 255, 255, 0.1)';
    roundRect(g, -18, hy - 6, 36, 2.5, 1.2);
    g.fill();
    ellipsePath(g, 0, hy + 10, 5.4, 4.2);
    paint(g, '#d09a76', INK, 1.6);
    // усы
    g.strokeStyle = '#4c3326';
    g.lineWidth = 3.4;
    g.beginPath();
    g.moveTo(-15, hy + 17);
    g.quadraticCurveTo(-7, hy + 12, 0, hy + 17);
    g.quadraticCurveTo(7, hy + 12, 15, hy + 17);
    g.stroke();
    // котелок
    roundRect(g, -25, hy - 39, 50, 6, 3);
    paint(g, '#1c1719', INK, 2.2);
    roundRect(g, -15, hy - 50, 30, 13, 4);
    paint(g, '#2b2426', INK, 2);
    g.fillStyle = GOLD;
    g.fillRect(-15, hy - 41, 30, 3);
    g.restore();
  }

  function drawNikitaArt(g, t, o) {
    const z = !!o.zombie;
    const skin = z ? SKIN_ZOMBIE : '#f0bd96';
    const hoodie = z ? '#4c5c58' : '#3d5a7a';
    drawLegs(g, o.walk || 0, z ? '#343a38' : '#32445f', '#241b18');

    roundRect(g, -17, -78, 34, 40, 10);
    paint(g, hoodie, INK, 3.4);
    g.fillStyle = 'rgba(255, 255, 255, 0.12)';
    roundRect(g, -12, -70, 24, 17, 7);
    g.fill();
    g.strokeStyle = z ? '#d8d0b0' : '#e8d8bb';
    g.lineWidth = 1.8;
    g.beginPath();
    g.moveTo(-6, -77);
    g.lineTo(-6, -66);
    g.moveTo(6, -77);
    g.lineTo(6, -66);
    g.stroke();
    // карман
    roundRect(g, -12, -56, 24, 12, 4);
    paint(g, 'rgba(20, 26, 34, 0.28)', null, 0);

    if (z) {
      drawZombieArms(g, skin, -58);
    } else {
      drawArm(g, 14, -68, 28, -66, hoodie, skin);
      // телефон
      g.save();
      g.translate(31, -70);
      g.rotate(-0.12);
      roundRect(g, -6, -9, 12, 19, 2.5);
      paint(g, '#1c2026', INK, 2);
      roundRect(g, -4.4, -7.2, 8.8, 14, 1.4);
      paint(g, '#8fd8c4', null, 0);
      g.fillStyle = 'rgba(255, 255, 255, 0.55)';
      g.fillRect(-3.4, -6, 6.8, 1.6);
      g.restore();
    }

    const hy = -94;
    drawHeadBase(g, 0, hy, 19, skin);
    // чёрная чёлка
    g.beginPath();
    g.moveTo(-19, hy - 3);
    g.quadraticCurveTo(-20, hy - 24, 0, hy - 23);
    g.quadraticCurveTo(18, hy - 24, 19, hy - 6);
    g.quadraticCurveTo(10, hy - 18, 3, hy - 12);
    g.quadraticCurveTo(-6, hy - 20, -19, hy - 3);
    g.closePath();
    paint(g, z ? '#3b2e25' : '#231b18', INK, 2.6);
    drawEyesThemed(g, 0, hy + 2, 7.5, z);
    ellipsePath(g, 0, hy + 12, 3.4, 3);
    paint(g, z ? '#87a862' : '#d8a17d', INK, 1.2);
    g.strokeStyle = INK;
    g.lineWidth = 1.8;
    g.beginPath();
    g.arc(0, hy + 15, 4.5, 0.2, Math.PI - 0.2);
    g.stroke();
  }

  function drawElenaArt(g, t, o) {
    const z = !!o.zombie;
    const skin = z ? SKIN_ZOMBIE : '#efc09a';
    const suit = z ? '#3c3a34' : '#2b2b33';
    drawLegs(g, o.walk || 0, z ? '#35332e' : '#2b2b33', '#8a2f2a');

    // юбка
    g.beginPath();
    g.moveTo(-24, -66);
    g.lineTo(24, -66);
    g.lineTo(32, -32);
    g.lineTo(-32, -32);
    g.closePath();
    paint(g, suit, INK, 3.2);

    // пиджак и блузка
    roundRect(g, -21, -108, 42, 48, 11);
    paint(g, suit, INK, 3.6);
    g.beginPath();
    g.moveTo(-11, -108);
    g.lineTo(0, -84);
    g.lineTo(11, -108);
    g.closePath();
    paint(g, z ? '#cdc4a8' : '#f4eddd', '#5a5147', 1.8);
    // красный платок
    g.beginPath();
    g.moveTo(-7, -86);
    g.lineTo(0, -76);
    g.lineTo(7, -86);
    g.closePath();
    paint(g, z ? '#7e3a32' : '#a5332c', INK, 1.4);

    if (z) {
      drawZombieArms(g, skin, -70);
    } else {
      drawArm(g, -18, -94, -30, -64, suit, skin);
      drawArm(g, 18, -94, 32, -62, suit, skin);
      // линейка
      g.save();
      g.translate(34, -60);
      g.rotate(0.42);
      roundRect(g, -4, -34, 8, 54, 2);
      paint(g, '#e0b56c', INK, 2.2);
      g.strokeStyle = INK;
      g.lineWidth = 1.2;
      for (let i = 0; i < 4; i++) {
        g.beginPath();
        g.moveTo(-1, -28 + i * 8);
        g.lineTo(3, -28 + i * 8);
        g.stroke();
      }
      g.restore();
    }

    const hy = -118;
    drawHeadBase(g, 0, hy, 20, skin);
    // волосы и пучок
    g.beginPath();
    g.moveTo(-20, hy - 2);
    g.quadraticCurveTo(-23, hy - 25, 0, hy - 25);
    g.quadraticCurveTo(23, hy - 25, 20, hy - 2);
    g.quadraticCurveTo(12, hy - 14, 0, hy - 13);
    g.quadraticCurveTo(-12, hy - 14, -20, hy - 2);
    g.closePath();
    paint(g, z ? '#3b2d27' : '#4a2c2c', INK, 2.8);
    circle(g, 0, hy - 25, 9, z ? '#3b2d27' : '#4a2c2c', INK, 2.6);
    circle(g, 0, hy - 25, 3.5, GOLD, null, 0);
    drawEyesThemed(g, 0, hy + 1, 8, z);
    g.strokeStyle = INK;
    g.lineWidth = 2.4;
    circle(g, -9, hy + 1, 7, null, INK, 2.2);
    circle(g, 9, hy + 1, 7, null, INK, 2.2);
    g.beginPath();
    g.moveTo(-2, hy + 1);
    g.lineTo(2, hy + 1);
    g.stroke();
    if (z) {
      g.beginPath();
      g.moveTo(4, hy - 5);
      g.lineTo(14, hy + 6);
      g.stroke();
    }
    ellipsePath(g, 0, hy + 11, 3.6, 3.2);
    paint(g, z ? '#87a862' : '#d8a17d', INK, 1.3);
    g.strokeStyle = INK;
    g.lineWidth = 1.8;
    g.beginPath();
    g.arc(0, hy + 15, 4.5, 0.2, Math.PI - 0.2);
    g.stroke();
    circle(g, -18, hy + 10, 2.2, GOLD_BRIGHT, INK, 0.8);
    circle(g, 18, hy + 10, 2.2, GOLD_BRIGHT, INK, 0.8);
  }

  function drawEgorArt(g, t, o) {
    const z = !!o.zombie;
    const skin = z ? '#8fae6b' : '#8a5a3b';
    const skinShade = z ? '#75965a' : '#71462d';
    drawLegs(g, o.walk || 0, z ? '#3e3f33' : '#32445f', '#241b18');

    roundRect(g, -20, -86, 40, 48, 11);
    paint(g, z ? '#4a6b3a' : '#3f6b3e', INK, 3.5);
    g.fillStyle = 'rgba(255, 255, 255, 0.1)';
    roundRect(g, -13, -77, 24, 24, 8);
    g.fill();
    roundRect(g, -21, -48, 42, 10, 3);
    paint(g, '#2f3028', INK, 2);
    g.fillStyle = GOLD;
    g.fillRect(-5, -47, 10, 8);

    if (z) {
      drawZombieArms(g, skin, -62);
    } else {
      drawArm(g, -18, -72, -30, -48, '#3f6b3e', skin);
      // кокос в руке
      g.save();
      g.translate(31, -66);
      drawArm(g, 16, -74, 28, -68, '#3f6b3e', skin);
      circle(g, 4, 0, 11, '#6b4526', INK, 2.6);
      circle(g, -2, -3, 2, '#3a2418', null, 0);
      circle(g, 5, 2, 2, '#3a2418', null, 0);
      circle(g, 9, -3, 2, '#3a2418', null, 0);
      g.strokeStyle = '#2f5d2d';
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(2, -10);
      g.quadraticCurveTo(14, -22, 22, -18);
      g.stroke();
      g.restore();
    }

    const hy = -102;
    // афро
    g.fillStyle = z ? '#2e2620' : '#171313';
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI + 0.3 + (i / 6) * (Math.PI - 0.6);
      circle(g, Math.cos(a) * 18, hy - 12 + Math.sin(a) * 17, 10 + (i % 2) * 2, z ? '#2e2620' : '#171313', INK, 2.2);
    }
    drawHeadBase(g, 0, hy, 21, skin);
    drawEyesThemed(g, 0, hy + 1, 8, z);
    ellipsePath(g, 2, hy + 8, 4.2, 3.4);
    paint(g, skinShade, INK, 1.4);
    g.strokeStyle = INK;
    g.lineWidth = 2;
    g.beginPath();
    g.arc(0, hy + 14, 6, 0.15, Math.PI - 0.15);
    g.stroke();
    if (z) {
      g.fillStyle = CREAM;
      for (let i = 0; i < 3; i++) g.fillRect(-8 + i * 6, hy + 18, 3, 3);
    }
  }

  function drawStepaArt(g, t, o) {
    const z = !!o.zombie;
    const skin = z ? SKIN_ZOMBIE : '#f0bd96';
    const shirt = z ? '#d4cbb4' : '#f3eee0';

    if (!z) {
      // скейтборд
      g.save();
      g.translate(0, -5);
      roundRect(g, -32, -3, 64, 8, 4);
      paint(g, '#b94835', INK, 2.6);
      circle(g, -20, 7, 5, '#2b2727', INK, 2);
      circle(g, 20, 7, 5, '#2b2727', INK, 2);
      g.restore();
    }

    drawLegs(g, o.walk || 0, z ? '#393a30' : '#27313c', '#241b18');
    roundRect(g, -17, -90, 34, 50, 9);
    paint(g, shirt, INK, 3.4);
    // воротник и галстук
    g.beginPath();
    g.moveTo(-10, -89);
    g.lineTo(0, -77);
    g.lineTo(10, -89);
    g.closePath();
    paint(g, z ? '#bdb39a' : '#e2dbc9', INK, 1.6);
    g.beginPath();
    g.moveTo(-4, -84);
    g.lineTo(4, -84);
    g.lineTo(6, -64);
    g.lineTo(0, -56);
    g.lineTo(-6, -64);
    g.closePath();
    paint(g, z ? '#5a6b4a' : '#3f5f56', INK, 1.4);

    if (z) {
      drawZombieArms(g, skin, -66);
    } else {
      drawArm(g, -16, -80, -28, -58, shirt, skin);
      drawArm(g, 16, -80, 28, -58, shirt, skin);
    }

    const hy = -112;
    // кудри
    g.fillStyle = z ? '#332820' : '#2a1d18';
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI * 0.98 + (i / 7) * Math.PI * 0.96;
      circle(g, Math.cos(a) * 20, hy - 10 + Math.sin(a) * 18, 8 + (i % 3) * 1.8, z ? '#332820' : '#2a1d18', INK, 2);
    }
    drawHeadBase(g, 0, hy, 20, skin);
    drawEyesThemed(g, 0, hy + 1, 8, z);
    ellipsePath(g, 0, hy + 10, 3.6, 3.1);
    paint(g, z ? '#87a862' : '#d8a17d', INK, 1.3);
    g.strokeStyle = INK;
    g.lineWidth = 1.8;
    g.beginPath();
    g.arc(0, hy + 15, 5, 0.15, Math.PI - 0.15);
    g.stroke();
    if (z) {
      g.strokeStyle = 'rgba(120, 180, 100, 0.7)';
      g.lineWidth = 1.8;
      g.beginPath();
      g.moveTo(-12, hy + 6);
      g.lineTo(-3, hy + 8);
      g.stroke();
    }
  }

  function drawClownArt(g, t, o) {
    const acrobat = o.variant === 'acrobat';
    const ringmaster = o.variant === 'ringmaster';
    const jester = o.variant === 'jester';
    const suit = jester ? '#4b2a63' : acrobat ? '#2b625c' : ringmaster ? '#6d1c27' : '#76364b';
    const trim = jester ? '#6dd6a0' : acrobat ? '#8fd8c4' : ringmaster ? GOLD_BRIGHT : '#f0c877';
    const skin = '#dfe8cf';
    const face = jester ? '#f4ead0' : skin;
    drawLegs(g, o.walk || 0, acrobat ? '#2b625c' : '#3a2b30', '#241b18');

    // туловище с полосками
    roundRect(g, -20, -92, 40, 54, 11);
    paint(g, suit, INK, 3.6);
    g.save();
    roundRect(g, -18, -90, 36, 50, 9);
    g.clip();
    g.fillStyle = trim;
    for (let i = 0; i < 3; i++) g.fillRect(-24, -86 + i * 17, 48, 7);
    g.restore();
    // воротник
    g.beginPath();
    g.moveTo(-16, -92);
    g.lineTo(-4, -80);
    g.lineTo(0, -90);
    g.lineTo(4, -80);
    g.lineTo(16, -92);
    g.closePath();
    paint(g, trim, INK, 2);

    // руки и большой красный нос
    if (acrobat) {
      drawArm(g, 18, -82, 36, -96, suit, skin);
      drawArm(g, -18, -82, -36, -64, suit, skin);
    } else if (ringmaster) {
      drawZombieArms(g, skin, -72);
      g.strokeStyle = '#3a2418';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(28, -58);
      g.lineTo(40, -30);
      g.stroke();
      circle(g, 41, -26, 6, '#d3a04a', INK, 2);
    } else {
      drawZombieArms(g, skin, -70);
    }

    const hy = -116;
    // рыжие кудри
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI + 0.25 + (i / 5) * (Math.PI - 0.5);
      circle(g, Math.cos(a) * 19, hy - 8 + Math.sin(a) * 17, 9 + (i % 2) * 2, acrobat ? '#3f6b3e' : '#d06a2e', INK, 2.2);
    }
    circle(g, 0, hy, 21, face, INK, 3.2);
    // глаза
    ellipsePath(g, -8, hy - 2, 5.5, 6.5);
    paint(g, '#f7edb0', null, 0);
    ellipsePath(g, 8, hy - 2, 5.5, 6.5);
    paint(g, '#f7edb0', null, 0);
    circle(g, -7, hy - 1, 2.4, '#b8202a', null, 0);
    circle(g, 7, hy - 1, 2.4, '#b8202a', null, 0);
    if (jester) {
      // зелёные ромбы на щеках
      g.fillStyle = trim;
      for (const sx of [-1, 1]) {
        g.beginPath();
        g.moveTo(sx * 16, hy + 4);
        g.lineTo(sx * 20, hy + 8);
        g.lineTo(sx * 16, hy + 12);
        g.lineTo(sx * 12, hy + 8);
        g.closePath();
        g.fill();
      }
    }
    // красный нос и улыбка
    circle(g, 0, hy + 7, 6.4, '#c93636', INK, 2.2);
    g.strokeStyle = '#7c2a28';
    g.lineWidth = 2.6;
    g.beginPath();
    g.arc(0, hy + 11, 10, 0.2, Math.PI - 0.2);
    g.stroke();
    // зубы
    g.fillStyle = '#f4ead0';
    for (let i = 0; i < 3; i++) g.fillRect(-5 + i * 4, hy + 17, 3, 4);
    // шляпа
    if (jester) {
      const horns = [
        [-18, hy - 15, -36, hy - 50, '#4b2a63'],
        [-2, hy - 19, 0, hy - 62, '#2b625c'],
        [16, hy - 15, 32, hy - 50, '#a5332c'],
      ];
      for (const [x0, y0, x1, y1, col] of horns) {
        g.beginPath();
        g.moveTo(x0 - 8, y0);
        g.lineTo(x1, y1);
        g.lineTo(x0 + 8, y0);
        g.closePath();
        paint(g, col, INK, 2.4);
        circle(g, x1, y1, 4.4, GOLD_BRIGHT, INK, 1.8);
      }
      roundRect(g, -21, hy - 21, 42, 8, 4);
      paint(g, '#f4ead0', INK, 2);
    } else if (ringmaster) {
      roundRect(g, -17, hy - 46, 34, 22, 3);
      paint(g, '#231b1d', INK, 2.6);
      roundRect(g, -22, hy - 26, 44, 5, 2);
      paint(g, '#231b1d', INK, 2.2);
      g.fillStyle = '#a5332c';
      g.fillRect(-17, hy - 33, 34, 4);
    } else if (acrobat) {
      // обруч акробата
      g.strokeStyle = GOLD_BRIGHT;
      g.lineWidth = 3;
      g.beginPath();
      g.arc(0, hy - 12, 22, Math.PI * 1.08, Math.PI * 1.92);
      g.stroke();
    } else {
      // маленькая шляпка клоуна
      circle(g, 0, hy - 25, 7, '#76364b', INK, 2);
      circle(g, 0, hy - 31, 3.4, GOLD_BRIGHT, null, 0);
    }
    if (!acrobat) {
      // огромные ботинки
      roundRect(g, -25, -7, 24, 12, 5);
      paint(g, '#a5332c', INK, 2.4);
      roundRect(g, 4, -7, 24, 12, 5);
      paint(g, '#a5332c', INK, 2.4);
    }
  }

  function drawCrowArt(g, t, o) {
    const flap = Math.sin((o.walk || 0) * 1.6 + t * 2.4);
    const y = -78;
    // хвост
    g.fillStyle = '#1b1719';
    g.beginPath();
    g.moveTo(14, y + 6);
    g.lineTo(38, y - 6);
    g.lineTo(34, y + 10);
    g.lineTo(40, y + 16);
    g.closePath();
    paint(g, '#1b1719', INK, 2.4);
    // крылья
    g.save();
    g.translate(-2, y + 2);
    g.rotate(flap * 0.35);
    g.beginPath();
    g.moveTo(-6, -2);
    g.quadraticCurveTo(-36, -28, -52, -8);
    g.quadraticCurveTo(-30, -2, -12, 14);
    g.closePath();
    paint(g, '#2a2226', INK, 2.6);
    g.restore();
    g.save();
    g.translate(4, y);
    g.rotate(-flap * 0.3);
    g.beginPath();
    g.moveTo(0, -4);
    g.quadraticCurveTo(28, -26, 42, -6);
    g.quadraticCurveTo(24, 0, 10, 12);
    g.closePath();
    paint(g, '#221c20', INK, 2.6);
    g.restore();
    // тело
    ellipsePath(g, 0, y + 2, 18, 23);
    paint(g, '#2a2226', INK, 2.8);
    g.fillStyle = SKIN_ZOMBIE;
    ellipsePath(g, 1, y + 10, 11, 10);
    g.fill();
    // голова
    circle(g, -15, y - 15, 13, '#1b1719', INK, 2.6);
    // клюв
    g.beginPath();
    g.moveTo(-25, y - 16);
    g.lineTo(-45, y - 10);
    g.lineTo(-24, y - 5);
    g.closePath();
    paint(g, '#c98a3a', INK, 2.2);
    // глаз
    circle(g, -19, y - 18, 3.4, '#ff6a56', null, 0);
    g.fillStyle = '#f4ead0';
    circle(g, -18.4, y - 18.6, 1.2, '#f4ead0', null, 0);
    // лапы
    g.strokeStyle = INK;
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(-5, y + 22);
    g.lineTo(-9, y + 32);
    g.moveTo(5, y + 22);
    g.lineTo(9, y + 32);
    g.stroke();
  }

  function drawWolfArt(g, t, o) {
    const walk = o.walk || 0;
    const leg = Math.sin(walk) * 5;
    // хвост
    g.strokeStyle = INK;
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(24, -44);
    g.quadraticCurveTo(38, -58, 46, -40);
    g.stroke();
    g.strokeStyle = '#5c6158';
    g.lineWidth = 4.5;
    g.stroke();
    // лапы
    g.strokeStyle = INK;
    g.lineWidth = 10;
    g.beginPath();
    g.moveTo(-20, -32);
    g.lineTo(-23 + leg, -6);
    g.moveTo(16, -32);
    g.lineTo(19 - leg, -6);
    g.stroke();
    g.strokeStyle = '#4c5049';
    g.lineWidth = 6;
    g.stroke();
    // тело
    ellipsePath(g, 0, -48, 34, 22);
    paint(g, '#5c6158', INK, 3.4);
    g.fillStyle = 'rgba(243, 227, 189, 0.15)';
    ellipsePath(g, -4, -56, 16, 8);
    g.fill();
    // голова
    circle(g, -34, -62, 16, '#656a60', INK, 3);
    // уши
    g.beginPath();
    g.moveTo(-45, -76);
    g.lineTo(-49, -92);
    g.lineTo(-36, -78);
    g.closePath();
    paint(g, '#4c5049', INK, 2.2);
    g.beginPath();
    g.moveTo(-28, -78);
    g.lineTo(-23, -92);
    g.lineTo(-16, -76);
    g.closePath();
    paint(g, '#4c5049', INK, 2.2);
    // морда
    g.beginPath();
    g.moveTo(-48, -60);
    g.lineTo(-66, -53);
    g.lineTo(-48, -46);
    g.closePath();
    paint(g, '#6e7368', INK, 2.6);
    circle(g, -66, -54, 3, '#2b2020', null, 0);
    // глаз
    circle(g, -38, -66, 3.6, '#ff6a56', null, 0);
    // зубы
    g.fillStyle = '#f4ead0';
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.moveTo(-58 + i * 5, -50);
      g.lineTo(-55 + i * 5, -45);
      g.lineTo(-52 + i * 5, -50);
      g.fill();
    }
    // шерсть
    g.strokeStyle = 'rgba(38, 20, 25, 0.5)';
    g.lineWidth = 1.4;
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.moveTo(-22 + i * 10, -66);
      g.lineTo(-25 + i * 10, -58);
      g.stroke();
    }
  }

  function drawBearArt(g, t, o) {
    const shaman = o.variant === 'shaman';
    const walk = o.walk || 0;
    const sway = Math.sin(walk) * 3;
    // ноги
    g.strokeStyle = INK;
    g.lineWidth = 16;
    g.beginPath();
    g.moveTo(-16, -40);
    g.lineTo(-20 + sway, -6);
    g.moveTo(16, -40);
    g.lineTo(20 - sway, -6);
    g.stroke();
    g.strokeStyle = '#5a3b28';
    g.lineWidth = 10;
    g.stroke();
    // тело
    ellipsePath(g, 0, -74, 42, 42);
    paint(g, '#6b452f', INK, 4);
    g.fillStyle = 'rgba(255, 218, 170, 0.18)';
    ellipsePath(g, -6, -82, 22, 16);
    g.fill();
    // руки
    drawArm(g, -36, -92, -50, -58, '#6b452f', '#7a5238');
    drawArm(g, 36, -92, 48, -60, '#6b452f', '#7a5238');
    // когти
    g.strokeStyle = '#f4ead0';
    g.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.moveTo(-51 + i * 3, -55);
      g.lineTo(-55 + i * 3, -48);
      g.stroke();
      g.beginPath();
      g.moveTo(47 + i * 3, -57);
      g.lineTo(51 + i * 3, -50);
      g.stroke();
    }
    // голова
    const hy = -128;
    circle(g, -17, hy - 20, 10, '#5a3b28', INK, 2.6);
    circle(g, 17, hy - 20, 10, '#5a3b28', INK, 2.6);
    circle(g, 0, hy, 28, '#6b452f', INK, 3.6);
    // морда
    ellipsePath(g, 0, hy + 10, 17, 13);
    paint(g, '#8a5f3e', INK, 2.4);
    ellipsePath(g, 0, hy + 4, 7, 5);
    paint(g, '#2b2020', null, 0);
    g.strokeStyle = '#2b2020';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, hy + 8);
    g.lineTo(0, hy + 14);
    g.stroke();
    // глаза
    circle(g, -11, hy - 2, 4.2, '#ff6a56', null, 0);
    circle(g, 11, hy - 2, 4.2, '#ff6a56', null, 0);
    // зубы
    g.fillStyle = '#f4ead0';
    for (let i = 0; i < 4; i++) g.fillRect(-12 + i * 7, hy + 19, 4, 5);
    if (shaman) {
      // костяное ожерелье и перья
      g.strokeStyle = '#d8c9a8';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(0, -104, 28, 0.2, Math.PI - 0.2);
      g.stroke();
      for (let i = 0; i < 5; i++) {
        circle(g, -20 + i * 10, -84 + Math.abs(i - 2) * 3, 4, '#e8d0a4', INK, 1.2);
      }
      g.fillStyle = '#a5332c';
      g.beginPath();
      g.moveTo(-30, hy - 22);
      g.lineTo(-38, hy - 46);
      g.lineTo(-22, hy - 30);
      g.closePath();
      g.fill();
      g.fillStyle = GOLD_BRIGHT;
      g.beginPath();
      g.moveTo(30, hy - 22);
      g.lineTo(38, hy - 46);
      g.lineTo(22, hy - 30);
      g.closePath();
      g.fill();
    }
  }


  function drawSnakeArt(g, t, o) {
    const walk = o.walk || 0;
    const sway = Math.sin(walk * 1.7) * 5;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    // извивающееся тело
    g.strokeStyle = INK;
    g.lineWidth = 21;
    g.beginPath();
    g.moveTo(34, -8);
    g.bezierCurveTo(32, -30 + sway, 10, -32 - sway, -2, -26);
    g.stroke();
    g.strokeStyle = '#5f8f3e';
    g.lineWidth = 14;
    g.stroke();
    // пятна на спине
    g.fillStyle = '#3f632a';
    for (let i = 0; i < 3; i++) {
      ellipsePath(g, 20 - i * 13, -24 + Math.sin(walk * 1.7 + i) * 3, 4.5, 3);
      g.fill();
    }
    // хвост
    g.beginPath();
    g.moveTo(32, -5);
    g.lineTo(47, -14);
    g.lineTo(33, -19);
    g.closePath();
    paint(g, '#5f8f3e', INK, 2.4);
    // голова
    ellipsePath(g, -16, -34, 18, 13);
    paint(g, '#6d9a45', INK, 3);
    // открытая пасть
    g.beginPath();
    g.moveTo(-32, -34);
    g.lineTo(-18, -27);
    g.lineTo(-30, -21);
    g.closePath();
    paint(g, '#2b2020', null, 0);
    // клыки
    g.fillStyle = '#f4ead0';
    g.beginPath();
    g.moveTo(-30, -31);
    g.lineTo(-27, -24);
    g.lineTo(-24, -30);
    g.closePath();
    g.fill();
    // глаз
    circle(g, -19, -41, 4.4, '#f7edb0', INK, 1.8);
    g.fillStyle = '#b8202a';
    g.fillRect(-19.8, -44, 1.7, 6);
    // раздвоенный язык
    g.strokeStyle = '#c93636';
    g.lineWidth = 2.2;
    g.beginPath();
    g.moveTo(-32, -25);
    g.lineTo(-45, -24);
    g.lineTo(-52, -29);
    g.moveTo(-45, -24);
    g.lineTo(-52, -19);
    g.stroke();
  }

  function drawBoarArt(g, t, o) {
    const walk = o.walk || 0;
    const leg = Math.sin(walk * 1.5) * 4;
    // ноги
    g.strokeStyle = INK;
    g.lineWidth = 10;
    g.beginPath();
    g.moveTo(-25, -30);
    g.lineTo(-27 + leg, -5);
    g.moveTo(-8, -28);
    g.lineTo(-6 - leg, -5);
    g.moveTo(14, -30);
    g.lineTo(12 + leg, -5);
    g.moveTo(28, -28);
    g.lineTo(30 - leg, -5);
    g.stroke();
    g.strokeStyle = '#4f3728';
    g.lineWidth = 6;
    g.stroke();
    // хвост
    g.strokeStyle = INK;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(36, -58);
    g.quadraticCurveTo(48, -62, 44, -72);
    g.stroke();
    // тело
    ellipsePath(g, 0, -52, 38, 27);
    paint(g, '#5a4030', INK, 3.4);
    g.fillStyle = 'rgba(255, 218, 170, 0.12)';
    ellipsePath(g, -4, -62, 20, 10);
    g.fill();
    // щетина на спине
    g.strokeStyle = INK;
    g.lineWidth = 4;
    for (let i = 0; i < 5; i++) {
      const bx = -16 + i * 11;
      g.beginPath();
      g.moveTo(bx, -74 + Math.abs(i - 2) * 2);
      g.lineTo(bx - 3, -86 - (i % 2) * 3);
      g.stroke();
    }
    // ухо
    g.beginPath();
    g.moveTo(-30, -64);
    g.lineTo(-22, -82);
    g.lineTo(-14, -62);
    g.closePath();
    paint(g, '#4f3728', INK, 2.6);
    // голова
    ellipsePath(g, -36, -50, 22, 19);
    paint(g, '#634735', INK, 3.2);
    // пятачок
    ellipsePath(g, -55, -44, 9, 11);
    paint(g, '#b98d6e', INK, 2.4);
    circle(g, -57, -47, 1.8, '#3a2418', null, 0);
    circle(g, -57, -40, 1.8, '#3a2418', null, 0);
    // клыки
    g.fillStyle = '#f4ead0';
    g.beginPath();
    g.moveTo(-43, -36);
    g.lineTo(-38, -22);
    g.lineTo(-33, -35);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(-56, -35);
    g.lineTo(-58, -20);
    g.lineTo(-50, -33);
    g.closePath();
    g.fill();
    // глаз
    circle(g, -39, -58, 3.6, '#ff6a56', null, 0);
    // боевой окрас
    g.strokeStyle = '#a5332c';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(-22, -58);
    g.lineTo(-12, -64);
    g.stroke();
    if (o.turbo > 0) {
      g.strokeStyle = 'rgba(255, 196, 90, 0.8)';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(44, -24);
      g.lineTo(66, -18);
      g.stroke();
    }
  }


  function drawKsyushaArt(g,t,o){
    drawLegs(g,o.walk||0,'#6d6870','#29242a');
    roundRect(g,-22,-112,44,70,8);paint(g,'#8b8790',INK,3);
    roundRect(g,-25,-112,50,22,4);paint(g,'#f1eadc',INK,2.4);
    g.beginPath();g.moveTo(-9,-108);g.lineTo(0,-92);g.lineTo(9,-108);g.closePath();paint(g,'#d7d0c8',INK,1.8);
    drawArm(g,-20,-96,-34,-56,'#8b8790',SKIN);drawArm(g,20,-96,34,-56,'#8b8790',SKIN);
    circle(g,0,-142,27,SKIN,INK,3);
    for(let i=0;i<9;i++){const x=-29+i*7;g.strokeStyle='#765039';g.lineWidth=7;g.lineCap='round';g.beginPath();g.moveTo(x,-158);g.bezierCurveTo(x-10,-120,x+12,-96+Math.sin(t*3+i)*3,x+4,-48);g.stroke();g.strokeStyle='#a77a55';g.lineWidth=2;g.beginPath();g.moveTo(x+1,-150);g.quadraticCurveTo(x-4,-105,x+8,-66);g.stroke();}
    circle(g,-9,-145,2.4,'#34251f',null,0);circle(g,9,-145,2.4,'#34251f',null,0);g.strokeStyle='#9b5b59';g.lineWidth=2;g.beginPath();g.moveTo(-6,-130);g.quadraticCurveTo(0,-127,6,-130);g.stroke();
    if(o.bump>0){g.strokeStyle='#c69a70';g.lineWidth=5;g.beginPath();g.moveTo(-24,-142);g.quadraticCurveTo(-70,-110,-54,-78);g.moveTo(24,-142);g.quadraticCurveTo(70,-110,54,-78);g.stroke();}
  }
  function drawTatianaArt(g,t,o){
    drawLegs(g,o.walk||0,'#514a48','#292323');ellipsePath(g,0,-72,39,39);paint(g,'#82736c',INK,3.2);roundRect(g,-31,-111,62,18,5);paint(g,'#eee5d4',INK,2.2);
    drawArm(g,-28,-94,-44,-55,'#82736c',SKIN);drawArm(g,28,-94,44,-55,'#82736c',SKIN);circle(g,0,-133,29,SKIN,INK,3);
    roundRect(g,-31,-157,62,28,12);paint(g,'#49362e',INK,2.5);roundRect(g,-32,-145,12,43,5);paint(g,'#49362e',INK,2.2);roundRect(g,20,-145,12,43,5);paint(g,'#49362e',INK,2.2);
    circle(g,-10,-135,2.5,'#30231e',null,0);circle(g,10,-135,2.5,'#30231e',null,0);g.strokeStyle='#75413a';g.lineWidth=2.2;g.beginPath();g.moveTo(-8,-119);g.quadraticCurveTo(0,-114,8,-119);g.stroke();
    if(o.bump>0){g.strokeStyle='rgba(255,220,140,.9)';g.lineWidth=4;g.beginPath();g.arc(0,-42,54,Math.PI,TAU);g.stroke();}
  }
  function drawMineArt(g,x,y,armed,armT,t,scale,alpha){
    g.save();g.globalAlpha=alpha;g.translate(x,y);g.scale(scale,scale);ellipsePath(g,0,-4,34,13);paint(g,'#5b3b25',INK,2.5);
    if(!armed){for(let i=0;i<5;i++){g.strokeStyle='#80603b';g.lineWidth=3;g.beginPath();g.moveTo(-22+i*10,-8);g.lineTo(-27+i*10,-17);g.stroke();}drawLabel(g,'МИНА '+Math.ceil(Math.max(0,armT)),0,-32,11,GOLD_BRIGHT);}
    else{ellipsePath(g,0,-23,19,15);paint(g,'#b88a4d',INK,2.5);circle(g,-6,-27,2,'#44301f',null,0);circle(g,6,-27,2,'#44301f',null,0);drawLabel(g,'ГОТОВА',0,-51,9,GOLD_BRIGHT);}g.restore();
  }

  function drawCharacter(id, g, t, o) {
    o = o || {};
    g.save();
    g.translate(o.x || 0, o.y || 0);
    const s = o.scale || 1;
    g.scale((o.face || 1) * s, s);
    if (o.alpha !== undefined) g.globalAlpha = o.alpha;
    if (id === 'boss' || id === 'letunov') drawLetunovArt(g, t, o);
    else if (id === 'denis') drawDenisArt(g, t, o);
    else if (id === 'nikita') drawNikitaArt(g, t, o);
    else if (id === 'elena') drawElenaArt(g, t, o);
    else if (id === 'egor') drawEgorArt(g, t, o);
    else if (id === 'stepa') drawStepaArt(g, t, o);
    else if (id === 'belly') drawBellyLetunovArt(g, t, o);
    else if (id === 'ksyusha') drawKsyushaArt(g, t, o);
    else if (id === 'tatiana') drawTatianaArt(g, t, o);
    else if (id === 'matvey') { drawLetunovArt(g, t, o); drawMatveyFace(g, 0, -42, 27, o.alpha); }
    else if (id === 'clown') drawClownArt(g, t, o);
    else if (id === 'crow') drawCrowArt(g, t, o);
    else if (id === 'snake') drawSnakeArt(g, t, o);
    else if (id === 'boar') drawBoarArt(g, t, o);
    else if (id === 'wolf') drawWolfArt(g, t, o);
    else if (id === 'bear') drawBearArt(g, t, o);
    g.restore();
  }

  // ---------- портреты для карточек ----------

  const portraitCache = {};
  const matveyPhoto = new Image();
  matveyPhoto.src = 'matvey.webp';
  function drawMatveyFace(g, x, y, size, alpha) {
    if (!matveyPhoto.complete || !matveyPhoto.naturalWidth) return;
    g.save();
    g.globalAlpha = alpha === undefined ? 1 : alpha;
    g.beginPath();
    g.arc(x, y, size, 0, TAU);
    g.clip();
    const sw = matveyPhoto.naturalWidth, sh = matveyPhoto.naturalHeight;
    const side = Math.min(sw, sh) * 0.58;
    g.drawImage(matveyPhoto, (sw-side)/2, sh*0.10, side, side, x-size, y-size, size*2, size*2);
    g.restore();
  }

  function getPortrait(id) {
    if (portraitCache[id]) return portraitCache[id];
    const def = PLANT_BY_ID[id];
    const c = document.createElement('canvas');
    c.width = 96;
    c.height = 86;
    const g = c.getContext('2d');
    g.save();
    g.beginPath();
    g.rect(0, 0, 96, 86);
    g.clip();
    const bg = g.createRadialGradient(48, 34, 4, 48, 44, 66);
    bg.addColorStop(0, def.color);
    bg.addColorStop(0.72, 'rgba(38, 20, 25, 0.9)');
    bg.addColorStop(1, '#1b1013');
    g.fillStyle = bg;
    g.fillRect(0, 0, 96, 86);
    g.globalAlpha = 0.12;
    g.strokeStyle = CREAM;
    g.lineWidth = 2;
    for (let i = -2; i < 9; i++) {
      g.beginPath();
      g.moveTo(i * 14, 86);
      g.lineTo(i * 14 + 30, 0);
      g.stroke();
    }
    g.globalAlpha = 1;
    if(id==='matvey') { drawLetunovArt(g,0,{x:48,y:94,scale:0.58,face:1}); drawMatveyFace(g,48,48,23,1); }
    else if(id==='mine') drawMineArt(g,48,82,false,7,0,0.72,1);
    else drawCharacter(id, g, 0, { x: 48, y: 94, scale: 0.58, face: 1 });
    g.restore();
    portraitCache[id] = c;
    return c;
  }

  // ---------- фон: школа, двор и забор ----------

  let yardDecor = null;

  function ensureDecor() {
    if (yardDecor) return;
    yardDecor = [];
    for (let i = 0; i < 74; i++) {
      yardDecor.push({
        x: rand(BOARD.left + 12, BOARD.right - 12),
        y: rand(BOARD.top + 12, BOARD.bottom - 8),
        kind: i % 5,
        size: rand(0.7, 1.4),
        phase: rand(0, TAU),
      });
    }
  }

  function drawSchool(t) {
    // стена
    const wall = ctx.createLinearGradient(0, 150, 0, 660);
    wall.addColorStop(0, '#ddc9a0');
    wall.addColorStop(0.55, '#c9ae80');
    wall.addColorStop(1, '#a98a5f');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 150, 348, 510);

    // цоколь
    ctx.fillStyle = '#6d4d34';
    ctx.fillRect(0, 620, 348, 40);
    ctx.fillStyle = 'rgba(255, 236, 198, 0.18)';
    ctx.fillRect(0, 620, 348, 4);

    // крыша
    ctx.fillStyle = '#7e2f2c';
    ctx.beginPath();
    ctx.moveTo(0, 150);
    ctx.lineTo(356, 150);
    ctx.lineTo(340, 112);
    ctx.lineTo(0, 112);
    ctx.closePath();
    paint(ctx, '#7e2f2c', INK, 4);
    ctx.strokeStyle = 'rgba(38, 20, 25, 0.25)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 42, 112);
      ctx.lineTo(i * 42 + 10, 150);
      ctx.stroke();
    }
    ctx.fillStyle = '#5c211f';
    ctx.fillRect(0, 146, 356, 9);

    // табличка
    roundRect(ctx, 44, 178, 244, 56, 6);
    paint(ctx, 'rgba(43, 25, 20, 0.95)', GOLD, 3);
    drawText(ctx, 'ШКОЛА №53', 166, 207, 26, GOLD_BRIGHT, 'center');
    drawLabel(ctx, 'ГОРОДОК ЛЕТУНОВА', 166, 229, 8, 'rgba(243, 227, 189, 0.72)', 'center');

    // окна
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 2; col++) {
        const x = 54 + col * 116;
        const y = 268 + row * 136;
        roundRect(ctx, x - 5, y - 5, 70, 90, 4);
        paint(ctx, '#4a3222', INK, 3);
        const glass = ctx.createLinearGradient(x, y, x + 60, y + 80);
        glass.addColorStop(0, row === 0 ? '#8fb3ac' : '#a8c0b1');
        glass.addColorStop(1, '#47645f');
        ctx.fillStyle = glass;
        ctx.fillRect(x, y, 60, 80);
        ctx.strokeStyle = 'rgba(38, 20, 25, 0.55)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x + 30, y);
        ctx.lineTo(x + 30, y + 80);
        ctx.moveTo(x, y + 38);
        ctx.lineTo(x + 60, y + 38);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 247, 208, 0.16)';
        ctx.beginPath();
        ctx.moveTo(x + 4, y + 76);
        ctx.lineTo(x + 44, y + 4);
        ctx.lineTo(x + 58, y + 4);
        ctx.lineTo(x + 16, y + 78);
        ctx.closePath();
        ctx.fill();
        // горшок с цветком
        ctx.fillStyle = '#8a4d2d';
        ctx.fillRect(x + 20, y + 84, 20, 8);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 20, y + 84, 20, 8);
      }
    }

    // дверь
    roundRect(ctx, 248, 462, 78, 158, 5);
    paint(ctx, '#5a3826', INK, 4);
    roundRect(ctx, 256, 470, 62, 150, 4);
    paint(ctx, '#75492e', INK, 2.5);
    const glassDoor = ctx.createLinearGradient(256, 470, 318, 620);
    glassDoor.addColorStop(0, '#9fbdb0');
    glassDoor.addColorStop(1, '#48645b');
    ctx.fillStyle = glassDoor;
    ctx.fillRect(262, 478, 50, 78);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.strokeRect(262, 478, 50, 78);
    ctx.beginPath();
    ctx.moveTo(287, 478);
    ctx.lineTo(287, 556);
    ctx.stroke();
    circle(ctx, 310, 580, 3.2, GOLD_BRIGHT, INK, 1.4);
    drawText(ctx, 'ВХОД', 287, 565, 13, CREAM, 'center');

    // звонок над дверью
    ctx.save();
    ctx.translate(287, 438);
    ctx.rotate(Math.sin(t * 1.5) * 0.05);
    ctx.beginPath();
    ctx.arc(0, 0, 13, Math.PI, TAU);
    ctx.closePath();
    paint(ctx, GOLD_BRIGHT, INK, 2.6);
    circle(ctx, 0, 12, 4, GOLD, INK, 1.6);
    ctx.restore();

    // ступеньки
    ctx.fillStyle = '#8c7250';
    ctx.fillRect(240, 620, 94, 12);
    ctx.fillStyle = '#77603f';
    ctx.fillRect(232, 632, 110, 14);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(240, 620, 94, 12);
    ctx.strokeRect(232, 632, 110, 14);

    // плющ
    ctx.strokeStyle = '#3f6b3e';
    ctx.lineWidth = 3;
    for (let i = 0; i < 7; i++) {
      const y = 220 + i * 54;
      ctx.beginPath();
      ctx.moveTo(4, y);
      ctx.quadraticCurveTo(24, y + 20, 14, y + 44);
      ctx.stroke();
      for (let k = 0; k < 3; k++) {
        circle(ctx, 8 + k * 5, y + 12 + k * 10, 3.4, '#4f8a4b', INK, 1);
      }
    }

    // тень школы на траве
    const shade = ctx.createLinearGradient(348, 0, 400, 0);
    shade.addColorStop(0, 'rgba(22, 14, 10, 0.34)');
    shade.addColorStop(1, 'rgba(22, 14, 10, 0)');
    ctx.fillStyle = shade;
    ctx.fillRect(348, 158, 58, 470);
  }

  function drawGate() {
    // кусты
    for (let i = 0; i < 3; i++) {
      circle(ctx, 1238 + i * 20, 620 - (i % 2) * 6, 24, '#355c2f', INK, 3);
    }
    // столбы
    for (const x of [1212, 1264]) {
      roundRect(ctx, x, 372, 18, 250, 4);
      paint(ctx, '#8d7b62', INK, 3);
      roundRect(ctx, x - 4, 362, 26, 16, 4);
      paint(ctx, '#a38f70', INK, 3);
      circle(ctx, x + 9, 380, 4, GOLD, INK, 1.4);
    }
    // решётка
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(1228, 396);
    ctx.lineTo(1228, 620);
    ctx.moveTo(1258, 396);
    ctx.lineTo(1258, 620);
    ctx.stroke();
    ctx.strokeStyle = '#3c4a48';
    ctx.lineWidth = 3;
    for (let i = 0; i < 7; i++) {
      const x = 1220 + i * 7;
      ctx.beginPath();
      ctx.moveTo(x, 402);
      ctx.lineTo(x + 2, 618);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(1218, 430);
    ctx.lineTo(1268, 430);
    ctx.moveTo(1218, 560);
    ctx.lineTo(1268, 560);
    ctx.stroke();
    // табличка входа
    roundRect(ctx, 1188, 324, 104, 32, 5);
    paint(ctx, 'rgba(43, 25, 20, 0.9)', GOLD, 2.4);
    drawText(ctx, 'ВХОД', 1240, 341, 16, GOLD_BRIGHT, 'center');
  }

  const BATTLE_SCENES = {
    school: {
      baseTop: '#4c7a3c', baseMid: '#3b632f', baseBottom: '#294a25',
      rowA: '#497436', rowB: '#527f3c',
      grid: 'rgba(243, 227, 189, 0.13)', corner: 'rgba(255, 248, 225, 0.2)',
      edgeA: '#e8d36a', edgeB: '#e88a9a',
      soilTop: '#4a3a24', soilBottom: '#2a2116',
    },
    circus: {
      baseTop: '#7b4434', baseMid: '#5e2e29', baseBottom: '#33191d',
      rowA: '#7d5639', rowB: '#8c6242',
      grid: 'rgba(255, 226, 170, 0.11)', corner: 'rgba(255, 240, 190, 0.17)',
      edgeA: '#f0c75e', edgeB: '#c95937',
      soilTop: '#3a1f1e', soilBottom: '#1d0f11',
    },
    skate: {
      baseTop: '#65727a', baseMid: '#48555c', baseBottom: '#263238',
      rowA: '#4e5b62', rowB: '#59676e',
      grid: 'rgba(225, 245, 255, 0.13)', corner: 'rgba(255, 255, 255, 0.16)',
      edgeA: '#d7e6ea', edgeB: '#6f9a8c',
      soilTop: '#313a3d', soilBottom: '#181f22',
    },
    forest: {
      baseTop: '#395733', baseMid: '#294527', baseBottom: '#17281a',
      rowA: '#3b5730', rowB: '#456638',
      grid: 'rgba(215, 255, 195, 0.08)', corner: 'rgba(230, 255, 210, 0.12)',
      edgeA: '#e8d36a', edgeB: '#b9d37a',
      soilTop: '#3a2b1c', soilBottom: '#1c140e',
    },
    darkcastle: {
      baseTop: '#3b3449', baseMid: '#2a2438', baseBottom: '#14111e',
      rowA: '#403a4c', rowB: '#494256',
      grid: 'rgba(205, 195, 255, 0.10)', corner: 'rgba(220, 210, 255, 0.14)',
      edgeA: '#a5a0c9', edgeB: '#7a5c8f',
      soilTop: '#231d2e', soilBottom: '#0e0b15',
    },
  };

  function drawSceneDecor(t, locId) {
    for (const d of yardDecor) {
      if (locId === 'circus') {
        if (d.kind === 0) {
          ctx.save();
          ctx.translate(d.x, d.y);
          ctx.rotate(d.phase + t * 0.15);
          ctx.fillStyle = d.size > 1 ? 'rgba(240, 199, 94, 0.5)' : 'rgba(201, 89, 55, 0.42)';
          ctx.fillRect(-3 * d.size, -1.5 * d.size, 6 * d.size, 3 * d.size);
          ctx.restore();
        } else if (d.kind === 1) {
          starPath(ctx, d.x, d.y, 5, 3.6 * d.size, 1.6 * d.size, d.phase);
          paint(ctx, 'rgba(255, 236, 170, 0.42)', null, 0);
        } else if (d.kind === 2) {
          ellipsePath(ctx, d.x, d.y, 3.4 * d.size, 1.5 * d.size, d.phase * 0.5);
          ctx.fillStyle = 'rgba(64, 33, 24, 0.38)';
          ctx.fill();
        } else if (d.kind === 3) {
          ctx.strokeStyle = 'rgba(255, 236, 170, 0.18)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(d.x - 5, d.y);
          ctx.lineTo(d.x + 5, d.y - 3);
          ctx.stroke();
        } else {
          ctx.fillStyle = 'rgba(240, 224, 184, 0.12)';
          ctx.beginPath();
          ctx.ellipse(d.x, d.y, 5 * d.size, 2 * d.size, d.phase, 0, TAU);
          ctx.fill();
        }
      } else if (locId === 'skate') {
        if (d.kind === 0) {
          ctx.strokeStyle = 'rgba(26, 31, 34, 0.42)';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(d.x - 6, d.y - 3);
          ctx.lineTo(d.x - 1, d.y);
          ctx.lineTo(d.x + 4, d.y - 2);
          ctx.lineTo(d.x + 7, d.y + 3);
          ctx.stroke();
        } else if (d.kind === 1) {
          ctx.fillStyle = 'rgba(111, 154, 140, 0.22)';
          circle(ctx, d.x, d.y, 2.2 * d.size, 'rgba(111, 154, 140, 0.22)', null, 0);
          circle(ctx, d.x + 4 * d.size, d.y + 2, 1.2 * d.size, 'rgba(220, 120, 130, 0.18)', null, 0);
        } else if (d.kind === 2) {
          circle(ctx, d.x, d.y, 2.4 * d.size, 'rgba(210, 225, 230, 0.3)', 'rgba(30, 38, 42, 0.5)', 1);
        } else if (d.kind === 3) {
          ctx.strokeStyle = 'rgba(235, 246, 250, 0.22)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(d.x - 7, d.y + 3);
          ctx.lineTo(d.x + 6, d.y - 3);
          ctx.stroke();
        } else {
          starPath(ctx, d.x, d.y, 5, 4 * d.size, 1.8 * d.size, d.phase);
          paint(ctx, 'rgba(111, 154, 140, 0.16)', null, 0);
        }
      } else if (locId === 'forest') {
        if (d.kind === 0) {
          ctx.strokeStyle = 'rgba(150, 190, 105, 0.32)';
          ctx.lineWidth = 1.4;
          for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.moveTo(d.x + i * 2, d.y);
            ctx.lineTo(d.x - 3 + i * 3, d.y - 6 * d.size);
            ctx.stroke();
          }
        } else if (d.kind === 1) {
          ctx.fillStyle = 'rgba(226, 214, 190, 0.3)';
          ctx.fillRect(d.x - 1, d.y - 3, 2, 5);
          ellipsePath(ctx, d.x, d.y - 5, 3.5 * d.size, 2 * d.size);
          paint(ctx, 'rgba(180, 80, 60, 0.35)', null, 0);
        } else if (d.kind === 2) {
          ctx.fillStyle = 'rgba(180, 140, 60, 0.32)';
          ellipsePath(ctx, d.x, d.y, 4 * d.size, 1.8 * d.size, -0.5);
          ctx.fill();
        } else if (d.kind === 3) {
          const glow = 0.35 + Math.sin(t * 2.4 + d.phase) * 0.25;
          ctx.save();
          ctx.globalAlpha = glow;
          circle(ctx, d.x, d.y, 6 * d.size, 'rgba(220, 255, 140, 0.22)', null, 0);
          circle(ctx, d.x, d.y, 1.5 * d.size, '#e8ff9a', null, 0);
          ctx.restore();
        } else {
          ctx.strokeStyle = 'rgba(90, 62, 38, 0.45)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(d.x - 5, d.y);
          ctx.quadraticCurveTo(d.x, d.y - 3, d.x + 6, d.y + 1);
          ctx.stroke();
        }
      } else if (locId === 'darkcastle') {
        if (d.kind === 0) {
          ctx.strokeStyle = 'rgba(10, 8, 16, 0.45)';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(d.x - 5, d.y - 3);
          ctx.lineTo(d.x - 1, d.y + 1);
          ctx.lineTo(d.x + 3, d.y - 1);
          ctx.lineTo(d.x + 6, d.y + 4);
          ctx.stroke();
        } else if (d.kind === 1) {
          ctx.strokeStyle = 'rgba(220, 212, 190, 0.22)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(d.x - 5, d.y - 2);
          ctx.lineTo(d.x + 5, d.y + 2);
          ctx.stroke();
          circle(ctx, d.x - 6, d.y - 3, 1.6, 'rgba(220, 212, 190, 0.22)', null, 0);
          circle(ctx, d.x + 6, d.y + 3, 1.6, 'rgba(220, 212, 190, 0.22)', null, 0);
        } else if (d.kind === 2) {
          const glow = 0.3 + Math.sin(t * 3 + d.phase) * 0.2;
          ctx.save();
          ctx.globalAlpha = glow;
          circle(ctx, d.x, d.y, 2 * d.size, '#b58cff', null, 0);
          ctx.restore();
        } else if (d.kind === 3) {
          starPath(ctx, d.x, d.y, 4, 3.4 * d.size, 1.4 * d.size, d.phase);
          paint(ctx, null, 'rgba(190, 170, 255, 0.2)', 1);
        } else {
          ctx.strokeStyle = 'rgba(200, 195, 220, 0.14)';
          ctx.lineWidth = 1;
          for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.moveTo(d.x - 4, d.y - 4);
            ctx.lineTo(d.x + 4 - i * 3, d.y + 3);
            ctx.stroke();
          }
        }
      }
    }
  }

  function drawSceneSoil(scene, locId) {
    const soil = ctx.createLinearGradient(0, 636, 0, 720);
    soil.addColorStop(0, scene.soilTop);
    soil.addColorStop(1, scene.soilBottom);
    ctx.fillStyle = soil;
    ctx.fillRect(0, 636, W, 84);
    ctx.fillStyle = 'rgba(255, 236, 198, 0.1)';
    ctx.fillRect(0, 636, W, 3);
    if (locId === 'school') {
      for (let i = 0; i < 34; i++) {
        const x = (i * 97 + 30) % W;
        const y = 654 + (i % 4) * 14;
        ctx.fillStyle = 'rgba(230, 210, 170, 0.14)';
        ctx.beginPath();
        ctx.ellipse(x, y, 5, 2, 0.2, 0, TAU);
        ctx.fill();
      }
    } else if (locId === 'circus') {
      ctx.fillStyle = 'rgba(211, 160, 74, 0.22)';
      ctx.fillRect(0, 643, W, 2);
      ctx.fillRect(0, 704, W, 2);
      for (let i = 0; i < 22; i++) {
        starPath(ctx, (i * 123 + 40) % W, 664 + (i % 3) * 15, 5, 4.2, 1.8, i);
        paint(ctx, 'rgba(240, 199, 94, 0.2)', null, 0);
      }
      ctx.strokeStyle = 'rgba(120, 45, 40, 0.4)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 170, 636);
        ctx.lineTo(i * 170 + 90, 720);
        ctx.stroke();
      }
    } else if (locId === 'skate') {
      ctx.strokeStyle = 'rgba(235, 246, 250, 0.32)';
      ctx.lineWidth = 3;
      ctx.setLineDash([26, 22]);
      ctx.beginPath();
      ctx.moveTo(0, 690);
      ctx.lineTo(W, 690);
      ctx.stroke();
      ctx.setLineDash([]);
      for (let i = 0; i < 20; i++) {
        const x = (i * 131 + 20) % W;
        const y = 654 + (i % 4) * 14;
        ctx.strokeStyle = 'rgba(20, 26, 30, 0.45)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 10, y + 4);
        ctx.lineTo(x + 18, y);
        ctx.stroke();
      }
    } else if (locId === 'forest') {
      ctx.strokeStyle = 'rgba(90, 62, 38, 0.55)';
      ctx.lineWidth = 4;
      for (let i = 0; i < 9; i++) {
        const x = i * 158 - 30;
        ctx.beginPath();
        ctx.moveTo(x, 636);
        ctx.bezierCurveTo(x + 30, 660, x - 20, 688, x + 34, 720);
        ctx.stroke();
      }
      for (let i = 0; i < 16; i++) {
        const x = (i * 101 + 60) % W;
        const y = 664 + (i % 4) * 12;
        ctx.fillStyle = 'rgba(180, 160, 110, 0.18)';
        ctx.beginPath();
        ctx.ellipse(x, y, 5, 2.4, 0.2, 0, TAU);
        ctx.fill();
      }
      for (let i = 0; i < 7; i++) {
        const x = 90 + i * 170;
        ctx.fillStyle = 'rgba(226, 214, 190, 0.3)';
        ctx.fillRect(x, 681, 3, 8);
        ellipsePath(ctx, x + 1, 678, 7, 4);
        paint(ctx, 'rgba(180, 80, 60, 0.32)', null, 0);
      }
    } else {
      for (let i = 0; i < 12; i++) {
        const x = (i * 137 + 35) % W;
        ctx.strokeStyle = 'rgba(10, 8, 16, 0.45)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x, 640);
        ctx.lineTo(x + 18, 662);
        ctx.lineTo(x + 8, 684);
        ctx.lineTo(x + 25, 712);
        ctx.stroke();
      }
      for (let i = 0; i < 14; i++) {
        const x = (i * 109 + 70) % W;
        const y = 658 + (i % 3) * 16;
        circle(ctx, x, y, 1.8, 'rgba(181, 140, 255, 0.35)', null, 0);
      }
      ctx.fillStyle = 'rgba(211, 160, 74, 0.2)';
      ctx.fillRect(0, 643, W, 2);
    }
  }

  function drawCircusTent(t) {
    const wall = ctx.createLinearGradient(0, 150, 0, 620);
    wall.addColorStop(0, '#8a3a34');
    wall.addColorStop(0.6, '#6a2628');
    wall.addColorStop(1, '#3b161d');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 150, 348, 470);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 150, 348, 470);
    ctx.clip();
    for (let i = 0; i < 9; i++) {
      const x = -26 + i * 46;
      ctx.fillStyle = i % 2 ? 'rgba(242, 225, 186, 0.09)' : 'rgba(18, 6, 12, 0.22)';
      ctx.beginPath();
      ctx.moveTo(x, 150);
      ctx.lineTo(x + 22, 150);
      ctx.lineTo(x + 32, 620);
      ctx.lineTo(x - 10, 620);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // верхний фестон
    for (let i = 0; i < 8; i++) {
      const x = 22 + i * 44;
      ctx.fillStyle = i % 2 ? '#7f2d2c' : '#efe0b8';
      ctx.beginPath();
      ctx.moveTo(x - 24, 150);
      ctx.lineTo(x + 24, 150);
      ctx.lineTo(x + 24, 172);
      ctx.quadraticCurveTo(x, 208, x - 24, 172);
      ctx.closePath();
      paint(ctx, i % 2 ? '#7f2d2c' : '#efe0b8', INK, 2.4);
      circle(ctx, x, 178, 4.5, i % 2 ? GOLD_BRIGHT : '#a5332c', INK, 1.2);
    }

    // гирлянда
    ctx.strokeStyle = 'rgba(255, 224, 160, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 236);
    ctx.quadraticCurveTo(174, 204, 348, 238);
    ctx.stroke();
    for (let i = 0; i <= 8; i++) {
      const x = i * 43.5;
      const y = 236 - Math.sin((i / 8) * Math.PI) * 26;
      circle(ctx, x, y, 3.4, GOLD_BRIGHT, INK, 1.2);
      ctx.globalAlpha = 0.18;
      circle(ctx, x, y, 10, GOLD_BRIGHT, null, 0);
      ctx.globalAlpha = 1;
    }

    // вход-арка
    ctx.beginPath();
    ctx.moveTo(104, 620);
    ctx.lineTo(104, 396);
    ctx.quadraticCurveTo(174, 306, 244, 396);
    ctx.lineTo(244, 620);
    ctx.closePath();
    paint(ctx, '#1c0c12', INK, 4);
    ctx.beginPath();
    ctx.moveTo(112, 620);
    ctx.lineTo(112, 400);
    ctx.quadraticCurveTo(174, 322, 236, 400);
    ctx.lineTo(236, 620);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 3;
    ctx.stroke();
    // тяжёлые кулисы
    for (const side of [-1, 1]) {
      const x = side < 0 ? 104 : 244;
      const dir = side < 0 ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(x, 620);
      ctx.lineTo(x, 392);
      ctx.quadraticCurveTo(x + dir * 46, 430, x + dir * 26, 620);
      ctx.closePath();
      paint(ctx, '#a5332c', INK, 2.6);
      ctx.strokeStyle = 'rgba(60, 12, 18, 0.4)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(x + dir * (8 + i * 8), 620);
        ctx.lineTo(x + dir * (14 + i * 7), 450);
        ctx.stroke();
      }
    }

    // вывеска
    ellipsePath(ctx, 174, 292, 82, 32);
    paint(ctx, '#3a161c', GOLD_BRIGHT, 3);
    drawText(ctx, 'ЦИРК', 174, 288, 25, GOLD_BRIGHT);
    drawLabel(ctx, 'ЛЕТУНОВА', 174, 309, 7, 'rgba(243, 227, 189, 0.72)');

    // афиша
    roundRect(ctx, 16, 348, 76, 138, 4);
    paint(ctx, '#efe0b8', INK, 3);
    starPath(ctx, 54, 392, 5, 24, 10, -Math.PI / 2);
    paint(ctx, '#b04332', INK, 2);
    drawText(ctx, 'ЗВЕЗДА', 54, 438, 12, '#6a2628');
    drawLabel(ctx, 'НА АРЕНЕ', 54, 456, 7, 'rgba(60, 24, 26, 0.72)');
    roundRect(ctx, 260, 366, 72, 112, 4);
    paint(ctx, 'rgba(240, 224, 184, 0.14)', 'rgba(211, 160, 74, 0.5)', 2);
    drawText(ctx, '6+', 296, 398, 24, GOLD_BRIGHT);
    drawLabel(ctx, 'УРОВНЕЙ', 296, 424, 7, 'rgba(243, 227, 189, 0.6)');
    drawLabel(ctx, 'СМЕХ', 296, 448, 9, 'rgba(243, 227, 189, 0.45)');

    // прожектор снизу
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const beam = ctx.createLinearGradient(174, 620, 174, 330);
    beam.addColorStop(0, 'rgba(255, 220, 130, 0.16)');
    beam.addColorStop(1, 'rgba(255, 220, 130, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(150, 620);
    ctx.lineTo(96, 340);
    ctx.lineTo(252, 340);
    ctx.lineTo(198, 620);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawCircusGate(t) {
    roundRect(ctx, 1184, 350, 98, 270, 8);
    paint(ctx, '#1a0b10', GOLD, 2.4);
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = i % 2 ? '#a5332c' : '#efe0b8';
      ctx.beginPath();
      ctx.moveTo(1186, 352 + i * 34);
      ctx.quadraticCurveTo(1233, 370 + i * 34, 1280, 352 + i * 34);
      ctx.lineTo(1280, 380 + i * 34);
      ctx.quadraticCurveTo(1233, 398 + i * 34, 1186, 380 + i * 34);
      ctx.closePath();
      paint(ctx, i % 2 ? '#73262a' : '#e5d2a4', INK, 1.6);
    }
    for (const x of [1196, 1268]) {
      roundRect(ctx, x - 6, 344, 12, 278, 4);
      paint(ctx, '#7f2d2c', INK, 2.2);
      ctx.fillStyle = '#efe0b8';
      for (let i = 0; i < 6; i++) ctx.fillRect(x - 5, 356 + i * 44, 10, 16);
    }
    roundRect(ctx, 1172, 300, 116, 34, 6);
    paint(ctx, 'rgba(30, 19, 21, 0.94)', GOLD, 2.4);
    drawText(ctx, 'АРЕНА', 1230, 318, 16, GOLD_BRIGHT);
    for (let i = 0; i < 5; i++) circle(ctx, 1188 + i * 21, 342, 3, GOLD_BRIGHT, INK, 1);
  }

  function drawSkateLeft(t) {
    const wall = ctx.createLinearGradient(0, 150, 0, 620);
    wall.addColorStop(0, '#6d7980');
    wall.addColorStop(0.55, '#4d5a61');
    wall.addColorStop(1, '#333f45');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 150, 348, 470);
    ctx.strokeStyle = 'rgba(24, 32, 36, 0.4)';
    ctx.lineWidth = 2;
    for (let x = 0; x < 348; x += 58) {
      ctx.beginPath();
      ctx.moveTo(x, 150);
      ctx.lineTo(x, 620);
      ctx.stroke();
    }
    for (let y = 210; y < 620; y += 74) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(348, y);
      ctx.stroke();
    }
    for (let i = 0; i < 18; i++) {
      const x = 18 + (i % 6) * 58;
      const y = 182 + Math.floor(i / 6) * 74;
      circle(ctx, x, y, 2.2, 'rgba(220, 235, 240, 0.35)', 'rgba(20, 28, 32, 0.5)', 1);
    }
    // граффити
    ctx.save();
    ctx.translate(146, 288);
    ctx.rotate(-0.08);
    drawText(ctx, 'СКЕЙТ', 3, 3, 48, 'rgba(20, 28, 32, 0.55)');
    drawText(ctx, 'СКЕЙТ', 0, 0, 48, '#7fb2a2');
    ctx.strokeStyle = 'rgba(230, 140, 140, 0.7)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-108, 30);
    ctx.lineTo(-78, 12);
    ctx.lineTo(-64, 30);
    ctx.lineTo(-30, 8);
    ctx.stroke();
    starPath(ctx, 82, 10, 5, 16, 7, -Math.PI / 2);
    paint(ctx, null, 'rgba(240, 199, 94, 0.7)', 3);
    ctx.restore();
    // рампа
    ctx.beginPath();
    ctx.moveTo(-24, 620);
    ctx.lineTo(-24, 488);
    ctx.quadraticCurveTo(60, 448, 148, 444);
    ctx.lineTo(196, 444);
    ctx.quadraticCurveTo(292, 470, 348, 540);
    ctx.lineTo(348, 620);
    ctx.closePath();
    paint(ctx, '#8d6d47', INK, 4);
    ctx.beginPath();
    ctx.moveTo(-16, 500);
    ctx.quadraticCurveTo(64, 460, 148, 456);
    ctx.lineTo(196, 456);
    ctx.quadraticCurveTo(286, 482, 348, 548);
    ctx.strokeStyle = '#6f9a8c';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(235, 246, 250, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();
    drawText(ctx, 'RAMPA', 148, 540, 22, 'rgba(240, 224, 184, 0.35)');
    // конус
    ctx.beginPath();
    ctx.moveTo(278, 556);
    ctx.lineTo(302, 606);
    ctx.lineTo(254, 606);
    ctx.closePath();
    paint(ctx, '#c95937', INK, 2.6);
    ctx.fillStyle = '#f0e0b8';
    ctx.fillRect(265, 576, 24, 7);
    ctx.fillStyle = '#c95937';
    ctx.fillRect(249, 604, 58, 8);
    // банка
    ctx.save();
    ctx.translate(60, 586);
    ctx.rotate(0.2);
    roundRect(ctx, -8, -22, 16, 28, 3);
    paint(ctx, '#6f9a8c', INK, 2);
    ctx.fillStyle = CREAM;
    ctx.fillRect(-8, -12, 16, 5);
    ctx.restore();
    // вывеска
    ctx.save();
    ctx.translate(126, 206);
    ctx.rotate(-0.04);
    roundRect(ctx, -96, -20, 192, 42, 5);
    paint(ctx, 'rgba(30, 38, 42, 0.92)', GOLD, 2.4);
    drawText(ctx, 'СКЕЙТ-ПАРК', 0, 0, 20, GOLD_BRIGHT);
    ctx.restore();
  }

  function drawSkateGate(t) {
    ctx.strokeStyle = '#26343a';
    ctx.lineWidth = 7;
    for (const x of [1200, 1264]) {
      ctx.beginPath();
      ctx.moveTo(x, 352);
      ctx.lineTo(x, 620);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(220, 235, 240, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(1200, 390);
    ctx.lineTo(1264, 390);
    ctx.moveTo(1200, 540);
    ctx.lineTo(1264, 540);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(200, 220, 226, 0.22)';
    ctx.lineWidth = 1.2;
    for (let i = -8; i < 10; i++) {
      ctx.beginPath();
      ctx.moveTo(1200 + i * 16, 360);
      ctx.lineTo(1200 + i * 16 + 70, 620);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(1200 + i * 16, 620);
      ctx.lineTo(1200 + i * 16 + 70, 360);
      ctx.stroke();
    }
    roundRect(ctx, 1172, 300, 116, 34, 5);
    paint(ctx, 'rgba(30, 38, 42, 0.94)', GOLD, 2.4);
    drawText(ctx, 'ВЫЕЗД', 1230, 318, 15, GOLD_BRIGHT);
    ctx.beginPath();
    ctx.moveTo(1208, 556);
    ctx.lineTo(1232, 606);
    ctx.lineTo(1184, 606);
    ctx.closePath();
    paint(ctx, '#c95937', INK, 2.4);
    ctx.fillStyle = '#f0e0b8';
    ctx.fillRect(1195, 576, 24, 6);
  }

  function drawForestLeft(t) {
    const wall = ctx.createLinearGradient(0, 150, 0, 620);
    wall.addColorStop(0, '#2e4b2b');
    wall.addColorStop(0.55, '#213a21');
    wall.addColorStop(1, '#152818');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 150, 348, 470);
    // дальние кусты
    for (let i = 0; i < 9; i++) {
      circle(ctx, 20 + i * 42, 580 - (i % 3) * 16, 44 + (i % 2) * 8, '#2d4c2a', null, 0);
    }
    // большое дерево
    ctx.fillStyle = '#4a3324';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(42, 620);
    ctx.quadraticCurveTo(52, 430, 46, 300);
    ctx.quadraticCurveTo(42, 230, 22, 180);
    ctx.lineTo(92, 150);
    ctx.lineTo(126, 210);
    ctx.quadraticCurveTo(112, 300, 120, 420);
    ctx.quadraticCurveTo(128, 520, 146, 620);
    ctx.closePath();
    paint(ctx, '#4a3324', INK, 4);
    ctx.strokeStyle = 'rgba(30, 20, 14, 0.45)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(64 + i * 10, 600 - i * 20);
      ctx.quadraticCurveTo(58 + i * 12, 430 - i * 30, 70 + i * 8, 280 - i * 18);
      ctx.stroke();
    }
    // дупло с глазами
    ellipsePath(ctx, 92, 410, 30, 44);
    paint(ctx, '#120d0b', INK, 3);
    circle(ctx, 82, 402, 4.6, '#e8ff9a', null, 0);
    circle(ctx, 102, 402, 4.6, '#e8ff9a', null, 0);
    ctx.globalAlpha = 0.25;
    circle(ctx, 82, 402, 12, '#e8ff9a', null, 0);
    circle(ctx, 102, 402, 12, '#e8ff9a', null, 0);
    ctx.globalAlpha = 1;
    // второе дерево
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(294, 620);
    ctx.lineTo(286, 300);
    ctx.stroke();
    ctx.strokeStyle = '#5a3c28';
    ctx.lineWidth = 5;
    ctx.stroke();
    circle(ctx, 286, 246, 56, '#355c2f', INK, 3);
    circle(ctx, 252, 280, 36, '#2f512b', INK, 2.4);
    circle(ctx, 320, 282, 34, '#3f6b3e', INK, 2.4);
    // листва сверху
    for (let i = 0; i < 6; i++) {
      circle(ctx, 10 + i * 70, 150 + (i % 2) * 14, 40, i % 2 ? '#2f512b' : '#355c2f', null, 0);
    }
    // лианы
    ctx.strokeStyle = '#3f6b3e';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 6; i++) {
      const x = 20 + i * 58;
      ctx.beginPath();
      ctx.moveTo(x, 150);
      ctx.quadraticCurveTo(x + 16, 230, x - 4, 300 + (i % 3) * 26);
      ctx.stroke();
    }
    // вывеска
    ctx.save();
    ctx.translate(226, 240);
    ctx.rotate(0.05);
    roundRect(ctx, -74, -20, 148, 38, 4);
    paint(ctx, '#5a3c28', GOLD, 2.2);
    drawText(ctx, 'ЛЕС ЕГОРА', 0, 0, 17, GOLD_BRIGHT);
    ctx.restore();
    // грибы
    for (const [x, s] of [[40, 1], [176, 0.8], [312, 0.9]]) {
      ctx.fillStyle = '#d8c9a8';
      ctx.fillRect(x - 3 * s, 578, 6 * s, 16 * s);
      ellipsePath(ctx, x, 578, 13 * s, 8 * s);
      paint(ctx, '#b0503e', INK, 2);
      circle(ctx, x - 5 * s, 575, 2 * s, CREAM, null, 0);
      circle(ctx, x + 4 * s, 577, 1.6 * s, CREAM, null, 0);
    }
    // светлячки
    for (let i = 0; i < 7; i++) {
      const x = 40 + i * 46;
      const y = 360 + Math.sin(t * 1.6 + i) * 26 + (i % 3) * 44;
      ctx.globalAlpha = 0.35 + Math.sin(t * 2.4 + i) * 0.25;
      circle(ctx, x, y, 7, 'rgba(220, 255, 140, 0.2)', null, 0);
      circle(ctx, x, y, 1.8, '#e8ff9a', null, 0);
      ctx.globalAlpha = 1;
    }
  }

  function drawForestGate(t) {
    ctx.fillStyle = '#101d13';
    roundRect(ctx, 1184, 352, 98, 268, 10);
    ctx.fill();
    for (const side of [-1, 1]) {
      const x = side < 0 ? 1190 : 1276;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(x, 620);
      ctx.lineTo(x + side * 6, 354);
      ctx.stroke();
      ctx.strokeStyle = '#5a3c28';
      ctx.lineWidth = 6;
      ctx.stroke();
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(x + side * (6 + i * 2), 430 - i * 26);
        ctx.lineTo(x - side * 14, 396 - i * 26);
        ctx.stroke();
      }
    }
    for (let i = 0; i < 6; i++) {
      circle(ctx, 1180 + i * 20, 600 - (i % 2) * 12, 24, '#2f512b', INK, 2.4);
    }
    for (let i = 0; i < 3; i++) {
      circle(ctx, 1210 + i * 20, 440, 2.6, '#e8ff9a', null, 0);
      ctx.globalAlpha = 0.22;
      circle(ctx, 1210 + i * 20, 440, 8, '#e8ff9a', null, 0);
      ctx.globalAlpha = 1;
    }
    roundRect(ctx, 1174, 306, 112, 34, 5);
    paint(ctx, 'rgba(30, 19, 21, 0.94)', GOLD, 2.2);
    drawText(ctx, 'ЛЕС', 1230, 323, 18, GOLD_BRIGHT);
  }

  function drawCastleLeft(t) {
    const wall = ctx.createLinearGradient(0, 150, 0, 620);
    wall.addColorStop(0, '#413a52');
    wall.addColorStop(0.55, '#2e283c');
    wall.addColorStop(1, '#1b1727');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 150, 348, 470);
    // кладка
    ctx.strokeStyle = 'rgba(12, 9, 18, 0.4)';
    ctx.lineWidth = 1.6;
    for (let row = 0; row < 13; row++) {
      const y = 150 + row * 37;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(348, y);
      ctx.stroke();
      for (let c = 0; c < 7; c++) {
        const x = c * 58 + (row % 2) * 29;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 37);
        ctx.stroke();
      }
    }
    // окно
    ctx.beginPath();
    ctx.moveTo(112, 402);
    ctx.lineTo(112, 300);
    ctx.arc(163, 300, 51, Math.PI, TAU);
    ctx.lineTo(214, 402);
    ctx.closePath();
    paint(ctx, '#15101f', '#8a80a8', 4);
    const glow = ctx.createRadialGradient(163, 318, 4, 163, 318, 70);
    glow.addColorStop(0, 'rgba(190, 150, 255, 0.45)');
    glow.addColorStop(1, 'rgba(190, 150, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(163, 318, 70, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(10, 8, 16, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(163, 250);
    ctx.lineTo(163, 402);
    ctx.moveTo(112, 330);
    ctx.lineTo(214, 330);
    ctx.stroke();
    // знамёна
    for (const side of [-1, 1]) {
      const x = side < 0 ? 58 : 292;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, 210);
      ctx.lineTo(x, 420);
      ctx.stroke();
      ctx.fillStyle = side < 0 ? '#6e2f4f' : '#3f4a78';
      ctx.beginPath();
      ctx.moveTo(x - 24, 220);
      ctx.lineTo(x + 24, 220);
      ctx.lineTo(x + 24, 332);
      ctx.lineTo(x, 352);
      ctx.lineTo(x - 24, 332);
      ctx.closePath();
      paint(ctx, side < 0 ? '#6e2f4f' : '#3f4a78', INK, 2.6);
      starPath(ctx, x, 274, 5, 16, 7, -Math.PI / 2);
      paint(ctx, GOLD_BRIGHT, INK, 1.4);
    }
    // факелы
    for (const x of [86, 262]) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, 392);
      ctx.lineTo(x, 424);
      ctx.stroke();
      ctx.fillStyle = '#5a3c28';
      ctx.fillRect(x - 8, 420, 16, 8);
      const flick = Math.sin(t * 11 + x) * 5;
      const flame = ctx.createRadialGradient(x, 404, 2, x, 404, 28);
      flame.addColorStop(0, 'rgba(255, 240, 170, 0.9)');
      flame.addColorStop(0.45, 'rgba(255, 170, 70, 0.55)');
      flame.addColorStop(1, 'rgba(255, 120, 40, 0)');
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.ellipse(x, 404, 18 + flick, 30, 0, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x, 372 - flick);
      ctx.quadraticCurveTo(x + 12, 398, x, 414);
      ctx.quadraticCurveTo(x - 12, 398, x, 372 - flick);
      paint(ctx, '#ffd36e', null, 0);
    }
    // ворота
    ctx.beginPath();
    ctx.moveTo(92, 620);
    ctx.lineTo(92, 512);
    ctx.arc(174, 512, 82, Math.PI, TAU);
    ctx.lineTo(256, 620);
    ctx.closePath();
    paint(ctx, '#100c18', '#7a6a92', 4);
    ctx.strokeStyle = '#4b3f60';
    ctx.lineWidth = 4;
    for (let i = 0; i < 7; i++) {
      const x = 106 + i * 22;
      ctx.beginPath();
      ctx.moveTo(x, 620);
      ctx.lineTo(x, 492);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(98, 540);
    ctx.lineTo(250, 540);
    ctx.moveTo(98, 590);
    ctx.lineTo(250, 590);
    ctx.stroke();
    roundRect(ctx, 126, 456, 96, 30, 4);
    paint(ctx, 'rgba(30, 19, 21, 0.94)', GOLD, 2.2);
    drawText(ctx, 'ЗАМОК', 174, 471, 16, GOLD_BRIGHT);
    // лунный луч
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const beam = ctx.createLinearGradient(0, 150, 0, 420);
    beam.addColorStop(0, 'rgba(170, 160, 255, 0.12)');
    beam.addColorStop(1, 'rgba(170, 160, 255, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(250, 150);
    ctx.lineTo(348, 150);
    ctx.lineTo(210, 420);
    ctx.lineTo(150, 420);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawCastleGate(t) {
    ctx.beginPath();
    ctx.moveTo(1182, 620);
    ctx.lineTo(1182, 404);
    ctx.arc(1230, 404, 48, Math.PI, TAU);
    ctx.lineTo(1278, 620);
    ctx.closePath();
    paint(ctx, '#0f0b17', '#8a80a8', 4);
    // решётка
    ctx.strokeStyle = '#6b5f82';
    ctx.lineWidth = 3.4;
    for (let i = 0; i < 6; i++) {
      const x = 1190 + i * 17;
      ctx.beginPath();
      ctx.moveTo(x, 620);
      ctx.lineTo(x, 380);
      ctx.stroke();
    }
    for (let y = 430; y < 620; y += 42) {
      ctx.beginPath();
      ctx.moveTo(1186, y);
      ctx.lineTo(1276, y);
      ctx.stroke();
    }
    // свечение
    const glow = ctx.createRadialGradient(1230, 420, 4, 1230, 420, 62);
    glow.addColorStop(0, 'rgba(180, 140, 255, 0.32)');
    glow.addColorStop(1, 'rgba(180, 140, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(1230, 420, 62, 0, TAU);
    ctx.fill();
    roundRect(ctx, 1170, 300, 120, 34, 5);
    paint(ctx, 'rgba(30, 19, 21, 0.96)', GOLD, 2.4);
    drawText(ctx, 'ТЁМНЫЙ ЗАМОК', 1230, 317, 12, GOLD_BRIGHT);
  }

  function drawBackground(t) {
    ensureDecor();
    const locId = (G && LOCATION_BY_ID[G.locId]) ? G.locId : 'school';
    const scene = BATTLE_SCENES[locId] || BATTLE_SCENES.school;
    // земля под всем двором
    const base = ctx.createLinearGradient(0, 150, 0, 720);
    base.addColorStop(0, scene.baseTop);
    base.addColorStop(0.65, scene.baseMid);
    base.addColorStop(1, scene.baseBottom);
    ctx.fillStyle = base;
    ctx.fillRect(0, 150, W, H - 150);

    // полосы рядов
    for (let r = 0; r < BOARD.rows; r++) {
      ctx.fillStyle = r % 2 ? scene.rowA : scene.rowB;
      ctx.fillRect(BOARD.left, BOARD.top + r * BOARD.ch, BOARD.right - BOARD.left, BOARD.ch);
      const band = ctx.createLinearGradient(0, BOARD.top + r * BOARD.ch, 0, BOARD.top + (r + 1) * BOARD.ch);
      band.addColorStop(0, 'rgba(255, 255, 220, 0.07)');
      band.addColorStop(0.5, 'rgba(255, 255, 220, 0)');
      band.addColorStop(1, 'rgba(20, 15, 8, 0.14)');
      ctx.fillStyle = band;
      ctx.fillRect(BOARD.left, BOARD.top + r * BOARD.ch, BOARD.right - BOARD.left, BOARD.ch);
    }

    // едва заметная сетка
    ctx.strokeStyle = scene.grid;
    ctx.lineWidth = 1.4;
    for (let c = 0; c <= BOARD.cols; c++) {
      const x = BOARD.left + c * BOARD.cw;
      ctx.beginPath();
      ctx.moveTo(x, BOARD.top);
      ctx.lineTo(x, BOARD.bottom);
      ctx.stroke();
    }
    for (let r = 0; r <= BOARD.rows; r++) {
      const y = BOARD.top + r * BOARD.ch;
      ctx.beginPath();
      ctx.moveTo(BOARD.left, y);
      ctx.lineTo(BOARD.right, y);
      ctx.stroke();
    }
    // уголки
    ctx.strokeStyle = scene.corner;
    ctx.lineWidth = 2;
    for (let r = 0; r < BOARD.rows; r++) {
      for (let c = 0; c < BOARD.cols; c++) {
        if ((r + c * 3) % 4) continue;
        const x = BOARD.left + c * BOARD.cw + 10;
        const y = BOARD.top + r * BOARD.ch + 10;
        ctx.beginPath();
        ctx.moveTo(x, y + 5);
        ctx.lineTo(x, y);
        ctx.lineTo(x + 5, y);
        ctx.stroke();
      }
    }

    // мелкий декор под ногами
    if (locId === 'school') {
      for (const d of yardDecor) {
        if (d.kind === 0) {
          ctx.strokeStyle = 'rgba(28, 48, 20, 0.55)';
          ctx.lineWidth = 1.3;
          for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.moveTo(d.x + i * 2, d.y);
            ctx.lineTo(d.x - 3 + i * 3, d.y - 5 * d.size);
            ctx.stroke();
          }
        } else if (d.kind === 1) {
          const wob = Math.sin(t * 1.2 + d.phase) * 0.12;
          for (let i = 0; i < 5; i++) {
            const a = wob + (i * TAU) / 5;
            ellipsePath(ctx, d.x + Math.cos(a) * 4 * d.size, d.y + Math.sin(a) * 4 * d.size, 3 * d.size, 2 * d.size);
            paint(ctx, 'rgba(250, 244, 218, 0.8)', null, 0);
          }
          circle(ctx, d.x, d.y, 2 * d.size, GOLD_BRIGHT, null, 0);
        } else if (d.kind === 2) {
          ctx.fillStyle = 'rgba(190, 130, 60, 0.5)';
          ellipsePath(ctx, d.x, d.y, 4 * d.size, 1.8 * d.size, -0.4);
          ctx.fill();
        } else if (d.kind === 3) {
          ctx.fillStyle = 'rgba(245, 238, 210, 0.14)';
          ctx.fillRect(d.x, d.y, 12 * d.size, 2);
        } else {
          ctx.strokeStyle = 'rgba(245, 238, 210, 0.2)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(d.x, d.y, 5 * d.size, 0.3, 2.4);
          ctx.stroke();
        }
      }
    } else {
      drawSceneDecor(t, locId);
    }

    // клумбы / огни по краям
    for (const side of [-1, 1]) {
      const x = side < 0 ? BOARD.left + 8 : BOARD.right - 8;
      for (let i = 0; i < 14; i++) {
        const y = BOARD.top + 20 + i * 32;
        circle(ctx, x + side * 4, y, 3.2, i % 2 ? scene.edgeA : scene.edgeB, INK, 1);
      }
    }

    if (locId === 'school') {
      drawSchool(t);
      drawGate();
    } else if (locId === 'circus') {
      drawCircusTent(t);
      drawCircusGate(t);
    } else if (locId === 'skate') {
      drawSkateLeft(t);
      drawSkateGate(t);
    } else if (locId === 'forest') {
      drawForestLeft(t);
      drawForestGate(t);
    } else {
      drawCastleLeft(t);
      drawCastleGate(t);
    }

    drawSceneSoil(scene, locId);
  }

  // ---------- отрисовка юнитов ----------

  function drawPlant(p) {
    const s = unitScale(p.row);
    const y = p.y;
    const bob = p.dead ? 0 : Math.sin(p.t * 2.2 + p.col) * 1.4;
    const alpha = p.dead ? clamp(1 - p.deadT / 0.6, 0, 1) : 1;
    ctx.save();
    ctx.globalAlpha = 0.25 * alpha;
    ctx.fillStyle = '#1d2a17';
    ctx.beginPath();
    ctx.ellipse(p.x, y + 3, 30 * s, 7 * s, 0, 0, TAU);
    ctx.fill();
    ctx.restore();

    ctx.save();
    if (p.dead) {
      ctx.translate(p.x, y);
      ctx.rotate(p.deadT * 1.6);
      ctx.translate(-p.x, -y);
    }
    if(p.id==='mine') drawMineArt(ctx,p.x,y,p.armed,p.armT,p.t,s,alpha);
    else drawCharacter(p.id, ctx, p.t, {
      x: p.x,
      y: y + bob,
      scale: s,
      face: 1,
      zombie: false,
      walk: 0,
      bump: p.bumpT ? clamp(p.bumpT / 0.55, 0, 1) : 0,
      alpha: alpha,
    });
    ctx.restore();

    if (!p.dead && p.hp < p.maxHp) {
      const w = 42 * s;
      const bx = p.x - w / 2;
      const by = y - 128 * s;
      ctx.fillStyle = 'rgba(20, 14, 10, 0.55)';
      ctx.fillRect(bx, by, w, 5);
      ctx.fillStyle = p.hp / p.maxHp > 0.45 ? '#7cc46a' : '#e07a4e';
      ctx.fillRect(bx + 1, by + 1, (w - 2) * clamp(p.hp / p.maxHp, 0, 1), 3);
    }
    if (!p.dead && p.stun > 0) {
      for (let i = 0; i < 3; i++) {
        const a = p.t * 3 + (i * TAU) / 3;
        starPath(ctx, p.x + Math.cos(a) * 16, y - 126 * s + Math.sin(a) * 5, 5, 4, 1.8, a);
        paint(ctx, GOLD_BRIGHT, INK, 1);
      }
    }
    if (p.hitFlash > 0) {
      ctx.save();
      ctx.globalAlpha = p.hitFlash * 1.6;
      circle(ctx, p.x, y - 58 * s, 24 * s, 'rgba(255, 255, 255, 0.55)', null, 0);
      ctx.restore();
    }
  }

  function drawVehicle(z, s, groundY) {
    if (!z.vehicle) return;
    ctx.save();
    ctx.translate(z.x, groundY + 4);
    ctx.scale(s, s);
    if (z.vehicle === 'bike') {
      circle(ctx, -26, -12, 13, '#2b2727', INK, 3.2);
      circle(ctx, 26, -12, 13, '#2b2727', INK, 3.2);
      circle(ctx, -26, -12, 5, '#8f8a7c', null, 0);
      circle(ctx, 26, -12, 5, '#8f8a7c', null, 0);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(-26, -12);
      ctx.lineTo(-4, -34);
      ctx.lineTo(22, -30);
      ctx.lineTo(26, -12);
      ctx.stroke();
      ctx.strokeStyle = '#a5332c';
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(22, -30);
      ctx.lineTo(30, -52);
      ctx.lineTo(18, -56);
      ctx.stroke();
      if (z.turbo > 0) {
        ctx.fillStyle = 'rgba(255, 196, 90, 0.75)';
        ctx.beginPath();
        ctx.moveTo(-38, -18);
        ctx.lineTo(-62, -10);
        ctx.lineTo(-40, -4);
        ctx.closePath();
        ctx.fill();
      }
    } else if (z.vehicle === 'scooter') {
      circle(ctx, -22, -8, 9, '#2b2727', INK, 2.8);
      circle(ctx, 22, -8, 9, '#2b2727', INK, 2.8);
      roundRect(ctx, -26, -20, 52, 10, 4);
      paint(ctx, '#2b625c', INK, 2.6);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(18, -18);
      ctx.lineTo(30, -58);
      ctx.lineTo(20, -62);
      ctx.stroke();
      ctx.strokeStyle = '#6f9a8c';
      ctx.lineWidth = 3;
      ctx.stroke();
      if (z.turbo > 0) {
        ctx.fillStyle = 'rgba(255, 196, 90, 0.8)';
        ctx.beginPath();
        ctx.moveTo(-30, -14);
        ctx.lineTo(-52, -8);
        ctx.lineTo(-30, -2);
        ctx.closePath();
        ctx.fill();
      }
    } else if (z.vehicle === 'board') {
      ctx.save();
      ctx.rotate(-0.05);
      roundRect(ctx, -34, -8, 68, 11, 5);
      paint(ctx, '#c95937', INK, 2.8);
      ctx.fillStyle = 'rgba(255, 236, 196, 0.3)';
      ctx.fillRect(-30, -5, 60, 3);
      circle(ctx, -20, 6, 4, '#2b2727', INK, 1.8);
      circle(ctx, 20, 6, 4, '#2b2727', INK, 1.8);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawZombie(z) {
    const s = unitScale(z.row) * z.scale;
    const y = laneY(z.row) + 24;
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = '#1d2a17';
    ctx.beginPath();
    ctx.ellipse(z.x, y + 3, (z.flying ? 20 : 30) * s, 7 * s, 0, 0, TAU);
    ctx.fill();
    ctx.restore();

    if (z.vehicle) drawVehicle(z, s, y);

    ctx.save();
    ctx.translate(z.x, y);
    if (z.dying > 0) {
      const k = clamp(z.dying / 1.15, 0, 1);
      ctx.translate(0, k * 18);
      ctx.rotate(-k * 1.35);
      ctx.globalAlpha = 1 - k * 0.85;
    }
    // Шут крутится вокруг своей оси: силуэт сжимается по X,
    // как будто зомби вращается на месте.
    if (z.spin > 0) {
      const k = Math.cos((1.5 - z.spin) * 16);
      ctx.scale(k >= 0 ? Math.max(0.18, k) : Math.min(-0.18, k), 1);
    }
    const air = z.flying ? 28 + Math.sin(G.time * 7 + z.t) * 5 : 0;
    const animalArt = z.art === 'crow' || z.art === 'snake' || z.art === 'boar' || z.art === 'wolf' || z.art === 'bear';
    drawCharacter(z.art || z.kind, ctx, G.time + z.t, {
      x: 0,
      y: -air,
      scale: s,
      face: animalArt ? 1 : -1,
      zombie: true,
      walk: z.walk,
      variant: z.variant,
      turbo: z.turbo,
      alpha: 1,
    });
    ctx.restore();

    if (z.spin > 0) {
      ctx.save();
      ctx.globalAlpha = 0.6;
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(z.x, y - 42 * s, 42 * s, 15 * s, 0, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    if (z.hitFlash > 0) {
      ctx.save();
      ctx.globalAlpha = z.hitFlash * 1.4;
      circle(ctx, z.x, y - 62 * s - (z.flying ? 28 : 0), 25 * s, 'rgba(255, 255, 255, 0.5)', null, 0);
      ctx.restore();
    }
    if (z.warn > 0 && z.boss) {
      const blink = 0.6 + Math.sin(G.time * 20) * 0.4;
      ctx.save();
      ctx.globalAlpha = blink;
      drawText(ctx, '!', z.x, y - 190 * s, 42, '#ff8d70', 'center');
      ctx.restore();
    }
    if (z.slow > 0 && z.dying <= 0) {
      ctx.save();
      ctx.globalAlpha = 0.35;
      circle(ctx, z.x, y - 30 * s, 34 * s, 'rgba(150, 220, 255, 0.35)', null, 0);
      ctx.restore();
    }
  }

  function drawMower(m) {
    if (m.used && !m.active) return;
    const y = laneY(m.row) + 24;
    const x = m.x;
    ctx.save();
    ctx.translate(x, y);
    if (m.active) {
      ctx.translate(Math.sin(G.time * 40) * 1.5, 0);
      ctx.strokeStyle = 'rgba(255, 240, 180, 0.5)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(-34 - i * 12, -24 - i * 8);
        ctx.lineTo(-74 - i * 16, -24 - i * 8);
        ctx.stroke();
      }
    }
    // ручка
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-20, -12);
    ctx.lineTo(-38, -40);
    ctx.stroke();
    ctx.strokeStyle = '#9a7a4d';
    ctx.lineWidth = 3;
    ctx.stroke();
    // корпус-тележка
    roundRect(ctx, -24, -22, 48, 22, 5);
    paint(ctx, '#c9a25d', INK, 3);
    // звонок
    ctx.save();
    ctx.translate(4, -30);
    ctx.rotate(m.active ? Math.sin(G.time * 26) * 0.25 : 0.06);
    ctx.beginPath();
    ctx.arc(0, 0, 13, Math.PI, TAU);
    ctx.closePath();
    paint(ctx, GOLD_BRIGHT, INK, 2.6);
    circle(ctx, 0, 12, 4.2, GOLD, INK, 1.6);
    ctx.restore();
    // колёса
    circle(ctx, -16, 1, 6, '#2b2727', INK, 2);
    circle(ctx, 15, 1, 6, '#2b2727', INK, 2);
    ctx.restore();
  }

  // ---------- снаряды, эффекты и звёзды ----------

  function drawShots() {
    for (const s of G.shots) {
      if (s.kind === 'reflected') {
        ctx.save();
        ctx.globalAlpha = 0.25;
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(s.x + 14, s.y);
        ctx.lineTo(s.x + 46, s.y + 2);
        ctx.stroke();
        ctx.restore();
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        circle(ctx, 0, 0, 9, '#c93636', INK, 2.4);
        ctx.fillStyle = '#f4ead0';
        ctx.fillRect(-9, -2, 18, 4);
        ctx.restore();
      } else if (s.kind === 'phone') {
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        roundRect(ctx, -7, -11, 14, 22, 3);
        paint(ctx, '#1c2026', INK, 2);
        roundRect(ctx, -5, -8.5, 10, 15, 1.6);
        paint(ctx, '#8fd8c4', null, 0);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.fillRect(-4, -7, 8, 2);
        ctx.restore();
        ctx.save();
        ctx.globalAlpha = 0.18;
        ctx.strokeStyle = '#9ce8ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(s.x - 18, s.y + 4);
        ctx.lineTo(s.x - 40, s.y + 4);
        ctx.stroke();
        ctx.restore();
      } else if (s.kind === 'ruler') {
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        roundRect(ctx, -5, -26, 10, 52, 2);
        paint(ctx, '#e0b56c', INK, 2.2);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.2;
        for (let i = 0; i < 5; i++) {
          ctx.beginPath();
          ctx.moveTo(-2, -20 + i * 9);
          ctx.lineTo(2, -20 + i * 9);
          ctx.stroke();
        }
        ctx.restore();
        ctx.save();
        ctx.globalAlpha = 0.25;
        ctx.fillStyle = '#bfe6f0';
        ctx.beginPath();
        ctx.ellipse(s.x - 16, s.y, 20, 9, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      } else if (s.kind === 'coconut') {
        const gy = laneY(s.row) + 22;
        ctx.save();
        ctx.globalAlpha = 0.22;
        ctx.fillStyle = '#1d2a17';
        ctx.beginPath();
        ctx.ellipse(s.x, gy, 10, 4, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        circle(ctx, 0, 0, 10, '#6b4526', INK, 2.4);
        circle(ctx, -3, -2, 1.8, '#3a2418', null, 0);
        circle(ctx, 3, 2, 1.8, '#3a2418', null, 0);
        circle(ctx, 4, -3, 1.8, '#3a2418', null, 0);
        ctx.strokeStyle = '#2f5d2d';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(1, -9);
        ctx.quadraticCurveTo(10, -17, 16, -13);
        ctx.stroke();
        ctx.restore();
      } else if (s.kind === 'banana') {
        const gy = laneY(s.row) + 22;
        ctx.save();
        ctx.globalAlpha = 0.2;
        ctx.fillStyle = '#1d2a17';
        ctx.beginPath();
        ctx.ellipse(s.x, gy, 8, 3.5, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        ctx.beginPath();
        ctx.arc(0, 0, 13, -2.5, 0.6);
        ctx.arc(4, 2, 9, 0.4, -2.4, true);
        ctx.closePath();
        paint(ctx, '#f0c877', INK, 2.2);
        ctx.restore();
      }
    }
  }

  function drawEffects() {
    for (const e of G.effects) {
      const k = clamp(e.life / e.maxLife, 0, 1);
      if (e.kind === 'ring') {
        const grow = 1 + (1 - k) * 1.5;
        ctx.save();
        ctx.globalAlpha = k * 0.9;
        ctx.strokeStyle = e.color;
        ctx.lineWidth = 3 + k * 3;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius * grow, 0, TAU);
        ctx.stroke();
        ctx.restore();
      } else if (e.kind === 'bolt') {
        ctx.save();
        ctx.globalAlpha = k;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        for (const pass of [{ w: 14, c: 'rgba(140, 240, 255, 0.24)' }, { w: 6, c: 'rgba(180, 248, 255, 0.7)' }, { w: 2.2, c: '#f4ffff' }]) {
          ctx.strokeStyle = pass.c;
          ctx.lineWidth = pass.w;
          ctx.beginPath();
          for (let i = 0; i < e.points.length; i++) {
            const a = e.points[i];
            const b = e.points[i + 1];
            if (i === 0) ctx.moveTo(a.x, a.y);
            else {
              const jag = Math.sin(G.time * 44 + i * 3) * 6;
              ctx.lineTo(a.x + jag, a.y - jag);
            }
            if (b) {
              const jag = Math.sin(G.time * 38 + i * 4) * 7;
              ctx.lineTo((a.x + b.x) / 2 + jag, (a.y + b.y) / 2 - jag);
            }
          }
          ctx.stroke();
        }
        ctx.restore();
      } else if (e.kind === 'chalk') {
        ctx.save();
        ctx.globalAlpha = k * 0.85;
        ctx.strokeStyle = '#f4ead0';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 7]);
        ctx.beginPath();
        ctx.moveTo(e.x1, e.y1);
        ctx.quadraticCurveTo((e.x1 + e.x2) / 2, e.y1 - 40, e.x2, e.y2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      } else if (e.kind === 'slam') {
        const gy = laneY(e.row) + 26;
        ctx.save();
        ctx.globalAlpha = k * 0.75;
        ctx.strokeStyle = '#ffb08e';
        ctx.lineWidth = 4;
        for (let i = 0; i < 5; i++) {
          const dx = (i - 2) * (e.wide ? 72 : 42);
          ctx.beginPath();
          ctx.moveTo(e.x + dx * 0.4, gy);
          ctx.lineTo(e.x + dx, gy - 14 - (i % 2) * 8);
          ctx.stroke();
        }
        ctx.restore();
      } else if (e.kind === 'hair') {
        ctx.save(); ctx.globalAlpha=k; ctx.strokeStyle='#b88b61'; ctx.lineWidth=7; ctx.lineCap='round';
        for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(e.x+i*8,e.y-18);ctx.quadraticCurveTo(e.x+i*26,e.y-42,e.x+i*42,e.y+8);ctx.stroke();} ctx.restore();
      } else if (e.kind === 'mineblast') {
        ctx.save();ctx.globalAlpha=k;ctx.fillStyle='rgba(255,170,70,0.28)';ctx.beginPath();ctx.arc(e.x,e.y,100*(1-k)+18,0,TAU);ctx.fill();ctx.restore();
      } else if (e.kind === 'belly') {
        const gy = laneY(e.row) + 18;
        const spread = 20 + (1 - k) * 70;
        ctx.save();
        ctx.globalAlpha = k * 0.8;
        ctx.strokeStyle = GOLD_BRIGHT;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(e.x, gy, spread, spread * 0.42, 0, 0, TAU);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 140, 90, 0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(e.x, gy, spread * 0.7, spread * 0.3, 0, 0, TAU);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  function drawParticles() {
    for (const p of G.particles) {
      const k = clamp(p.life / p.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = k;
      ctx.fillStyle = p.color;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot || 0);
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      ctx.restore();
    }
  }

  function drawTexts() {
    for (const t of G.texts) {
      const k = clamp(t.life / t.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = k;
      ctx.font = '900 ' + t.size + 'px ' + FONT_DISPLAY;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }
  }

  function drawDrops() {
    for (const d of G.drops) {
      const bob = d.landed ? Math.sin(G.time * 3 + d.phase) * 3 : 0;
      const blink = d.landed && d.life < 3 ? 0.4 + Math.abs(Math.sin(G.time * 8)) * 0.6 : 1;
      const y = d.y + bob;
      ctx.save();
      ctx.globalAlpha = blink;
      const glow = ctx.createRadialGradient(d.x, y, 2, d.x, y, 40);
      glow.addColorStop(0, 'rgba(255, 236, 150, 0.72)');
      glow.addColorStop(0.45, 'rgba(255, 210, 110, 0.22)');
      glow.addColorStop(1, 'rgba(255, 210, 110, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(d.x, y, 40, 0, TAU);
      ctx.fill();
      starPath(ctx, d.x, y, 5, 18, 7.8, -Math.PI / 2 + G.time * 0.9 + d.phase);
      paint(ctx, GOLD_BRIGHT, INK, 2.8);
      if (d.landed) {
        ctx.globalAlpha = 0.22 * blink;
        ctx.fillStyle = '#14200f';
        ctx.beginPath();
        ctx.ellipse(d.x, d.targetY + 18, 14, 4, 0, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // ---------- интерфейс ----------

  function drawPadlock(g, x, y, s, color) {
    const c = color || 'rgba(243, 227, 189, 0.85)';
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    g.strokeStyle = c;
    g.lineWidth = 2.4;
    g.beginPath();
    g.arc(0, -6, 7, Math.PI, TAU);
    g.stroke();
    roundRect(g, -9, -6, 18, 15, 3);
    paint(g, 'rgba(20, 12, 14, 0.95)', c, 2.2);
    g.fillStyle = c;
    g.beginPath();
    g.arc(0, 1, 2.2, 0, TAU);
    g.fill();
    g.fillRect(-1, 2, 2, 4);
    g.restore();
  }

  function drawCard(plantIndex, slotIndex) {
    const def = PLANTS[plantIndex];
    if (!def) return;
    const i = slotIndex === undefined ? plantIndex : slotIndex;
    const x = CARD.x + i * (CARD.w + CARD.gap);
    const y = CARD.y;
    const unlocked = plantUnlocked(def);
    const selected = G.selected === def.id;
    const cd = G.cooldowns[def.id] || 0;
    const afford = G.stars >= def.cost;
    const lift = selected ? 3 : 0;

    ctx.save();
    ctx.translate(0, -lift);
    ctx.fillStyle = 'rgba(6, 4, 5, 0.35)';
    roundRect(ctx, x + 2, y + 4, CARD.w, CARD.h, 8);
    ctx.fill();
    roundRect(ctx, x, y, CARD.w, CARD.h, 8);
    paint(ctx, selected ? 'rgba(78, 54, 34, 0.98)' : 'rgba(36, 24, 25, 0.96)', selected ? GOLD_BRIGHT : 'rgba(211, 160, 74, 0.52)', selected ? 2.6 : 1.4);

    ctx.save();
    roundRect(ctx, x + 6, y + 6, CARD.w - 12, 54, 5);
    ctx.clip();
    ctx.drawImage(getPortrait(def.id), x + 6, y + 6, CARD.w - 12, 54);
    if (!unlocked) {
      ctx.fillStyle = 'rgba(10, 6, 7, 0.72)';
      ctx.fillRect(x + 6, y + 6, CARD.w - 12, 54);
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(38, 20, 25, 0.65)';
    ctx.lineWidth = 1.4;
    roundRect(ctx, x + 6, y + 6, CARD.w - 12, 54, 5);
    ctx.stroke();
    if (!unlocked) drawPadlock(ctx, x + CARD.w / 2, y + 35, 1, 'rgba(243, 227, 189, 0.9)');

    drawLabel(ctx, def.name, x + CARD.w / 2, y + 70, def.name.length > 7 ? 8 : 9, unlocked ? (selected ? GOLD_BRIGHT : CREAM) : 'rgba(243, 227, 189, 0.55)');
    drawLabel(ctx, unlocked ? def.role : (def.unlock ? (def.unlock.short || def.unlock.hint) : 'ЗАКРЫТО'), x + CARD.w / 2, y + 80, unlocked ? 7 : 6, 'rgba(243, 227, 189, 0.6)');
    if (unlocked) {
      starPath(ctx, x + 13, y + 94, 5, 7, 2.8, -Math.PI / 2);
      paint(ctx, afford ? GOLD_BRIGHT : '#8d6a52', INK, 1.2);
      drawText(ctx, String(def.cost), x + 24, y + 95, 12, afford ? GOLD_BRIGHT : '#c28f7e', 'left');
    } else {
      drawLabel(ctx, 'НЕТ', x + CARD.w / 2, y + 96, 7, 'rgba(243, 227, 189, 0.35)');
    }

    if (unlocked && cd > 0) {
      const frac = clamp(cd / def.cd, 0, 1);
      ctx.fillStyle = 'rgba(8, 5, 6, 0.74)';
      ctx.fillRect(x + 1, y + CARD.h - (CARD.h - 2) * frac, CARD.w - 2, (CARD.h - 2) * frac);
      drawText(ctx, String(Math.ceil(cd)), x + CARD.w / 2, y + CARD.h / 2, 26, CREAM, 'center');
    } else if (unlocked && !afford) {
      ctx.fillStyle = 'rgba(8, 5, 6, 0.34)';
      roundRect(ctx, x + 1, y + 1, CARD.w - 2, CARD.h - 2, 8);
      ctx.fill();
    }
    drawLabel(ctx, String(i + 1), x + 8, y + 11, 8, 'rgba(243, 227, 189, 0.45)');
    if (selected) {
      ctx.strokeStyle = 'rgba(255, 236, 170, 0.7)';
      ctx.lineWidth = 2;
      roundRect(ctx, x - 4, y - 4, CARD.w + 8, CARD.h + 8, 10);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawShovelButton() {
    const x = SHOVEL.x;
    const y = SHOVEL.y;
    roundRect(ctx, x, y, SHOVEL.w, SHOVEL.h, 9);
    paint(ctx, G.shovel ? 'rgba(78, 54, 34, 0.98)' : 'rgba(36, 24, 25, 0.96)', G.shovel ? GOLD_BRIGHT : 'rgba(211, 160, 74, 0.45)', G.shovel ? 2.6 : 1.3);
    ctx.save();
    ctx.translate(x + 32, y + 32);
    ctx.rotate(-0.5);
    ctx.strokeStyle = '#a87a45';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(0, 6);
    ctx.stroke();
    ctx.fillStyle = '#c9b28c';
    ctx.beginPath();
    ctx.moveTo(-11, 4);
    ctx.lineTo(11, 4);
    ctx.lineTo(8, 22);
    ctx.lineTo(-8, 22);
    ctx.closePath();
    paint(ctx, '#c9b28c', INK, 2.6);
    ctx.restore();
    drawLabel(ctx, 'S', x + 9, y + 11, 8, 'rgba(243, 227, 189, 0.5)');
  }

  function drawTopBar() {
    const grad = ctx.createLinearGradient(0, 0, 0, 148);
    grad.addColorStop(0, '#3b2024');
    grad.addColorStop(0.55, '#251418');
    grad.addColorStop(1, '#170d10');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, 148);
    ctx.strokeStyle = 'rgba(255, 236, 196, 0.06)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 12 + i * 16);
      ctx.bezierCurveTo(W * 0.3, 8 + i * 16, W * 0.7, 18 + i * 16, W, 11 + i * 16);
      ctx.stroke();
    }
    ctx.fillStyle = GOLD;
    ctx.fillRect(0, 146, W, 2);
    ctx.fillStyle = 'rgba(255, 236, 196, 0.18)';
    ctx.fillRect(0, 144, W, 1);

    const deck = G.deckIds && G.deckIds.length ? G.deckIds : PLANTS.filter(plantUnlocked).slice(0, DEFAULT_DECK_SIZE).map(p => p.id);
    deck.forEach((id, i) => drawCard(PLANTS.findIndex(p => p.id === id), i));
    drawShovelButton();

    // волна
    roundRect(ctx, 674, 18, 320, 86, 9);
    paint(ctx, 'rgba(30, 19, 21, 0.8)', 'rgba(211, 160, 74, 0.34)', 1.2);
    const totalWaves = G.mode === 'endless' ? 0 : G.waves.length;
    if (G.prep > 0) {
      drawLabel(ctx, 'ПОДГОТОВКА', 834, 38, 9, 'rgba(243, 227, 189, 0.6)');
      drawText(ctx, String(Math.ceil(G.prep)), 834, 62, 30, GOLD_BRIGHT, 'center');
      drawLabel(ctx, 'ДО ПЕРВОЙ ВОЛНЫ', 834, 89, 8, 'rgba(243, 227, 189, 0.55)');
    } else if (G.mode === 'endless') {
      drawLabel(ctx, 'БЕСКОНЕЧНЫЙ РЕЖИМ', 834, 36, 8, 'rgba(243, 227, 189, 0.6)');
      drawText(ctx, 'ВОЛНА ' + (G.wave + 1), 834, 61, 24, GOLD_BRIGHT, 'center');
      drawLabel(ctx, 'РЕКОРД ∞ · ' + (progress.endlessBest || 0), 834, 88, 8, 'rgba(243, 227, 189, 0.55)');
    } else {
      drawLabel(ctx, 'ВОЛНА ' + Math.min(G.wave + 1, totalWaves) + ' / ' + totalWaves, 834, 36, 9, 'rgba(243, 227, 189, 0.6)');
      const waveName = G.waveLabel || '';
      drawText(ctx, waveName, 834, 60, waveName.length > 19 ? 14 : 17, GOLD_BRIGHT, 'center');
      const startX = 834 - (totalWaves - 1) * 12;
      for (let i = 0; i < totalWaves; i++) {
        const done = i < G.wave || (G.over && G.won);
        const current = i === G.wave && !G.over;
        ctx.save();
        ctx.globalAlpha = current ? 1 : done ? 0.7 : 0.28;
        starPath(ctx, startX + i * 24, 86, 4, current ? 5 : 3.6, 1.6, -Math.PI / 2);
        paint(ctx, current ? GOLD_BRIGHT : done ? GOLD : CREAM, null, 0);
        ctx.restore();
      }
    }

    // звёзды
    roundRect(ctx, STAR_PANEL.x, STAR_PANEL.y, STAR_PANEL.w, STAR_PANEL.h, 9);
    paint(ctx, 'rgba(30, 19, 21, 0.9)', 'rgba(211, 160, 74, 0.5)', 1.4);
    const starGlow = ctx.createRadialGradient(1046, 48, 3, 1046, 48, 34);
    starGlow.addColorStop(0, 'rgba(255, 236, 150, 0.35)');
    starGlow.addColorStop(1, 'rgba(255, 236, 150, 0)');
    ctx.fillStyle = starGlow;
    ctx.beginPath();
    ctx.arc(1046, 48, 34, 0, TAU);
    ctx.fill();
    starPath(ctx, 1046, 48, 5, 23, 10, -Math.PI / 2 + G.time * 0.25);
    paint(ctx, GOLD_BRIGHT, INK, 3);
    drawText(ctx, String(G.stars), 1112, 46, 27, CREAM, 'center');
    drawLabel(ctx, 'ЗВЁЗДЫ', 1090, 71, 8, 'rgba(243, 227, 189, 0.62)');
    const locNow = LOCATION_BY_ID[G.locId];
    drawLabel(
      ctx,
      G.mode === 'endless'
        ? 'РЕКОРД ∞ · ' + (progress.endlessBest || 0)
        : (locNow ? locNow.name + ' · УР. ' + G.level : 'КАМПАНИЯ'),
      1090,
      85,
      6.5,
      'rgba(243, 227, 189, 0.38)'
    );

    // пауза и звук
    for (const [btn, type] of [[PAUSE_BTN, 'pause'], [MUTE_BTN, 'mute']]) {
      circle(ctx, btn.x + btn.w / 2, btn.y + btn.h / 2, 16, 'rgba(24, 14, 16, 0.9)', 'rgba(211, 160, 74, 0.5)', 1.4);
      const cx = btn.x + btn.w / 2;
      const cy = btn.y + btn.h / 2;
      if (type === 'pause') {
        ctx.fillStyle = CREAM;
        ctx.fillRect(cx - 5, cy - 7, 3.4, 14);
        ctx.fillRect(cx + 2, cy - 7, 3.4, 14);
      } else {
        ctx.fillStyle = CREAM;
        ctx.beginPath();
        ctx.moveTo(cx - 7, cy - 4);
        ctx.lineTo(cx - 3, cy - 4);
        ctx.lineTo(cx + 3, cy - 9);
        ctx.lineTo(cx + 3, cy + 9);
        ctx.lineTo(cx - 3, cy + 4);
        ctx.lineTo(cx - 7, cy + 4);
        ctx.closePath();
        ctx.fill();
        if (AudioFX.muted) {
          ctx.strokeStyle = '#e07a5a';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(cx + 5, cy - 6);
          ctx.lineTo(cx + 12, cy + 6);
          ctx.moveTo(cx + 12, cy - 6);
          ctx.lineTo(cx + 5, cy + 6);
          ctx.stroke();
        } else {
          ctx.strokeStyle = CREAM;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(cx + 4, cy, 7, -0.7, 0.7);
          ctx.stroke();
        }
      }
    }

    // Переключатель обычной / двойной скорости.
    roundRect(ctx, SPEED_BTN.x, SPEED_BTN.y, SPEED_BTN.w, SPEED_BTN.h, 5);
    paint(
      ctx,
      G.speedMultiplier === 2 ? 'rgba(60, 110, 102, 0.96)' : 'rgba(24, 14, 16, 0.92)',
      'rgba(211, 160, 74, 0.72)',
      1.4
    );
    drawLabel(ctx, G.speedMultiplier === 2 ? 'X2  ВКЛ' : 'X2', SPEED_BTN.x + SPEED_BTN.w / 2, SPEED_BTN.y + 15, 10, CREAM);
  }

  function drawBossBar() {
    const z = G.boss;
    if (!z || z.dying > 0) return;
    const x = 322;
    const y = 646;
    const w = 636;
    const h = 18;
    roundRect(ctx, x, y, w, h, 8);
    paint(ctx, 'rgba(18, 10, 12, 0.84)', 'rgba(211, 160, 74, 0.55)', 1.5);
    const frac = clamp(z.hp / z.maxHp, 0, 1);
    const fill = ctx.createLinearGradient(x, 0, x + w, 0);
    fill.addColorStop(0, '#8c2629');
    fill.addColorStop(0.6, '#c44832');
    fill.addColorStop(1, '#ff8b5e');
    ctx.save();
    roundRect(ctx, x + 2, y + 2, (w - 4) * frac, h - 4, 6);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.restore();
    drawLabel(ctx, z.name || 'БОСС', x + 12, y + h / 2, 8, CREAM, 'left');
    drawLabel(ctx, Math.ceil(z.hp) + ' HP', x + w - 12, y + h / 2, 8, 'rgba(243, 227, 189, 0.75)', 'right');
  }

  function drawBanner() {
    const b = G.banner;
    if (!b) return;
    const alpha = clamp(b.t * 4, 0, 1) * clamp((b.life - b.t) * 1.6, 0, 1);
    const pop = 0.9 + easeOut(clamp(b.t * 5, 0, 1)) * 0.1;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(W / 2, 258);
    ctx.scale(pop, pop);
    ctx.rotate(-0.012);
    roundRect(ctx, -318, -36, 636, 72, 9);
    paint(ctx, 'rgba(26, 14, 17, 0.9)', 'rgba(211, 160, 74, 0.8)', 2.4);
    ctx.fillStyle = 'rgba(211, 160, 74, 0.16)';
    ctx.fillRect(-306, -29, 612, 2);
    drawText(ctx, b.title, 0, -7, b.title.length > 18 ? 24 : 30, GOLD_BRIGHT, 'center');
    if (b.sub) drawLabel(ctx, b.sub, 0, 20, 9, 'rgba(243, 227, 189, 0.82)');
    // ленточки по краям
    ctx.fillStyle = RED_DEEP;
    ctx.beginPath();
    ctx.moveTo(-336, -20);
    ctx.lineTo(-318, -20);
    ctx.lineTo(-318, 20);
    ctx.lineTo(-336, 20);
    ctx.lineTo(-344, 0);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(336, -20);
    ctx.lineTo(318, -20);
    ctx.lineTo(318, 20);
    ctx.lineTo(336, 20);
    ctx.lineTo(344, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawBattleToast() {
    if (!G.toast) return;
    const toast = G.toast;
    const alpha = clamp(toast.t * 6, 0, 1) * clamp((toast.life - toast.t) * 1.6, 0, 1);
    const w = Math.min(640, Math.max(260, toast.text.length * 7.2 + 36));
    ctx.save();
    ctx.globalAlpha = alpha;
    roundRect(ctx, W / 2 - w / 2, 604, w, 30, 5);
    paint(ctx, 'rgba(24, 14, 17, 0.92)', 'rgba(211, 160, 74, 0.7)', 1.8);
    drawLabel(ctx, toast.text, W / 2, 619, 8, CREAM);
    ctx.restore();
  }

  function drawHoverAndGhost() {
    if (G.deny) {
      const x = BOARD.left + G.deny.col * BOARD.cw;
      const y = BOARD.top + G.deny.row * BOARD.ch;
      ctx.fillStyle = 'rgba(220, 70, 50, ' + (0.28 * clamp(G.deny.t / 0.35, 0, 1)) + ')';
      ctx.fillRect(x + 2, y + 2, BOARD.cw - 4, BOARD.ch - 4);
    }
    if (!G.selected && !G.shovel) return;
    const cell = G.hover;
    if (cell.row < 0 || cell.row >= BOARD.rows || cell.col < 0 || cell.col >= BOARD.cols) return;
    const x = BOARD.left + cell.col * BOARD.cw;
    const y = BOARD.top + cell.row * BOARD.ch;
    if (G.shovel) {
      const p = plantAt(cell.row, cell.col);
      ctx.fillStyle = p ? 'rgba(255, 180, 120, 0.22)' : 'rgba(20, 14, 10, 0.12)';
      ctx.fillRect(x + 2, y + 2, BOARD.cw - 4, BOARD.ch - 4);
      return;
    }
    const ok = canPlace(G.selected, cell.row, cell.col);
    ctx.fillStyle = ok ? 'rgba(255, 240, 170, 0.2)' : 'rgba(220, 70, 50, 0.18)';
    ctx.fillRect(x + 2, y + 2, BOARD.cw - 4, BOARD.ch - 4);
    if (ok) {
      ctx.save();
      ctx.globalAlpha = 0.5;
      drawCharacter(G.selected, ctx, G.time, {
        x: x + BOARD.cw / 2,
        y: y + BOARD.ch - 18,
        scale: unitScale(cell.row),
        face: 1,
        zombie: false,
      });
      ctx.restore();
    }
  }

  function drawPrepHint() {
    if (!G.started || G.prep <= 0 || G.over) return;
    const y = 168;
    roundRect(ctx, 446, y, 388, 54, 8);
    paint(ctx, 'rgba(24, 14, 16, 0.78)', 'rgba(211, 160, 74, 0.45)', 1.2);
    drawLabel(ctx, 'ПОСАДИ ОБОРОНУ', 640, y + 15, 8, 'rgba(243, 227, 189, 0.65)');
    drawText(ctx, 'ДО АТАКИ ' + Math.ceil(G.prep), 640, y + 35, 20, GOLD_BRIGHT, 'center');
  }

  function drawHints() {
    drawLabel(
      ctx,
      '1–9 / 0 — КАРТЫ   ·   КЛИК — ПОСАДИТЬ   ·   S — ЛОПАТА   ·   ПРОБЕЛ — ПАУЗА   ·   M — ЗВУК',
      W / 2,
      700,
      8,
      'rgba(243, 227, 189, 0.45)'
    );
  }

  function drawVignette() {
    const v = ctx.createRadialGradient(W / 2, 350, 300, W / 2, 350, 780);
    v.addColorStop(0, 'rgba(0, 0, 0, 0)');
    v.addColorStop(1, 'rgba(8, 5, 6, 0.4)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, W, H);
  }

  // ---------- карта кампании ----------

  let mapDecor = null;

  function ensureMapDecor() {
    if (mapDecor) return;
    mapDecor = { trees: [], clouds: [], tufts: [], stones: [] };
    let seed = 90210;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const farFromNodes = (x, y, radius) => {
      if (Math.hypot(x - MAP.hero.x, y - MAP.hero.y) < 110) return false;
      for (const loc of LOCATIONS) {
        if (Math.hypot(x - loc.x, y - (loc.y - 40)) < radius) return false;
      }
      return true;
    };
    let guard = 0;
    while (mapDecor.trees.length < 24 && guard < 400) {
      guard++;
      const x = 50 + rnd() * 1180;
      const y = 300 + rnd() * 370;
      if (!farFromNodes(x, y, 130)) continue;
      mapDecor.trees.push({ x: x, y: y, s: 0.65 + rnd() * 0.8, kind: rnd() > 0.45 ? 'pine' : 'round' });
    }
    for (let i = 0; i < 6; i++) {
      mapDecor.clouds.push({ x: rnd() * 1400, y: 200 + rnd() * 70, s: 0.7 + rnd() * 0.7 });
    }
    for (let i = 0; i < 120; i++) {
      const x = 40 + rnd() * 1200;
      const y = 270 + rnd() * 420;
      if (!farFromNodes(x, y, 70)) continue;
      mapDecor.tufts.push({ x: x, y: y, s: 0.6 + rnd() * 0.8 });
    }
    for (let i = 0; i < 26; i++) {
      const x = 50 + rnd() * 1180;
      const y = 290 + rnd() * 390;
      if (!farFromNodes(x, y, 80)) continue;
      mapDecor.stones.push({ x: x, y: y, s: 0.5 + rnd() * 0.8 });
    }
  }

  function mapNodeAt(x, y) {
    for (const loc of LOCATIONS) {
      if (Math.abs(x - loc.x) <= 88 && y >= loc.y - 150 && y <= loc.y + 52) return loc;
    }
    return null;
  }

  function mapNearestNode() {
    let best = null;
    let bestDist = 105;
    for (const loc of LOCATIONS) {
      const d = Math.hypot(MAP.hero.x - loc.x, MAP.hero.y - (loc.y + 38));
      if (d < bestDist) {
        bestDist = d;
        best = loc;
      }
    }
    return best;
  }

  function updateMap(dt) {
    if (MAP.toast) {
      MAP.toast.t += dt;
      if (MAP.toast.t >= MAP.toast.life) MAP.toast = null;
    }
    const speed = 250;
    let dx = 0;
    let dy = 0;
    if (MAP_KEYS.KeyA || MAP_KEYS.ArrowLeft) dx -= 1;
    if (MAP_KEYS.KeyD || MAP_KEYS.ArrowRight) dx += 1;
    if (MAP_KEYS.KeyW || MAP_KEYS.ArrowUp) dy -= 1;
    if (MAP_KEYS.KeyS || MAP_KEYS.ArrowDown) dy += 1;
    if (dx || dy) {
      const len = Math.hypot(dx, dy) || 1;
      MAP.hero.x += (dx / len) * speed * dt;
      MAP.hero.y += (dy / len) * speed * dt;
      MAP.facing = dx < 0 ? -1 : dx > 0 ? 1 : MAP.facing;
      MAP.moving = true;
      MAP.target = null;
      MAP.targetNode = null;
    } else {
      MAP.moving = false;
    }
    // Некоторые локации (например, замок) стоят выше зоны ходьбы.
    // Поэтому к ним можно подойти снизу и войти, как только герой
    // оказался достаточно близко, даже если точка клика недостижима.
    if (MAP.targetNode) {
      const targetLoc = LOCATION_BY_ID[MAP.targetNode];
      if (targetLoc && Math.hypot(MAP.hero.x - targetLoc.x, MAP.hero.y - (targetLoc.y + 46)) < 112) {
        MAP.target = null;
        MAP.targetNode = null;
        openLevelSelect(targetLoc.id);
        return;
      }
    }
    if (MAP.target) {
      const tx = MAP.target.x;
      const ty = MAP.target.y;
      const dist = Math.hypot(tx - MAP.hero.x, ty - MAP.hero.y);
      if (dist < 6) {
        MAP.hero.x = tx;
        MAP.hero.y = ty;
        MAP.target = null;
        if (MAP.targetNode) {
          const loc = LOCATION_BY_ID[MAP.targetNode];
          MAP.targetNode = null;
          if (loc) openLevelSelect(loc.id);
          return;
        }
      } else {
        MAP.hero.x += ((tx - MAP.hero.x) / dist) * speed * dt;
        MAP.hero.y += ((ty - MAP.hero.y) / dist) * speed * dt;
        MAP.facing = tx < MAP.hero.x ? -1 : 1;
        MAP.moving = true;
      }
    }
    MAP.hero.x = clamp(MAP.hero.x, 70, 1210);
    MAP.hero.y = clamp(MAP.hero.y, 286, 646);
    MAP.near = mapNearestNode();
  }

  function drawMapPadlock(x, y, s) {
    drawPadlock(ctx, x, y, s, 'rgba(243, 227, 189, 0.9)');
  }

  function drawMapBackdrop(t) {
    ensureMapDecor();
    const sky = ctx.createLinearGradient(0, 0, 0, 330);
    sky.addColorStop(0, '#efd9a9');
    sky.addColorStop(0.55, '#e5c58c');
    sky.addColorStop(1, '#d5a869');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, 330);
    const ground = ctx.createLinearGradient(0, 250, 0, H);
    ground.addColorStop(0, '#8b9a58');
    ground.addColorStop(0.45, '#6d8448');
    ground.addColorStop(1, '#4c6538');
    ctx.fillStyle = ground;
    ctx.fillRect(0, 250, W, H - 250);

    // дальние холмы
    ctx.fillStyle = '#b8b37a';
    ctx.beginPath();
    ctx.moveTo(0, 300);
    ctx.bezierCurveTo(180, 240, 320, 310, 470, 272);
    ctx.bezierCurveTo(660, 225, 800, 300, 980, 260);
    ctx.bezierCurveTo(1110, 232, 1190, 270, 1280, 248);
    ctx.lineTo(1280, 360);
    ctx.lineTo(0, 360);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#9aa26a';
    ctx.beginPath();
    ctx.moveTo(0, 338);
    ctx.bezierCurveTo(220, 300, 360, 356, 560, 322);
    ctx.bezierCurveTo(760, 288, 940, 352, 1120, 320);
    ctx.lineTo(1280, 336);
    ctx.lineTo(1280, 400);
    ctx.lineTo(0, 400);
    ctx.closePath();
    ctx.fill();

    // облака
    for (const c of mapDecor.clouds) {
      const x = ((c.x + t * 7) % 1440) - 80;
      ctx.save();
      ctx.translate(x, c.y);
      ctx.scale(c.s, c.s);
      ctx.fillStyle = 'rgba(255, 248, 227, 0.75)';
      for (const [ox, oy, r] of [[-26, 4, 16], [0, -4, 22], [26, 4, 16], [8, 8, 18]]) {
        ctx.beginPath();
        ctx.arc(ox, oy, r, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    // текстура травы
    for (const g of mapDecor.tufts) {
      ctx.strokeStyle = 'rgba(38, 60, 28, 0.4)';
      ctx.lineWidth = 1.1;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(g.x + i * 1.6, g.y);
        ctx.lineTo(g.x - 2 + i * 2.4, g.y - 5 * g.s);
        ctx.stroke();
      }
    }
    for (const s of mapDecor.stones) {
      ctx.fillStyle = 'rgba(238, 224, 180, 0.28)';
      ctx.beginPath();
      ctx.ellipse(s.x, s.y, 4.5 * s.s, 2.4 * s.s, -0.4, 0, TAU);
      ctx.fill();
    }

    // деревья позади дороги
    for (const tree of mapDecor.trees) {
      if (tree.y > 500) continue;
      drawMapTree(tree.x, tree.y, tree.s, tree.kind);
    }
    drawMapRoad();
    for (const tree of mapDecor.trees) {
      if (tree.y <= 500) continue;
      drawMapTree(tree.x, tree.y, tree.s, tree.kind);
    }
  }

  function drawMapTree(x, y, s, kind) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = 'rgba(30, 38, 22, 0.26)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 30, 8, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(0, -38);
    ctx.stroke();
    ctx.strokeStyle = '#6b4a2c';
    ctx.lineWidth = 5;
    ctx.stroke();
    if (kind === 'pine') {
      for (let i = 0; i < 3; i++) {
        const yy = -38 - i * 20;
        const w = 34 - i * 7;
        ctx.beginPath();
        ctx.moveTo(-w, yy + 8);
        ctx.lineTo(0, yy - 30);
        ctx.lineTo(w, yy + 8);
        ctx.closePath();
        paint(ctx, i % 2 ? '#3f6b3e' : '#4d7c47', INK, 3);
      }
    } else {
      circle(ctx, 0, -62, 30, '#4d7c47', INK, 3);
      circle(ctx, -21, -48, 20, '#3f6b3e', INK, 2.6);
      circle(ctx, 21, -48, 20, '#3f6b3e', INK, 2.6);
      ctx.fillStyle = 'rgba(255, 244, 210, 0.16)';
      circle(ctx, -7, -70, 12, 'rgba(255, 244, 210, 0.16)', null, 0);
    }
    ctx.restore();
  }

  function drawMapRoad() {
    const pts = [
      { x: 96, y: 640 },
      { x: 210, y: 578 },
      { x: 256, y: 548 },
      { x: 392, y: 512 },
      { x: 520, y: 476 },
      { x: 650, y: 486 },
      { x: 812, y: 572 },
      { x: 948, y: 522 },
      { x: 1084, y: 452 },
      { x: 1204, y: 512 },
    ];
    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length - 1; i++) {
        const mid = { x: (pts[i].x + pts[i + 1].x) / 2, y: (pts[i].y + pts[i + 1].y) / 2 };
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, mid.x, mid.y);
      }
      ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
    };
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    trace();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 46;
    ctx.stroke();
    trace();
    ctx.strokeStyle = '#d9b97c';
    ctx.lineWidth = 36;
    ctx.stroke();
    trace();
    ctx.strokeStyle = 'rgba(255, 240, 200, 0.4)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([14, 18]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawMapNode(loc, t) {
    const locked = !locationUnlocked(loc.id);
    const hovered = MAP.hover === loc.id;
    const best = progress.best[loc.id];
    const complete = best >= loc.levels;
    ctx.save();
    if (locked) ctx.globalAlpha = 0.62;
    const pulse = hovered ? 1 + Math.sin(t * 5) * 0.05 : 1;
    ctx.save();
    ctx.translate(loc.x, loc.y);
    ctx.scale(pulse, pulse);
    // тень и площадка
    ctx.fillStyle = 'rgba(28, 38, 20, 0.28)';
    ellipsePath(ctx, 0, 4, 74, 18);
    ctx.fill();
    ctx.strokeStyle = hovered ? GOLD_BRIGHT : 'rgba(243, 227, 189, 0.45)';
    ctx.lineWidth = hovered ? 4 : 2;
    ctx.setLineDash([8, 7]);
    ctx.beginPath();
    ctx.ellipse(0, 2, 66, 15, 0, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    // ориентир
    ctx.save();
    ctx.translate(0, 4);
    if (loc.id === 'school') drawSchoolLandmark(loc, t);
    else if (loc.id === 'circus') drawCircusLandmark(loc, t);
    else if (loc.id === 'skate') drawSkateLandmark(loc, t);
    else if (loc.id === 'forest') drawForestLandmark(loc, t);
    else drawCastleLandmark(loc, t);
    ctx.restore();
    // табличка
    const labelW = 150;
    roundRect(ctx, -labelW / 2, 22, labelW, 38, 5);
    paint(ctx, 'rgba(30, 19, 21, 0.92)', hovered ? GOLD_BRIGHT : 'rgba(211, 160, 74, 0.65)', hovered ? 2.2 : 1.3);
    drawText(ctx, loc.name, 0, 36, 14, locked ? 'rgba(243, 227, 189, 0.68)' : CREAM, 'center');
    drawLabel(ctx, locked ? 'ЗАКРЫТО' : best + ' / ' + loc.levels, 0, 50, 7, locked ? 'rgba(232, 165, 142, 0.78)' : 'rgba(243, 227, 189, 0.62)');
    // прогресс-звёздочки
    if (!locked) {
      const pipStart = -((Math.min(loc.levels, 10) - 1) * 9) / 2;
      for (let i = 0; i < Math.min(loc.levels, 10); i++) {
        starPath(ctx, pipStart + i * 9, 68, 4, 3.2, 1.3, -Math.PI / 2);
        paint(ctx, i < best ? GOLD_BRIGHT : 'rgba(20, 12, 14, 0.55)', null, 0);
      }
    }
    if (complete) {
      starPath(ctx, 64, -96, 5, 15, 6.4, -Math.PI / 2);
      paint(ctx, GOLD_BRIGHT, INK, 2.2);
    }
    if (locked) {
      circle(ctx, 0, -54, 21, 'rgba(18, 11, 13, 0.82)', 'rgba(211, 160, 74, 0.55)', 2);
      drawMapPadlock(0, -55, 1.15);
    }
    if (hovered && !locked) {
      ctx.strokeStyle = 'rgba(255, 236, 170, 0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 2, 78, 22, 0, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
  }

  function drawSchoolLandmark(loc, t) {
    // здание школы
    ctx.fillStyle = 'rgba(30, 38, 22, 0.2)';
    ellipsePath(ctx, 0, -2, 78, 14);
    ctx.fill();
    roundRect(ctx, -70, -104, 140, 98, 4);
    paint(ctx, '#e0c89a', INK, 3.4);
    ctx.fillStyle = '#b04332';
    ctx.beginPath();
    ctx.moveTo(-82, -104);
    ctx.lineTo(0, -142);
    ctx.lineTo(82, -104);
    ctx.closePath();
    paint(ctx, '#b04332', INK, 3.4);
    // башенка и звонок
    roundRect(ctx, -15, -160, 30, 24, 3);
    paint(ctx, '#d6bd8e', INK, 2.6);
    ctx.beginPath();
    ctx.moveTo(-22, -160);
    ctx.lineTo(0, -180);
    ctx.lineTo(22, -160);
    ctx.closePath();
    paint(ctx, '#8c2f28', INK, 2.4);
    ctx.save();
    ctx.translate(0, -150);
    ctx.rotate(Math.sin(t * 3) * 0.08);
    ctx.beginPath();
    ctx.arc(0, 0, 8, Math.PI, TAU);
    ctx.closePath();
    paint(ctx, GOLD_BRIGHT, INK, 2);
    circle(ctx, 0, 7, 2.6, GOLD, INK, 1);
    ctx.restore();
    // дверь и окна
    roundRect(ctx, -13, -44, 26, 38, 3);
    paint(ctx, '#6b4a2c', INK, 2.4);
    circle(ctx, 6, -26, 2, GOLD, null, 0);
    for (const wx of [-50, -33, 27, 46]) {
      roundRect(ctx, wx, -82, 13, 20, 2);
      paint(ctx, '#5b7f8a', INK, 1.8);
      ctx.fillStyle = 'rgba(255, 248, 220, 0.35)';
      ctx.fillRect(wx + 2, -80, 4, 8);
    }
    drawLabel(ctx, 'ШКОЛА №53', 0, -116, 6, 'rgba(38, 20, 25, 0.75)');
  }

  function drawCircusLandmark(loc, t) {
    ctx.fillStyle = 'rgba(30, 38, 22, 0.2)';
    ellipsePath(ctx, 0, -2, 78, 14);
    ctx.fill();
    // шатёр
    ctx.beginPath();
    ctx.moveTo(-82, -10);
    ctx.quadraticCurveTo(-20, -152, 0, -158);
    ctx.quadraticCurveTo(20, -152, 82, -10);
    ctx.closePath();
    paint(ctx, '#f0e0b8', INK, 3.2);
    ctx.save();
    ctx.clip();
    for (let i = -4; i <= 4; i += 2) {
      ctx.fillStyle = '#b04332';
      ctx.beginPath();
      ctx.moveTo(i * 20, -10);
      ctx.lineTo(i * 20 + 20, -10);
      ctx.lineTo(i * 8 + 8, -160);
      ctx.lineTo(i * 8 - 4, -160);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(-82, -10);
    ctx.quadraticCurveTo(-20, -152, 0, -158);
    ctx.quadraticCurveTo(20, -152, 82, -10);
    ctx.closePath();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.stroke();
    // вход
    ctx.beginPath();
    ctx.moveTo(-25, -10);
    ctx.quadraticCurveTo(0, -70, 25, -10);
    ctx.closePath();
    paint(ctx, '#3a2225', INK, 2.6);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2;
    ctx.stroke();
    // флаг
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -158);
    ctx.lineTo(0, -184);
    ctx.stroke();
    ctx.fillStyle = GOLD_BRIGHT;
    ctx.beginPath();
    ctx.moveTo(0, -184);
    ctx.lineTo(24 + Math.sin(t * 4) * 3, -177);
    ctx.lineTo(0, -170);
    ctx.closePath();
    paint(ctx, GOLD_BRIGHT, INK, 1.8);
    // афиша
    roundRect(ctx, -108, -76, 22, 30, 2);
    paint(ctx, '#f0e0b8', INK, 2);
    drawLabel(ctx, 'ЦИРК', 0, -92, 6, 'rgba(255, 248, 230, 0.55)');
  }

  function drawSkateLandmark(loc, t) {
    ctx.fillStyle = 'rgba(30, 38, 22, 0.2)';
    ellipsePath(ctx, 0, -2, 82, 14);
    ctx.fill();
    // рампа
    ctx.beginPath();
    ctx.moveTo(-74, -4);
    ctx.lineTo(-74, -38);
    ctx.quadraticCurveTo(-42, -38, -26, -68);
    ctx.lineTo(-10, -68);
    ctx.quadraticCurveTo(-30, -28, -10, -4);
    ctx.closePath();
    paint(ctx, '#9c7a52', INK, 3);
    ctx.beginPath();
    ctx.moveTo(74, -4);
    ctx.lineTo(74, -38);
    ctx.quadraticCurveTo(42, -38, 26, -68);
    ctx.lineTo(10, -68);
    ctx.quadraticCurveTo(30, -28, 10, -4);
    ctx.closePath();
    paint(ctx, '#9c7a52', INK, 3);
    // покрытие
    ctx.strokeStyle = '#6f9a8c';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-68, -10);
    ctx.quadraticCurveTo(-36, -22, 0, -22);
    ctx.quadraticCurveTo(36, -22, 68, -10);
    ctx.stroke();
    // перила
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-48, -46);
    ctx.lineTo(-48, -82);
    ctx.moveTo(48, -46);
    ctx.lineTo(48, -82);
    ctx.moveTo(-54, -80);
    ctx.lineTo(-42, -80);
    ctx.moveTo(42, -80);
    ctx.lineTo(54, -80);
    ctx.stroke();
    // флаг и скейт
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(0, -72);
    ctx.stroke();
    ctx.fillStyle = '#2b625c';
    ctx.beginPath();
    ctx.moveTo(0, -72);
    ctx.lineTo(20, -64);
    ctx.lineTo(0, -56);
    ctx.closePath();
    paint(ctx, '#2b625c', INK, 1.8);
    ctx.save();
    ctx.translate(-24, -30);
    ctx.rotate(-0.2);
    roundRect(ctx, -18, 0, 36, 6, 3);
    paint(ctx, '#c95937', INK, 1.8);
    circle(ctx, -12, 10, 3, '#2b2727', INK, 1.2);
    circle(ctx, 12, 10, 3, '#2b2727', INK, 1.2);
    ctx.restore();
    drawLabel(ctx, 'СКЕЙТ-ПАРК', 0, -96, 6, 'rgba(255, 248, 230, 0.6)');
  }

  function drawForestLandmark(loc, t) {
    ctx.fillStyle = 'rgba(30, 38, 22, 0.2)';
    ellipsePath(ctx, 0, -2, 82, 14);
    ctx.fill();
    // три сосны
    for (const [x, s, ph] of [[-48, 0.9, 0], [0, 1.18, 1], [48, 0.86, 2]]) {
      ctx.save();
      ctx.translate(x, 0);
      ctx.scale(s, s);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(0, -54);
      ctx.stroke();
      ctx.strokeStyle = '#6b4a2c';
      ctx.lineWidth = 6;
      ctx.stroke();
      for (let i = 0; i < 3; i++) {
        const yy = -50 - i * 22;
        const w = 36 - i * 7;
        ctx.beginPath();
        ctx.moveTo(-w, yy + 10);
        ctx.lineTo(0, yy - 34);
        ctx.lineTo(w, yy + 10);
        ctx.closePath();
        paint(ctx, (i + ph) % 2 ? '#335c33' : '#3f6b3e', INK, 2.8);
      }
      ctx.restore();
    }
    // гнездо со звездой
    circle(ctx, 0, -132, 10, 'rgba(255, 236, 150, 0.18)', null, 0);
    starPath(ctx, 0, -132, 5, 8 + Math.sin(t * 2.5) * 1.4, 3.4, -Math.PI / 2 + t * 0.4);
    paint(ctx, GOLD_BRIGHT, INK, 1.8);
    drawLabel(ctx, 'ЛЕС ЕГОРА', 0, -104, 6, 'rgba(255, 248, 230, 0.6)');
  }

  function drawCastleLandmark(loc, t) {
    ctx.fillStyle = 'rgba(20, 16, 28, 0.35)';
    ellipsePath(ctx, 0, -2, 84, 14);
    ctx.fill();
    // боковые башни
    for (const side of [-1, 1]) {
      const x = side * 56;
      roundRect(ctx, x - 19, -116, 38, 112, 4);
      paint(ctx, '#3c374b', INK, 3);
      // зубцы
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = '#4a4458';
        ctx.fillRect(x - 19 + i * 14, -128, 10, 14);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 19 + i * 14, -128, 10, 14);
      }
      // остроконечная крыша
      ctx.beginPath();
      ctx.moveTo(x - 24, -128);
      ctx.lineTo(x, -154);
      ctx.lineTo(x + 24, -128);
      ctx.closePath();
      paint(ctx, '#5a3556', INK, 3);
      // окно
      ctx.beginPath();
      ctx.moveTo(x - 7, -74);
      ctx.lineTo(x - 7, -58);
      ctx.arc(x, -58, 7, Math.PI, TAU);
      ctx.lineTo(x + 7, -74);
      ctx.closePath();
      paint(ctx, 'rgba(190, 150, 255, 0.75)', INK, 1.8);
      circle(ctx, x, -66, 6, 'rgba(150, 100, 255, 0.25)', null, 0);
    }
    // стена
    roundRect(ctx, -46, -92, 92, 84, 4);
    paint(ctx, '#464054', INK, 3.2);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = '#504a60';
      ctx.fillRect(-46 + i * 19, -104, 13, 14);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.strokeRect(-46 + i * 19, -104, 13, 14);
    }
    // кладка
    ctx.strokeStyle = 'rgba(20, 16, 28, 0.38)';
    ctx.lineWidth = 1.4;
    for (let row = 0; row < 3; row++) {
      const y = -84 + row * 22;
      ctx.beginPath();
      ctx.moveTo(-46, y);
      ctx.lineTo(46, y);
      ctx.stroke();
      for (let c = 0; c < 4; c++) {
        const x = -34 + c * 23 + (row % 2) * 11;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 22);
        ctx.stroke();
      }
    }
    // ворота
    ctx.beginPath();
    ctx.moveTo(-18, -8);
    ctx.lineTo(-18, -44);
    ctx.arc(0, -44, 18, Math.PI, TAU);
    ctx.lineTo(18, -8);
    ctx.closePath();
    paint(ctx, '#17121f', INK, 2.6);
    ctx.strokeStyle = '#71688a';
    ctx.lineWidth = 2.2;
    for (let i = -12; i <= 12; i += 8) {
      ctx.beginPath();
      ctx.moveTo(i, -8);
      ctx.lineTo(i, -54);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-16, -32);
    ctx.lineTo(16, -32);
    ctx.stroke();
    // флаг
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, -154);
    ctx.lineTo(0, -184);
    ctx.stroke();
    ctx.fillStyle = '#7a3a5c';
    ctx.beginPath();
    ctx.moveTo(0, -184);
    ctx.lineTo(24 + Math.sin(t * 3) * 3, -176);
    ctx.lineTo(0, -168);
    ctx.closePath();
    paint(ctx, '#7a3a5c', INK, 1.8);
    starPath(ctx, 7, -176, 5, 5, 2.2, -Math.PI / 2);
    paint(ctx, GOLD_BRIGHT, INK, 1);
    drawLabel(ctx, 'ЗАМОК МАТВЕЯ', 0, -132, 6, 'rgba(230, 220, 255, 0.62)');
  }

  function drawMapHero(t) {
    const x = MAP.hero.x;
    const y = MAP.hero.y;
    const bob = MAP.moving ? Math.sin(t * 12) * 2 : Math.sin(t * 2.4) * 1.2;
    ctx.save();
    ctx.fillStyle = 'rgba(28, 38, 20, 0.35)';
    ctx.beginPath();
    ctx.ellipse(x, y + 4, 20, 6, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    drawCharacter('letunov', ctx, t, {
      x: x,
      y: y + bob,
      scale: 0.6,
      face: MAP.facing,
      zombie: false,
    });
    if (MAP.target) {
      starPath(ctx, MAP.target.x, MAP.target.y + 2, 5, 5, 2, t * 2);
      paint(ctx, 'rgba(255, 236, 150, 0.8)', INK, 1);
    }
  }

  function drawMapPrompt() {
    if (!MAP.near) return;
    const loc = MAP.near;
    const locked = !locationUnlocked(loc.id);
    const x = W / 2;
    const y = 606;
    const text = locked ? 'ЗАКРЫТО · ПРОЙДИ ПРЕДЫДУЩУЮ ЛОКАЦИЮ' : 'E / КЛИК — ВОЙТИ · ' + loc.name;
    const w = locked ? 280 : Math.max(190, loc.name.length * 9 + 100);
    roundRect(ctx, x - w / 2, y, w, 30, 5);
    paint(ctx, 'rgba(30, 19, 21, 0.92)', locked ? 'rgba(200, 120, 95, 0.7)' : GOLD_BRIGHT, 1.6);
    drawLabel(ctx, text, x, y + 15, 8, locked ? '#e8a58e' : CREAM);
  }

  function drawMapToast() {
    if (!MAP.toast) return;
    const toast = MAP.toast;
    const alpha = clamp(toast.t * 6, 0, 1) * clamp((toast.life - toast.t) * 1.4, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    const w = Math.min(760, Math.max(320, toast.text.length * 8.4 + 44));
    roundRect(ctx, W / 2 - w / 2, 88, w, 38, 6);
    paint(ctx, 'rgba(24, 14, 17, 0.92)', 'rgba(211, 160, 74, 0.7)', 2);
    drawLabel(ctx, toast.text, W / 2, 107, 9, CREAM);
    ctx.restore();
  }

  function drawMap() {
    const t = MAP.t;
    drawMapBackdrop(t);
    for (const loc of LOCATIONS) drawMapNode(loc, t);
    drawMapHero(t);
    drawMapPrompt();
    drawMapToast();
    drawVignette();
  }

  function render() {
    if (SCREEN !== 'battle') {
      drawMap();
      return;
    }
    ctx.save();
    if (G.shake > 0.2) {
      ctx.translate(rand(-G.shake, G.shake), rand(-G.shake, G.shake));
    }
    drawBackground(G.time);

    const plants = G.plants.slice().sort((a, b) => a.row - b.row);
    for (const m of G.mowers) drawMower(m);
    for (const p of plants) drawPlant(p);

    const zombies = G.zombies.slice().sort((a, b) => a.row - b.row || b.x - a.x);
    for (const z of zombies) drawZombie(z);

    drawShots();
    drawEffects();
    drawParticles();
    drawTexts();
    drawDrops();
    drawHoverAndGhost();
    drawVignette();

    if (G.flash > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.5, G.flash);
      ctx.fillStyle = '#fff5d6';
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    drawTopBar();
    drawBossBar();
    drawBanner();
    drawBattleToast();
    drawPrepHint();
    drawHints();
    ctx.restore();
  }

  // ---------- ввод и интерфейс ----------

  const resultTitle = document.getElementById('resultTitle');
  const resultCopy = document.getElementById('resultCopy');
  const resultKicker = document.getElementById('resultKicker');
  const statWaves = document.getElementById('statWaves');
  const statKills = document.getElementById('statKills');
  const statTime = document.getElementById('statTime');

  function pointerPos(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (W / rect.width),
      y: (e.clientY - rect.top) * (H / rect.height),
    };
  }

  const inRect = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

  function cellAt(x, y) {
    if (x < BOARD.left || x >= BOARD.right || y < BOARD.top || y >= BOARD.bottom) return null;
    return {
      row: Math.floor((y - BOARD.top) / BOARD.ch),
      col: Math.floor((x - BOARD.left) / BOARD.cw),
    };
  }

  function togglePause(force) {
    if (!G || !G.started || G.over) return;
    const next = force === undefined ? !G.paused : !!force;
    if (next === G.paused) return;
    G.paused = next;
    if (next) pauseScreen.classList.remove('hidden');
    else pauseScreen.classList.add('hidden');
    AudioFX.play('click');
  }

  function toggleMute() {
    AudioFX.muted = !AudioFX.muted;
    try {
      localStorage.setItem('letunov-pvz-muted', AudioFX.muted ? '1' : '0');
    } catch (e) {
      // без сохранения
    }
    if (!AudioFX.muted) AudioFX.init();
    AudioFX.play('click');
  }

  function showResult() {
    if (!G || !G.over) return;
    G.resultShown = true;
    const stats = G.resultStats || {
      waves: Math.max(1, G.wave + 1),
      kills: G.kills,
      time: G.time,
    };
    const loc = LOCATION_BY_ID[G.locId] || LOCATIONS[0];
    const finalLevel = G.mode === 'campaign' && G.level === loc.levels;
    const winCopy = {
      school: 'Школа выстояла. Звонок звенит на всю округу, а зомби-двойники разбежались по кустам.',
      circus: 'Шапито затихло. Пыль звезды осела на арене, а из-за кулис уже слышен гул скейт-парка.',
      skate: 'Скейт-парк свободен. Колёса стихли, рампы пусты, а след звезды ведёт в лес.',
      forest: 'Лес выдохнул. Звезда снова горит у Летунова в кармане, а зомби-двойники разошлись по чащам.',
    };
    const loseCopy = {
      school: 'Зомби прорвались к двери. Попробуй больше Летуновых для звёзд и Денисов впереди.',
      circus: 'Клоуны прорвались к арене. Держи ряд Денисами и не жалей Елену с линейкой.',
      skate: 'Транспорт проскочил оборону. Ставь больше Летуновых и встречай быстрых врагов в глубине рядов.',
      forest: 'Лес не устоял. Кокосы Егора бьют по площади — прикрывай ими сразу два ряда.',
    };
    if (G.mode === 'endless') {
      const reached = Math.max(1, G.wave + 1);
      const record = progress.endlessBest || 0;
      resultKicker.textContent = 'Бесконечный режим · рекорд';
      resultTitle.textContent = G.won ? 'РЕКОРД ∞' : 'ВОЛНА ' + reached;
      resultCopy.textContent = 'Продержался до волны ' + reached + '. Лучший результат: ' + record + '. Каждая новая волна злее: больше зомби, больше здоровья, меньше пауза.';
    } else {
      resultKicker.textContent = loc.name + ' · уровень ' + G.level;
      if (G.won) {
        resultTitle.textContent = G.level === LOCATIONS[LOCATIONS.length - 1].levels && loc.id === 'forest'
          ? 'КАМПАНИЯ ПРОЙДЕНА!'
          : finalLevel ? 'ЛОКАЦИЯ ЗАЧИЩЕНА!' : 'ПОБЕДА!';
        resultCopy.textContent = winCopy[loc.id] || winCopy.school;
      } else {
        resultTitle.textContent = 'ОБОРОНА ПАЛА';
        resultCopy.textContent = loseCopy[loc.id] || loseCopy.school;
      }
    }
    statWaves.textContent = String(stats.waves);
    statKills.textContent = String(stats.kills);
    statTime.textContent = formatTime(stats.time);
    if (resultReward) {
      if (G.mode === 'endless') {
        resultReward.hidden = false;
        resultReward.textContent = 'Лучший рекорд: волна ' + (progress.endlessBest || 0) + ' · Дальше будет только сложнее.';
      } else if (G.rewards && G.rewards.length) {
        resultReward.hidden = false;
        resultReward.textContent = G.rewards.join(' ');
      } else if (G.won && G.level >= loc.levels && G.level >= progress.best[loc.id]) {
        resultReward.hidden = false;
        resultReward.textContent = 'Все награды локации собраны. Путь дальше открыт на карте.';
      } else {
        resultReward.hidden = true;
        resultReward.textContent = '';
      }
    }
    if (nextLevelButton) {
      const hasNext = G.mode === 'campaign' && G.won && G.nextLevel && G.nextLocId;
      nextLevelButton.hidden = !hasNext;
      if (hasNext) {
        const nextLoc = LOCATION_BY_ID[G.nextLocId];
        nextLevelButton.textContent = G.nextLevel === 1 && nextLoc && nextLoc.id !== G.locId
          ? 'ДАЛЬШЕ · ' + nextLoc.name
          : 'ДАЛЬШЕ · УР. ' + G.nextLevel;
      }
    }
    if (retryButton) retryButton.textContent = G.mode === 'endless' ? 'ЕЩЁ РАЗ' : 'ЗАНОВО';
    pauseScreen.classList.add('hidden');
    resultScreen.classList.remove('hidden');
  }

  function restartGame() {
    restartBattle();
  }

  function onPointerMove(e) {
    if (!G) return;
    const p = pointerPos(e);
    if (SCREEN === 'map') {
      const node = mapNodeAt(p.x, p.y);
      MAP.hover = node ? node.id : null;
      canvas.style.cursor = node ? 'pointer' : 'default';
      return;
    }
    if (SCREEN !== 'battle') return;
    G.mouse.x = p.x;
    G.mouse.y = p.y;
    const cell = cellAt(p.x, p.y);
    G.hover.row = cell ? cell.row : -1;
    G.hover.col = cell ? cell.col : -1;

    let pointer = false;
    if (G.started && !G.paused && !G.over) {
      if (inRect(p, PAUSE_BTN) || inRect(p, MUTE_BTN) || inRect(p, SPEED_BTN) || inRect(p, SHOVEL)) pointer = true;
      if (!pointer) {
        for (let i = 0; i < PLANTS.length; i++) {
          if (inRect(p, cardRect(i))) {
            pointer = true;
            break;
          }
        }
      }
      if (!pointer && (G.selected || G.shovel) && cell) pointer = true;
      if (!pointer) {
        for (const d of G.drops) {
          if (Math.hypot(d.x - p.x, d.y - p.y) < 36) {
            pointer = true;
            break;
          }
        }
      }
    }
    canvas.style.cursor = pointer ? 'pointer' : 'default';
  }

  function onPointerLeave() {
    if (!G) return;
    if (SCREEN === 'map') {
      MAP.hover = null;
      canvas.style.cursor = 'default';
      return;
    }
    G.hover.row = -1;
    G.hover.col = -1;
    canvas.style.cursor = 'default';
  }

  function handleMapPointer(e) {
    const p = pointerPos(e);
    const node = mapNodeAt(p.x, p.y);
    if (node) {
      if (!locationUnlocked(node.id)) {
        const index = LOCATIONS.findIndex((l) => l.id === node.id);
        const prev = LOCATIONS[index - 1];
        showToast('«' + node.name + '» закрыта. Сначала пройди «' + prev.name + '».', 3.1);
        AudioFX.play('error');
        return;
      }
      const dist = Math.hypot(MAP.hero.x - node.x, MAP.hero.y - (node.y + 46));
      if (dist < 112) {
        openLevelSelect(node.id);
      } else {
        MAP.target = { x: node.x, y: node.y + 46 };
        MAP.targetNode = node.id;
        MAP.facing = node.x < MAP.hero.x ? -1 : 1;
        AudioFX.play('click');
      }
      return;
    }
    MAP.target = {
      x: clamp(p.x, 70, 1210),
      y: clamp(p.y, 286, 646),
    };
    MAP.targetNode = null;
    MAP.facing = MAP.target.x < MAP.hero.x ? -1 : 1;
    AudioFX.play('click');
  }

  function onPointerDown(e) {
    if (!G) return;
    e.preventDefault();
    AudioFX.init();
    if (SCREEN === 'map') {
      handleMapPointer(e);
      return;
    }
    if (SCREEN !== 'battle' || !G.started || G.paused || G.over) return;
    const p = pointerPos(e);
    onPointerMove(e);

    // звезда важнее посадки
    if (tryCollectStar(p.x, p.y)) {
      AudioFX.play('click');
      return;
    }

    if (inRect(p, PAUSE_BTN)) {
      togglePause(true);
      return;
    }
    if (inRect(p, MUTE_BTN)) {
      toggleMute();
      return;
    }
    if (inRect(p, SPEED_BTN)) {
      G.speedMultiplier = G.speedMultiplier === 2 ? 1 : 2;
      AudioFX.play('click');
      return;
    }

    const activeDeck = activeDeckIds();
    for (let i = 0; i < activeDeck.length; i++) {
      if (inRect(p, cardRect(i))) {
        selectDeckSlot(i);
        return;
      }
    }

    if (inRect(p, SHOVEL)) {
      G.shovel = !G.shovel;
      G.selected = null;
      AudioFX.play('click');
      return;
    }

    const cell = cellAt(p.x, p.y);
    if (cell) {
      if (G.shovel) {
        const plant = plantAt(cell.row, cell.col);
        if (plant) {
          killPlant(plant);
          spawnDust(plant.x, plant.y, 6, '#b7a06c');
        } else {
          AudioFX.play('error');
        }
        return;
      }
      if (G.selected) {
        placePlant(G.selected, cell.row, cell.col);
        return;
      }
    }

    if (p.y < 148) {
      G.selected = null;
      G.shovel = false;
    }
  }

  function onKeyDown(e) {
    if (e.code === 'KeyM') {
      e.preventDefault();
      if (!e.repeat) toggleMute();
      return;
    }
    if (SCREEN === 'start') {
      if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) {
        e.preventDefault();
        startCampaign();
      }
      return;
    }
    if (SCREEN === 'levels') {
      if (e.code === 'Escape') {
        e.preventDefault();
        enterMap(selectedLocId);
      } else if (e.code === 'Enter' && !e.repeat) {
        e.preventDefault();
        playSelectedLevel();
      }
      return;
    }
    if (SCREEN === 'map') {
      if (e.code === 'KeyW' || e.code === 'KeyA' || e.code === 'KeyS' || e.code === 'KeyD' ||
          e.code === 'ArrowUp' || e.code === 'ArrowDown' || e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
        MAP_KEYS[e.code] = true;
        e.preventDefault();
        return;
      }
      if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        if (e.repeat) return;
        const near = MAP.near;
        if (!near) return;
        if (locationUnlocked(near.id)) openLevelSelect(near.id);
        else {
          const index = LOCATIONS.findIndex((l) => l.id === near.id);
          const prev = LOCATIONS[index - 1];
          showToast('«' + near.name + '» закрыта. Сначала пройди «' + prev.name + '».', 3.1);
          AudioFX.play('error');
        }
      }
      return;
    }
    if (!G) return;
    if (e.code === 'Space' || e.code === 'Escape') {
      e.preventDefault();
      if (e.repeat) return;
      if (G.over) {
        if (G.resultShown && e.code === 'Space') restartGame();
        return;
      }
      togglePause();
      return;
    }
    if (e.code === 'KeyS') {
      if (G.started && !G.paused && !G.over && !e.repeat) {
        G.shovel = !G.shovel;
        G.selected = null;
        AudioFX.play('click');
      }
      return;
    }
    if (e.code.indexOf('Digit') === 0) {
      const n = parseInt(e.code.slice(5), 10);
      if (G.started && !G.paused && !G.over) {
        if (n >= 1 && n <= 9) selectDeckSlot(n - 1);
        else if (e.code === 'Digit0') selectDeckSlot(9);
      }
    }
  }

  function onKeyUp(e) {
    if (MAP_KEYS[e.code]) MAP_KEYS[e.code] = false;
  }

  function clearMapKeys() {
    for (const key of Object.keys(MAP_KEYS)) MAP_KEYS[key] = false;
  }

  // ---------- запуск ----------

  startButton.addEventListener('click', startCampaign);
  if (rosterStartButton) rosterStartButton.addEventListener('click', confirmRoster);
  resumeButton.addEventListener('click', () => togglePause(false));
  restartButton.addEventListener('click', restartGame);
  retryButton.addEventListener('click', restartGame);
  if (pauseMapButton) pauseMapButton.addEventListener('click', () => enterMap(G.locId));
  if (mapButton) mapButton.addEventListener('click', () => enterMap(G.locId));
  if (nextLevelButton) {
    nextLevelButton.addEventListener('click', () => {
      if (G.nextLevel && G.nextLocId) startBattle(G.nextLocId, G.nextLevel, 'campaign');
    });
  }
  if (endlessButton) endlessButton.addEventListener('click', startEndless);
  if (levelBackButton) levelBackButton.addEventListener('click', () => enterMap(selectedLocId));
  if (playLevelButton) playLevelButton.addEventListener('click', playSelectedLevel);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerleave', onPointerLeave);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', clearMapKeys);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && G && G.started && !G.paused && !G.over) togglePause(true);
  });

  SCREEN = 'start';
  G = emptyGame();
  mapHud.hidden = true;
  updateMapHud();

  let lastT = performance.now();
  function frame(ts) {
    const dt = clamp((ts - lastT) / 1000, 0, 0.05);
    lastT = ts;
    MAP.t += dt;
    if (SCREEN === 'map' && MAP.enabled) updateMap(dt);
    if (G) {
      if (SCREEN === 'battle' && G.started && !G.paused) {
        if (G.over) {
          if (!G.resultShown) {
            G.resultT -= dt;
            if (G.resultT <= 0) showResult();
          }
          G.flash = Math.max(0, G.flash - dt * 2.4);
          G.shake = Math.max(0, G.shake - dt * 26);
          updateParticles(dt);
          updateEffects(dt);
        } else {
          update(dt * (G.speedMultiplier || 1));
        }
      }
      render();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Отладочный доступ для проверки в браузере.
  window.__PVZ__ = {
    get state() {
      return G;
    },
    get progress() {
      return progress;
    },
    get mapState() {
      return MAP;
    },
    get screen() {
      return SCREEN;
    },
    start: startCampaign,
    enterMap: enterMap,
    openLevel: openLevelSelect,
    startLevel: (locId, level, mode) => startBattle(locId, level, mode || 'campaign'),
    startEndless: startEndless,
    restart: restartGame,
    place: placePlant,
    spawn: spawnZombie,
    wave: startWave,
    collect: tryCollectStar,
    pause: togglePause,
    end: endGame,
    finish: showResult,
    tick: (dt, draw) => {
      if (SCREEN === 'map' && MAP.enabled) updateMap(clamp(dt || 1 / 60, 0, 0.05));
      if (G && SCREEN === 'battle' && G.started && !G.over && !G.paused) update(clamp(dt || 1 / 60, 0, 0.05));
      if (draw !== false) render();
      return G;
    },
  };
})();
