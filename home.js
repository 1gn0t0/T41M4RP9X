/* Interfaz de inicio DENTRO del canvas de 1280x720.
   Todo (menu, rejilla, carga) se dibuja en el mismo canvas de la escena:
   hardware de juego, no HTML superpuesto.  Las coordenadas de clic se
   convierten del viewport al espacio logico 1280x720. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const ATLAS_BASE = 'https://raw.githubusercontent.com/1gn0t0/4553T5/gh-pages/';
  const W = 1280, H = 720;
  // recorte fijo 150x100 (ratio 1.5); escala 0.9 uniforme = 135x90
  const CELL_W = 150, CELL_H = 100, PER_PAGE = 30;   // 5 filas x 6 columnas
  const THUMB_W = 135, THUMB_H = 90, GAP = 10, ROW = 100, COLS = 6;

  const cv = $('homeCanvas');
  const ctx = cv.getContext('2d');

  let screen = 'boot';           // boot | menu | type | grid | history | load | warn | story | storyConfirm
  let pct = 0;                   // valor real informado por el motor
  let shown = 0;                 // valor animado que se dibuja
  let phase = '';                // texto de fase ("Cargando bundle…")
  let cap = 100;                 // techo de la fase actual
  let loadingName = '';          // nombre de la escena en carga
  let issues = [];               // incidencias de la ultima precarga
  let warnScroll = 0;            // desplazamiento de la lista de incidencias
  let raf = 0;
  let uiRaf = 0;                 // RAF exclusivo de la interpolacion Fluid UI
  let uiLastT = 0;
  let current = 'rpgx';
  let hit = [];                  // areas clicables del frame actual
  // Estados de interacion por control.  clave = geometria del area.
  const interaction = new Map(); // key -> { hover:0..1, press:0..1, appear:0..1 }
  const navPulse = { t0: 0, dir: 0 };   // feedback al cambiar de pagina
  const REDUCED = !!(window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const state = {
    rpgx: { entries: [], images: new Map(), page: 0, loaded: false },
    taba: { entries: [], images: new Map(), page: 0, loaded: false },
  };

  // ── Continuacion al terminar una escena ────────────────────────────
  const next = { code: '', label: '', kind: '', last: false };

  // ── Historial: escenas vistas en esta sesion ───────────────────────
  const history = { entries: [], images: new Map(), page: 0 };

  // ── Story: capitulos/eventos del grupo basic (no R18) ──────────────
  // c001_s01a, es024_s01a, er024_s01a, em024_s01a ...
  const story = {
    chapters: [],        // [{ id, label, parts: [{ code, num, suffix, exists }] }]
    page: 0,
    perPage: 3,
    lastCode: '',        // ultima escena reproducida (para la confirmacion)
    fromStory: false,    // si la escena actual se abrio desde Story
    confirm: '',         // code confirmado
  };

  // ── sistema visual ──────────────────────────────────────────────────
  const UI = {
    bg0: '#070b11', bg1: '#0d1420', card: '#121b29', card2: '#172335',
    line: '#25354c', line2: '#344a68', text: '#eaf1fb', muted: '#91a4bd',
    accent: '#70d6b0', accent2: '#2f9e7d', blue: '#7db8f0', amber: '#f0cf7a',
    danger: '#f08a8a', radius: 12,
  };
  const FONT = '"Segoe UI", "Noto Sans JP", system-ui, sans-serif';

  // Estado de transicion entre pantallas (fade + leve desplazamiento).
  const anim = { t0: 0, dur: REDUCED ? 1 : 280, active: false, from: '', to: '' };
  function setScreen(next) {
    if (next === screen) return;
    anim.from = screen; anim.to = next; anim.t0 = performance.now(); anim.active = true;
    screen = next;
    lastHover = null;
    interaction.forEach((s) => { s.wantHover = false; s.wantPress = false; });
    requestUI();            // animar aparicion de los nuevos controles
  }
  function animAlpha() {
    if (!anim.active) return { a: 1, dy: 0 };
    const k = Math.min(1, (performance.now() - anim.t0) / anim.dur);
    if (k >= 1) { anim.active = false; return { a: 1, dy: 0 }; }
    const e = easeOut(k);
    return { a: e, dy: (1 - e) * 12 };
  }
  function requestAnim() {
    if (!raf) raf = requestAnimationFrame(tick);
    requestUI();            // la transicion necesita frames de easing
  }

  // Modo de lienzo (delegado al reproductor, que es dueno de fitStage).
  function isFixedCanvas() {
    return !!(window.__viewerAPI && window.__viewerAPI.canvasFixed);
  }
  function toggleCanvasMode() {
    if (window.__viewerAPI && window.__viewerAPI.toggleCanvasMode) {
      window.__viewerAPI.toggleCanvasMode();
    }
  }

  function bg(color) {
    ctx.fillStyle = color || UI.bg0; ctx.fillRect(0, 0, W, H);
    // halo sutil para dar profundidad sin distraer
    const g = ctx.createRadialGradient(W / 2, 200, 40, W / 2, 200, 760);
    g.addColorStop(0, 'rgba(70,130,180,.14)');
    g.addColorStop(1, 'rgba(7,11,17,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  function text(str, x, y, size, color, align, weight) {
    ctx.font = `${weight || 400} ${size}px ${FONT}`;
    ctx.fillStyle = color || UI.text;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  // ── Fluid UI: primitivas de interaccion unificadas ──────────────────
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  function ikey(x, y, w, h) { return `${x},${y},${w},${h}`; }
  function istate(x, y, w, h) {
    const k = ikey(x, y, w, h);
    let s = interaction.get(k);
    if (!s) {
      // Controles creados fuera de una transicion (dialogos, rejillas)
      // deben aparecer ya completos; solo `setScreen` anima la entrada.
      s = { hover: 0, press: 0, appear: anim.active ? 0 : 1 };
      interaction.set(k, s);
    }
    return s;
  }
  function uiTick(t) {
    uiRaf = 0;
    if (!uiLastT) uiLastT = t;
    const dt = Math.min(64, t - uiLastT); uiLastT = t;
    // Entrada suave (~140ms); salida INMEDIATA.  Si el deseleccionado
    // tambien se interpolase, al barrer el mouse varias miniaturas
    // quedarian "encendidas" a la vez durante 250ms.
    const kIn = REDUCED ? 1 : 1 - Math.pow(0.002, dt / 1000);
    let active = false;
    interaction.forEach((s) => {
      const targetH = s.wantHover ? 1 : 0;
      const targetP = s.wantPress ? 1 : 0;
      // bajar = corte directo en el primer frame
      const kh = targetH < s.hover ? 1 : kIn;
      const kp = targetP < s.press ? 1 : kIn;
      if (Math.abs(s.hover - targetH) > 0.01) { s.hover += (targetH - s.hover) * kh; active = true; }
      else s.hover = targetH;
      if (Math.abs(s.press - targetP) > 0.01) { s.press += (targetP - s.press) * kp; active = true; }
      else s.press = targetP;
      if (s.appear < 1) {
        s.appear = Math.min(1, s.appear + dt / (REDUCED ? 1 : 320)); active = true;
      }
    });
    const pulsing = navPulse.t0 && (performance.now() - navPulse.t0) < 320;
    if (active || pulsing) { draw(); uiRaf = requestAnimationFrame(uiTick); }
    else uiLastT = 0;
  }
  function requestUI() { if (!uiRaf) { uiLastT = 0; uiRaf = requestAnimationFrame(uiTick); } }
  // Fuerza un frame aunque uiRaf conserve el ID del frame anterior ya
  // ejecutado (caso tipico: clic que cambia de pagina dentro de uiTick).
  function kickUI() { if (uiRaf) { cancelAnimationFrame(uiRaf); uiRaf = 0; } requestUI(); }

  // Iconos vectoriales para navegacion y acciones.  Todos comparten
  // trazo de 2px y se escalan desde el centro del boton.
  function icon(kind, cx, cy, color, size) {
    const s = size || 18;
    ctx.save();
    ctx.strokeStyle = color; ctx.fillStyle = color;
    ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    if (kind === 'back' || kind === 'prev') {
      ctx.moveTo(cx + s * 0.25, cy - s * 0.5);
      ctx.lineTo(cx - s * 0.25, cy); ctx.lineTo(cx + s * 0.25, cy + s * 0.5);
      ctx.stroke();
    } else if (kind === 'next') {
      ctx.moveTo(cx - s * 0.25, cy - s * 0.5);
      ctx.lineTo(cx + s * 0.25, cy); ctx.lineTo(cx - s * 0.25, cy + s * 0.5);
      ctx.stroke();
    } else if (kind === 'play') {
      ctx.moveTo(cx - s * 0.18, cy - s * 0.42);
      ctx.lineTo(cx + s * 0.38, cy); ctx.lineTo(cx - s * 0.18, cy + s * 0.42);
      ctx.closePath(); ctx.fill();
    } else if (kind === 'close') {
      ctx.moveTo(cx - s * 0.3, cy - s * 0.3); ctx.lineTo(cx + s * 0.3, cy + s * 0.3);
      ctx.moveTo(cx + s * 0.3, cy - s * 0.3); ctx.lineTo(cx - s * 0.3, cy + s * 0.3);
      ctx.stroke();
    } else if (kind === 'check') {
      ctx.moveTo(cx - s * 0.35, cy); ctx.lineTo(cx - s * 0.05, cy + s * 0.3);
      ctx.lineTo(cx + s * 0.38, cy - s * 0.32); ctx.stroke();
    }
    ctx.restore();
  }

  // Boton unico: hover real, pressed, stagger de entrada, icono opcional.
  function button(x, y, w, h, label, fn, opts) {
    opts = opts || {};
    const s = istate(x, y, w, h);
    const hv = easeOut(s.hover), pr = easeOut(s.press);
    const ap = easeOut(s.appear);
    const primary = !!opts.primary, ghost = !!opts.ghost;
    const iconOnly = !!opts.iconOnly || (!label && !!opts.icon);
    const lift = (hv * 2 - pr * 1);
    ctx.save();
    ctx.globalAlpha = ap;
    ctx.translate(0, -lift + (1 - ap) * 8);
    ctx.shadowColor = `rgba(0,0,0,${0.35 + hv * 0.2})`;
    ctx.shadowBlur = 8 + hv * 12; ctx.shadowOffsetY = 3 + hv * 3;
    const fill = primary ? (hv > .5 ? '#2f9e7d' : UI.accent2)
              : ghost ? `rgba(255,255,255,${0.03 + hv * 0.06})`
              : (hv > .5 ? UI.card2 : UI.card);
    ctx.fillStyle = fill;
    ctx.strokeStyle = primary ? UI.accent : (hv > .5 ? UI.accent : UI.line2);
    ctx.lineWidth = 1 + hv * 0.6;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, UI.radius); ctx.fill(); ctx.stroke();
    ctx.restore();
    if (!iconOnly && !primary && !ghost) {
      ctx.fillStyle = hv > .5 ? UI.accent : UI.line2;
      ctx.beginPath(); ctx.roundRect(x + 6, y + h / 2 - 11, 3, 22, 2); ctx.fill();
    }
    if (iconOnly) {
      icon(opts.icon, x + w / 2, y + h / 2, hv > .5 ? UI.accent : UI.text, opts.iconSize || 20);
    } else {
      const ix = opts.icon ? x + 28 : null;
      if (ix != null) icon(opts.icon, ix, y + h / 2,
                           primary ? '#04120d' : (hv > .5 ? UI.accent : UI.muted), 16);
      text(label, x + w / 2 + (ix != null ? 8 : 0), y + h / 2,
           opts.size || 22, primary ? '#04120d' : UI.text, 'center', primary ? 700 : 500);
    }
    const area = { x, y, w, h, fn, key: ikey(x, y, w, h) };
    hit.push(area);
    return area;
  }

  // Navegacion unificada: chevrones iconicos + pagina central.
  function backButton(fn) {
    const b = button(40, 28, 52, 46, '', fn, { icon: 'back', ghost: true, iconSize: 19 });
    b.title = 'Volver';
    return b;
  }
  function navButtons(page, pages, setPage) {
    const cy = H - 70;
    const go = (dir) => {
      navPulse.t0 = performance.now(); navPulse.dir = dir;
      setPage((page + dir + pages) % pages);
      kickUI();                    // animar el pulso del contador
    };
    button(W / 2 - 152, cy, 52, 48, '', () => go(-1),
      { icon: 'prev', ghost: true, iconSize: 18 });
    // chip del contador: se desplaza 6px en la direccion elegida y vuelve
    const age = navPulse.t0 ? performance.now() - navPulse.t0 : 9999;
    const p = REDUCED ? 1 : Math.min(1, age / 320);
    const shift = p < 1 ? Math.sin(p * Math.PI) * navPulse.dir * 8 : 0;
    ctx.fillStyle = UI.card;
    ctx.strokeStyle = p < 1 ? UI.accent : UI.line;
    ctx.lineWidth = p < 1 ? 1.5 : 1;
    ctx.beginPath(); ctx.roundRect(W / 2 - 88 + shift, cy, 176, 48, UI.radius);
    ctx.fill(); ctx.stroke();
    text(`${page + 1} / ${pages}`, W / 2 + shift, cy + 24, 16,
         p < 1 ? UI.accent : UI.text, 'center', 600);
    button(W / 2 + 100, cy, 52, 48, '', () => go(1),
      { icon: 'next', ghost: true, iconSize: 18 });
  }

  // Tarjeta base para paneles y dialogos.
  function card(x, y, w, h, opts) {
    opts = opts || {};
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.65)'; ctx.shadowBlur = 32; ctx.shadowOffsetY = 14;
    ctx.fillStyle = opts.fill || UI.card;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, UI.radius + 4); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = opts.stroke || UI.line; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, UI.radius + 4); ctx.stroke();
    if (opts.accent !== false) {
      ctx.fillStyle = opts.accentColor || UI.accent;
      ctx.beginPath(); ctx.roundRect(x + 16, y, w - 32, 3, 2); ctx.fill();
    }
  }

  // Cabecera estandar de las pantallas interiores.  Deja espacio a la
  // izquierda para el boton "Volver" que se dibuja encima.
  function header(title, subtitle) {
    const x = 224;
    text(title, x, 54, 34, UI.text, 'left', 700);
    if (subtitle) text(subtitle, x + 2, 88, 15, UI.muted, 'left', 400);
    ctx.fillStyle = UI.line; ctx.fillRect(x, 108, W - x - 60, 1);
    ctx.fillStyle = UI.accent; ctx.fillRect(x, 108, 86, 2);
  }

  function bar(x, y, w, h, value, color) {
    ctx.fillStyle = '#0a1018';
    ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
    const v = Math.max(0, Math.min(1, value));
    if (v > 0) {
      const g = ctx.createLinearGradient(x, y, x + w, y);
      g.addColorStop(0, color || UI.accent2); g.addColorStop(1, color || UI.accent);
      ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.clip();
      ctx.fillStyle = g; ctx.fillRect(x, y, Math.max(h, w * v), h); ctx.restore();
    }
    ctx.strokeStyle = UI.line2; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.stroke();
  }

  function progress(v, label, ceiling) {
    pct = Math.max(0, Math.min(100, Math.round(v)));
    cap = Math.max(pct, Math.min(100, ceiling == null ? 100 : ceiling));
    if (label) phase = label;
    if (!raf) raf = requestAnimationFrame(tick);
  }

  // Inercia hacia el valor real. El avance autonomo queda LIMITADO al techo
  // de la fase: mientras se resuelven bundles la barra no puede rebasar el
  // 50%, asi se aprecia como sube con cada asset en lugar de irse al 97%.
  let creepStart = 0;
  function tick(t) {
    raf = 0;
    if (!creepStart) creepStart = t || performance.now();
    const elapsed = (t || performance.now()) - creepStart;
    let target = pct;
    if (screen === 'load' && pct < cap) {
      const creep = Math.min(cap, pct + 0.5 + elapsed / 2600);
      target = Math.max(pct, creep);
    }
    if (shown < target) shown = Math.min(target, shown + Math.max(0.35, (target - shown) * 0.12));
    else if (shown > pct && screen !== 'load') shown = Math.max(pct, shown - (shown - pct) * 0.25);
    draw();
    const keepGoing = (screen === 'load' && shown < 99.5) ||
                      Math.abs(shown - target) > 0.25;
    if (keepGoing) raf = requestAnimationFrame(tick);
  }

  // ── pantallas ───────────────────────────────────────────────────────
  function drawBoot() {
    bg();
    card(W / 2 - 320, H / 2 - 110, 640, 220);
    // logo marcado
    ctx.fillStyle = UI.accent;
    ctx.beginPath(); ctx.roundRect(W / 2 - 26, H / 2 - 74, 52, 6, 3); ctx.fill();
    text('RPGX', W / 2, H / 2 - 40, 44, UI.text, 'center', 700);
    text('VISOR DE ESCENAS ADV', W / 2, H / 2 - 2, 14, UI.muted, 'center', 500);
    bar(W / 2 - 240, H / 2 + 38, 480, 12, shown / 100);
    text(phase || 'Cargando biblioteca de escenas…', W / 2, H / 2 + 76,
         14, UI.muted, 'center');
    text(`${Math.round(shown)}%`, W / 2 - 240, H / 2 + 68, 13, UI.accent, 'left', 700);
  }

  function drawMenu() {
    bg();
    const a = animAlpha();
    ctx.save();
    ctx.globalAlpha = a.a; ctx.translate(0, a.dy);

    // cabecera de marca
    ctx.fillStyle = UI.accent;
    ctx.beginPath(); ctx.roundRect(W / 2 - 34, 96, 68, 6, 3); ctx.fill();
    text('RPGX', W / 2, 158, 62, UI.text, 'center', 700);
    text('VISOR DE ESCENAS', W / 2, 208, 17, UI.muted, 'center', 500);

    const items = [
      { label: 'RPGX', sub: 'Biblioteca principal de escenas', color: UI.accent,
        fn: () => openKind('rpgx') },
      { label: 'TABA', sub: 'Escenas del banco de pruebas', color: UI.blue,
        fn: () => openKind('taba') },
      { label: 'Story', sub: 'Capítulos e eventos', color: UI.amber,
        fn: () => openStory() },
    ];
    items.forEach((it, i) => {
      const y = 262 + i * 108;
      const hovered = easeOut(istate(W / 2 - 260, y, 520, 88).hover);
      card(W / 2 - 260, y, 520, 88, { fill: hovered ? UI.card2 : UI.card });
      ctx.fillStyle = it.color;
      ctx.beginPath(); ctx.roundRect(W / 2 - 244, y + 18, 5, 52, 3); ctx.fill();
      text(it.label, W / 2 - 220, y + 35, 26, UI.text, 'left', 700);
      text(it.sub, W / 2 - 220, y + 63, 14, UI.muted, 'left');
      // flecha indicadora
      text('›', W / 2 + 224, y + 44, 34, hovered ? it.color : UI.line2, 'center', 700);
      hit.push({ x: W / 2 - 260, y, w: 520, h: 88, fn: it.fn });
    });

    // pie: selector de lienzo
    const fixed = isFixedCanvas();
    button(W / 2 - 150, H - 92, 300, 52,
      fixed ? 'Lienzo: 1280 × 720' : 'Lienzo: pantalla completa',
      () => toggleCanvasMode(), { size: 16, ghost: true });
    text('Espacio de juego · 1280 × 720', W / 2, H - 24, 12, UI.muted, 'center');
    ctx.restore();
  }

  // Construir capitulos basic a partir de scenes.json.  Cada capitulo
  // reserva 10 ranuras (s01..s05 x a/b), como en la pantalla del juego.
  async function buildStoryChapters() {
    if (story.chapters.length) return;
    // Comprobar si el bundle de tablas cambio en GitHub (solo HEAD por SHA;
    // el servidor re-genera story_order.json si hace falta).
    try {
      await fetch('/api/story-order/refresh', { cache: 'no-store' });
    } catch (e) { /* sin conexion: se usa el JSON local */ }
    // ORDEN REAL DEL JUEGO: tabla GameEtc.LibraryInfo extraida de
    // Table/table_assets_all.bundle (release_date + order).  Recorre los
    // escenarios en el orden cronologico de salida: c005 -> es001 -> c006...
    let order = [];
    try {
      const rows = await fetch('data/story_order.json').then((r) => r.json());
      order = rows
        .filter((r) => /_s\d{2}[ab]$/.test(r.scenario || ''))
        .sort((a, b) => a.order - b.order || a.date.localeCompare(b.date));
    } catch (e) {
      // Fallback: sin tabla, orden numerico por prefijo
      const data = await fetch('data/scenes.json').then((r) => r.json());
      order = Object.keys(data)
        .filter((k) => data[k].group === 'basic' && !data[k].r18)
        .map((k) => ({ scenario: k, order: 0, date: '', title: '' }))
        .sort((a, b) => a.scenario.localeCompare(b.scenario));
    }

    const groups = new Map();
    for (const r of order) {
      const code = r.scenario;
      const m = /^([a-z]+)(\d+)_s(\d+)([a-z]?)$/.exec(code);
      if (!m) continue;
      const id = m[1] + m[2];
      if (!groups.has(id)) groups.set(id, {
        id,
        label: id.toUpperCase(),
        title: r.title || '',
        order: r.order,
        date: r.date,
        parts: new Map(),
      });
      const g = groups.get(id);
      g.parts.set(m[3] + m[4], code);
      // Conservar el titulo/orden del primer escenario del grupo
      if (r.order < g.order) { g.order = r.order; g.title = r.title || ''; }
    }

    story.chapters = [...groups.values()]
      .sort((a, b) => a.order - b.order)
      .map((g) => ({
        id: g.id,
        label: g.label,
        title: g.title,
        parts: Array.from({ length: 10 }, (_, i) => {
          const n = Math.floor(i / 2) + 1;
          const sfx = i % 2 ? 'b' : 'a';
          const key = String(n).padStart(2, '0') + sfx;
          return { key: String(i + 1).padStart(2, '0'),
                   code: g.parts.get(key) || null, num: n, suffix: sfx };
        }),
      }));
  }

  async function openStory() {
    screen = 'boot'; pct = 0; shown = 0; phase = 'Cargando capítulos…'; draw();
    try { await buildStoryChapters(); }
    catch (e) { phase = 'Error: ' + (e.message || e); draw(); return; }
    cv.style.display = 'block';
    story.page = 0; story.fromStory = true;
    screen = 'story'; draw();
  }

  function drawGrid() {
    bg();
    const st = state[current];
    const pages = Math.max(1, Math.ceil(st.entries.length / PER_PAGE));
    if (st.page >= pages) st.page = pages - 1;
    const slice = st.entries.slice(st.page * PER_PAGE, (st.page + 1) * PER_PAGE);

    header(current.toUpperCase(), `${st.entries.length} escenas disponibles`);
    backButton(() => setScreen('menu'));

    const gridW = COLS * THUMB_W + (COLS - 1) * GAP;
    const x0 = (W - gridW) / 2, y0 = 126;
    for (let i = 0; i < slice.length; i++) {
      const e = slice[i];
      const x = x0 + (i % COLS) * (THUMB_W + GAP);
      const y = y0 + Math.floor(i / COLS) * ROW;
      const img = st.images.get(e.atlas);
      const hovered = easeOut(istate(x, y, THUMB_W, THUMB_H).hover);
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = hovered ? 16 : 6;
      ctx.shadowOffsetY = hovered ? 6 : 2;
      ctx.fillStyle = '#0a1018';
      ctx.beginPath(); ctx.roundRect(x, y, THUMB_W, THUMB_H, 7); ctx.fill();
      ctx.restore();
      if (img) {
        ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, THUMB_W, THUMB_H, 7); ctx.clip();
        ctx.drawImage(img, e.x, e.y, CELL_W, CELL_H, x, y, THUMB_W, THUMB_H);
        ctx.restore();
      }
      ctx.strokeStyle = hovered ? UI.accent : UI.line;
      ctx.lineWidth = hovered ? 2 : 1;
      ctx.beginPath(); ctx.roundRect(x, y, THUMB_W, THUMB_H, 7); ctx.stroke();
      const g = ctx.createLinearGradient(0, y + THUMB_H - 30, 0, y + THUMB_H);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.92)');
      ctx.fillStyle = g; ctx.fillRect(x + 1, y + THUMB_H - 30, THUMB_W - 2, 29);
      text(e.name, x + 8, y + THUMB_H - 13, 11, hovered ? UI.accent : UI.text, 'left', 600);
      hit.push({ x, y, w: THUMB_W, h: THUMB_H, fn: () => startScene(e.name) });
    }

    navButtons(st.page, pages, (p) => { st.page = p; draw(); });
  }

  // Rejilla Story: una fila de cabecera por capitulo + 10 botones.
  function drawStory() {
    bg();
    header('STORY', 'Biblioteca de capítulos y eventos');
    const total = story.chapters.length;
    const pages = Math.max(1, Math.ceil(total / story.perPage));
    if (story.page >= pages) story.page = pages - 1;
    const slice = story.chapters.slice(story.page * story.perPage,
                                       (story.page + 1) * story.perPage);

    const x0 = 60, bw = 246, bh = 62, gapY = 148;
    slice.forEach((ch, ci) => {
      const y0 = 132 + ci * gapY;
      // cabecera del capitulo: codigo arriba, titulo del juego abajo
      ctx.fillStyle = UI.card;
      ctx.strokeStyle = UI.amber; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(x0, y0, bw, bh, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = UI.amber;
      ctx.beginPath(); ctx.roundRect(x0 + 10, y0 + 12, 4, bh - 24, 2); ctx.fill();
      text('CAPÍTULO ' + ch.label, x0 + 24, y0 + 21, 16, UI.amber, 'left', 700);
      if (ch.title) {
        ctx.font = `14px ${FONT}`;
        let t = ch.title;
        while (ctx.measureText(t).width > bw - 40 && t.length > 2) t = t.slice(0, -2) + '…';
        text(t, x0 + 24, y0 + 43, 14, UI.muted, 'left');
      }

      // 10 botones en 2 filas x 5
      const bx = x0 + bw + 32, cw = 108, chh = 62, gx = 8, gy = 8;
      ch.parts.forEach((p, i) => {
        const px = bx + (i % 5) * (cw + gx);
        const py = y0 + Math.floor(i / 5) * (chh + gy);
        const enabled = !!p.code;
        const hovered = easeOut(istate(px, py, cw, chh).hover);
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = hovered && enabled ? 14 : 4;
        ctx.shadowOffsetY = 2;
        ctx.fillStyle = !enabled ? '#111823'
                       : hovered ? '#2a86d4' : '#1c5f9c';
        ctx.beginPath(); ctx.roundRect(px, py, cw, chh, 8); ctx.fill();
        ctx.restore();
        ctx.strokeStyle = !enabled ? UI.line : (hovered ? '#9fd0ff' : '#3979b8');
        ctx.lineWidth = hovered && enabled ? 2 : 1;
        ctx.beginPath(); ctx.roundRect(px, py, cw, chh, 8); ctx.stroke();
        if (enabled) {
          ctx.strokeStyle = '#dbeaff'; ctx.lineWidth = 1;
          ctx.strokeRect(px + 38, py + 9, 32, 20);
          ctx.beginPath();
          ctx.moveTo(px + 38, py + 15); ctx.lineTo(px + 70, py + 15);
          ctx.moveTo(px + 38, py + 23); ctx.lineTo(px + 70, py + 23);
          ctx.stroke();
        }
        text(p.key, px + cw / 2, py + chh - 13, 16,
             enabled ? '#ffffff' : '#4d5b70', 'center', 600);
        if (enabled) hit.push({ x: px, y: py, w: cw, h: chh,
          fn: () => openStoryScene(p.code) });
      });
    });

    button(40, H - 70, 52, 48, '',
      () => { story.fromStory = false; setScreen('menu'); },
      { icon: 'back', ghost: true, iconSize: 18 });
    navButtons(story.page, pages, (p) => { story.page = p; draw(); });
  }

  // Dialogo de confirmacion al terminar una escena de Story.
  function drawStoryConfirm() {
    ctx.fillStyle = 'rgba(3,6,11,.82)'; ctx.fillRect(0, 0, W, H);
    const code = story.confirm;
    const finished = story.confirmMode === 'end';
    const bx = W / 2 - 320, by = 176, bw = 640, bh = 356;
    card(bx, by, bw, bh, { accentColor: UI.amber });

    // chip de categoria
    ctx.fillStyle = 'rgba(240,207,122,.14)'; ctx.strokeStyle = UI.amber;
    ctx.beginPath(); ctx.roundRect(bx + 26, by + 26, 168, 30, 15); ctx.fill(); ctx.stroke();
    text('EVENTO DE HISTORIA', bx + 110, by + 41, 12, UI.amber, 'center', 700);

    text(finished ? 'Escena reproducida' : 'Reproducir escena',
         W / 2, by + 96, 30, UI.text, 'center', 700);
    text(code.toUpperCase(), W / 2, by + 140, 20, UI.muted, 'center', 600);
    ctx.fillStyle = UI.line; ctx.fillRect(bx + 40, by + 172, bw - 80, 1);
    text(finished ? 'La escena ha terminado. Puedes volver a la biblioteca.'
                  : 'Se cargarán los recursos de esta escena.',
         W / 2, by + 204, 15, UI.muted, 'center');

    if (finished) {
      button(W / 2 - 110, by + 250, 220, 58, 'Volver al menú',
        () => { story.fromStory = false; setScreen('story'); }, { size: 18, primary: true });
    } else {
      button(W / 2 - 250, by + 250, 220, 58, 'Cancelar',
        () => setScreen('story'), { size: 18, ghost: true, icon: 'close' });
      button(W / 2 + 30, by + 250, 220, 58, 'Reproducir',
        () => { screen = 'load'; startScene(code); }, { size: 18, primary: true, icon: 'play' });
    }
  }

  function openStoryScene(code) {
    story.fromStory = true;
    story.lastCode = code;
    story.confirm = code;
    story.confirmMode = 'ask';
    screen = 'storyConfirm'; draw();
  }

  // Menu de continuacion al terminar una escena.
  function drawNextScene() {
    ctx.fillStyle = 'rgba(3,6,11,.82)'; ctx.fillRect(0, 0, W, H);
    const bx = W / 2 - 320, by = 172, bw = 640, bh = 364;
    card(bx, by, bw, bh);

    // check de exito
    ctx.fillStyle = 'rgba(112,214,176,.14)';
    ctx.beginPath(); ctx.arc(W / 2, by + 62, 30, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = UI.accent; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 12, by + 62); ctx.lineTo(W / 2 - 3, by + 72);
    ctx.lineTo(W / 2 + 14, by + 51); ctx.stroke();

    text('ESCENA COMPLETADA', W / 2, by + 122, 27, UI.text, 'center', 700);
    text(next.label || '——', W / 2, by + 166, 17, UI.muted, 'center', 600);
    ctx.fillStyle = UI.line; ctx.fillRect(bx + 40, by + 198, bw - 80, 1);

    // Volver siempre al menu desde el que se abrio la escena.
    const volver = () => {
      if (next.kind === 'story') { story.fromStory = false; setScreen('story'); }
      else setScreen('grid');
      cv.style.display = 'block'; draw();
    };
    if (next.code) {
      button(W / 2 - 250, by + 242, 220, 58, 'Volver al menú', volver,
        { size: 17, ghost: true });
      button(W / 2 + 30, by + 242, 220, 58, 'Siguiente',
        () => playNext(), { size: 17, primary: true, icon: 'next' });
    } else {
      button(W / 2 - 110, by + 242, 220, 58, 'Volver al menú', volver,
        { size: 17, primary: true });
    }
  }

  function drawLoad() {
    bg();
    card(W / 2 - 320, H / 2 - 108, 640, 216);
    text(loadingName || 'Cargando escena', W / 2, H / 2 - 54, 26, UI.text, 'center', 700);
    text(phase || 'Cargando assets…', W / 2, H / 2 - 14, 14, UI.muted, 'center');
    bar(W / 2 - 250, H / 2 + 30, 500, 12, shown / 100);
    // Porcentaje en su propia linea: nunca tapa la barra al crecer.
    text(`${Math.round(shown)}%`, W / 2 - 250, H / 2 + 62, 14, UI.accent, 'left', 700);
    const dots = '.'.repeat(1 + (Math.floor(performance.now() / 400) % 3));
    text(dots, W / 2 + 250, H / 2 + 62, 16, UI.accent, 'right', 700);
  }

  function drawWarn() {
    bg();
    header('Recursos no disponibles', `Escena ${loadingName} · ${issues.length} incidencias`);
    const bx = W / 2 - 420, by = 128, bw = 840, bh = 348;
    card(bx, by, bw, bh, { accentColor: UI.danger });

    // Lista con desplazamiento simple (rueda) para no desbordar el canvas.
    ctx.fillStyle = '#0a1018';
    ctx.beginPath(); ctx.roundRect(bx + 20, by + 24, bw - 40, 258, 8); ctx.fill();
    ctx.strokeStyle = UI.line; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(bx + 20, by + 24, bw - 40, 258, 8); ctx.stroke();
    ctx.save();
    ctx.beginPath(); ctx.rect(bx + 21, by + 25, bw - 42, 256); ctx.clip();
    issues.slice(warnScroll, warnScroll + 9).forEach((s, i) => {
      ctx.fillStyle = UI.danger;
      ctx.beginPath(); ctx.arc(bx + 40, by + 48 + i * 27, 3, 0, Math.PI * 2); ctx.fill();
      text(s, bx + 54, by + 48 + i * 27, 14, UI.text);
    });
    ctx.restore();
    if (issues.length > 9) {
      text(`Mostrando ${warnScroll + 1}–${Math.min(issues.length, warnScroll + 9)} de ${issues.length}`,
           W / 2, by + 304, 12, UI.muted, 'center');
    }

    text('La reproducción puede mostrar huecos o animaciones ausentes.',
         W / 2, 500, 14, UI.muted, 'center');
    button(W / 2 - 400, 590, 380, 66, 'Ver escena igualmente',
      () => {
        // Ocultar la carga PRIMERO; luego arrancar para que el BGM no
        // suene mientras la pantalla de carga sigue visible.
        finishLoad();
        if (window.__viewerAPI.play) window.__viewerAPI.play();
      }, { size: 20 });
    button(W / 2 + 20, 590, 380, 66, 'Volver al menú anterior',
      () => {
        loading = false;
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        if (window.__viewerAPI.stop) window.__viewerAPI.stop();
        if (window.__homeAPI.showPrevious) window.__homeAPI.showPrevious();
        else { cv.style.display = 'block'; screen = 'menu'; draw(); }
      }, { ghost: true, size: 18 });
  }

  function draw() {
    hit = [];
    if (screen === 'boot') drawBoot();
    else if (screen === 'menu') drawMenu();
    else if (screen === 'grid') drawGrid();
    else if (screen === 'history') drawHistory();
    else if (screen === 'story') drawStory();
    else if (screen === 'storyConfirm') drawStoryConfirm();
    else if (screen === 'nextScene') drawNextScene();
    else if (screen === 'load') drawLoad();
    else if (screen === 'warn') drawWarn();
  }

  // ── carga de atlas desde el repo ────────────────────────────────────
  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = () => resolve(im);
      im.onerror = reject;
      im.src = src;
    });
  }

  async function loadKind(kind) {
    const st = state[kind];
    if (st.loaded) return st;
    progress(5, 'Cargando biblioteca…');
    const data = await fetch(`${ATLAS_BASE}atlas_${kind}/atlas_${kind}.json`)
      .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
    st.entries = Object.keys(data).sort().map((name) => ({
      name, atlas: data[name].atlas, x: data[name].x, y: data[name].y,
    }));
    const files = [...new Set(st.entries.map((e) => e.atlas))].sort();
    let i = 0;
    for (const file of files) {
      st.images.set(file, await loadImage(`${ATLAS_BASE}atlas_${kind}/${file}`));
      progress(25 + 65 * (++i / files.length), 'Cargando imágenes…');
    }
    st.loaded = true;
    progress(100);
    return st;
  }

  // ── hit-testing en coordenadas del canvas ───────────────────────────────────
  function point(e) {
    const r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) * W / r.width,
             y: (e.clientY - r.top) * H / r.height };
  }
  let lastHover = null;
  cv.addEventListener('mousemove', (e) => {
    const p = point(e);
    const over = [...hit].reverse().find((a) => p.x >= a.x && p.x <= a.x + a.w &&
                                               p.y >= a.y && p.y <= a.y + a.h);
    const key = over ? ikey(over.x, over.y, over.w, over.h) : null;
    cv.style.cursor = over ? 'pointer' : 'default';
    if (key !== lastHover) {
      interaction.forEach((s) => { s.wantHover = false; });
      if (over) {
        const s = istate(over.x, over.y, over.w, over.h);
        s.wantHover = true;
      }
      lastHover = key;
      kickUI();                  // desencender la anterior YA, sin esperar
    }
  });
  cv.addEventListener('mouseleave', () => {
    if (lastHover) {
      interaction.forEach((s) => { s.wantHover = false; s.wantPress = false; });
      lastHover = null; kickUI();
    }
  });
  cv.addEventListener('mousedown', (e) => {
    const p = point(e);
    const a = [...hit].reverse().find((b) => p.x >= b.x && p.x <= b.x + b.w &&
                                            p.y >= b.y && p.y <= b.y + b.h);
    if (a) { istate(a.x, a.y, a.w, a.h).wantPress = true; requestUI(); }
  });
  ['mouseup', 'mouseleave'].forEach((t) => cv.addEventListener(t, () => {
    interaction.forEach((s) => { s.wantPress = false; });
    requestUI();
  }));
  cv.addEventListener('wheel', (e) => {
    if (screen !== 'warn') return;
    e.preventDefault();
    warnScroll = Math.max(0, Math.min(issues.length - 9,
      warnScroll + (e.deltaY > 0 ? 2 : -2)));
    draw();
  }, { passive: false });
  cv.addEventListener('click', (e) => {
    const p = point(e);
    const a = [...hit].reverse().find((b) => p.x >= b.x && p.x <= b.x + b.w &&
                                            p.y >= b.y && p.y <= b.y + b.h);
    if (a && a.fn) a.fn();
  });

  // ── navegacion ──────────────────────────────────────────────────────
  function showHistory() {
    const seen = window.__viewerAPI ? window.__viewerAPI.history() : [];
    // Buscar las miniaturas en ambas bibliotecas, SIN modificar sus listas.
    const found = new Map();
    for (const kind of ['rpgx', 'taba']) {
      for (const e of state[kind].entries) {
        if (seen.includes(e.name) && !found.has(e.name)) {
          found.set(e.name, { ...e, images: state[kind].images });
        }
      }
    }
    // Escenas vistas que no tengan miniatura (p.ej. cargadas desde Story).
    for (const name of seen) {
      if (!found.has(name)) found.set(name, { name, atlas: null, images: null });
    }
    history.entries = [...found.values()].sort((a, b) => a.name.localeCompare(b.name));
    history.images = new Map();
    history.page = 0;
    screen = 'history'; draw();
  }

  function drawHistory() {
    bg();
    header('HISTORIAL', 'Escenas vistas en esta sesión');
    backButton(() => setScreen('menu'));

    if (!history.entries.length) {
      card(W / 2 - 260, H / 2 - 80, 520, 160);
      text('Aún no has visto ninguna escena', W / 2, H / 2 - 12, 20, UI.text, 'center', 600);
      text('Las escenas que reproduzcas aparecerán aquí.',
           W / 2, H / 2 + 24, 14, UI.muted, 'center');
      return;
    }

    const pages = Math.max(1, Math.ceil(history.entries.length / PER_PAGE));
    if (history.page >= pages) history.page = pages - 1;
    const slice = history.entries.slice(history.page * PER_PAGE,
                                        (history.page + 1) * PER_PAGE);
    const gridW = COLS * THUMB_W + (COLS - 1) * GAP;
    const x0 = (W - gridW) / 2, y0 = 126;
    slice.forEach((e, i) => {
      const x = x0 + (i % COLS) * (THUMB_W + GAP);
      const y = y0 + Math.floor(i / COLS) * ROW;
      const hovered = easeOut(istate(x, y, THUMB_W, THUMB_H).hover);
      ctx.fillStyle = '#0a1018';
      ctx.beginPath(); ctx.roundRect(x, y, THUMB_W, THUMB_H, 7); ctx.fill();
      const img = e.images && e.images.get(e.atlas);
      if (img) {
        ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, THUMB_W, THUMB_H, 7); ctx.clip();
        ctx.drawImage(img, e.x, e.y, CELL_W, CELL_H, x, y, THUMB_W, THUMB_H);
        ctx.restore();
      }
      ctx.strokeStyle = hovered ? UI.blue : UI.line; ctx.lineWidth = hovered ? 2 : 1;
      ctx.beginPath(); ctx.roundRect(x, y, THUMB_W, THUMB_H, 7); ctx.stroke();
      const g = ctx.createLinearGradient(0, y + THUMB_H - 30, 0, y + THUMB_H);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.92)');
      ctx.fillStyle = g; ctx.fillRect(x + 1, y + THUMB_H - 30, THUMB_W - 2, 29);
      text(e.name, x + 8, y + THUMB_H - 13, 11, hovered ? UI.blue : UI.text, 'left', 600);
      hit.push({ x, y, w: THUMB_W, h: THUMB_H, fn: () => startScene(e.name) });
    });

    navButtons(history.page, pages, (p) => { history.page = p; draw(); });
  }

  async function openKind(kind) {
    current = kind;
    state[kind].page = 0;
    screen = 'boot'; pct = 0; shown = 0; phase = 'Cargando biblioteca…'; draw();
    try {
      await loadKind(kind);
      screen = 'grid'; draw();
    } catch (e) {
      phase = 'Error: ' + (e.message || e); draw();
    }
  }

  function finishLoad() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    shown = 100; draw();
    cv.style.display = 'none';     // ocultar el canvas de menu durante la escena
    loading = false;
  }

  let loading = false;
  async function startScene(name) {
    if (loading) return;
    loading = true;
    screen = 'load'; pct = 0; shown = 0; cap = 8; creepStart = 0;
    loadingName = name;
    issues = []; warnScroll = 0;
    phase = `Cargando bundle de ${name}`;
    draw();
    const bridge = window.__viewerAPI;
    if (!bridge || typeof bridge.load !== 'function') {
      phase = 'Error: motor no disponible'; draw(); loading = false; return;
    }
    let result;
    try {
      // No reproducir hasta que el usuario acepte el aviso de recursos.
      if (bridge.setPlayingBlocked) bridge.setPlayingBlocked(true);
      result = await bridge.load(name, (v, label) => progress(v, label));
    } catch (e) {
      phase = 'Error: ' + (e.message || e); draw(); loading = false; return;
    }
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    shown = 100;
    // Si faltaron recursos, el usuario decide dentro del propio canvas.
    if (result && result.issues && result.issues.length) {
      issues = result.issues.slice();
      screen = 'warn'; draw();
      return;                       // loading sigue true hasta que decida
    }
    if (bridge.setPlayingBlocked) bridge.setPlayingBlocked(false);
    finishLoad();                    // ocultar la pantalla de carga primero
    if (bridge.play) bridge.play();  // luego arrancar (BGM incluido)
  }

  // Calcular la escena siguiente y si es la ultima de su grupo.
  //  - Story: siguiente parte del capitulo (s01a->s01b->...->s05b).
  //  - RPGX/TABA: siguiente entrada del grid en orden alfabetico;
  //    al terminar la ultima del grupo se vuelve al grid.
  function computeNext(code) {
    next.code = ''; next.label = ''; next.last = false;

    if (story.fromStory) {
      const ch = story.chapters.find((c) => c.parts.some((p) => p.code === code));
      if (ch) {
        const i = ch.parts.findIndex((p) => p.code === code);
        const following = ch.parts.slice(i + 1).find((p) => p.code);
        next.kind = 'story';
        if (following) {
          next.code = following.code;
          next.label = `Parte ${following.key} · ${following.code}`;
        } else {
          next.last = true;
          next.label = `Última parte de ${ch.label}`;
        }
      }
      return;
    }

    // Bibliotecas planas: buscar en la lista visible del tipo actual.
    const st = state[current];
    next.kind = current;
    if (st && st.entries.length) {
      const i = st.entries.findIndex((e) => e.name === code);
      if (i >= 0 && i + 1 < st.entries.length) {
        next.code = st.entries[i + 1].name;
        next.label = next.code.toUpperCase();
      } else {
        next.last = true;
        next.label = 'Última escena de ' + current.toUpperCase();
      }
    }
  }

  function showNextMenu(code) {
    computeNext(code);
    cv.style.display = 'block';
    if (story.fromStory && next.last) {
      // Ultima parte del capitulo: volver directo al menu Story.
      story.fromStory = false;
      screen = 'story'; draw(); return;
    }
    screen = 'nextScene'; draw();
  }

  // Reproducir la escena siguiente desde el menu de continuacion.
  function playNext() {
    if (!next.code) return;
    if (next.kind === 'story') {
      story.fromStory = true;
      story.lastCode = next.code;
    }
    screen = 'load'; startScene(next.code);
  }

  // El motor avisa cuando llega al final de un guion.
  if (window.__viewerAPI && window.__viewerAPI.setOnSceneEnd) {
    window.__viewerAPI.setOnSceneEnd((code) => {
      showNextMenu(code || (story.lastCode || ''));
    });
  }

  window.__homeAPI = {
    get current() { return current; },
    get pct() { return Math.round(shown); },
    get phase() { return phase; },
    get screen() { return screen; },
    get page() { return (current === 'history' ? history :
                        state[current] || story).page; },
    get navPulseAge() { return navPulse.t0 ? performance.now() - navPulse.t0 : -1; },
    get issues() { return issues.slice(); },
    showHome() { cv.style.display = 'block'; screen = 'menu'; draw(); },
    showGrid() { cv.style.display = 'block'; screen = 'grid'; draw(); },
    openKind, openStory, showHistory,
    // Salida contextual: volver al menu desde el que se abrio la escena.
    showPrevious() {
      cv.style.display = 'block';
      if (story.fromStory) {
        story.fromStory = false;
        screen = 'story';
      } else if (state[current] && state[current].loaded) {
        screen = 'grid';
      } else {
        screen = 'menu';
      }
      draw();
    },
    showStory: openStory,
    openStoryScene,
    showStoryConfirm() {
      story.confirm = story.lastCode || 'c001_s01a';
      story.confirmMode = 'end';
      cv.style.display = 'block'; screen = 'storyConfirm'; draw();
    },
    get storyState() { return story; },
    showNextMenu,
    get nextState() { return next; },
    startScene,
    progress,
    state,
  };

  async function boot() {
    screen = 'boot'; pct = 0; shown = 0; phase = 'Cargando biblioteca de escenas…'; draw();
    try {
      await loadKind('rpgx');
      await loadKind('taba');
    } catch (e) {
      phase = 'Error: ' + (e.message || e); draw(); return;
    }
    screen = 'menu'; draw();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
