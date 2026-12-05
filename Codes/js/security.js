// تشفير طلبات الـ API بين المتصفح والسيرفر (لازم يشتغل قبل أي fetch)
(function clientSec() {
  var S = window.__S;
  if (!S || !window.crypto || !crypto.subtle) return;
  var of = window.fetch.bind(window);
  function ub(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    var b = atob(s), a = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
    return a;
  }
  function bu(a) {
    var s = '';
    for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  var kp = crypto.subtle.importKey('raw', ub(S[1]), { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
  kp.catch(function () {});
  window.fetch = function (u, o) {
    if (typeof u !== 'string' || u.indexOf('/api/') !== 0 || (o && o.method && String(o.method).toUpperCase() !== 'GET')) return of(u, o);
    var iv = crypto.getRandomValues(new Uint8Array(12));
    return kp.then(function (k) {
      return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, new TextEncoder().encode(JSON.stringify({ p: u })))
        .then(function (ct) {
          var m = new Uint8Array(12 + ct.byteLength);
          m.set(iv, 0); m.set(new Uint8Array(ct), 12);
          return of('/q', { method: 'POST', headers: { 'x-s': S[0], 'content-type': 'text/plain' }, body: bu(m), cache: 'no-store' });
        })
        .then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); })
        .then(function (buf) {
          var a = new Uint8Array(buf);
          return crypto.subtle.decrypt({ name: 'AES-GCM', iv: a.slice(0, 12) }, k, a.slice(12));
        })
        .then(function (pt) {
          var j = JSON.parse(new TextDecoder().decode(pt));
          if (!(j.s >= 200 && j.s <= 599)) throw 0;
          return new Response(j.b, { status: j.s, headers: { 'content-type': 'application/json' } });
        });
    }).catch(function () { return of(u, o); });
  };
})();
