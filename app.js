/* Visor de escenas ADV de RPGX.
   Replica StoryUtil + UIStoryPopup usando los guiones, sprites y depths reales del APK. */
(() => {
  'use strict';

  // Los elementos de depuracion (cabecera, paneles, controles) ya no estan
  // en el HTML.  Un detached element evita null en los addEventListener y
  // mantiene intacto el motor del visor.
  const _detached = document.createElement('div');
  const $ = (id) => document.getElementById(id) || _detached;
  const CX = 640, CY = 360, ACTOR_BASE_DEPTH = 5, ACTOR_STRIDE = 10;
  const POS_X = { CENTER: 640, LEFT: 280, RIGHT: 1000, OUT_LEFT: 0, OUT_RIGHT: 1280 };
  const PIVOT_X = [0, .5, 1, 0, .5, 1, 0, .5, 1];
  const PIVOT_Y = [0, 0, 0, .5, .5, .5, 1, 1, 1];

  const S = {
    code: '', group: 'basic', r18: false,
    lines: [], pairs: [], labels: {}, pc: 0, gen: 0,
    playing: false, running: false, waiting: false, resume: null,
    auto: false, skip: false, speed: 1, bgmVol: .5, seVol: .45, voiceVol: .85, quakeGain: 20,
    spineScale: 0.75,            // escala fija del APK (registro con 10 CG: minimo en 0.75)
    spineOX: 0, spineOY: 0,     // corrimiento global del origen del Spine (medido: 0,0)
    actorShiftDelta: 0,          // calibracion global de la linea base (px)
    canvasActors: true,          // componer base+expresion en un unico canvas
    translatorMode: true,        // modo traductor del navegador (persistente)
    translatorTextSize: 18,      // tamano base del texto traducido (24 = original)
    lastVoice: '',               // ultima voz reproducida (para el icono del log)
    name: '', pending: [], frames: [], pageStart: 0,
    bg: null, cg: [], cgBand: 0, cgNames: [], cgPrefab: '', actors: new Map(), spine: null, spineAnim: '',
    assets: new Map(), actorCache: new Map(), evCache: new Map(), metaCache: new Map(),
    preload: new Map(), voiceCache: new Map(), seAudio: new Set(), preloadDone: false,
    preloadIssues: [],
    preloadSid: '', currentRow: -1, rows: [],
    typeTimer: null, bgm: null, uiHidden: false, menuOpen: false,
    groupBatch: null, nextOrder: 0, batch: 0,
    actorEls: new Map(), transitionGen: 0, effectGen: 0, stopAt: null, fastForward: false,
    UI: { sprites: {}, layout: [] },
  };

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const stripTags = (s) => s.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ');
  const params = (p) => p.split(',').map((x) => x.trim()).filter((x) => x !== '');
  // SafeTryParse del APK: "0" es un valor valido, no un argumento ausente.
  const num = (p, i, fallback) => {
    const v = Number(p[i]);
    return Number.isFinite(v) ? v : fallback;
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const instant = () => S.skip || S.fastForward;
  const log = (m) => console.log('[adv]', m);

  /* ------------------------------------------------------------- UI del APK */

  function widget(suffix) {
    let hit = null;
    for (const w of S.UI.layout) if (w.path.endsWith(suffix)) hit = w;
    return hit;
  }

  function place(id, suffix, override) {
    const el = $(id), w = widget(suffix);
    if (!el || !w) return null;
    const o = override || {};
    const pw = o.w == null ? (w.w || 0) : o.w;
    const ph = o.h == null ? (w.h || 0) : o.h;
    const px = o.x == null ? w.x : o.x;
    const py = o.y == null ? w.y : o.y;
    const pivot = o.pivot == null ? (w.pivot == null ? 4 : w.pivot) : o.pivot;
    el.style.left = `${CX + px - pw * PIVOT_X[pivot]}px`;
    el.style.top = `${CY - py - ph * PIVOT_Y[pivot]}px`;
    el.style.width = `${pw}px`;
    el.style.height = `${ph}px`;
    if (o.z == null && w.depth != null) el.style.zIndex = String(w.depth);
    if (o.z != null) el.style.zIndex = String(o.z);
    return el;
  }

  function spriteUrl(name) {
    const s = S.UI.sprites[name];
    return s ? window.__staticUrl('/' + s.file) : null;
  }

  function paint(idOrEl, name, mode) {
    const el = typeof idOrEl === 'string' ? $(idOrEl) : idOrEl;
    if (!el) return;
    const s = S.UI.sprites[name], url = spriteUrl(name);
    if (!url) { el.style.backgroundImage = ''; return; }
    const b = s.border;
    if (mode === 'slice' && (b[1] || b[3])) {
      // Si el sprite no tiene region central (ej. Scene_name_frm_s 60px con
      // borders 30+30), se reserva 1px para el tramo que se estira.
      let left = b[3], right = b[1];
      if (left + right >= s.w) right = Math.max(0, s.w - left - 1);
      el.style.background = 'transparent';
      el.style.borderImageSource = `url("${url}")`;
      el.style.borderImageSlice = `${b[0]} ${right} ${b[2]} ${left} fill`;
      el.style.borderImageWidth = `${b[0]}px ${right}px ${b[2]}px ${left}px`;
      el.style.borderImageRepeat = 'stretch';
      el.style.borderStyle = 'solid';
      el.style.borderWidth = `${b[0]}px ${right}px ${b[2]}px ${left}px`;
    } else {
      el.style.border = '0';
      el.style.borderImage = 'none';
      el.style.backgroundImage = `url("${url}")`;
      el.style.backgroundSize = '100% 100%';
      el.style.backgroundRepeat = 'no-repeat';
    }
  }

  async function initUI() {
    try {
      S.UI = await (await fetch('/api/ui')).json();
    } catch (e) { log('no se pudo cargar /api/ui: ' + e); return; }
    place('textBG', 'TextWindow/TextBG');
    place('namePlateBG', 'TextWindow/NamePlateBG');
    place('namePlate', 'TextWindow/NamePlateLabel');
    place('message', 'TextWindow/MessageLabel');
    place('nextIcon', 'TextWindow/ShowCompleteSpr');
    place('autoIcon', 'TextWindow/Auto/AutoSpr');
    place('seekUnit', 'TextWindow/SeekUnit', { z: 111 });
    place('seekBG', 'TextWindow/SeekUnit/DragSlider/BackGround', { x: 0, y: -350, w: 760, h: 13, pivot: 4 });
    place('seekFG', 'TextWindow/SeekUnit/DragSlider/ForeGround', { x: 0, y: -350, w: 748, h: 8, pivot: 4 });
    place('seekThumb', 'TextWindow/SeekUnit/DragSlider/Thumb', { x: -374, y: -350, w: 24, h: 24, pivot: 4 });
    place('exitBtn', 'Root/ExitBtn/Spr', { w: 92, h: 40 });
    place('menuLabel', 'MenuToggle/OpenBtn/Label');
    $('exitBtn').textContent = '終了';
    place('btnOption', 'MenuUnit/Menu/OptionBtn/Spr');
    place('btnLog', 'MenuUnit/Menu/LogBtn/Spr');
    place('btnAuto', 'MenuUnit/Menu/AutoBtn/Spr/OffSpr');
    place('btnSkip', 'MenuUnit/Menu/SkipBtn/Spr/OffSpr');
    place('btnHide', 'MenuUnit/Menu/HidUiBtn/Spr');
    place('menuToggle', 'MenuToggle/OpenBtn/Spr');
    place('menuStrip', 'MenuUnit/Bg', { w: 68, h: 400, x: 582, y: -113, pivot: 4, z: 109 });
    place('thumbnail', 'ThumbnailWindow', { w: 795, h: 185, z: 120 });
    place('thumbBG', 'ThumbnailWindow/TextBG', { x: -160, y: 190, w: 784, h: 176, z: 71 });
    place('thumbName', 'ThumbnailWindow/NamePlateLabel', { x: -292, y: 267, w: 400, h: 30, z: 72 });
    place('thumbMsg', 'ThumbnailWindow/MessageLabel', { x: -470, y: 220, w: 600, h: 112, z: 72 });
    place('seekHit', 'TextWindow/SeekUnit', { w: 776, h: 30, z: 115 });
    // los widgets del thumbnail se convierten a coords relativas a su contenedor
    const cl = parseFloat($('thumbnail').style.left), ct = parseFloat($('thumbnail').style.top);
    ['thumbBG', 'thumbName', 'thumbMsg'].forEach((id) => {
      const el = $(id);
      el.style.left = `${parseFloat(el.style.left) - cl}px`;
      el.style.top = `${parseFloat(el.style.top) - ct}px`;
    });

    paint('textBG', 'Scene_text_base_s', 'slice');
    // Scene_text_base_s YA incluye la barra del nombre dibujada en su parte
    // superior. Pintar encima Scene_name_frm_s (NamePlateBG) creaba un segundo
    // marco ligeramente descentrado cada vez que hablaba un personaje.
    $('namePlateBG').style.display = 'none';
    paint('seekBG', 'Scene_seekbar_scroll_base');
    paint('seekFG', 'Scene_seekbar_scroll_gauge');
    paint('seekThumb', 'Customize_bgm_seek_point');
    paint('exitBtn', 'Scene_menu_btn_exit_s', 'slice');
    paint('menuStrip', 'Scene_menu_base');
    paint('thumbBG', 'Scene_text_base_s', 'slice');
    paint('btnOption', 'Scene_menu_btn_setting_s');
    paint('btnLog', 'Scene_menu_btn_log_s');
    paint('btnHide', 'Scene_menu_btn_hide_s');
    paint('menuToggle', S.menuOpen ? 'Scene_menu_btn_close' : 'Scene_menu_btn_open_s');
    const ni = spriteUrl('Scene_text_icon_edn1'); if (ni) $('nextIcon').src = ni;
    const ai = spriteUrl('Scene_text_icon_edn3_eff'); if (ai) $('autoIcon').src = ai;
    setMenuOpen(S.menuOpen);
    syncToggleButtons();
    $('seekHit').title = 'Barra de búsqueda: clic para saltar a una página';
  }

  function setMenuOpen(v) {
    S.menuOpen = v;
    ['btnOption', 'btnLog', 'btnAuto', 'btnSkip', 'btnHide', 'menuStrip']
      .forEach((id) => $(id).classList.toggle('hidden', !v));
    paint('menuToggle', v ? 'Scene_menu_btn_close' : 'Scene_menu_btn_open_s');
    $('menuLabel').classList.toggle('hidden', v);
  }

  function syncToggleButtons() {
    paint('btnAuto', S.auto ? 'Scene_menu_btn_auto_s_on' : 'Scene_menu_btn_auto_off_s');
    paint('btnSkip', S.skip ? 'Scene_menu_btn_skip_s_on' : 'Scene_menu_btn_skip_s');
    $('btnAuto').classList.toggle('on', S.auto);
    $('btnSkip').classList.toggle('on', S.skip);
    $('ctlAuto').classList.toggle('on', S.auto);
    $('ctlSkip').classList.toggle('on', S.skip);
    $('autoIcon').classList.toggle('hidden', !S.auto);
  }

  /* ------------------------------------------------------------- layout general */

  function fitStage() {
    const wrap = $('stageWrap');
    const availW = wrap.clientWidth, availH = wrap.clientHeight;
    const s = Math.min(availW / 1280, availH / 720);   // escala uniforme, sin deformar
    $('stage').style.transform = `scale(${s})`;
    $('stage').style.setProperty('--s', s);
    // centrar el stage escalado dentro del area disponible
    $('stage').style.left = Math.round((availW - 1280 * s) / 2) + 'px';
    $('stage').style.top = Math.round((availH - 720 * s) / 2) + 'px';
  }
  window.addEventListener('resize', fitStage);

  // Modo de lienzo: pantalla completa (escala para llenar el viewport) o
  // tamano real 1280x720 enmarcado y centrado.  La preferencia persiste.
  const CANVAS_KEY = 'rpgx.canvasMode';
  let fixedCanvas = true;   // por defecto: lienzo real 1280x720 centrado
  try {
    const saved = localStorage.getItem(CANVAS_KEY);
    if (saved !== null) fixedCanvas = saved === 'fixed';
  } catch (e) {}
  function applyCanvasMode() {
    document.body.classList.toggle('canvas-fixed', fixedCanvas);
    // El resize deja de propagarse al wrapper en modo fijo; recalcular.
    requestAnimationFrame(fitStage);
  }
  function setCanvasMode(fixed) {
    fixedCanvas = !!fixed;
    try { localStorage.setItem(CANVAS_KEY, fixedCanvas ? 'fixed' : 'full'); } catch (e) {}
    applyCanvasMode();
  }
  function toggleCanvasMode() { setCanvasMode(!fixedCanvas); }

  // Modo traductor: persistente entre escenas.  Al activarlo se normaliza
  // y re-ajusta el texto ya visible; al desactivarlo se restaura el tamano
  // original del prefab y el texto vuelve a tener sus saltos de linea.
  function setTranslatorMode(on) {
    S.translatorMode = !!on;
    try { localStorage.setItem('rpgx.translatorMode', S.translatorMode ? '1' : '0'); } catch (e) {}
    document.body.classList.toggle('translator-mode', S.translatorMode);
    const raw = S.pending.join('\n');
    const el = $('message');
    if (S.translatorMode) {
      el.textContent = normalizeForTranslator(raw);
      fitMessageFont();
    } else {
      el.textContent = raw;
      el.style.fontSize = ''; el.style.lineHeight = '';
    }
  }

  function setStatus(t) { $('topstats').textContent = t; }

  function renderAssets() {
    const el = $('assetList');
    if (!S.assets.size) { el.innerHTML = '<div class="none">Sin assets todavía.</div>'; return; }
    el.innerHTML = [...S.assets.entries()].map(([k, v]) =>
      `<div class="item"><span class="k">${esc(k)}</span><br><span class="v">${esc(v)}</span></div>`).join('');
    $('assetCount').textContent = `${S.assets.size} resoluciones`;
  }

  async function assetMeta(kind, name) {
    const key = `${kind}:${name}`;
    if (S.metaCache.has(key)) return S.metaCache.get(key);
    try {
      const j = await (await fetch(`/api/blobmeta?kind=${encodeURIComponent(kind)}&name=${encodeURIComponent(name)}`)).json();
      if (j.available) {
        S.assets.set(key, j.file ? `adv_assets_all.bundle · ${j.file}` : `${j.folder || ''}/${j.bundle || ''}`);
        S.metaCache.set(key, j);
        renderAssets();
      }
      return j;
    } catch (e) { return { available: false }; }
  }
  const blobUrl = (k, n) => window.__staticUrl(`/api/blob?kind=${encodeURIComponent(k)}&name=${encodeURIComponent(n)}`);

  /* ------------------------------------------------------------- precarga */
  // Antes de reproducir se resuelven y descargan todos los assets del guion,
  // asi nunca aparece una pantalla vacia esperando un recurso.  El servidor
  // registra los archivos NUEVOS de la sesion y /api/release los borra al
  // terminar; la cache compartida de bundles se conserva (evita re-descargas).
  function releaseScene() {
    const sid = S.preloadSid;
    S.preloadSid = '';
    stopAllAudio();             // BGM, voces y SE se cortan YA, no al cargar la nueva

    // El navegador NO libera una Image/Audio mientras exista una referencia.
    // Se vacia el Map (hecho abajo) y se sueltan las fuentes antes de borrar.
    for (const v of S.preload.values()) {
      if (!v || !v.tagName) continue;
      try { v.pause && v.pause(); } catch (e) {}
      try { v.removeAttribute('src'); v.load && v.load(); } catch (e) {}
    }
    S.preload.clear();
    S.voiceCache.clear();
    S.metaCache.clear(); S.actorCache.clear(); S.evCache.clear(); S.assets.clear();

    // Soltar los <img> del stage: sin src el navegador puede liberar el bitmap.
    ['bg', 'cg', 'actors', 'spine'].forEach((id) => {
      const el = $(id);
      if (!el) return;
      el.querySelectorAll('img').forEach((im) => {
        try { im.removeAttribute('src'); } catch (e) {}
      });
      el.innerHTML = '';
    });
    S.actorEls.clear();

    // Canvas del Spine: redimensionar a 0 libera el backing store (1280x720).
    if (spineEngine) {
      spineEngine.clearCache();
      spineEngine.stop();
      if (spineEngine.canvas) {
        spineEngine.canvas.width = 1;
        spineEngine.canvas.height = 1;
      }
    }
    renderAssets();

    // Sugerir GC solo si el navegador lo expone (Chrome con --js-flags).
    if (window.gc) { try { window.gc(); } catch (e) {} }

    if (!sid) return Promise.resolve();
    const url = `/api/release?sid=${encodeURIComponent(sid)}`;
    // sendBeacon no se cancela al reiniciar la escena ni al cerrar la pagina;
    // el fetch esperado queda como respaldo por si el beacon no esta disponible.
    if (navigator.sendBeacon) {
      navigator.sendBeacon(url);
      return Promise.resolve();
    }
    return fetch(url, { cache: 'no-store' }).catch(() => {});
  }

  let preloadToken = 0;   // se incrementa en cada carga: invalida precargas viejas
  // Recibe el PORCENTAJE GLOBAL directo (0..100) y un techo de fase para
  // que la barra animada nunca rebase la parte que se está resolviendo.
  let preloadProgress = null;
  let preloadCap = 100;

  async function preloadScene(code) {
    const token = ++preloadToken;
    const live = () => token === preloadToken;   // sigue siendo la carga actual?
    const sid = 's' + Date.now() + Math.random().toString(36).slice(2, 7);
    if (!live()) return;
    S.preloadSid = sid;
    S.preloadDone = false;
    S.preloadIssues = [];       // se rellena durante la precarga; decide el aviso
    setStatus('Precargando assets…');
    if (preloadProgress) preloadProgress(20, 'Resolviendo bundles');

    // ── utilidades de precarga (se usan DURANTE la resolucion) ──────────
    const isImage = (u) => {
      if (/[?&]kind=(bgm|voice|se)\b/.test(u)) return false;
      return /^(\/api\/sprite|\/api\/blob|\/api\/evsprite|\/api\/transitionmask)/.test(u)
        || /\.(png|jpe?g|webp)$/i.test(u.split('?')[0]);
    };
    const voiceName = (u) => {
      try { return new URL(u, location.href).searchParams.get('name'); }
      catch (e) { return null; }
    };
    // Seguridad: el servidor ya filtra, pero se valida tambien aqui. Solo
    // rutas relativas locales; nunca se sigue una URL externa del stream.
    const isSafeUrl = (u) => typeof u === 'string' &&
      (u.startsWith('/api/') || u.startsWith('/data/cache/')) &&
      !u.includes('..') && !u.includes('://');

    function primeVoice(url, name) {
      const a = new Audio();
      a.preload = 'auto';
      a.volume = S.voiceVol;
      if (live()) { S.preload.set(url, a); S.voiceCache.set(name, a); }
      else { try { a.pause(); a.removeAttribute('src'); a.load(); } catch (e) {} return Promise.resolve(); }
      return new Promise((resolve) => {
        let settled = false;
        const fin = () => { if (!settled) { settled = true; resolve(); } };
        a.addEventListener('canplaythrough', fin, { once: true });
        a.addEventListener('loadeddata', fin, { once: true });
        a.addEventListener('loadedmetadata', fin, { once: true });
        a.addEventListener('error', () => {
          if (live()) S.preloadIssues.push(`Voz: ${name}`);
          fin();
        }, { once: true });
        setTimeout(fin, 1500);
        if (live()) a.src = url;
        else { try { a.pause(); a.removeAttribute('src'); a.load(); } catch (e) {} fin(); }
      });
    }

    // Precarga un asset suelto. Cada llamada es autocontenida y comprueba
    // live(): si el usuario cambio de escena, no publica nada en la cache.
    async function prefetch(url) {
      if (!live() || !isSafeUrl(url)) return;
      if (S.preload.has(url)) return;       // idempotente
      try {
        if (/[?&]kind=voice\b/.test(url)) {
          const name = voiceName(url);
          if (name) await primeVoice(url, name);
        } else if (isImage(url)) {
          const im = new Image();
          im.src = url;
          if (live()) S.preload.set(url, im);
          if (im.decode) await im.decode().catch(() => {
            if (live()) S.preloadIssues.push(`Imagen: ${url.split('?')[0].split('/').pop()}`);
          });
        } else {
          const rr = await fetch(url, { cache: 'force-cache' });
          if (!rr.ok) throw new Error('HTTP ' + rr.status);
          await rr.arrayBuffer();
          if (live()) S.preload.set(url, null);
        }
      } catch (e) {
        if (live()) S.preloadIssues.push(`Descarga fallida: ${url.split('?')[0].split('/').pop()}`);
      }
    }

    // Ventana de 3: solapa la resolucion del servidor con la decodificacion,
    // sin los 8 workers simultaneos que disparaban picos de memoria.
    const WINDOW = 3;
    const pending = new Set();
    let seenUrls = new Set();
    let chain = Promise.resolve();   // cola serial: una sola decision a la vez
    let assetTotal = 0;              // fijo, lo envia el servidor desde el inicio
    let assetReady = 0;              // assets con TODAS sus URLs precargadas
    const assetUrls = new Map();     // asset -> URLs pendientes
    // Seguridad: limitar el numero total de assets precargados por escena.
    const MAX_ASSETS = 2000;
    const finishAsset = (key) => {
      const left = assetUrls.get(key);
      if (left == null) return;
      if (left <= 1) { assetUrls.delete(key); assetReady++; }
      else assetUrls.set(key, left - 1);
    };
    const throttle = (url, key) => {
      if (!live() || !isSafeUrl(url) || seenUrls.has(url) || seenUrls.size >= MAX_ASSETS) return;
      seenUrls.add(url);
      if (key) assetUrls.set(key, (assetUrls.get(key) || 0) + 1);
      chain = chain.then(async () => {
        while (pending.size >= WINDOW && live()) {
          await Promise.race(pending);
        }
        if (!live()) return;
        const p = prefetch(url);
        pending.add(p);
        const done = () => { pending.delete(p); finishAsset(key); };
        p.then(done, done);
        // No se espera aqui: el siguiente eslabon ve pending.size y espera
        // solo cuando se alcanza WINDOW. Asi hay 3 precargas simultaneas.
      }).catch(() => {});
    };

    let j;
    try {
      // Endpoint de streaming: emite un evento por cada asset resuelto en
      // el servidor, asi la barra avanza de verdad durante la resolution.
      const r = await fetch(`/api/preload_stream?code=${encodeURIComponent(code)}&sid=${encodeURIComponent(sid)}`);
      if (!r.ok || !r.body) throw new Error('HTTP ' + r.status);
      // Leer el flujo por chunks: procesar cada evento en cuanto llega.
      const reader = r.body.getReader();
      const dec = new TextDecoder();
      let buf = '';
      const handle = (line) => {
        if (!line.startsWith('data: ')) return;
        const ev = JSON.parse(line.slice(6));
        if (ev.event === 'done') { j = ev.result; return; }
        if (ev.event === 'error') throw new Error(ev.error);
        // total fijo del guion, conocido desde el primer evento
        if (!assetTotal && ev.total) assetTotal = ev.total;
        // Precargar en cuanto el servidor resuelve cada asset (pipeline).
        const key = ev.name || ev.label;
        for (const u of (ev.urls || [])) throttle(u, key);
        if ((ev.urls || []).length === 0 && key) assetReady++;
        // Eje continuo 20..88: resolucion 20..60, precarga 60..88.
        const resolve = 20 + 40 * (ev.pct / 100);
        // La precarga nunca adelanta a la resolucion: toma el relevo solo
        // cuando esta ya supera el 90%, y aun asi se interpola con el pct
        // restante para que el salto final sea gradual, no de golpe.
        const ratio = assetTotal ? Math.min(1, assetReady / assetTotal) : 0;
        const preRaw = 60 + 28 * ratio;
        const blend = ev.pct >= 90 ? Math.min(1, (ev.pct - 90) / 10) : 0;
        const pre = Math.min(preRaw, resolve + blend * Math.max(0, preRaw - resolve));
        const value = Math.max(resolve, pre);
        if (preloadProgress && live()) {
          preloadProgress(value, value > resolve
            ? `Precargando assets · ${assetReady}/${assetTotal}`
            : `Resolviendo ${ev.label}`);
        }
      };
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let nl;
        while ((nl = buf.indexOf('\n')) >= 0) {
          handle(buf.slice(0, nl).trim());
          buf = buf.slice(nl + 1);
          if (j) break;
        }
        if (j) break;
      }
      if (!j) throw new Error('stream sin resultado');
    } catch (e) {
      if (!live()) return;                 // otra escena ya tomo el relevo
      S.preloadDone = true;
      S.preloadIssues.push(`Precarga no disponible: ${e.message}`);
      setStatus('Precarga no disponible: ' + e.message);
      return;
    }
    if (!live()) return;
    if (!j.available) { S.preloadDone = true; setStatus('Escena sin assets que precargar'); return; }
    const KIND_ES = { bg: 'fondo', bgm: 'música', se: 'efecto', voice: 'voz',
                      actor: 'personaje', ev: 'CG', spine: 'Spine', transition: 'transición' };
    for (const [kind, names] of Object.entries(j.missing || {})) {
      for (const n of names) {
        S.preloadIssues.push(`${KIND_ES[kind] || kind}: ${n}`);
      }
    }
    if (j.truncated) S.preloadIssues.push('Precarga limitada: algunos assets se resolverán al reproducir');
    // Red de seguridad: si el stream perdio eventos, se precargan las URLs
    // finales que falten. `seenUrls` evita duplicados.
    for (const u of (j.urls || [])) throttle(u);
    // Esperar a la cola COMPLETA: chain todavia puede tener trabajos
    // pendientes de arrancar aunque pending este vacio en este instante.
    if (live()) await chain;
    while (pending.size && live()) {
      await Promise.race(pending);
    }
    if (!live()) return;
    const total = seenUrls.size;
    setStatus(`Precargando ${total}/${total}…`);
    // Cerrar la fase de precarga solo si el ultimo reporte no llego a 88.
    if (preloadProgress && assetReady < total) {
      preloadProgress(88, `Precargados ${total} assets`);
    }
    // El coste real del Spine no es la descarga sino parsear los .skel y
    // construir atlas/texturas.  Se hace aqui, antes de empezar a reproducir.
    let prep = null;
    if (j.spine && j.spine.length && window.SpineEV) {
      const eng = ensureSpine();
      if (eng && eng.prepare) {
        setStatus('Preparando Spine…');
        if (preloadProgress) { preloadCap = 90; preloadProgress(90, 'Preparando Spine'); }
        const tp = performance.now();
        try { prep = await eng.prepare(j.spine); }
        catch (e) { prep = { errors: [String(e)] }; }
        if (!live()) return;
        prep = { ...(prep || {}), ms: Math.round(performance.now() - tp) };
        for (const er of prep.errors || []) S.preloadIssues.push('Spine: ' + er);
        // `prep.errors` ya incluye cada prefab fallido: no repetir el resumen.
      }
    }
    const bits = [`${j.total} assets`, `${j.newFiles} temporales`];
    if (j.voice) bits.push(`${j.voiceOk || 0}/${j.voice} voces`);
    if (prep && prep.prepared) bits.push(`${prep.prepared} Spine listos (${prep.skeletons} esqueletos, ${prep.ms} ms)`);
    if (j.truncated) bits.push('precarga limitada');
    if (!live()) return;
    S.preloadIssues = [...new Set(S.preloadIssues)];
    S.preloadDone = true;
    setStatus(`Precarga completa · ${bits.join(' · ')}` +
              (S.preloadIssues.length ? ` · ⚠ ${S.preloadIssues.length} incidencias` : ''));
    // true = esta escena tenia Spine y se preparo (o se intento).
    return Boolean(j.spine && j.spine.length);
  }

  // Aviso previo a la reproduccion: el usuario decide si quiere continuar
  // aunque falten recursos.  Devuelve una Promise que se resuelve al elegir.
  function confirmPreloadIssues() {
    if (!S.preloadIssues.length) return Promise.resolve(true);
    const box = $('preloadWarn');
    $('pwSummary').textContent =
      `${S.preloadIssues.length} recursos de esta escena no están disponibles. ` +
      `La reproducción puede mostrar huecos o animaciones ausentes.`;
    $('pwList').innerHTML = S.preloadIssues.slice(0, 40)
      .map((x) => `<li>${esc(x)}</li>`).join('') +
      (S.preloadIssues.length > 40 ? `<li>… y ${S.preloadIssues.length - 40} más</li>` : '');
    box.classList.remove('hidden');
    return new Promise((resolve) => {
      const done = (v) => {
        box.classList.add('hidden');
        $('pwPlay').onclick = null; $('pwCancel').onclick = null;
        resolve(v);
      };
      $('pwPlay').onclick = () => done(true);
      $('pwCancel').onclick = () => done(false);
    });
  }
  async function setImage(kind, name, apply) {
    const meta = await assetMeta(kind, name);
    if (!meta.available) return false;
    apply(blobUrl(kind, name));
    return true;
  }

  /* ------------------------------------------------------------- timeline */

  function buildTimeline() {
    const frag = document.createDocumentFragment();
    S.rows = [];
    S.lines.forEach((line, i) => {
      const d = document.createElement('div');
      const t = line.trim();
      d.className = 'row ' + (!t || t.startsWith('//') ? 'comment' : /^<[A-Z]/.test(t) ? 'tag' : 'text');
      d.textContent = `${String(i + 1).padStart(4, ' ')}  ${line}`;
      d.title = 'Clic para saltar a esta línea';
      d.style.cursor = 'pointer';
      d.onclick = () => { if (S.code) loadScene(S.code, i); };
      frag.appendChild(d); S.rows.push(d);
    });
    const el = $('timeline'); el.innerHTML = ''; el.appendChild(frag);
    $('cmdCount').textContent = `${S.lines.length} líneas`;
  }

  function markLine(i) {
    if (S.rows[S.currentRow]) S.rows[S.currentRow].classList.remove('current');
    S.currentRow = i;
    const row = S.rows[i]; if (!row) return;
    row.classList.add('current');
    const el = $('timeline');
    el.scrollTop = Math.max(0, row.offsetTop - el.clientHeight / 2);
    $('progressLabel').textContent = `${i + 1} / ${S.lines.length}`;
    $('progressBar').style.width = `${((i + 1) / S.lines.length) * 100}%`;
    updateSeek();
  }

  function scanLabels() {
    S.labels = {};
    S.lines.forEach((l, i) => {
      const m = /^<LABEL>(.*)$/.exec(l.trim());
      if (m) S.labels[m[1].trim()] = i + 1;
    });
  }

  /* ------------------------------------------------------------- actores */

  // El APK no reescala por expresion: DefaultActorMultiValue es una propiedad
  // del prefab (BaseStoryActorUnit._multiValue) y todos los sprites estan
  // dibujados a tamano nativo. El backend entrega un unico multi por prefab.
  function actorScale(a) {
    return a.multi || 1;
  }

  function actorShift(a) {
    // Los sprites base del APK tienen el borde inferior en y-up = -380, es
    // decir pantalla y=740 (20 px por debajo del borde inferior del stage).
    // Se usa la base de la variante activa, pero con la misma linea de suelo
    // para TODAS: asi cambiar de expresion desplaza 0 px. El anchor del
    // ActorRoot es el centro (640,360) y el pivot del widget es el centro.
    let base = null;
    for (const L of a.layers || []) if (!base || L.h > base.h) base = L;
    // Variantes sin cuerpo (solo pieza de rostro): usar la base del prefab.
    if (a.base && (!base || base.h < a.base.h * 0.6)) base = a.base;
    if (!base) return 0;
    // 379 (no 380): validado contra las 4 capturas Android con actores
    // (1543/1544/1545/1546); todas prefieren -1 px, incluidos los actores de
    // tamano PAR.  No es un efecto de paridad, es la linea base del ActorRoot.
    // Con rect de sprite (regla general) la altura real
    // es spriteH; las bases pares tienen spriteH == h, asi que no cambia.
    // El ActorRoot es UNICO: el shift es global y se calcula sobre el rect
    // del Sprite (spriteH).  El widget NGUI puede ser 1 px mayor (chr_t1091a
    // 671->672); NGUI compensa esa fase al rasterizar (ver SetDimensions en
    // el APK), y esa correccion se aplica por capa en syncActorLayers.
    const bh = base.spriteH || base.h || 0;
    return 379 + base.y - Math.round(bh / 2) + (S.actorShiftDelta || 0);
  }

  const round01 = (v) => Math.round(v * 10) / 10;
  // Misma definicion de "base" que el editor y los manifiestos del servidor:
  // mayor area entre las capas de menor depth.
  function isBaseLayer(layers, L) {
    if (!layers.length) return false;
    const d = Math.min(...layers.map((x) => x.depth || 0));
    const c = layers.filter((x) => (x.depth || 0) === d);
    return c.reduce((m, x) => (x.w * x.h > m.w * m.h ? x : m), c[0]) === L;
  }

  function syncActorLayers(box, a) {
    const key = `${a.prefab}:${a.image}`;
    if (box.dataset.key === key) return;
    box.dataset.key = key;
    box.innerHTML = '';
    const shift = actorShift(a);
    const baseL = (a.layers || []).find((L) => isBaseLayer(a.layers || [], L))
      || a.base || null;
    const items = [];
    for (const L of a.layers || []) {
      const base = isBaseLayer(a.layers || [], L);
      // NGUI estira el Sprite al rect del UIWidget (w/h, siempre entero par).
      // Dos correcciones de fase, ambas derivadas de UIWidget.SetDimensions
      // en el APK; no son valores magicos por personaje:
      //  1) padding: el dibujo no llega al borde del rect (yot_t001a).
      //  2) redondeo: el widget es 1 px mayor que el rect (chr_t1091a).
      // Ambas se aplican a la capa que las origina, nunca al shift global.
      const w = L.w;
      const h = L.h;
      let pad = 0, exprDy = 0;
      if (baseL && baseL.spriteH) {
        const rawBB = baseL.bboxBottom != null ? baseL.bboxBottom : baseL.spriteH;
        const bbScaled = Math.round(rawBB * baseL.h / baseL.spriteH);
        if (base) {
          // Bajar la base para que su borde REAL de dibujo caiga en el suelo.
          if (baseL.h - bbScaled > 4) pad = baseL.h - bbScaled;
        } else if (baseL.h - baseL.spriteH === 1) {
          // El hijo se rasteriza sobre el rect del padre, no el widget +1.
          exprDy = -1;
        }
      }
      // NOTA: se probo sumar +0.5 en X cuando spriteW es impar y empeora:
      // face_paste_all pasa de 15/15 OK a 8 actores con desfase, y las
      // capturas reales del APK (10-nov) ya descartaron esa sobre-correccion.
      const lx = L.x - w / 2;
      const ty = -L.y - h / 2 + shift + (base ? pad : exprDy);
      items.push({ sprite: L.sprite, url: L.url, depth: L.depth || 0,
                   lx: round01(lx), ty: round01(ty), w, h,
                   // Tamano natural del Sprite dentro del atlas.  El widget
                   // NGUI puede ser 1 px mayor (347->348); dibujar el PNG a
                   // w/h re-muestrea la imagen y crea un borde/desfase falso.
                   natW: L.spriteW || w, natH: L.spriteH || h });
    }
    box.__layers = items;

    // El APK usa NGUI: UIStoryActorTypeAUnit.SetChildSprite() anade la
    // expresion como UIWidget hijo y UIPanel/UIDrawCall agrupa TODAS las
    // capas del personaje en un unico mesh.  El navegador, en cambio,
    // compone cada <img> por separado y el desplazamiento de medio pixel
    // se ve distinto al ampliar.  Se replica con un canvas por actor.
    if (S.canvasActors) {
      const cv = document.createElement('canvas');
      cv.className = 'actor-canvas';
      cv.width = 1280; cv.height = 720;
      const ctx = cv.getContext('2d');
      box.appendChild(cv);
      const draw = () => {
        ctx.clearRect(0, 0, 1280, 720);
        for (const it of [...items].sort((p, q) => p.depth - q.depth)) {
          let im = S.preload.get(it.url);
          if (!im || !im.tagName) {
            im = new Image();
            im.addEventListener('load', draw, { once: true });
            im.src = it.url;
            S.preload.set(it.url, im);
          }
          if (im.complete && im.naturalWidth)
            // Dibujar al tamano natural: evita el re-muestreo del widget +1.
            ctx.drawImage(im, it.lx + 640, it.ty + 360, it.natW, it.natH);
        }
      };
      draw();
      return;
    }

    for (const it of items) {
      const img = document.createElement('img');
      img.style.left = `${it.lx}px`;
      img.style.top = `${it.ty}px`;
      img.style.width = `${it.w}px`;
      img.style.height = `${it.h}px`;
      img.style.zIndex = String(it.depth);
      setImageWithRetry(img, it.url);
      box.appendChild(img);
    }
  }

  function renderActorList() {
    const el = $('actorList');
    if (!S.actors.size) { el.innerHTML = '<div class="none">Ningún actor en escena.</div>'; $('actorCount').textContent = ''; return; }
    el.innerHTML = [...S.actors.values()].sort((a, b) => a.order - b.order).map((a, i) =>
      `<div class="item"><span class="k">slot ${a.slot}</span> · ${esc(a.image)} · ` +
      `<span class="v">prefab ${esc(a.prefab)} · orden ${a.order} · depth ${ACTOR_BASE_DEPTH + i * ACTOR_STRIDE} · escala ${actorScale(a).toFixed(2)} · ${esc(a.pos)}</span></div>`).join('');
    $('actorCount').textContent = `${S.actors.size} actores`;
  }

  function renderActors() {
    const root = $('actors');
    for (const [slot, el] of S.actorEls) {
      if (!S.actors.has(slot)) { el.remove(); S.actorEls.delete(slot); }
    }
    const sorted = [...S.actors.values()].sort((a, b) => a.order - b.order);
    sorted.forEach((a, i) => {
      let box = S.actorEls.get(a.slot);
      if (!box) {
        box = document.createElement('div');
        box.className = 'actor'; box.dataset.slot = a.slot;
        root.appendChild(box); S.actorEls.set(a.slot, box);
      }
      syncActorLayers(box, a);
      box.style.left = `${POS_X[a.pos] == null ? 640 : POS_X[a.pos]}px`;
      box.style.top = '50%';
      box.style.opacity = a.visible ? String(a.alpha == null ? 1 : a.alpha) : '0';
      // La escala pivota sobre la base (y=740 del stage -> 380 local), nunca
      // sobre la esquina superior: asi un multi<1 no levanta al personaje.
      box.style.transformOrigin = '0px 380px';
      box.style.transform = `scale(${actorScale(a)})`;
      // Nunca por encima de TextBG (depth 71).
      box.style.zIndex = String(Math.max(2, Math.min(60, ACTOR_BASE_DEPTH + i * ACTOR_STRIDE)));
    });
    renderActorList();
  }

  // Un PNG generado por el SW puede quedar corrupto por una decodificacion
  // puntual.  Reintentar una vez con nonce fuerza al SW a regenerarlo y
  // evita que una franja o un color raro se quede pegado al reabrir la escena.
  function setImageWithRetry(img, url) {
    let retries = 0;
    img.onerror = () => {
      if (retries++ < 1) img.src = url + (url.includes('?') ? '&' : '?') + '_r=' + Date.now();
      else img.style.display = 'none';
    };
    img.src = url;
  }

  function animateActor(slot, frames, ms, ease) {
    const box = S.actorEls.get(slot);
    if (!box || !box.animate) return;
    try { box.animate(frames, { duration: Math.max(1, ms), easing: ease || 'linear', fill: 'none' }); }
    catch (e) { /* navegador sin WAAPI */ }
  }

  async function getActor(image) {
    if (S.actorCache.has(image)) return S.actorCache.get(image);
    try {
      const r = await fetch(`/api/actor?name=${encodeURIComponent(image)}`);
      if (!r.ok) return null;
      const j = await r.json();
      S.actorCache.set(image, j);
      S.assets.set(`chr:${j.prefab}`, `${j.bundle} · ${j.available.length} variantes`);
      renderAssets();
      return j;
    } catch (e) { return null; }
  }

  async function getEVLayers(name) {
    if (S.evCache.has(name)) return S.evCache.get(name);
    try {
      const r = await fetch(`/api/evlayers?name=${encodeURIComponent(name)}`);
      const j = await r.json();
      S.evCache.set(name, j);
      if (j.available !== false && j.bundle) {
        S.assets.set(`ev:${j.prefab}`, `${j.bundle} · ${j.layers.length} capas`);
        renderAssets();
      }
      return j;
    } catch (e) { return { available: false, layers: [] }; }
  }

  function reorderActor(slot, where) {
    const target = S.actors.get(slot);
    if (!target) return;
    const rest = [...S.actors.values()].filter((a) => a !== target)
      .sort((a, b) => a.order - b.order);
    const ordered = where === 'front' ? [...rest, target] : [target, ...rest];
    ordered.forEach((a, i) => { a.order = i; });
    S.nextOrder = ordered.length;
    renderActors();
  }

  function nextOrder() {
    if (S.groupBatch != null) return S.groupBatch;
    return S.nextOrder++;
  }

  function actorFadeOut(slot, ms, exitPos) {
    const a = S.actors.get(slot);
    if (!a) return;
    const fromX = POS_X[a.pos] == null ? 640 : POS_X[a.pos];
    if (exitPos) a.pos = exitPos;
    const toX = POS_X[a.pos] == null ? 640 : POS_X[a.pos];
    a.visible = false;
    renderActors();
    const dur = Math.min(1500, effectMs(ms));
    animateActor(slot, [{ opacity: 1, left: `${fromX}px` }, { opacity: 0, left: `${toX}px` }], dur);
    setTimeout(() => {
      const cur = S.actors.get(slot);
      if (cur === a) { S.actors.delete(slot); renderActors(); }
    }, dur);
  }

  /* ------------------------------------------------------------- render */

  // El traductor del navegador trata cada salto de linea como un bloque
  // independiente.  En modo traductor se unifican los saltos y se limpian
  // los espacios japoneses (U+3000) y caracteres de control para que el
  // texto traducido sea un unico parrafo que el navegador puede medir.
  function normalizeForTranslator(text) {
    return String(text || '')
      .replace(/\u3000/g, ' ')          // espacio ideografico -> espacio normal
      .replace(/\u00a0/g, ' ')          // NBSP
      .replace(/\r\n?/g, '\n')
      .replace(/\n+/g, ' ')             // saltos -> espacio (un solo bloque)
      .replace(/[ \t]{2,}/g, ' ')
      .trim();
  }

  // Ajusta la fuente del texto traducido al cuadro del prefab.
  // El tamano elegido por el usuario es la BASE; si el texto no cabe se
  //reduce automaticamente hasta 9px.  En modo normal se restaura el valor
  // original del juego (24px) sin tocar el estilo inline.
  function fitMessageFont() {
    const el = $('message');
    if (!S.translatorMode) {
      el.style.fontSize = ''; el.style.lineHeight = ''; return;
    }
    const maxH = el.clientHeight || 112;
    let size = S.translatorTextSize;
    do {
      el.style.fontSize = size + 'px';
      el.style.lineHeight = Math.round(size * 1.42) + 'px';
      if (el.scrollHeight <= maxH + 2) break;
      size -= 1;
    } while (size > 9);
  }

  function typewrite(text) {
    if (S.typeTimer) clearInterval(S.typeTimer);
    const el = $('message');
    const out = S.translatorMode ? normalizeForTranslator(text) : text;
    if (instant() || !out) {
      el.textContent = out; fitMessageFont();
      $('nextIcon').classList.remove('hidden'); return;
    }
    let n = 0;
    const step = Math.max(1, Math.round(2 * S.speed));
    el.textContent = '';
    $('nextIcon').classList.add('hidden');
    S.typeTimer = setInterval(() => {
      n = Math.min(out.length, n + step);
      el.textContent = out.slice(0, n);
      if (S.translatorMode && n % 6 === 0) fitMessageFont();
      if (n >= out.length) {
        clearInterval(S.typeTimer); S.typeTimer = null;
        fitMessageFont();
        $('nextIcon').classList.remove('hidden');
      }
    }, 16);
  }

  function renderMessage() {
    // El marco del nameplate es comun a narrador y personajes (esta dentro del
    // sprite TextBG); solo cambia el texto, no se anade ni se oculta una UI.
    $('namePlate').textContent = S.name;
    typewrite(S.pending.join('\n'));
  }

  function renderBG(ms) {
    const el = $('bg');
    // El APK SetBG/SetBGOut multiplica la duracion por get_Speed().
    const dur = effectMs(ms == null ? 450 : ms);
    el.style.transitionDuration = `${dur}ms`;
    if (!S.bg) {
      el.classList.remove('show');
      if (dur <= 0) el.removeAttribute('src');
      else setTimeout(() => { if (!S.bg) el.removeAttribute('src'); }, dur);
      return;
    }
    el.classList.remove('show');
    el.src = S.bg;
    el.onerror = () => el.classList.remove('show');
    el.onload = () => requestAnimationFrame(() => el.classList.add('show'));
    if (el.complete && el.naturalWidth) requestAnimationFrame(() => el.classList.add('show'));
  }

  function renderCG() {
    const el = $('cg'); el.innerHTML = '';
    const blur = $('chkBlur').checked;
    // UIStoryPopup.ShowStillBand: dos franjas negras de 160 px cuando el CG
    // base mide 960 px dentro de una pantalla de 1280 px.
    if (S.cgBand > 0 && S.cg.length) {
      for (const side of ['left', 'right']) {
        const band = document.createElement('div');
        band.className = `cgband ${side}`;
        band.style.width = `${S.cgBand}px`;
        el.appendChild(band);
      }
    }
    // Sin correcciones manuales: en los CG solo la base usa el rect del
    // sprite; las capas superpuestas conservan el rect del widget.
    S.cg.forEach((L) => {
      const isBase = isBaseLayer(S.cg, L);
      const spriteMode = isBase;
      const w = spriteMode ? (L.spriteW || L.w) : L.w;
      const h = spriteMode ? (L.spriteH || L.h) : L.h;
      const lx = CX + (L.x || 0) - w / 2;
      const ty = CY - (L.y || 0) - h / 2;
      const img = document.createElement('img');
      // Coordenadas NGUI (y hacia arriba, pivot central) -> stage 1280x720.
      img.style.left = `${round01(lx)}px`;
      img.style.top = `${round01(ty)}px`;
      img.style.width = `${w}px`;
      img.style.height = `${h}px`;
      img.style.zIndex = String(80 + (L.depth || 0));
      if (blur && S.r18) img.className = 'blurred';
      setImageWithRetry(img, L.url);
      el.appendChild(img);
    });
  }

  async function cgFadeIn(ms) {
    const el = $('cg'), gen = nextEffect(), dur = effectMs(ms);
    if (dur <= 0) { el.style.opacity = '1'; return; }
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: dur, easing: 'linear' });
    await sleep(dur);
    if (gen === S.effectGen) el.style.opacity = '1';
  }

  // EvOutStoryCommand._duration -> UIStoryPopup.SetEVCGOut ->
  // BaseStoryActorUnit.Fade(con duration / speed).  Antes se ignoraba y el CG
  // desaparecia de golpe en los 91 <EV_OUT> del juego (1000..3000 ms).
  async function cgFadeOut(ms) {
    const el = $('cg'), gen = nextEffect(), dur = effectMs(ms);
    const clear = () => {
      S.cg = []; S.cgNames = []; S.cgBand = 0; S.cgPrefab = '';
      renderCG();
      el.style.opacity = '1';
    };
    if (dur <= 0) { clear(); return; }
    el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dur, easing: 'linear' });
    await sleep(dur);
    if (gen !== S.effectGen) return;
    clear();
  }

  // --- EV animados (Spine 3.6) -------------------------------------------
  // El motor vive en spine.js; aqui solo se conecta con el interprete.
  let spineEngine = null;
  function ensureSpine() {
    if (!spineEngine && window.SpineEV) {
      spineEngine = window.SpineEV.create($('spine'));
      spineEngine.setScale(S.spineScale);
      spineEngine.setOffset(S.spineOX, S.spineOY);
    }
    return spineEngine;
  }
  function findSpinePrefab() {
    // Al saltar a una linea intermedia puede no haberse ejecutado el <SPINE>
    // de entrada. Se busca el ultimo <SPINE>nombre,IN hacia atras.
    for (let i = Math.min(S.pc, S.lines.length) - 1; i >= 0; i--) {
      const m = /^<SPINE>\s*([^,\s]+)\s*,\s*(IN|OUT)/i.exec(S.lines[i].trim());
      if (m) return m[2].toUpperCase() === 'IN' ? m[1] : null;
    }
    return null;
  }
  function renderSpine() {
    // Solo se usa como degradacion si el runtime no esta disponible.
    const el = $('spine');
    if (!S.spine) { el.innerHTML = ''; return; }
    if (!spineEngine || !spineEngine.active) {
      el.innerHTML = `<div class="spine-placeholder">Spine · ${esc(S.spine)}</div>`;
    }
  }

  async function playTransition(code, dir, ms) {
    const gen = ++S.transitionGen;
    const cv = $('transitionLayer');
    const ctx = cv.getContext('2d');
    const url = window.__staticUrl(`/api/transitionmask?code=${encodeURIComponent(code)}&dir=${encodeURIComponent(dir)}`);
    const img = new Image();
    const ok = await new Promise((res) => {
      img.onload = () => res(true); img.onerror = () => res(false); img.src = url;
    });
    if (!ok || gen !== S.transitionGen) { ctx.clearRect(0, 0, 320, 180); return; }
    const off = document.createElement('canvas');
    off.width = 320; off.height = 180;
    const oc = off.getContext('2d');
    oc.drawImage(img, 0, 0, 320, 180);
    const src = oc.getImageData(0, 0, 320, 180).data;
    const mask = new Float32Array(320 * 180);
    for (let i = 0; i < mask.length; i++) mask[i] = src[i * 4] / 255;
    const out = ctx.createImageData(320, 180);
    const dur = effectMs(ms);
    const soft = 0.18, start = performance.now();
    return new Promise((resolve) => {
      const frame = (now) => {
        if (gen !== S.transitionGen) { resolve(); return; }
        const t = dur <= 0 ? 1 : Math.min(1, (now - start) / dur);
        // El shader Custom/TransitionAlpha barre _Elapsed sobre el alpha del patron.
        const sweep = dir === 'OUT' ? t : 1 - t;
        for (let i = 0; i < mask.length; i++) {
          let a = (sweep * (1 + soft) - (1 - mask[i])) / soft;
          a = a < 0 ? 0 : a > 1 ? 1 : a;
          const j = i * 4;
          out.data[j] = 0; out.data[j + 1] = 0; out.data[j + 2] = 0;
          out.data[j + 3] = Math.round(a * 255);
        }
        ctx.putImageData(out, 0, 0);
        if (t < 1) requestAnimationFrame(frame);
        else { if (dir === 'IN') ctx.clearRect(0, 0, 320, 180); resolve(); }
      };
      requestAnimationFrame(frame);
    });
  }

  // En el APK los comandos de efecto son IStoryCommand asincronos: Start()
  // arranca el tween y Finish() solo se llama al terminar, de modo que el
  // StoryCommandContainer NO ejecuta la linea siguiente hasta que el efecto
  // acaba.  Un flash no es un fundido de entrada: pone la pantalla en blanco
  // de golpe y luego desaparece durante _duration (por eso el cambio de sprite
  // que va justo antes queda oculto y se revela al desvanecerse).
  // UIStoryPopup aplica get_Speed() a TODOS estos tweens (Fade, Flash,
  // StartTransition, Quake, SetBG, SetBGOut, SetEVCGOut, HideUI/ViewUI,
  // BaseStoryActorUnit.Fade/Out y WaitSecondCoroutine): get_Speed devuelve
  // 1 / velocidad de reproduccion.  El visor ya lo aplicaba al texto y a
  // <WAIT>, pero no a los efectos; por eso un FADE de 1000 ms duraba lo mismo
  // a 1x que a 3x.  Un solo helper evita volver a olvidarlo.
  const effectMs = (ms) => instant()
    ? 0
    : Math.min(4000, Math.max(0, (Number(ms) || 0) / Math.max(0.1, S.speed)));
  // Cada efecto nuevo cancela el anterior del mismo tipo.  El APK llama a
  // StopFlash/StopFade/StopQuake antes de crear un tween nuevo; aqui una
  // generacion compartida basta porque los efectos nunca se solapan en un
  // guion bien formado y asi evitamos que un sleep viejo limpie el nuevo.
  const nextEffect = () => ++S.effectGen;

  async function flash(color, ms) {
    const el = $('flashLayer'), gen = nextEffect();
    const dur = effectMs(ms);
    el.style.transition = 'none';
    el.style.background = /BLACK|BLK/i.test(color) ? '#000' : '#fff';
    el.style.opacity = dur > 0 ? '1' : '0';
    if (dur <= 0) return;
    // Forzar reflow fija el blanco al instante (DOTween set_color) y evita
    // esperar dos frames antes de empezar a desvanecerse.
    void el.offsetWidth;
    if (gen !== S.effectGen) return;
    el.style.transition = `opacity ${dur}ms linear`;
    el.style.opacity = '0';
    await sleep(dur);
    if (gen === S.effectGen) el.style.transition = '';
  }

  // En el APK UIStoryPopup.Quake(direction, volume, duration, callback) crea
  // un DOShakeAnchorPos de DOTween sobre kEffectList = [bgTex,
  // EventCGPrefabRoot, fadeTex, ActorRoot].  Es decir: SOLO tiemblan las capas
  // de escena; el TextWindow, el nameplate y el menu permanecen fijos.
  //  <EFFECT_QUAKE>VERTICAL,0.5,500 -> direccion, volumen, duracion(ms).
  //  DOTween: vibrato=10 (vibraciones/seg), randomness=90, fadeOut=true.
  // El APK no incluye el flash en kEffectList: un parpadeo no tiembla.
  const QUAKE_LAYERS = ['bg', 'cg', 'actors', 'spine', 'fadeLayer'];

  function clearQuake() {
    QUAKE_LAYERS.forEach((id) => { const e = $(id); if (e) e.style.transform = ''; });
    $('stage').classList.remove('shake');
  }

  async function quake(direction, volume, ms) {
    const gen = nextEffect(), dur = effectMs(ms);
    if (dur <= 0) { clearQuake(); return; }
    const dir = (direction || 'VERTICAL').toUpperCase();
    // VERTICAL = solo Y, HORIZONTAL = solo X, OVERALL = ambos ejes.
    const ax = dir === 'VERTICAL' ? 0 : 1;
    const ay = dir === 'HORIZONTAL' ? 0 : 1;
    const strength = Math.max(0, Number(volume) || 0.5) * S.quakeGain;
    const vibrato = 10;                       // defecto DOTween
    const cycles = Math.max(1, Math.round(vibrato * dur / 1000));
    // Angulos aleatorios por vibracion (randomness=90). PRNG determinista.
    let seed = (0x9e3779b9 ^ Math.round(dur * 31 + strength * 7)) >>> 0;
    const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    const angles = Array.from({ length: cycles + 1 }, () => rnd() * Math.PI * 2);
    const targets = QUAKE_LAYERS.map((id) => $(id)).filter(Boolean);
    const start = performance.now();
    return new Promise((resolve) => {
      const frame = (now) => {
        if (gen !== S.effectGen) { clearQuake(); resolve(); return; }
        const t = Math.min(1, (now - start) / dur);
        const fade = 1 - t;                   // fadeOut = true, amplitud decrece
        const ph = t * cycles;
        const i = Math.min(cycles, Math.floor(ph)), f = ph - i;
        const amp = strength * fade * Math.sin(f * Math.PI * 2);
        // DOTween mueve los anchors de NGUI en flotantes: redondear a px
        // enteros convertia amplitudes de 0.5 ensaltos de 0/1 px.
        const dx = Math.cos(angles[i]) * amp * ax;
        const dy = Math.sin(angles[i]) * amp * ay;
        const tr = `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px)`;
        targets.forEach((e) => { e.style.transform = tr; });
        if (t < 1) requestAnimationFrame(frame);
        else { clearQuake(); resolve(); }
      };
      requestAnimationFrame(frame);
    });
  }

  async function fade(kind, color, ms) {
    const el = $('fadeLayer'), gen = nextEffect();
    const dur = effectMs(ms);
    el.style.transition = 'none';
    el.style.background = /WHITE/i.test(color) ? '#fff' : '#000';
    // FADE IN = volver del color solido a transparente; FADE OUT = al reves.
    el.style.opacity = kind === 'IN' ? '1' : '0';
    if (dur <= 0) { el.style.opacity = kind === 'IN' ? '0' : '1'; return; }
    // Reflow forzado para fijar el color inicial en el mismo frame (como
    // DOTween en UIEffectTextureUnit$$Fade), sin esperar 2 rAF (~32 ms)
    // antes de arrancar el fundido.
    void el.offsetWidth;
    if (gen !== S.effectGen) return;
    el.style.transition = `opacity ${dur}ms linear`;
    el.style.opacity = kind === 'IN' ? '0' : '1';
    await sleep(dur);
    if (gen === S.effectGen) el.style.transition = '';
  }

  function playSE(kind, name) {
    const a = new Audio(blobUrl(kind, name));
    a.volume = kind === 'se' ? S.seVol : S.bgmVol;
    S.seAudio.add(a);
    a.addEventListener('ended', () => S.seAudio.delete(a), { once: true });
    a.play().catch(() => {});
    assetMeta(kind, name);
  }
  // SoundManager.PlayBGM/StopBGM reciben la duracion del guion y la dividen
  // entre get_Speed().  El visor antes cortaba la musica en seco, asi que un
  // <BGM_STOP>3000 sonaba como un <BGM_STOP>0.  Se mantiene el <audio> viejo
  // como canal temporal solo durante el fundido; stopAllAudio() sigue siendo
  // el responsable de soltar TODO al cambiar de escena.
  function tweenVolume(a, from, to, ms, gen) {
    if (!a || ms <= 0) { if (a) a.volume = to; return Promise.resolve(); }
    return new Promise((resolve) => {
      const start = performance.now();
      const step = (now) => {
        if (gen !== S.gen || !a) { resolve(); return; }
        const t = Math.min(1, (now - start) / ms);
        a.volume = Math.max(0, Math.min(1, from + (to - from) * t));
        if (t < 1) requestAnimationFrame(step);
        else resolve();
      };
      requestAnimationFrame(step);
    });
  }

  function playBGM(name, ms) {
    const a = $('bgmAudio');
    const dur = effectMs(ms == null ? 1000 : ms);
    const gen = S.gen;
    // Cruzar con la pista anterior, sin dejar dos BGM sonando despues.
    if (S.bgm && S.bgm !== name && dur > 0 && a.src) {
      const old = new Audio(a.src);
      try { old.currentTime = a.currentTime; } catch (e) {}
      old.volume = a.volume;
      old.play().catch(() => {});
      tweenVolume(old, old.volume, 0, dur, gen).then(() => {
        try { old.pause(); old.removeAttribute('src'); old.load(); } catch (e) {}
      });
    }
    a.pause();
    a.src = blobUrl('bgm', name);
    a.volume = dur > 0 ? 0 : S.bgmVol;
    a.play().catch(() => setStatus('Pulsa la escena para activar el audio'));
    if (dur > 0) tweenVolume(a, 0, S.bgmVol, dur, gen);
    S.bgm = name; assetMeta('bgm', name);
  }

  function stopBGM(ms) {
    const a = $('bgmAudio');
    const dur = effectMs(ms == null ? 1000 : ms);
    const gen = S.gen;
    if (dur <= 0 || !S.bgm) {
      try { a.pause(); a.removeAttribute('src'); a.load(); } catch (e) {}
      S.bgm = null;
      return;
    }
    tweenVolume(a, a.volume, 0, dur, gen).then(() => {
      if (gen !== S.gen) return;
      try { a.pause(); a.removeAttribute('src'); a.load(); } catch (e) {}
      if (S.bgm) S.bgm = null;
    });
    // El nombre se limpia ya: si llega otro BGM_PLAY mientras se apaga,
    // debe cruzar desde el volumen actual, no crear un fundido encima.
    S.bgm = null;
  }

  /* Voces: DirectDownloadBundles/Adv/Voice[_r18]/<carpeta>/<nombre>.ogg.
     El servidor ya las descargo en la precarga, aqui solo se reproduce el
     <audio> preparado (o se crea uno si se salto la precarga). */
  let voiceAudio = null, bgVoiceAudio = null;
  function playVoice(name, bg) {
    if (!name) return;
    if (!bg) S.lastVoice = name;
    const prev = bg ? bgVoiceAudio : voiceAudio;
    if (prev && prev !== S.voiceCache.get(name)) { try { prev.pause(); } catch (e) {} }
    let a = S.voiceCache.get(name);
    if (!a) {
      a = new Audio(blobUrl('voice', name));
      a.preload = 'auto';
      S.voiceCache.set(name, a);
    }
    a.volume = S.voiceVol;
    try { a.currentTime = 0; } catch (e) {}
    const p = a.play();
    if (p && p.catch) p.catch(() => {});
    if (bg) bgVoiceAudio = a; else voiceAudio = a;
    assetMeta('voice', name);
  }
  function stopVoice(bg) {
    const a = bg ? bgVoiceAudio : voiceAudio;
    if (a) { try { a.pause(); a.currentTime = 0; } catch (e) {} }
    if (bg) bgVoiceAudio = null; else voiceAudio = null;
  }

  function stopAllAudio() {
    stopVoice(false); stopVoice(true);
    S.voiceCache.forEach((a) => { try { a.pause(); } catch (e) {} });
    S.seAudio.forEach((a) => {
      try { a.pause(); a.removeAttribute('src'); } catch (e) {}
    });
    S.seAudio.clear();
    const bgm = $('bgmAudio');
    // pausar + quitar src no basta en todos los navegadores: hay que
    // load() para soltar el buffer, o la musica sigue sonando al salir.
    try {
      bgm.pause();
      bgm.removeAttribute('src');
      bgm.src = '';
      bgm.load();
      bgm.currentTime = 0;
    } catch (e) {}
    S.bgm = null;
  }

  /* ------------------------------------------------------------- seekbar / log */

  function updateSeek() {
    const p = S.lines.length ? S.pc / S.lines.length : 0;
    $('seekFG').style.transform = `scaleX(${p})`;
    $('seekThumb').style.left = `${-374 + 748 * p}px`;
  }

  // UIStoryPopup.FrameRecord guarda mucho mas que nombre y texto: incluye
  // fondo, CG, actores, Spine, BGM/voz y estado de la UI.  MoveToFrame()
  // restaura TODO eso al saltar.  El visor solo guardaba nombre y mensaje,
  // asi que despues de un seek los personajes del fotograma anterior se
  // quedaban en pantalla.  Capturamos el estado completo en cada <PAUSE>.
  function recordFrame(pauseLine) {
    S.frames.push({
      start: S.pageStart, line: pauseLine, name: S.name,
      message: S.pending.join('\n'), voice: S.lastVoice,
      bg: S.bg,
      cg: S.cg.map((L) => ({ ...L })), cgNames: S.cgNames.slice(),
      cgBand: S.cgBand, cgPrefab: S.cgPrefab,
      actors: [...S.actors.values()].map((a) => ({
        slot: a.slot, prefab: a.prefab, image: a.image, layers: a.layers,
        base: a.base, multi: a.multi, pos: a.pos,
        visible: a.visible, alpha: a.alpha, order: a.order,
      })),
      nextOrder: S.nextOrder,
      spine: S.spine, spineAnim: S.spineAnim,
      bgm: S.bgm, uiHidden: S.uiHidden,
    });
    S.pageStart = pauseLine + 1;
  }

  function showThumbnail(p) {
    if (!S.frames.length) return;
    const idx = Math.min(S.frames.length - 1, Math.max(0, Math.round(p * (S.frames.length - 1))));
    const f = S.frames[idx];
    $('thumbName').textContent = f.name;
    $('thumbMsg').textContent = f.message.slice(0, 90);
    $('thumbnail').classList.remove('hidden');
  }

  async function jumpToFrame(f) {
    if (!f || !S.playing) return;
    S.pc = f.start;
    // Cancelar tweens en curso antes de restaurar, como StopView/StopQuake/
    // StopTransition hacen en MoveToFrame().
    S.effectGen += 1;
    S.transitionGen += 1;
    const tctx = $('transitionLayer').getContext('2d');
    tctx.clearRect(0, 0, 320, 180);
    clearQuake();
    $('flashLayer').style.transition = 'none';
    $('flashLayer').style.opacity = '0';
    $('fadeLayer').style.transition = 'none';
    $('fadeLayer').style.opacity = '0';

    S.name = f.name || '';
    S.pending = f.message ? [f.message] : [];
    S.lastVoice = f.voice || '';
    S.bg = f.bg || null;
    renderBG(0);
    S.cg = (f.cg || []).map((L) => ({ ...L }));
    S.cgNames = (f.cgNames || []).slice();
    S.cgBand = f.cgBand || 0;
    S.cgPrefab = f.cgPrefab || '';
    renderCG();
    S.actors = new Map((f.actors || []).map((a) => [a.slot, { ...a }]));
    S.nextOrder = f.nextOrder == null ? S.actors.size : f.nextOrder;
    renderActors();
    if (f.bgm && f.bgm !== S.bgm) playBGM(f.bgm, 0);
    else if (!f.bgm && S.bgm) stopBGM(0);
    if (f.voice) playVoice(f.voice, false);
    await setUIHidden(Boolean(f.uiHidden), 0);
    const eng = ensureSpine();
    if (eng) {
      if (f.spine) {
        await eng.show(f.spine, 0);
        S.spine = f.spine;
        if (f.spineAnim) { await eng.play(f.spineAnim); S.spineAnim = f.spineAnim; }
        else S.spineAnim = '';
      } else {
        await eng.hide(0);
        S.spine = null; S.spineAnim = '';
      }
    } else {
      S.spine = f.spine || null; S.spineAnim = f.spineAnim || '';
    }
    renderMessage();
    $('thumbnail').classList.add('hidden');
    if (S.waiting && S.resume) S.resume();
  }

  function renderLog() {
    // Estilo del backlog del APK: fondo negro, nombre sobre el dialogo,
    // altavoz a la izquierda y scrollbar fina a la derecha.
    const entries = S.frames.map((f, i) => {
      const lines = String(f.message || '').split('\n').filter(Boolean);
      const spoken = lines.map((ln) => `<span class="lg-line">${esc(ln)}</span>`).join('');
      const voice = f.voice
        ? `<span class="lg-voice" title="${esc(f.voice)}" aria-label="Reproducir voz">
             <svg viewBox="0 0 24 24" width="22" height="22" fill="none"
                  stroke="currentColor" stroke-width="1.8"
                  stroke-linecap="round" stroke-linejoin="round">
               <path d="M4 9v6h4l5 4V5L8 9H4z"/>
               <path d="M16.5 8.5a5 5 0 0 1 0 7"/>
               <path d="M19 6a8.5 8.5 0 0 1 0 12"/>
             </svg>
           </span>`
        : '<span class="lg-voice lg-empty"></span>';
      return `<div class="lg-entry" data-i="${i}">
        ${voice}
        <div class="lg-body">
          ${f.name ? `<div class="lg-name">${esc(f.name)}</div>` : ''}
          <div class="lg-text">${spoken}</div>
        </div>
      </div>`;
    }).join('');

    // El cuadro de textoActual se ve detrás, como en la captura del juego.
    const ghost = $('message') ? $('message').textContent : '';
    const ghostName = $('namePlate') ? $('namePlate').textContent : '';

    $('logPopup').innerHTML = `
      <button id="logClose" class="lg-close" title="Cerrar"></button>
      <div class="lg-wrap">
        <div class="lg-list">${entries || '<div class="lg-empty">Sin páginas todavía.</div>'}</div>
      </div>
      <div class="lg-ghost">
        ${ghostName ? `<div class="lg-ghost-name"><span>${esc(ghostName)}</span></div>` : ''}
        <div class="lg-ghost-text">${esc(ghost)}</div>
        <span class="lg-ghost-mark">✧</span>
      </div>`;

    // Sin sprite de fondo: el boton del juego lleva una flecha ademas de la
    // X.  Aqui solo el circulo y la X (ver CSS .lg-close::after).
    $('logClose').onclick = (e) => {
      e.stopPropagation();
      stopVoice(false);              // cortar cualquier voz que sonara
      $('logPopup').classList.add('hidden');
    };
    // Clic en una entrada = reproducir SOLO su voz.  No se salta a la
    // escena ni se altera el estado de reproduccion.
    $('logPopup').querySelectorAll('.lg-entry').forEach((d) => {
      const icon = d.querySelector('.lg-voice:not(.lg-empty)');
      if (!icon) return;             // sin voz: entrada no interactiva
      const voice = icon.getAttribute('title');
      icon.onclick = (e) => {
        e.stopPropagation();
        playVoice(voice, false);     // solo el canal de voces
      };
    });
    // Arrancar abajo, como el backlog del juego.
    const list = $('logPopup').querySelector('.lg-list');
    if (list) requestAnimationFrame(() => { list.scrollTop = list.scrollHeight; });
  }

  function renderOptions() {
    $('optionsPanel').innerHTML = `<div class="card">
      <button class="close" id="optClose">Cerrar</button><h3>Opciones de la escena</h3>
      <div class="row"><label>Velocidad de texto</label><input id="optSpeed" type="range" min="0.4" max="3" step="0.1" value="${S.speed}"><span id="optSpeedV">${S.speed.toFixed(1)}×</span></div>
      <div class="row"><label>Volumen BGM</label><input id="optBgm" type="range" min="0" max="1" step="0.05" value="${S.bgmVol}"><span>${Math.round(S.bgmVol * 100)}%</span></div>
      <div class="row"><label>Volumen SE</label><input id="optSe" type="range" min="0" max="1" step="0.05" value="${S.seVol}"><span>${Math.round(S.seVol * 100)}%</span></div>
      <div class="row"><label>Volumen voces</label><input id="optVoice" type="range" min="0" max="1" step="0.05" value="${S.voiceVol}"><span id="optVoiceV">${Math.round(S.voiceVol * 100)}%</span></div>
      <div class="row"><label>Auto</label><input id="optAuto" type="checkbox" ${S.auto ? 'checked' : ''}><span>Avanza solo tras cada pausa</span></div>
      <div class="row"><label>Skip</label><input id="optSkip" type="checkbox" ${S.skip ? 'checked' : ''}><span>Sin esperas</span></div>
      <div class="row"><label>Difuminar CG</label><input id="optBlur" type="checkbox" ${$('chkBlur').checked ? 'checked' : ''}></div>
      <div class="row"><label>Panel técnico</label><input id="optDebug" type="checkbox" ${$('chkDebug').checked ? 'checked' : ''}></div>
      <div class="row"><label>Tamaño del lienzo</label><button id="optCanvas" class="canvas-toggle">${fixedCanvas ? '1280 × 720 (fijo)' : 'Pantalla completa'}</button><span>Real del juego o ajustado a la ventana</span></div>
      <div class="row"><label>Modo traductor</label><input id="optTranslator" type="checkbox" ${S.translatorMode ? 'checked' : ''}><span>Unifica líneas y ajusta el texto traducido</span></div>
      <div class="row translator-only"><label>Tamaño del texto</label><input id="optTextSize" type="range" min="10" max="28" step="1" value="${S.translatorTextSize}"><span id="optTextSizeV">${S.translatorTextSize} px</span></div>
      <div class="row"><button id="optRestart" class="primary">Reiniciar escena</button><button id="optClear">Vaciar caché visual</button></div>
    </div>`;
    $('optClose').onclick = () => $('optionsPanel').classList.add('hidden');
    $('optSpeed').oninput = (e) => { S.speed = +e.target.value; $('optSpeedV').textContent = S.speed.toFixed(1) + '×'; };
    $('optBgm').oninput = (e) => { S.bgmVol = +e.target.value; $('bgmAudio').volume = S.bgmVol; };
    $('optSe').oninput = (e) => { S.seVol = +e.target.value; };
    $('optVoice').oninput = (e) => {
      S.voiceVol = +e.target.value;
      $('optVoiceV').textContent = Math.round(S.voiceVol * 100) + '%';
      S.voiceCache.forEach((a) => { a.volume = S.voiceVol; });
    };
    $('optAuto').onchange = (e) => setAuto(e.target.checked);
    $('optSkip').onchange = (e) => setSkip(e.target.checked);
    $('optBlur').onchange = (e) => { $('chkBlur').checked = e.target.checked; renderCG(); };
    $('optDebug').onchange = (e) => { $('chkDebug').checked = e.target.checked; toggleDebug(); };
    $('optCanvas').onclick = () => {
      toggleCanvasMode();
      $('optCanvas').textContent = fixedCanvas ? '1280 × 720 (fijo)' : 'Pantalla completa';
    };
    $('optTranslator').onchange = (e) => setTranslatorMode(e.target.checked);
    $('optTextSize').oninput = (e) => {
      S.translatorTextSize = +e.target.value;
      $('optTextSizeV').textContent = S.translatorTextSize + ' px';
      try { localStorage.setItem('rpgx.translatorTextSize', String(S.translatorTextSize)); } catch (err) {}
      if (S.translatorMode) fitMessageFont();
    };
    $('optRestart').onclick = () => loadScene(S.code);
    $('optClear').onclick = () => { S.cg = []; S.actors.clear(); renderCG(); renderActors(); };
  }

  function toggleDebug() {
    const on = $('chkDebug').checked;
    $('sidePanel').classList.toggle('hidden', !on);
    document.querySelector('.layout').classList.toggle('no-side', !on);
    setTimeout(fitStage, 0);
  }

  /* ------------------------------------------------------------- espera */

  function waitAdvance() {
    return new Promise((resolve) => {
      S.waiting = true;
      let done = false;
      const finish = () => {
        if (done) return;
        done = true; S.waiting = false; S.resume = null; resolve();
      };
      S.resume = finish;
      if (instant()) setTimeout(finish, 10);
      else if (S.auto) setTimeout(finish, Math.max(250, 1500 / S.speed));
    });
  }
  const advance = () => { if (S.waiting && S.resume) S.resume(); };

  // Auto y Skip son exclusivos: activar uno apaga el otro.  Auto sobrevive
  // a un cambio de escena; Skip se reinicia al cargar una escena nueva.
  function setAuto(v) {
    S.auto = v;
    if (v && S.skip) S.skip = false;
    syncToggleButtons();
    const cb = $('optAuto'); if (cb) cb.checked = S.auto;
    const sb = $('optSkip'); if (sb) sb.checked = S.skip;
    if (v && S.waiting) advance();
  }
  function setSkip(v) {
    S.skip = v;
    if (v && S.auto) S.auto = false;
    syncToggleButtons();
    const cb = $('optAuto'); if (cb) cb.checked = S.auto;
    const sb = $('optSkip'); if (sb) sb.checked = S.skip;
    if (v && S.waiting) advance();
    if (!v && S.typeTimer) { clearInterval(S.typeTimer); S.typeTimer = null; $('message').textContent = S.pending.join('\n'); }
  }

  /* ------------------------------------------------------------- comandos */

  function isParentLayer(name) {
    for (const p of S.pairs) {
      if (p.parent === name) return true;
      if (p.child === name) return false;
    }
    return /a(_r18)?$/i.test(name);
  }

  async function exec(tag, raw) {
    const p = params(raw), first = (p[0] || '').trim();

    switch (tag) {
      // NamePlateStoryCommand$$Start -> UIStoryPopup$$SetNamePlate solo
      // escribe la etiqueta: NO toca el mensaje ni reinicia el typewriter.
      // Llamar a renderMessage() aqui relanzaba typewrite(S.pending) cuando
      // un <NAME_PLATE> llegaba con texto pendiente de la pagina anterior
      // (p. ej. c047_s05b:244 tras un flash), haciendo que el nombre
      // desapareciera mientras el texto se reescribia desde cero.
      case 'NAME_PLATE': S.name = raw.trim(); $('namePlate').textContent = S.name; return false;
      // Preferencia visual del usuario: el nombre desaparece junto con el
      // texto (no se queda solo durante transiciones/animaciones).  Si la
      // pagina siguiente repite hablante, su <NAME_PLATE> lo vuelve a mostrar
      // en el mismo tick, casi sin parpadeo.
      case 'TXT_CLEAR': S.pending = []; S.lastVoice = ''; S.name = ''; renderMessage(); return false;

      case 'BG': {
        const dur = Number(p[2]) || 0;
        const ok = /^black/i.test(first)
          ? (S.bg = null, renderBG(dur), true)
          : await setImage('bg', first, (u) => { S.bg = u; renderBG(dur); });
        if (ok) await sleep(effectMs(dur));
        return false;
      }
      case 'BG_OUT': {
        const dur = Number(first) || 0;
        S.bg = null; renderBG(dur);
        await sleep(effectMs(dur));
        return false;
      }

      case 'GROUP': S.groupBatch = S.nextOrder++; S.batch++; return false;
      case 'GROUP_END': S.groupBatch = null; return false;

      case 'ACTOR': {
        const slot = first || '0', image = p[1] || '';
        const start = (p[2] || 'CENTER').toUpperCase(), end = (p[3] || start).toUpperCase();
        const fadeType = (p[4] || 'NONE').toUpperCase(), duration = Number(p[6]) || 0;
        // En el guion real <ACTOR>...,OUT,... RETIRA al personaje (950 casos).
        // Tratarlo como una aparicion era la causa de los actores duplicados.
        const dur = Math.min(3000, effectMs(duration));
        if (fadeType === 'OUT') { actorFadeOut(slot, dur); return false; }
        const m = await getActor(image);
        if (!m) return false;
        let variant = m.variants[image] || m.variants[image.replace(/_r18$/, '')]
          || m.variants[m.prefab + 'a'] || Object.values(m.variants)[0] || [];
        // En algunos prefabs (ko_t008, ...) la variante es SOLO la cara
        // (depth > base) y el cuerpo esta en `base`.  En otros (a_t001,
        // chr_t0169, ...) la variante ya trae un cuerpo completo en depth 0:
        // anadir la base entonces superponia dos trajes distintos.
        if (m.base && !variant.some((L) =>
          L.sprite === m.base.sprite ||
          (L.depth != null && m.base.depth != null && L.depth <= m.base.depth))) {
          variant = [m.base].concat(variant);
        }
        const prev = S.actors.get(slot);
        const fromX = POS_X[prev ? prev.pos : start] == null ? 640 : POS_X[prev ? prev.pos : start];
        const actor = {
          slot, prefab: m.prefab, image, layers: variant,
          base: m.base || null, multi: m.multi || 1,
          pos: start, visible: true, alpha: 1,
          order: prev ? prev.order : nextOrder(),
        };
        S.actors.set(slot, actor);   // reemplaza: nunca se apila un duplicado del mismo slot
        renderActors();
        const toX = POS_X[end] == null ? 640 : POS_X[end];
        const fx0 = POS_X[start] == null ? 640 : POS_X[start];
        const frames = [];
        if (fadeType === 'IN') frames.push({ opacity: 0, left: `${fx0}px` });
        else frames.push({ opacity: 1, left: `${fx0}px` });
        frames.push({ opacity: 1, left: `${toX}px` });
        if (dur > 0 && (fadeType === 'IN' || end !== start)) {
          animateActor(slot, frames, dur, (p[5] || 'linear').toLowerCase() === 'linear' ? 'linear' : 'ease-in-out');
          actor.pos = end;
          if (prev && fromX !== fx0) { /* el deslizamiento parte de la posicion previa */ }
          renderActors();
          await sleep(dur);
        } else {
          actor.pos = end; renderActors();
        }
        return false;
      }
      case 'ACTOR_MOVE': {
        const a = S.actors.get(first);
        if (a) { a.pos = (p[1] || a.pos).toUpperCase(); renderActors(); }
        return false;
      }
      case 'ACTOR_OUT': {
        const end = (p[1] || 'CENTER').toUpperCase();
        const exit = end === 'LEFT' ? 'OUT_LEFT' : end === 'RIGHT' ? 'OUT_RIGHT' : null;
        actorFadeOut(first, effectMs(num(p, 3, 300)), exit);
        return false;
      }
      case 'ACTOR_FRONT': reorderActor(first, 'front'); return false;
      case 'ACTOR_BACK': reorderActor(first, 'back'); return false;
      case 'ACTOR_PRIORITY': {
        const a = S.actors.get(first);
        if (a) { a.order = Math.max(0, Number(p[1]) || 0); renderActors(); }
        return false;
      }

      case 'EV': {
        const fadeType = (p[1] || 'NONE').toUpperCase();
        const dur = Number(p[2]) || 0;   // sin tercer parametro no hay fade
        const info = await getEVLayers(first);
        // pairList: el nombre es una capa hija -> se apila sobre su padre.
        // En caso contrario es una "diferencial" (差分): reemplaza el CG.
        const isChild = S.pairs.some((x) => x.child === first && S.cgNames.includes(x.parent));
        let layers;
        if (info && info.layers && info.layers.length) {
          layers = info.layers.map((l) => ({ ...l, name: first }));
          S.cgBand = info.band || 0;
          S.cgPrefab = info.prefab || '';
          S.assets.set(`ev:${first}`, `${info.prefab} · ${info.layers.length} capas · ${info.bundle.slice(0, 46)}`);
          renderAssets();
        } else {
          // EV suelto (advstill): NO forzar 960x720.  Muchos son 960x720 y
          // necesitan las bandas de 160 px, pero otros usan 1280x720
          // completo; ponerles bandas taparia parte de la imagen.
          const meta = await assetMeta('ev', first);
          if (!meta.available) return false;
          const iw = Number(meta.w) || 960, ih = Number(meta.h) || 720;
          layers = [{ name: first, url: blobUrl('ev', first), x: 0, y: 0,
                      w: iw, h: ih, depth: 0 }];
          S.cgBand = iw >= 1280 ? 0 : Math.max(0, Math.floor((1280 - iw) / 2));
          S.cgPrefab = '';
          S.assets.set(`ev:${first}`, `${meta.folder || ''}/${meta.bundle || ''} · ${iw}x${ih}`);
          renderAssets();
        }
        S.cg = isChild ? S.cg.concat(layers) : layers;
        S.cgNames = isChild ? [...S.cgNames, first] : [first];
        renderCG();
        // En el APK EventCGStoryCommand.Start solo pasa fadeType/duration a
        // SetBG (EV basicos).  Los EV R18 llaman a SetR18EV, que sustituye
        // el CG al instante y dispara el callback sin esperar: el parpadeo
        // blanco que envuelve al <EV> en el guion es lo que oculta el cambio.
        // Anadir un fade-in aqui retardaba el siguiente EFFECT_FLASH y hacia
        // visible el salto de imagen fuera del flash.
        if (fadeType === 'IN' && !/_r18$/i.test(first)) await cgFadeIn(dur);
        return false;
      }
      case 'EV_OUT': await cgFadeOut(first); return false;
      case 'TRANSITION': {
        const dir = (p[1] || 'IN').toUpperCase();
        const ms = num(p, 2, 1000);
        S.assets.set(`transition:${first}_${dir}`,
          'adv_transition_assets_all · Custom/TransitionAlpha · _Elapsed');
        renderAssets();
        await playTransition(first, dir, ms);
        return false;
      }

      case 'EFFECT_FLASH': await flash(p[0] || 'WHITE', num(p, 1, 400)); return false;
      case 'EFFECT_QUAKE': await quake(p[0] || 'VERTICAL', num(p, 1, 0.5), num(p, 2, 500)); return false;
      case 'EFFECT_SCREEN': return false;
      case 'FADE': await fade((p[0] || 'IN').toUpperCase(), p[1] || 'BLACK', num(p, 2, 500)); return false;

      case 'UI_DISP':
        await setUIHidden(/OFF/i.test(first), p[1]);
        return false;

      case 'BGM_PLAY': playBGM(first, p[1]); return false;
      case 'BGM_STOP': stopBGM(first); return false;
      case 'SE_PLAY': playSE('se', first); return false;
      case 'SE_STOP': case 'MOVIE_PLAY': case 'MOVIE_STOP': return false;
      case 'VOICE_PLAY': playVoice(first, false); return false;
      case 'VOICE_STOP': stopVoice(false); return false;
      case 'BG_VOICE_PLAY': playVoice(first, true); return false;
      case 'BG_VOICE_STOP': stopVoice(true); return false;

      case 'WAIT': await sleep(instant() ? 0 : Math.min(num(p, 0, 0) / S.speed, 1500)); return false;
      case 'PAUSE':
        recordFrame(S.pc - 1);
        await waitAdvance();
        S.pending = []; S.lastVoice = ''; S.name = ''; renderMessage();
        return false;

      case 'SPINE': {
        // SpineCommand: <SPINE>prefab,IN|OUT,fadeTime.  IN carga el prefab y
        // bloquea el interprete durante el fade; OUT lo retira.
        const mode = (p[1] || 'IN').trim().toUpperCase();
        const dur = Math.min(3000, effectMs(p[2] || 0));
        const eng = ensureSpine();
        if (!eng) { S.spine = first; renderSpine(); return false; }
        if (mode === 'OUT') {
          await eng.hide(dur);
          S.spine = null; S.spineAnim = '';
        } else {
          await eng.show(first, dur);
          S.spine = first; S.spineAnim = '';
          // En el APK el Spine vive en `_spineEv`, un root distinto de
          // `_eventCGRoot`.  Los guiones dejan el <EV> anterior activo cuando
          // entra un <SPINE> (no hay <EV_OUT>): las dos capas muestran el
          // MISMO personaje y el CG estatico tapa/ghostea la animacion.
          // StorySpineEV sustituye al CG, asi que aqui hacemos lo mismo.
          if (S.cg.length) {
            S.cg = []; S.cgNames = []; S.cgBand = 0; S.cgPrefab = '';
            renderCG();
          }
        }
        return false;
      }
      case 'SPINE_ANIMATOR': {
        // SpineAnimatorCommand selecciona el AnimationClip (un .skel por clip).
        const eng = ensureSpine();
        if (!eng) { S.spineAnim = first; renderSpine(); return false; }
        if (!eng.active) {
          const prefab = S.spine || findSpinePrefab();
          if (prefab) { await eng.show(prefab, 0); S.spine = prefab; }
        }
        await eng.play(first);
        S.spineAnim = first;
        return false;
      }

      case 'LABEL': case 'EXIT_STOP': case 'EXIT_STOP_END': case 'DEBUG_STOP':
      case 'SCREEN_SIZE': case 'MENU_BUTTON_CONTROL': case 'R-18':
      case 'GO_BATTLE': case 'GO_MAP': case 'GO_DEMO': case 'GO_ENDROLL':
        return false;
      case 'SCENARIO_END':
        S.playing = false; stopAllAudio(); releaseScene();
        notifySceneEnd();          // antes de que el bucle vea playing=false
        return true;

      case 'JUMP': case 'GO_LABEL': {
        const idx = S.labels[first];
        if (idx != null) S.pc = idx;
        return false;
      }
      case 'CHANGE_SCRIPT':
        setTimeout(() => loadScene(first), 0); S.playing = false; return true;
      case 'VALUE': S['v_' + first] = Number(p[1]) || 0; return false;
      case 'ADD_VALUE': S['v_' + first] = (S['v_' + first] || 0) + (Number(p[1]) || 0); return false;
      case 'SUB_VALUE': S['v_' + first] = (S['v_' + first] || 0) - (Number(p[1]) || 0); return false;
      case 'IF_VALUE': return false;
      case 'SELECT': { const items = p.filter(Boolean); if (items.length) showChoices(items); return items.length > 0; }
      default: return false;
    }
  }

  // UIDispStoryCommand._duration alimenta UIStoryPopup.HideUI/ViewUI, que
  // tweenean la opacidad del root de la UI con get_Speed().  Antes el visor
  // aplicaba el cambio en 0 ms aunque el guion pidiera 500 ms (4.065 casos).
  async function setUIHidden(v, ms) {
    S.uiHidden = v;
    const el = $('uiLayer'), dur = effectMs(ms || 0), gen = S.gen;
    el.classList.remove('hidden-ui');
    el.style.transition = dur > 0 ? `opacity ${dur}ms linear` : 'none';
    el.style.opacity = v ? '0' : '1';
    if (dur > 0) await sleep(dur);
    if (gen !== S.gen) return;
    el.style.transition = '';
    if (v) el.classList.add('hidden-ui');
    else el.style.opacity = '';
    $('offUIBoard').classList.toggle('hidden', !v);
  }

  // En los guiones la opcion va en linea:  textoVisible<SELECT> etiquetaDestino
  // (p. ej. 主音声<SELECT>主音声ルート).  La etiqueta de la derecha es un
  // <LABEL> del propio script; la de la izquierda es lo que ve el jugador.
  function selectLine(line) {
    const m = /^\s*(.*?)\s*<SELECT>\s*(.*?)\s*$/i.exec(line || '');
    return m ? { label: m[1], target: m[2] } : null;
  }

  function showChoices(items) {
    const el = $('choiceLayer');
    el.innerHTML = ''; el.classList.add('on');
    const bg = spriteUrl('Scene_choices_base');
    (items || []).map((x) => typeof x === 'string' ? { label: x, target: '' } : x)
      .forEach((c) => {
        const b = document.createElement('button');
        b.textContent = c.label;
        if (bg) b.style.backgroundImage = `url("${bg}")`;
        b.onclick = (e) => {
          e.stopPropagation(); el.classList.remove('on');
          const idx = c.target && S.labels[c.target];
          if (idx != null) S.pc = idx;
          // Si se eligio desde el propio bucle (avance rapido), S.running
          // sigue a true: se programa en el siguiente tick para que run()
          // no se descarte a si mismo.
          setTimeout(() => { S.playing = true; run(); }, 0);
        };
        el.appendChild(b);
      });
    // En avance rapido (saltar a una linea, o modo skip) nadie va a hacer
    // clic: se toma la primera ruta para que la reproduccion continue.
    if (instant()) {
      const first = el.querySelector('button');
      if (first) setTimeout(() => first.click(), 0);
    }
  }

  /* ------------------------------------------------------------- bucle */

  async function run() {
    if (S.running) return;
    const gen = S.gen;
    S.running = true;
    try {
      while (S.playing && S.gen === gen && S.pc < S.lines.length) {
        if (S.stopAt != null && S.pc >= S.stopAt) {
          // Se reproduce desde el principio a toda velocidad y, al llegar,
          // se vuelve al modo normal (con fades y esperas) sin cortar el bucle.
          S.stopAt = null;
          S.fastForward = false;
          setStatus(`Línea ${S.pc + 1} · reproducción normal`);
        }
        const i = S.pc++;
        const t = S.lines[i].trim();
        markLine(i);
        if (!t || t.startsWith('//')) continue;
        if (t.startsWith('</')) {
          // Cierre de GROUP.  Tres guiones llevan texto pegado al cierre,
          // p. ej. `</GROUP>全員`: el tag cierra el lote y el resto es mensaje.
          const gc = /^<\s*\/\s*GROUP\s*>(.*)$/i.exec(t);
          if (gc) {
            S.groupBatch = null;   // idempotente: los cierres huerfanos no hacen nada
            const tail = stripTags(gc[1] || '').trim();
            if (tail) { S.pending.push(tail); renderMessage(); }
          }
          continue;
        }
        // Varias lineas consecutivas con <SELECT> en linea forman UN unico
        // menu; el juego espera a que se elija una de ellas.
        const firstSel = selectLine(t);
        if (firstSel && firstSel.label) {
          const choices = [];
          let j = i;
          while (j < S.lines.length) {
            const sel = selectLine(S.lines[j].trim());
            if (!sel || !sel.label) break;
            choices.push(sel);
            j++;
          }
          S.pc = j;
          showChoices(choices);
          break;
        }
        const m = /^<([A-Z_0-9-]+)>(.*)$/.exec(t);
        if (m) { if (await exec(m[1], m[2].trim())) break; }
        else {
          const text = stripTags(t);
          if (text.trim()) { S.pending.push(text); renderMessage(); }
        }
        if (instant()) await sleep(0);
      }
      if (S.gen === gen && S.pc >= S.lines.length) {
        setStatus('Escena terminada');
        notifySceneEnd();          //也可能 SCENARIO_END ya lo hizo: bandera lo evita
      }
    } finally { S.running = false; }
  }

  /* ------------------------------------------------------------- carga */

  function reset(skipRelease) {
    if (!skipRelease) releaseScene();   // temporales de la sesion que termina
    S.gen += 1;
    S.playing = false; S.waiting = false; S.running = false;
    if (S.resume) S.resume();
    S.pc = 0; S.name = ''; S.pending = []; S.bg = null;
    S.cg = []; S.cgNames = []; S.cgBand = 0; S.cgPrefab = '';
    S.actors.clear(); S.spine = null; S.spineAnim = '';
    if (spineEngine) spineEngine.stop();   // cancela cargas/RAF pendientes
    S.frames = []; S.pageStart = 0; S.currentRow = -1;
    S.groupBatch = null; S.nextOrder = 0;
    S.stopAt = null; S.fastForward = false;
    // Skip es transitorio: NO debe arrastrarse a la escena siguiente.
    // Auto es una preferencia del usuario y SI se conserva.
    S.skip = false;
    syncToggleButtons();
    const sb = $('optSkip'); if (sb) sb.checked = false;
    S.transitionGen += 1; S.effectGen += 1;
    S.actorEls.clear();
    const tctx = $('transitionLayer').getContext('2d');
    tctx.clearRect(0, 0, 320, 180);
    // Cancelar cualquier flash/fade/quake en curso y limpiar sus capas.
    ['flashLayer', 'fadeLayer'].forEach((id) => {
      const el = $(id); el.style.transition = 'none'; el.style.opacity = '0';
    });
    clearQuake();
    $('cg').style.opacity = '1';
    $('message').textContent = ''; $('namePlate').textContent = '';
    $('bg').classList.remove('show');
    $('cg').innerHTML = ''; $('spine').innerHTML = '';
    $('actors').innerHTML = ''; $('stageNotice').classList.add('hidden');
    stopAllAudio();
    $('choiceLayer').classList.remove('on');
    $('optionsPanel').classList.add('hidden');
    $('logPopup').classList.add('hidden');
    $('thumbnail').classList.add('hidden');
    setUIHidden(false);
    renderActors(); renderAssets(); renderCG(); updateSeek();
  }

  let loadToken = 0;    // cada loadScene cancela la anterior

  async function loadScene(rawCode, stopAt) {
    const myToken = ++loadToken;
    const alive = () => myToken === loadToken;
    const code = rawCode.trim().replace(/\.(txt|json)$/i, '');
    if (!code) return;
    setStatus(`Cargando ${code}…`);
    let data;
    try {
      const r = await fetch(`/api/scene?code=${encodeURIComponent(code)}`);
      data = await r.json();
      if (data.error) throw new Error(data.error);
    } catch (e) { if (alive()) setStatus('Error: ' + e.message); return; }
    if (!alive()) return;
    stopAllAudio();             // cortar YA la escena anterior
    await releaseScene();       // espera a liberar la escena anterior
    if (!alive()) return;
    reset(true);                // (ya liberada: no repetir)
    await preloadScene(code);   // resuelve y descarga todo ANTES de reproducir
    if (!alive()) return;
    S.code = data.code; S.group = data.group; S.r18 = data.r18;
    S.lines = data.lines; S.pairs = data.pairs || [];
    S.assets.clear(); S.actorCache.clear();
    scanLabels(); buildTimeline();
    S.stopAt = stopAt == null ? null : Math.max(0, Math.min(stopAt, S.lines.length - 1));
    S.fastForward = S.stopAt != null;
    $('sceneCode').value = data.code + '.txt';
    setStatus(`${data.group === 'r18' ? 'R18' : 'Basic'} · ${S.lines.length} líneas · ${S.pairs.length} pares de capas`);
    $('stageNotice').classList.add('hidden');
    const proceed = await confirmPreloadIssues();
    if (!alive()) return;                 // cambio de escena mientras el aviso estaba abierto
    if (!proceed) {
      S.playing = false;
      setStatus(`Carga cancelada · ${S.preloadIssues.length} recursos no disponibles`);
      return;
    }
    S.playing = true;
    run();
  }

  /* ------------------------------------------------------------- eventos */

  $('loadForm').addEventListener('submit', (e) => {
    e.preventDefault(); $('bgmAudio').play().catch(() => {});
    loadScene($('sceneCode').value);
  });
  document.querySelectorAll('.examples button').forEach((b) => {
    b.addEventListener('click', () => {
      $('sceneCode').value = b.dataset.code;
      $('bgmAudio').play().catch(() => {});
      loadScene(b.dataset.code);
    });
  });
  $('stage').addEventListener('click', (e) => {
    if (e.target.closest('.iconbtn, .popup, .choices, #seekHit, #offUIBoard')) return;
    $('bgmAudio').play().catch(() => {});
    advance();
  });
  $('offUIBoard').addEventListener('click', (e) => { e.stopPropagation(); setUIHidden(false); });
  $('btnNext').addEventListener('click', advance);
  $('btnPrev').addEventListener('click', () => {
    if (!S.waiting || S.frames.length < 2) return;
    const f = S.frames[S.frames.length - 2];
    jumpToFrame(f);
  });

  const bindToggle = (id, setter, getter) => $(id).addEventListener('click', () => setter(!getter()));
  bindToggle('ctlAuto', setAuto, () => S.auto);
  bindToggle('ctlSkip', setSkip, () => S.skip);
  bindToggle('btnAuto', setAuto, () => S.auto);
  bindToggle('btnSkip', setSkip, () => S.skip);
  $('ctlLog').addEventListener('click', () => { renderLog(); $('logPopup').classList.toggle('hidden'); });
  $('btnLog').addEventListener('click', (e) => { e.stopPropagation(); renderLog(); $('logPopup').classList.toggle('hidden'); });
  // Modal: mientras el backlog este abierto, ningun clic/rueda/tecla llega
  // al reproductor.  Fase de captura para cortar antes que otros handlers.
  (function () {
    const lp = $('logPopup');
    const isOpen = () => !lp.classList.contains('hidden');
    const block = (e) => {
      if (!isOpen()) return;
      if (lp.contains(e.target)) return;   // controles del propio log
      e.stopImmediatePropagation();
      e.preventDefault();
    };
    ['pointerdown', 'mousedown', 'mouseup', 'click', 'dblclick', 'wheel'].forEach(
      (t) => document.addEventListener(t, block, true));
    document.addEventListener('keydown', (e) => {
      if (!isOpen()) return;
      if (e.key === 'Escape') {
        stopVoice(false); lp.classList.add('hidden');
        e.stopImmediatePropagation(); e.preventDefault(); return;
      }
      e.stopImmediatePropagation(); e.preventDefault();
    }, true);
  })();
  $('btnOption').addEventListener('click', (e) => { e.stopPropagation(); renderOptions(); $('optionsPanel').classList.toggle('hidden'); });
  $('btnHide').addEventListener('click', (e) => { e.stopPropagation(); setUIHidden(true); });
  $('exitBtn').addEventListener('click', (e) => {
    e.stopPropagation(); S.playing = false;
    releaseScene();             // suelta imagenes/audios/canvas al salir
    setStatus('Escena detenida · recursos liberados');
    // Volver al menu desde el que se abrio la escena:
    //  - Story  -> menu Story ( capitulos )
    //  - RPGX / TABA -> su rejilla de miniaturas
    if (window.__homeAPI) {
      window.__homeAPI.showPrevious();
    }
  });
  $('menuToggle').addEventListener('click', (e) => { e.stopPropagation(); setMenuOpen(!S.menuOpen); });
  $('chkBlur').addEventListener('change', renderCG);
  $('chkDebug').addEventListener('change', toggleDebug);
  $('seekHit').addEventListener('click', (e) => {
    e.stopPropagation();
    const rect = $('seekHit').getBoundingClientRect();
    const p = (e.clientX - rect.left) / rect.width;
    jumpToFrame(S.frames[Math.round(p * (S.frames.length - 1))]);
  });
  $('seekHit').addEventListener('mousemove', (e) => {
    const rect = $('seekHit').getBoundingClientRect();
    showThumbnail((e.clientX - rect.left) / rect.width);
  });
  $('seekHit').addEventListener('mouseleave', () => $('thumbnail').classList.add('hidden'));
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return;
    if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowRight') { e.preventDefault(); advance(); }
    if (e.code === 'KeyH') setUIHidden(!S.uiHidden);
    if (e.code === 'KeyA') setAuto(!S.auto);
    if (e.code === 'KeyS') setSkip(!S.skip);
  });

  // Puente para la interfaz de inicio (home.js): carga una escena informando
  // del progreso de la precarga y mantiene el historial de la sesion.
  const history = [];
  let onSceneEnd = null;   // lo fija home.js cuando entra en modo Story
  let playingBlocked = false;  // el aviso de recursos decide si se reproduce
  let endNotified = false;     // evita avisar dos veces al terminar

  // Avisar una sola vez por escena, tanto si acaba con <SCENARIO_END> como
  // si se agotan las lineas sin ese comando.
  function notifySceneEnd() {
    if (endNotified) return;
    endNotified = true;
    if (typeof onSceneEnd === 'function') onSceneEnd(S.code);
  }
  window.__viewerAPI = {
    load: async (code, onProgress) => {
      const report = (p, label, cap) => { if (onProgress) onProgress(p, label, cap); };
      report(4, `Cargando escena ${code}`, 8);
      const r = await fetch('/api/scene?code=' + encodeURIComponent(code));
      const data = await r.json();
      if (data.error) throw new Error(data.error);
      report(10, 'Resolviendo bundles', 50);   // inicio de la fase del 50%
      stopAllAudio();
      await releaseScene();
      report(20, 'Liberando escena anterior');
      reset(true);
      // Un solo contador MONOTONICO: resolucion y precarga estan solapadas,
      // asi que cualquier reporte posterior nunca puede bajar el valor.
      let shownPct = 0;
      preloadProgress = (pct, label) => {
        const v = Math.max(shownPct, Math.min(88, pct));
        if (v === shownPct && pct <= 50) return;  // evitar duplicados
        shownPct = v;
        report(v, label || 'Precargando recursos', v <= 50 ? 50 : 88);
      };
      try {
        const hadSpine = await preloadScene(code);
        preloadCap = 100;
        report(92, hadSpine ? 'Preparando Spine' : 'Preparando escena', 94);
      }
      finally { preloadProgress = null; }
      S.code = data.code; S.group = data.group; S.r18 = data.r18;
      S.lines = data.lines; S.pairs = data.pairs || [];
      S.assets.clear(); S.actorCache.clear();
      scanLabels(); buildTimeline();
      S.stopAt = null; S.fastForward = false;
      endNotified = false;
      $('sceneCode').value = data.code + '.txt';
      if (!history.includes(data.code)) history.push(data.code);
      // NUNCA arrancar la reproduccion desde load(): la interfaz decide
      // cuando ocultar la pantalla de carga (o mostrar el aviso de recursos)
      // y entonces llama a play().  Si se arrancara aqui, el primer BGM
      // sonaria mientras la pantalla de carga aun sigue visible.
      report(96, 'Preparando reproducción', 98);
      S.playing = false;
      report(100, 'Listo');
      return { issues: S.preloadIssues.slice() };
    },
    setPlayingBlocked: (v) => { playingBlocked = !!v; },
    get canvasFixed() { return fixedCanvas; },
    get translatorMode() { return S.translatorMode; },
    setCanvasMode, toggleCanvasMode, setTranslatorMode,
    play: () => {
      if (S.playing || !S.lines.length) return;
      S.playing = true; run();
    },
    history: () => history.slice(),
    setOnSceneEnd: (fn) => { onSceneEnd = fn || null; },
    jumpTo: (line) => {
      const f = S.frames.find((x) => x.line >= line) || S.frames[S.frames.length - 1];
      if (f) jumpToFrame(f);
      return f ? f.line : -1;
    },
    stop: () => {
      S.playing = false;
      stopAllAudio();
      releaseScene();
    },
    // Fuerza al SW a soltar las caches de texturas y regenerar los PNG;
    // util si una decodificacion puntual dejo una imagen corrupta.
    clearImageCache: () => new Promise((resolve) => {
      const sw = navigator.serviceWorker && navigator.serviceWorker.controller;
      if (!sw) { resolve(false); return; }
      const ch = new MessageChannel();
      ch.port1.onmessage = () => resolve(true);
      sw.postMessage({ __clearImageCache: 1 }, [ch.port2]);
      setTimeout(() => resolve(true), 3000);
    }),
  };

  async function init() {
    window.__adv = S;   // inspeccion tecnica desde la consola
    try {
      const tm = localStorage.getItem('rpgx.translatorMode');
      S.translatorMode = tm === null ? true : tm === '1';   // activo por defecto
      S.translatorTextSize = +(localStorage.getItem('rpgx.translatorTextSize') || 18);
      if (!S.translatorTextSize || S.translatorTextSize < 10 || S.translatorTextSize > 28) S.translatorTextSize = 18;
    } catch (e) {}
    document.body.classList.toggle('translator-mode', S.translatorMode);
    // Se borra cualquier ajuste manual antiguo para que no pueda afectar
    // a la reproduccion ni a futuras cargas.
    try { localStorage.removeItem('rpgx_expr_offsets'); } catch (e) {}
    window.addEventListener('pagehide', releaseScene);
    window.addEventListener('beforeunload', releaseScene);
    applyCanvasMode(); fitStage(); renderAssets(); renderActors();
    await initUI();
    const [a, b] = await Promise.all([
      fetch('/api/scenes?q=c001').then((r) => r.json()),
      fetch('/api/scenes?q=_r18').then((r) => r.json()),
    ]);
    const list = [...new Set([...(a.scenes || []), ...(b.scenes || [])])].slice(0, 300);
    $('sceneList').innerHTML = list.map((s) => `<option value="${esc(s)}.txt"></option>`).join('');
    const st = await (await fetch('/api/status')).json();
    setStatus(`${st.scenes} escenas · ${st.bundles} bundles · ${Object.keys(S.UI.sprites).length} sprites de UI`);
  }
  init();
})();
