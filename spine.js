/* ---------------------------------------------------------------------------
 * Motor de EV animados (Spine 3.6.34) para el visor.
 *
 * El APK usa StorySpineEV + SkeletonAnimator: <SPINE> carga un prefab con un
 * atlas, varias paginas de textura y un .skel por animacion; <SPINE_ANIMATOR>
 * selecciona el AnimationClip.  Los binarios son Spine 3.6 (strings inline),
 * asi que se usa el lector propio spine36binary.js sobre el modelo de datos
 * del runtime spine-ts 3.8 (enums identicos).  Ver spine_test.html.
 * ------------------------------------------------------------------------- */
(function (global) {
  'use strict';

  var LIBS = [window.__BASE__ + 'lib/spine-canvas38.js', window.__BASE__ + 'lib/spine36binary.js'];
  var libsPromise = null;

  // --- Colocacion del EV animado (datos del APK + registro de imagen) -------
  // El bundle del prefab trae 6 GameObjects: la raiz con StorySpineEV
  // (BaseDepth=5, kInitLocalScale=100), 5 hijos (uno por .skel) con
  // SkeletonAnimation, Animator y SkeletonDataAsset(scale=0.01).  TODOS los
  // transforms estan en (0,0,0) con escala 1, y UIStoryPopup instancia el
  // prefab bajo `kInstantiateRoot` que tambien esta en (0,0,0).  Los huesos
  // raiz de los 50 .skel medidos estan en (0,0): el juego dibuja desde el
  // ORIGEN del skeleton con escala fija y recorta con la camara; NO centra
  // el bounding box.
  //
  // Antes este motor hacia `translate(-off - size/2)` en cada activate(),
  // es decir recentraba por bounds.  El centro del bounding box varia segun
  // el prefab (de -158 a +99 en X, -47 a +55 en Y) e incluso entre
  // animaciones del MISMO prefab (Akiyama: +60 -> -26), asi que unos EV
  // salian bien y otros desplazados, con saltos al cambiar de clip.
  //
  // Registro contra el CG estatico de 10 escenas (analysis/probe/
  // spine_position_probe.json): con origen fijo TODOS coinciden en offset
  // (0,0); con centrado por bounds cada prefab pide un offset distinto,
  // proporcional a scale*centroBounds (signo invertido en Y por el eje de
  // Spine).  Barrido de escala (spine_scale_fine.json): minimo limpio en
  // 0.75 en los 10 casos.
  var SPINE_SCALE = 0.75;
  // Corrimiento global medido: 0,0 (ver spine_offset_fine.json).  Se deja
  // setOffset()/los sliders de Opciones para ajustes manuales puntuales.
  var SPINE_OX = 0, SPINE_OY = 0;

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = function () { reject(new Error('No se pudo cargar ' + src)); };
      document.head.appendChild(s);
    });
  }
  function loadLibs() {
    if (!libsPromise) {
      libsPromise = (async function () {
        for (var i = 0; i < LIBS.length; i++) {
          if (i === 0 && global.spine && global.spine.canvas) continue;
          if (i === 1 && global.spine && global.spine.SkeletonBinary36) continue;
          await loadScript(LIBS[i]);
        }
        if (!global.spine || !global.spine.SkeletonBinary36 || !global.spine.canvas) {
          throw new Error('Runtime Spine incompleto');
        }
        return global.spine;
      })().catch(function (e) { libsPromise = null; throw e; });
    }
    return libsPromise;
  }

  function fetchText(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + url);
      return r.text();
    });
  }
  function fetchBuffer(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + url);
      return r.arrayBuffer();
    });
  }
  function loadImage(url) {
    return new Promise(function (resolve, reject) {
      var im = new Image();
      im.onload = function () { resolve(im); };
      im.onerror = function () { reject(new Error('Imagen ' + url)); };
      im.src = url;
    });
  }
  function basename(p) { return String(p).split(/[\\/]/).pop(); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function Engine(host) {
    this.host = host;
    this.canvas = document.createElement('canvas');
    this.canvas.width = 1280;
    this.canvas.height = 720;
    this.canvas.className = 'spine-canvas';
    this.ctx = this.canvas.getContext('2d');
    this.token = 0;
    this.raf = 0;
    this.frames = 0;
    this.last = 0;
    this.manifest = null;
    this.atlas = null;
    this.loader = null;
    this.skelCache = new Map();
    this._loaders = {};
    // Prefabs ya "calentados" en la precarga: manifest + atlas + texturas +
    // SkeletonData de TODOS sus .skel.  Asi <SPINE> no parsea nada en vivo.
    this.prep = new Map();
    this.skeleton = null;
    this.state = null;
    this.renderer = null;
    this.fit = 0;
    this.fitFull = 0;
    this.userScale = null;
    this.ox = SPINE_OX;
    this.oy = SPINE_OY;
    // UIStoryPopup.ShowStillBand / kStillCGObj: dos franjas negras de 160 px
    // que limitan el area visible del EV a 960x720, igual que en los CG
    // estaticos.  El skeleton se dibuja en 1280x720 y se recorta con estas
    // bandas (no se reescala el canvas).
    this.band = 160;
    // Super-muestreo para capturas: el renderer de canvas recorta cada
    // triangulo y deja costuras de 1 px que no existen en Unity.  Dibujar a
    // 2-3x y dejar que el navegador reduzca a 1280x720 las suaviza.
    this.renderScale = 1;
    this.bandEls = [];
    this.offset = null;   // bounds de setup pose: solo diagnostico
    this.size = null;
    // 'origin' = como el juego (raiz del skeleton en el centro del stage).
    // 'bounds' = comportamiento antiguo del visor, util para comparar.
    this.placement = 'origin';
    this.name = '';
    this.anim = '';
    this.skelName = '';
    this.error = '';
    this.active = false;
    global.__spine = this;       // inspeccion tecnica desde la consola
  }

  Engine.prototype.makeBands = function () {
    this.bandEls = [];
    if (!this.band) return;
    for (var side of ['left', 'right']) {
      var b = document.createElement('div');
      b.className = 'spineband ' + side;
      b.style.width = this.band + 'px';
      this.host.appendChild(b);
      this.bandEls.push(b);
    }
  };
  Engine.prototype.setBands = function (px) {
    var n = Math.max(0, Math.min(320, Number(px) || 0));
    this.band = n;
    this.bandEls.forEach(function (b) { b.remove(); });
    if (this.active) this.makeBands();
  };

  Engine.prototype.info = function () {
    return {
      active: this.active, name: this.name, anim: this.anim, skel: this.skelName,
      frames: this.frames, fit: this.fit, fitFull: this.fitFull,
      scale: this.userScale != null ? this.userScale : SPINE_SCALE,
      placement: this.placement, offset: [this.ox, this.oy],
      band: this.band, renderScale: this.renderScale, error: this.error,
      bounds: this.offset ? [this.offset.x, this.offset.y, this.size.x, this.size.y] : null,
      bones: this.skeleton ? this.skeleton.data.bones.length : 0,
      slots: this.skeleton ? this.skeleton.data.slots.length : 0,
      regions: this.atlas ? this.atlas.regions.length : 0,
      pages: this.manifest ? this.manifest.pages.length : 0,
      prepared: this.prep.size,
      animations: this.skeleton ? this.skeleton.data.animations.map(function (a) { return a.name; }) : [],
    };
  };

  Engine.prototype.placeholder = function (msg, bad) {
    this.host.innerHTML = '<div class="spine-placeholder">' + String(msg).replace(/[&<>]/g, '') + '</div>';
    if (bad) this.host.firstChild.classList.add('err');
  };

  Engine.prototype.stop = function () {
    this.token++;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.ctx.clearRect(0, 0, 1280, 720);
    this.host.innerHTML = '';
    this.bandEls = [];
    this.skeleton = null;
    this.state = null;
    this.active = false;
    this.name = '';
    this.anim = '';
    this.skelName = '';
    this.fit = 0;
  };

  Engine.prototype.loadManifest = async function (name) {
    var j = await fetch('/api/spine?name=' + encodeURIComponent(name)).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
    if (!j || !j.available || !j.pages || !j.pages.length || !j.skeletons.length) {
      throw new Error('Prefab Spine no disponible: ' + name);
    }
    this.manifest = j;
    return j;
  };

  Engine.prototype.ensureRenderer = function (S) {
    if (!this.renderer) {
      this.renderer = new S.canvas.SkeletonRenderer(this.ctx);
      this.renderer.triangleRendering = true;
    }
    return this.renderer;
  };

  Engine.prototype.buildAtlas = async function (S, j) {
    var text = await fetchText(j.atlas);
    var textures = {};
    await Promise.all(j.pages.map(async function (p) {
      var im = await loadImage(p.url);
      var tex = new S.canvas.CanvasTexture(im);
      textures[basename(p.name)] = tex;
      if (p.atlasName) textures[basename(p.atlasName)] = tex;
    }));
    var atlas = new S.TextureAtlas(text, function (path) {
      return textures[basename(path)] || textures[path];
    });
    return { atlas: atlas, loader: new S.AtlasAttachmentLoader(atlas),
             textures: textures };
  };

  Engine.prototype.loadAtlas = async function (S) {
    if (this.atlas && this.manifest) return;
    var built = await this.buildAtlas(S, this.manifest);
    this.atlas = built.atlas;
    this.loader = built.loader;
    this._textures = built.textures;
    this.ensureRenderer(S);
  };

  // ------------------------------------------------------------------
  // Precalentamiento.  El retardo que se veia al llegar a <SPINE> no era la
  // descarga (eso ya lo hacia /api/preload) sino construir el atlas con sus
  // texturas y, sobre todo, parsear los .skel binarios.  Aqui se hace todo
  // antes de que empiece la escena y se guarda por prefab.
  Engine.prototype.prepare = async function (names) {
    var S = await loadLibs();
    var out = { prepared: 0, skeletons: 0, errors: [] };
    if (!names || !names.length) return out;
    for (var i = 0; i < names.length; i++) {
      var name = names[i];
      try {
        if (this.prep.has(name)) { out.prepared++; continue; }
        var j = await fetch('/api/spine?name=' + encodeURIComponent(name)).then(function (r) {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.json();
        });
        if (!j || !j.available || !j.pages.length || !j.skeletons.length) {
          out.errors.push(name + ': sin manifiesto');
          continue;
        }
        var built = await this.buildAtlas(S, j);
        this.ensureRenderer(S);
        // Guardar el manifest/host antes de loaderFor: necesita this.manifest
        // para resolver atlas alternativos del mismo bundle.
        var prevManifest = this.manifest, prevAtlas = this.atlas, prevLoader = this.loader;
        this.manifest = j; this.atlas = built.atlas; this.loader = built.loader;
        var cache = new Map();
        for (var k = 0; k < j.skeletons.length; k++) {
          var sk = j.skeletons[k];
          var buf = await fetchBuffer(sk.url);
          var loader = await this.loaderFor(S, sk);
          var bin = new S.SkeletonBinary36(loader);
          bin.scale = 1;
          cache.set(sk.url, bin.readSkeletonData(new Uint8Array(buf)));
        }
        this.manifest = prevManifest; this.atlas = prevAtlas; this.loader = prevLoader;
        this.prep.set(name, { manifest: j, atlas: built.atlas,
                              loader: built.loader, textures: built.textures,
                              skelCache: cache });
        out.prepared++;
        out.skeletons += cache.size;
        while (this.prep.size > 8) {
          this.prep.delete(this.prep.keys().next().value);
        }
      } catch (e) {
        out.errors.push(name + ': ' + (e.message || String(e)));
      }
    }
    return out;
  };

  Engine.prototype.loaderFor = async function (S, skel) {
    // Un bundle puede traer varios atlas/skeletons.  Cada skeleton debe
    // resolverse contra SU atlas; usar el global daba "Region not found".
    var url = skel.atlas || (this.manifest && this.manifest.atlas);
    if (!this._loaders) this._loaders = {};
    if (this._loaders[url]) return this._loaders[url];
    var manifest = this.manifest;
    if (url === manifest.atlas) {
      if (!this.loader) await this.loadAtlas(S);
      return this.loader;
    }
    var pages = skel.pages || [];
    var text = await fetchText(url);
    var textures = {};
    await Promise.all(pages.map(async function (p) {
      var im = await loadImage(p.url);
      var tex = new S.canvas.CanvasTexture(im);
      // El atlas nombra la pagina 'Foo.png'; el archivo guardado puede
      // llevar prefijo para no colisionar con otro atlas del mismo bundle.
      textures[basename(p.name)] = tex;
      if (p.atlasName) textures[basename(p.atlasName)] = tex;
    }));
    var atlas = new S.TextureAtlas(text, function (path) {
      return textures[basename(path)] || textures[path];
    });
    this._loaders[url] = new S.AtlasAttachmentLoader(atlas);
    return this._loaders[url];
  };

  Engine.prototype.loadSkel = async function (S, skel) {
    if (this.skelCache.has(skel.url)) return this.skelCache.get(skel.url);
    var buf = await fetchBuffer(skel.url);
    var loader = await this.loaderFor(S, skel);
    var bin = new S.SkeletonBinary36(loader);
    bin.scale = 1;
    var data = bin.readSkeletonData(new Uint8Array(buf));
    this.skelCache.set(skel.url, data);
    return data;
  };

  Engine.prototype.resolveSkel = async function (S, anim) {
    var j = this.manifest;
    var found = null;
    var low = String(anim).toLowerCase();
    var hit = j.animMap && j.animMap[anim];
    if (!hit) {
      // Los guiones mezclan EV1_Idle_01 / EV1_idle_01; los AnimationClip del
      // bundle solo usan una de las dos formas.
      var k = Object.keys(j.animMap || {}).find(function (x) { return x.toLowerCase() === low; });
      if (k) hit = j.animMap[k];
    }
    if (hit) found = j.skeletons.find(function (s) { return s.name === hit; });
    // Si el mapa del servidor no acerto, buscar la animacion dentro de cada
    // .skel (solo se leen los que hagan falta y se cachean).
    if (!found) {
      for (var i = 0; i < j.skeletons.length; i++) {
        var d = await this.loadSkel(S, j.skeletons[i]);
        if (d.animations.some(function (a) { return a.name.toLowerCase() === low; })) {
          found = j.skeletons[i];
          j.animMap[anim] = found.name;
          break;
        }
      }
    }
    return found || j.skeletons[0];
  };

  Engine.prototype.activate = async function (S, anim, token) {
    var skel = await this.resolveSkel(S, anim);
    if (token !== this.token) return;
    var data = await this.loadSkel(S, skel);
    if (token !== this.token) return;

    var sk = new S.Skeleton(data);
    sk.setToSetupPose();
    sk.updateWorldTransform();
    var off = new S.Vector2(), size = new S.Vector2();
    sk.getBounds(off, size);
    this.size = size;
    // Escala ABSOLUTA del juego (kInitLocalScale): no depende de los bounds
    // ni de la variante, de modo que cambiar de animacion o de prefab no
    // produce saltos de tamano.  Los bounds se conservan SOLO para `info()`;
    // el dibujo usa el origen del skeleton, igual que el APK.
    // fitFull queda como diagnostico: era el factor que encajaba todo el
    // bounding box en pantalla (el primer intento de este visor).
    this.fitFull = Math.min(1280 / (size.x || 1), 720 / (size.y || 1), 2);
    this.fit = this.userScale != null ? this.userScale : SPINE_SCALE;

    var stateData = new S.AnimationStateData(data);
    var st = new S.AnimationState(stateData);
    var low = String(anim).toLowerCase();
    var match = data.animations.find(function (a) { return a.name.toLowerCase() === low; });
    var playName = match ? match.name : (data.animations[0] && data.animations[0].name);
    if (playName) st.setAnimation(0, playName, true);

    this.skeleton = sk;
    this.state = st;
    this.offset = off;
    this.size = size;
    this.skelName = skel.name;
    this.anim = playName || anim;
    this.last = 0;
  };

  Engine.prototype.frame = function (t) {
    if (!this.active || !this.skeleton) return;
    var dt = this.last ? Math.min((t - this.last) / 1000, 0.05) : 0;
    this.last = t;
    var S = global.spine;
    if (this.state) {
      this.state.update(dt);
      this.state.apply(this.skeleton);
    }
    this.skeleton.updateWorldTransform();
    var ctx = this.ctx, sc = this.fit;
    ctx.setTransform(this.renderScale, 0, 0, this.renderScale, 0, 0);
    ctx.clearRect(0, 0, 1280, 720);
    ctx.save();
    ctx.translate(640 + this.ox, 360 + this.oy);
    ctx.scale(sc, -sc);                       // Spine usa Y hacia arriba
    // El origen (0,0) del skeleton es el centro del stage: el juego no
    // recentra.  Solo en modo diagnostico 'bounds' se aplica el corrimiento
    // del bounding box que causaba los desplazamientos por prefab.
    if (this.placement === 'bounds' && this.offset && this.size) {
      ctx.translate(-this.offset.x - this.size.x / 2,
                    -this.offset.y - this.size.y / 2);
    }
    this.renderer.draw(this.skeleton);
    ctx.restore();
    this.frames++;
    this.raf = requestAnimationFrame(this.frame.bind(this));
  };

  Engine.prototype.start = function () {
    if (!this.raf) this.raf = requestAnimationFrame(this.frame.bind(this));
  };

  Engine.prototype.show = async function (name, ms) {
    var token = ++this.token;
    var self = this;
    var job = (async () => {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.error = '';
    this.name = name;
    var ready = this.prep.get(name) || null;
    if (!ready) this.placeholder('Cargando Spine · ' + name);
    try {
      var S = await loadLibs();
      if (token !== this.token) return false;
      var j;
      if (ready) {
        // Todo preparado en la precarga: solo se enganchan las referencias.
        j = ready.manifest;
        this.manifest = j;
        this.atlas = ready.atlas;
        this.loader = ready.loader;
        this._textures = ready.textures;
        this.skelCache = ready.skelCache;
        this.ensureRenderer(S);
      } else {
        // Un prefab distinto invalida atlas y cache de skeletons.  Se crea
        // un Map nuevo (no .clear()) para no destruir un prep ya calentado.
        if (this.manifest && this.manifest.name !== name) {
          this.manifest = null; this.atlas = null; this.fit = 0;
          this.skelCache = new Map(); this._loaders = {};
        }
        j = await this.loadManifest(name);
        if (token !== this.token) return false;
        await this.loadAtlas(S);
        if (token !== this.token) return false;
      }
      var anim = (j.animMap && Object.keys(j.animMap)[0]) || (j.clips && j.clips[0]) || '';
      await this.activate(S, anim, token);
      if (token !== this.token) return false;

      this.host.innerHTML = '';
      // releaseScene() reduce el canvas a 1x1 para liberar memoria; aqui
      // hay que devolverle su tamano antes de dibujar o no se ve nada.
      if (this.canvas.width !== 1280 * this.renderScale ||
          this.canvas.height !== 720 * this.renderScale) {
        this.canvas.width = 1280 * this.renderScale;
        this.canvas.height = 720 * this.renderScale;
      }
      this.host.appendChild(this.canvas);
      this.makeBands();
      this.active = true;
      this.canvas.style.opacity = ms > 0 ? '0' : '1';
      this.start();
      if (ms > 0) {
        this.canvas.animate([{ opacity: 0 }, { opacity: 1 }],
          { duration: ms, easing: 'linear', fill: 'forwards' });
        await sleep(ms);
        if (token !== this.token) return false;
        this.canvas.style.opacity = '1';
      }
      return true;
    } catch (e) {
      if (token !== this.token) return false;
      this.error = e.message || String(e);
      this.active = false;
      this.placeholder('Spine no disponible · ' + this.error, true);
      console.warn('[spine]', e);
      return false;
    }
    })();
    this.showing = job;
    try { return await job; }
    finally { if (this.showing === job) this.showing = null; }
  };

  Engine.prototype.play = async function (anim) {
    // Si un show() sigue en curso (por ejemplo SPINE y SPINE_ANIMATOR dentro
    // del mismo <GROUP>), esperar a que termine antes de cambiar de clip.
    // El juego encadena Start() de SpineCommand y de SpineAnimatorCommand,
    // por lo que el animador siempre ve el prefab ya instanciado.
    if (this.showing) await this.showing;
    if (!this.active || !this.name) {
      // <SPINE_ANIMATOR> antes de <SPINE>: se carga el ultimo prefab conocido.
      return false;
    }
    var token = this.token;
    try {
      var S = await loadLibs();
      await this.activate(S, anim, token);
      return true;
    } catch (e) {
      this.error = e.message || String(e);
      console.warn('[spine] animacion', anim, e);
      return false;
    }
  };

  Engine.prototype.hide = async function (ms) {
    var token = ++this.token;
    if (!this.active) { this.stop(); return; }
    if (ms > 0) {
      this.canvas.animate([{ opacity: 1 }, { opacity: 0 }],
        { duration: ms, easing: 'linear', fill: 'forwards' });
      await sleep(ms);
    }
    if (token !== this.token) return;
    this.stop();
  };

  Engine.prototype.setScale = function (v) {
    var n = Number(v);
    if (!isFinite(n) || n <= 0) return;
    this.userScale = n;
    this.fit = n;
    this.last = 0;
  };
  Engine.prototype.setOffset = function (x, y) {
    this.ox = Number(x) || 0;
    this.oy = Number(y) || 0;
  };
  Engine.prototype.setPlacement = function (mode) {
    this.placement = mode === 'bounds' ? 'bounds' : 'origin';
  };
  Engine.prototype.setRenderScale = function (k) {
    k = Math.max(1, Math.min(4, Number(k) || 1));
    if (k === this.renderScale) return;
    this.renderScale = k;
    this.canvas.width = 1280 * k;
    this.canvas.height = 720 * k;
    this.canvas.style.width = '1280px';
    this.canvas.style.height = '720px';
  };
  Engine.prototype.clearCache = function () {
    // `prep` se conserva (maximo 8 prefabs, ver prepare) para que saltar a
    // otra linea de la misma escena no obligue a reparsar los .skel.
    this.skelCache = new Map();
    this._loaders = {};
    this._textures = null;
    this.atlas = null;
    this.loader = null;
    this.manifest = null;
  };

  global.SpineEV = {
    create: function (host) { return new Engine(host); },
    loadLibs: loadLibs,
    setScale: function (v) { SPINE_SCALE = Number(v) || SPINE_SCALE; },
    getScale: function () { return SPINE_SCALE; },
    defaultScale: 0.75,
  };
})(window);
