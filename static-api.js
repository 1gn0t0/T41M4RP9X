/* Generado por export_static.py: adapta el visor a un hosting sin servidor. */
(function () {
  var M = {"/api/ui": "/T41M4RP9X/data/api/ui.json", "/api/ui?q=c001": "/T41M4RP9X/data/api/ui.json", "/api/ui?q=_r18": "/T41M4RP9X/data/api/ui.json"};
  var BASE = "/T41M4RP9X/";
  window.__BASE__ = BASE;
  window.__BROWSER_ASSETS__ = true;
  window.__BUILD__ = {version: 'v13', stamp: '294d2540666e', base: BASE,
                      browserAssets: true, urlMap: Object.keys(M).length};
  console.log('[RPGX v13] shim cargado',
    JSON.stringify(window.__BUILD__), 'href=' + location.href);
  var origFetch = window.fetch.bind(window);
  function mapped(u) {
    var s = String(u);
    var swReady = !!window.__SW_READY__;
    if (M[s]) return M[s];
    // Normaliza /api/x?a=1&b=2 y variantes de codificacion.
    try {
      var p = new URL(s, location.href);
      // Las URLs relativas (data/scenes.json) se resuelven ya con BASE:
      // quitarlo para que las comparaciones funcionen igual en root y en
      // project site.
      var path = p.pathname;
      if (BASE && path.indexOf(BASE) === 0) path = '/' + path.slice(BASE.length);
      var key = path + (p.search || '');
      if (M[key]) return M[key];
      if (path === '/api/release') return null;
      if (path === '/api/preload_stream') {
        var code = p.searchParams.get('code') || '';
        return navigator.serviceWorker && navigator.serviceWorker.controller
          ? BASE + '__preload__/' + encodeURIComponent(code)
          : '__EMPTY_STREAM__';
      }
      // El orden Story se genera en el SW desde el bundle de tablas del repo
      // de assets.  Antes de que el SW controle la pagina se responde [] para
      // que funcione incluso si el JSON de respaldo no esta publicado.
      if (path.indexOf('/api/story-order') === 0 || path === '/data/story_order.json') {
        return navigator.serviceWorker && navigator.serviceWorker.controller
          ? BASE + '__storyorder__'
          : '__EMPTY_STORY_ORDER__';
      }
      if (path === '/api/preload') return '__EMPTY_PRELOAD__';
      if (path === '/api/blobmeta') {
        var kind = p.searchParams.get('kind') || '', name = p.searchParams.get('name') || '';
        return BASE + 'data/static/blob/' + kind + '_' + name + '.json';
      }
      if (path === '/api/actor') {
        return navigator.serviceWorker && navigator.serviceWorker.controller
          ? BASE + '__actorman__/' + encodeURIComponent(p.searchParams.get('name') || '')
          : '__ACTOR_MANIFEST__/' + encodeURIComponent(p.searchParams.get('name') || '');
      }
      if (path === '/api/evlayers') {
        // El SW reconstruye las capas NGUI del prefab EV del mismo modo que
        // server.py::ev_manifest (base 960x720 + capas parciales).  Antes el
        // shim sintetizaba una sola capa y el visor estiraba un sprite
        // parcial (p.ej. 224x232) a pantalla completa.
        return swReady
          ? BASE + '__evlayers__/' + encodeURIComponent(p.searchParams.get('name') || '')
          : '__EV_MANIFEST__/' + encodeURIComponent(p.searchParams.get('name') || '');
      }
      if (path === '/api/evsprite') {
        return swReady
          ? BASE + '__evsprite__/' + encodeURIComponent(p.searchParams.get('bundle') || '') +
            '/' + encodeURIComponent(p.searchParams.get('sprite') || '')
          : 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
      }
      if (path === '/api/blob') {
        var kind = p.searchParams.get('kind') || '', name = p.searchParams.get('name') || '';
        return BASE + '__bundle__/' + encodeURIComponent(kind) + '/' +
               encodeURIComponent(name);
      }
      if (path === '/api/spine') {
        return navigator.serviceWorker && navigator.serviceWorker.controller
          ? BASE + '__spineman__/' + encodeURIComponent(p.searchParams.get('name') || '')
          : '__EMPTY_SPINE__';
      }
      if (path === '/api/transitionmask') {
        return BASE + '__mask__/' + encodeURIComponent(p.searchParams.get('code') || '') +
               '/' + encodeURIComponent(p.searchParams.get('dir') || 'IN');
      }
      // Solo usar el SW cuando sabemos que es el nuevo (flag puesto tras
      // verificar su stamp).  Si no, responder vacio: evita el HTML 404
      // de un SW viejo que no intercepta __scene__/__scenes__.
      if (path === '/api/status') {
        // Lo genera el SW desde el indice remoto; sin SW todavia, estado vacio.
        return swReady ? BASE + '__status__' : '__EMPTY_STATUS__';
      }
      if (path === '/api/scene') {
        var code = p.searchParams.get('code') || '';
        return swReady ? BASE + '__scene__/' + encodeURIComponent(code)
                       : '__EMPTY_SCENE__';
      }
      if (path === '/api/scenes' || path === '/data/scenes.json') {
        return swReady ? BASE + '__scenes__' : '__EMPTY_SCENES__';
      }
    } catch (e) {}
    // En GitHub Pages project site todo cuelga de /<repo>/.
    if (BASE && s.charAt(0) === '/' && s.indexOf(BASE) !== 0) return BASE + s.slice(1);
    return s;
  }
  window.fetch = function (u, o) {
    var m = mapped(u);
    if (m === null) return Promise.resolve(new Response('{"removed":0}', {
      status: 200, headers: {'Content-Type': 'application/json'}}));
    // Primera visita: el SW todavia no controla la pagina.  Devolver
    // datos vacios para no mostrar un error de JSON antes de la recarga.
    if (m === '__EMPTY_SCENES__') {
      return Promise.resolve(new Response('{}', {
        status: 200, headers: {'Content-Type': 'application/json'}}));
    }
    if (m === '__EMPTY_STATUS__') {
      return Promise.resolve(new Response(JSON.stringify({
        scenes: 0, bundles: 0, cachedBundles: 0, cdn: '', static: true}), {
        status: 200, headers: {'Content-Type': 'application/json'}}));
    }
    if (m === '__EMPTY_STORY_ORDER__') {
      return Promise.resolve(new Response('[]', {
        status: 200, headers: {'Content-Type': 'application/json'}}));
    }
    if (m === '__EMPTY_SCENE__') {
      return Promise.resolve(new Response(JSON.stringify({
        code: '', group: 'basic', r18: false, lines: [], pairs: []}),
        {status: 200, headers: {'Content-Type': 'application/json'}}));
    }
    // Precarga vacia: los assets se resuelven bajo demanda en el SW.
    if (m === '__EMPTY_SPINE__') {
      return Promise.resolve(new Response(JSON.stringify({available: false,
        pages: [], skeletons: [], clips: [], animMap: {}}), {
        status: 200, headers: {'Content-Type': 'application/json'}}));
    }
    if (m === '__EMPTY_PRELOAD__') {
      return Promise.resolve(new Response(JSON.stringify({
        available: false, urls: [], missing: {}, static: true}),
        {status: 200, headers: {'Content-Type': 'application/json'}}));
    }
    if (m === '__EMPTY_STREAM__') {
      var body = 'data: ' + JSON.stringify({event: 'done', result: {
        available: false, urls: [], missing: {}, static: true}}) + '\n\n';
      return Promise.resolve(new Response(body, {
        status: 200, headers: {'Content-Type': 'text/event-stream'}}));
    }
    // Manifiesto actor/ev sintetico: el SW resuelve el sprite por nombre.
    if (m.indexOf('__ACTOR_MANIFEST__/') >= 0 || m.indexOf('__EV_MANIFEST__/') >= 0) {
      var isActor = m.indexOf('__ACTOR_MANIFEST__/') >= 0;
      var nm = decodeURIComponent(m.split('/').pop());
      var base = nm.replace(/_r18$/, '').replace(/[a-z]$/, '');
      var sprite = nm;
      var layer = {sprite: sprite, x: 0, y: 0, w: 0, h: 0, depth: 0,
                   url: BASE + '__bundle__/' + encodeURIComponent(isActor ? 'actor' : 'ev') +
                        '/' + encodeURIComponent(sprite)};
      var manifest = {image: nm, prefab: base, bundle: '', multi: 1,
                      variants: Object.create(null)};
      manifest.variants[nm] = [layer];
      manifest.variants[base + 'a'] = [layer];
      return Promise.resolve(new Response(JSON.stringify(manifest), {
        status: 200, headers: {'Content-Type': 'application/json'}}));
    }
    // blobmeta no tiene fichero propio: se responde con un JSON minimo.
    if (m.indexOf('/data/static/blob/') >= 0 && m.endsWith('.json')) {
      var parts = decodeURIComponent(m).split('/').pop().replace(/\.json$/, '').split('_');
      return Promise.resolve(new Response(JSON.stringify({
        available: true, kind: parts[0], name: parts.slice(1).join('_'),
        type: 'audio/ogg', source: 'static'}),
        {status: 200, headers: {'Content-Type': 'application/json'}}));
    }
    // Sin cache del navegador: los recursos solo viven mientras dure la
    // escena (releaseScene() suelta las referencias al terminar).
    var opts = o || {};
    if (opts.cache == null) opts = Object.assign({}, opts, {cache: 'no-store'});
    return origFetch(m, opts);
  };
  // La precarga asigna URLs /api/blob directamente a Image.src y
  // Audio.src (no pasan por fetch).  Mapear tambien esas asignaciones.
  ['HTMLImageElement', 'HTMLMediaElement'].forEach(function (cls) {
    var proto = window[cls] && window[cls].prototype;
    if (!proto) return;
    var desc = Object.getOwnPropertyDescriptor(proto, 'src');
    if (!desc || !desc.set) return;
    Object.defineProperty(proto, 'src', {
      get: desc.get,
      set: function (v) { return desc.set.call(this, mapped(v)); },
      configurable: true
    });
  });
  window.__staticUrl = mapped;
  if (navigator.sendBeacon) navigator.sendBeacon = function () { return true; };
  // Resolutor de bundles en el navegador: solo se registra si el sitio
  // incluye el service worker (export con --browser-assets).
  if (window.__BROWSER_ASSETS__ && 'serviceWorker' in navigator) {
    // El SW se cachea agresivamente: cada visita comprobamos si hay
    // version nueva y, si la hay, recargamos una vez para usarla.  Sin
    // esto, un despliegue nuevo sigue ejecutando el codigo viejo.
    var swStamp = '294d2540666e';
    window.__SW_READY__ = sessionStorage.getItem('__swStamp') === swStamp;
    console.log('[RPGX v13] SW check', JSON.stringify({build: swStamp,
      swReady: window.__SW_READY__,
      controller: !!(navigator.serviceWorker && navigator.serviceWorker.controller),
      session: sessionStorage.getItem('__swStamp')}));
    var askStamp = function (c) {
      if (!c) return Promise.resolve(null);
      try {
        var ch = new MessageChannel();
        return new Promise(function (res) {
          ch.port1.onmessage = function (ev) { res(ev.data); };
          c.postMessage({ __swStamp: 1 }, [ch.port2]);
          setTimeout(function () { res(null); }, 700);
        });
      } catch (e) { return Promise.resolve(null); }
    };
    (async function () {
      // 1) Si hay un SW activo de otra version, desregistrar TODOS y
      //    recargar.  Asi la siguiente visita arranca sin SW y se instala
      //    el nuevo limpio, sin depender de controllerchange.
      var active = navigator.serviceWorker.controller;
      var old = await askStamp(active);
      console.log('[RPGX v13] SW activo', JSON.stringify({old: old,
        expected: swStamp, registrations: (await navigator.serviceWorker.getRegistrations()).length}));
      if (active && old === swStamp) window.__SW_READY__ = true;
      if (active && old !== swStamp) {
        window.__SW_READY__ = false;
        var regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map(function (r) { return r.unregister(); }));
        sessionStorage.removeItem('__swStamp');
        location.reload();
        return;
      }
      // 2) Sin SW (primera visita o tras desregistrar): instalar el
      //    nuevo con URL versionada y recargar una vez al tomar control.
      if (!active) {
        var need = sessionStorage.getItem('__swStamp') !== swStamp;
        var reg = await navigator.serviceWorker.register(
          BASE + 'bundle-sw.js?v=' + swStamp, {scope: BASE}).catch(function () { return null; });
        if (reg && need) {
          await reg.update().catch(function () {});
          var fired = false;
          navigator.serviceWorker.addEventListener('controllerchange', function () {
            if (fired) return; fired = true;
            sessionStorage.setItem('__swStamp', swStamp);
            window.__SW_READY__ = true;
            location.reload();
          });
          setTimeout(function () {
            if (!fired && navigator.serviceWorker.controller) {
              sessionStorage.setItem('__swStamp', swStamp);
              window.__SW_READY__ = true;
              location.reload();
            }
          }, 1800);
        }
      }
    })();
  }
})();
