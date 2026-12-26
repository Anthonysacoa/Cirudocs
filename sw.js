// Cirudocs: deja abrir la página sin internet. La entrada (index.html) se pide primero a la red y, si no hay,
// se usa la última copia guardada. Los cursos cifrados (.bin) y ver.json los maneja la propia página.
var SHELL = 'cirudocs-entrada-v1', FUENTES = 'cirudocs-fuentes-v1';
self.addEventListener('install', function(e){
  e.waitUntil(caches.open(SHELL).then(function(c){ return c.add(new Request('./', {cache: 'reload'})).catch(function(){}); }).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(ks){ return Promise.all(ks.filter(function(k){ return /^cirudocs-(entrada|fuentes)-/.test(k) && k !== SHELL && k !== FUENTES; }).map(function(k){ return caches.delete(k); })); }).then(function(){ return self.clients.claim(); }));
});
function conTiempo(p, ms){ return new Promise(function(ok, no){ var t = setTimeout(function(){ no(new Error('tiempo')); }, ms); p.then(function(r){ clearTimeout(t); ok(r); }, function(e){ clearTimeout(t); no(e); }); }); }
self.addEventListener('fetch', function(e){
  var q = e.request; if(q.method !== 'GET') return;
  var u = new URL(q.url);
  var raiz = new URL('./', self.registration.scope).pathname;
  // solo la entrada de la página (no otras rutas, como /__/auth/ de Firebase si algún día se sirve desde aquí)
  if(q.mode === 'navigate' && u.origin === location.origin && (u.pathname === raiz || u.pathname === raiz + 'index.html')){
    e.respondWith((async function(){
      var c = await caches.open(SHELL);
      try {
        var r = await conTiempo(fetch(q, {cache: 'no-cache'}), 8000);
        if(r && r.ok && (r.headers.get('content-type') || '').indexOf('text/html') >= 0) await c.put('./', r.clone());
        return r;
      } catch(err){
        var m = await c.match('./'); if(m) return m;
        throw err;
      }
    })());
    return;
  }
  if(u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com'){
    e.respondWith(caches.open(FUENTES).then(function(c){ return c.match(q).then(function(m){
      var red = fetch(q).then(function(r){ if(r && (r.ok || r.type === 'opaque')) c.put(q, r.clone()); return r; });
      if(m){ red.catch(function(){}); return m; }
      return red;
    }); }));
  }
});
