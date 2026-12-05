// سكريبت الهيدر: تجهيز الحساب والشات قبل تحميل الصفحة
(function clientHead() {
  var X = window.__AS = { meta: null };
  function tk() { try { return localStorage.getItem('authToken') || ''; } catch (e) { return ''; } }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function curMeta(url) {
    try {
      if (typeof url !== 'string' || url.indexOf('/api/') !== 0) return null;
      if (!S || S.id == null || !(S.cur >= 0) || !S.eps || !S.eps.length) return null;
      return { id: String(S.id), idx: S.cur, n: S.eps.length };
    } catch (e) { return null; }
  }
  function showHistory(list) {
    var box = document.getElementById('msgs');
    if (!box) return;
    var old = Array.prototype.slice.call(box.children);
    setTimeout(function () {
      old.forEach(function (n) { if (n.parentNode === box) box.removeChild(n); });
      if (!list.length) return;
      var f = document.createDocumentFragment();
      list.forEach(function (c) {
        var d = document.createElement('div');
        d.className = 'msg' + (c.mine ? ' me' : '');
        d.innerHTML = (c.mine ? '' : '<b>' + esc(c.from) + '</b>') + esc(c.text);
        f.appendChild(d);
      });
      box.insertBefore(f, box.firstChild);
      box.scrollTop = box.scrollHeight;
    }, 60);
  }
  function onWs(m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'joined') { X.meta = m.meta || null; showHistory(Array.isArray(m.history) ? m.history : []); }
    else if (m.t === 'url') { X.meta = m.meta || null; }
  }
  var OW = window.WebSocket;
  function PW(u, p) {
    var s = p === undefined ? new OW(u) : new OW(u, p);
    var os = s.send.bind(s);
    s.send = function (d) {
      try {
        if (typeof d === 'string') {
          var m = JSON.parse(d);
          if (m && typeof m === 'object' && !Array.isArray(m)) {
            var t = tk();
            if (t) m.auth = t;
            if (m.t === 'create' || m.t === 'setUrl') m.meta = curMeta(m.url);
            d = JSON.stringify(m);
          }
        }
      } catch (e) {}
      return os(d);
    };
    s.addEventListener('message', function (ev) { try { onWs(JSON.parse(ev.data)); } catch (e) {} });
    return s;
  }
  PW.prototype = OW.prototype;
  PW.CONNECTING = 0; PW.OPEN = 1; PW.CLOSING = 2; PW.CLOSED = 3;
  window.WebSocket = PW;
})();
