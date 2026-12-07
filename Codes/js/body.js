// الحسابات ولوحة الإدارة وأزرار المشغل
(function clientBody() {
  var X = window.__AS || { meta: null };
  var TK = 'authToken', ACC = null, ACC_EMAIL = '', ACC_ADM = false;
  function g(id) { return document.getElementById(id); }
  function E(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function tk() { try { return localStorage.getItem(TK) || ''; } catch (e) { return ''; } }
  function T(m) { try { toast(m); } catch (e) {} }
  function ic(n) { try { return IC[n] || ''; } catch (e) { return ''; } }

  (function () {
    var KEY = 'lastBrowse', RX = /^#\/(search|anime)\//;
    function put() {
      try {
        var h = location.hash;
        if (RX.test(h)) sessionStorage.setItem(KEY, h);
        else if (h === '#/browse') sessionStorage.removeItem(KEY);
      } catch (e) {}
    }
    window.addEventListener('hashchange', put); put();
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('#nav a[data-r="home"]');
      if (!a) return;
      if (RX.test(location.hash) || location.hash === '#/browse') return;
      var last = null; try { last = sessionStorage.getItem(KEY); } catch (x) {}
      if (last) { e.preventDefault(); location.hash = last; }
    }, true);
  })();

  function http(method, url, body) {
    var h = { 'content-type': 'application/json' }, t = tk();
    if (t) h.authorization = 'Bearer ' + t;
    return fetch(url, { method: method, headers: h, body: body ? JSON.stringify(body) : undefined }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) { var er = new Error(j.error || ('HTTP ' + r.status)); er.status = r.status; throw er; }
        return j;
      });
    });
  }

  var home = g('home');
  var ab = document.createElement('button');
  ab.className = 'btn'; ab.id = 'acctBtn';
  var land = home && home.querySelector('.land');
  if (land) {
    var topRow = document.createElement('div');
    topRow.className = 'home-top';
    topRow.appendChild(ab);
    land.insertBefore(topRow, land.firstChild);
  } else if (home) home.appendChild(ab);
  var mdl = document.createElement('div');
  mdl.className = 'modal'; mdl.id = 'authMdl';
  document.body.appendChild(mdl);
  mdl.onclick = function (e) { if (e.target === mdl) mdl.classList.remove('on'); };

  function paintBtn() {
    var label = ACC || ACC_EMAIL || '';
    var ch = label ? (Array.from(label)[0] || '').toUpperCase() : '';
    ab.innerHTML = '<span class="av">' + (label ? E(ch) : ic('user')) + '</span><span>' + (label ? E(label) : 'تسجيل الدخول') + '</span>';
  }
  paintBtn();

  var mode = 'login';
  function draw() {
    if (ACC) {
      mdl.innerHTML = '<div class="box glass"><h2>حسابي</h2>' +
        '<p class="sub">مسجّل باسم <b>' + E(ACC) + '</b>' + (ACC_ADM ? ' <span class="adm-pill">أدمن</span>' : '') +
        (ACC_EMAIL ? '<br><small>' + E(ACC_EMAIL) + '</small>' : '') +
        '<br>المفضلة والسجل والحلقات المشاهدة بتتحفظ على Firestore.</p>' +
        '<label>تغيير كلمة المرور</label>' +
        '<input class="in" id="aNewPw" type="password" dir="ltr" maxlength="64" placeholder="كلمة المرور الجديدة (6 أحرف+)" autocomplete="new-password">' +
        '<div class="err" id="aE"></div>' +
        '<button class="btn pri wide" id="aChgPw">حفظ كلمة المرور الجديدة</button>' +
        (ACC_ADM ? '<button class="btn wide" id="aAdmin">لوحة الإدارة</button>' : '') +
        '<button class="btn wide" id="aOut">تسجيل الخروج</button>' +
        '<button class="btn wide" id="aClose">إغلاق</button></div>';
      g('aChgPw').onclick = changePw;
      g('aOut').onclick = logout;
      if (g('aAdmin')) g('aAdmin').onclick = function () { mdl.classList.remove('on'); openAdmin(); };
    } else {
      mdl.innerHTML = '<div class="box glass"><h2>حسابك</h2>' +
        '<div class="qs"><button data-m="login" class="' + (mode === 'login' ? 'on' : '') + '">تسجيل الدخول</button>' +
        '<button data-m="reg" class="' + (mode === 'reg' ? 'on' : '') + '">حساب جديد</button>' +
        '<button data-m="reset" class="' + (mode === 'reset' ? 'on' : '') + '">نسيت كلمة السر</button></div>' +
        '<label>البريد الإلكتروني</label><input class="in" id="aEm" type="email" dir="ltr" maxlength="120" autocomplete="email">' +
        (mode === 'reg'
          ? '<label>اسم المستخدم</label><input class="in" id="aU" dir="ltr" maxlength="20" autocomplete="username">'
          : '') +
        (mode !== 'reset'
          ? '<label>كلمة المرور</label><input class="in" id="aP" type="password" dir="ltr" maxlength="64" autocomplete="' + (mode === 'reg' ? 'new-password' : 'current-password') + '">'
          : '') +
        (mode !== 'reset'
          ? '<label class="chk"><input type="checkbox" id="aAdm"> أنا أدمن</label>' +
            '<div id="aSW" style="display:none"><label>كلمة سر الأدمن</label><input class="in" id="aS" type="password" dir="ltr" maxlength="100" autocomplete="off"></div>'
          : '') +
        '<div class="err" id="aE"></div>' +
        '<button class="btn pri wide" id="aGo">' + (mode === 'reg' ? 'إنشاء الحساب' : (mode === 'reset' ? 'إرسال رابط الاستعادة' : 'دخول')) + '</button>' +
        '<button class="btn wide" id="aClose">إغلاق</button></div>';
      mdl.querySelectorAll('[data-m]').forEach(function (b) {
        b.onclick = function () { mode = b.getAttribute('data-m'); draw(); };
      });
      g('aGo').onclick = submit;
      if (g('aAdm')) g('aAdm').onchange = function () { g('aSW').style.display = this.checked ? '' : 'none'; };
      ['aEm', 'aU', 'aP', 'aS'].forEach(function (id) {
        var el = g(id); if (el) el.onkeydown = function (e) { if (e.key === 'Enter') submit(); };
      });
    }
    g('aClose').onclick = function () { mdl.classList.remove('on'); };
  }
  ab.onclick = function () { draw(); mdl.classList.add('on'); };

  function changePw() {
    var np = (g('aNewPw') && g('aNewPw').value) || '', err = g('aE');
    err.textContent = '';
    if (np.length < 6) { err.textContent = 'كلمة المرور الجديدة 6 أحرف على الأقل.'; return; }
    http('POST', '/auth/change-password', { newPassword: np }).then(function (r) {
      T(r.message || 'تم تغيير كلمة المرور بنجاح');
      mdl.classList.remove('on');
    }).catch(function (e) { err.textContent = e.message; });
  }

  function submit() {
    var em = (g('aEm') && g('aEm').value.trim()) || '';
    var u = (g('aU') && g('aU').value.trim()) || '';
    var p = (g('aP') && g('aP').value) || '';
    var go = g('aGo'), err = g('aE');
    err.textContent = '';
    if (!em) { err.textContent = 'اكتب البريد الإلكتروني.'; return; }
    if (mode === 'reset') {
      go.disabled = true;
      http('POST', '/auth/reset-password', { email: em }).then(function (r) {
        go.disabled = false;
        T(r.message || 'تم إرسال رابط الاستعادة');
        mode = 'login'; draw();
      }).catch(function (e) {
        err.textContent = e.message;
        go.disabled = false;
      });
      return;
    }
    if (!p) { err.textContent = 'اكتب كلمة المرور.'; return; }
    go.disabled = true;
    var body = { email: em, username: u, password: p }, am = g('aAdm');
    if (am && am.checked) {
      body.admin = true; body.adminSecret = g('aS').value;
      if (!body.adminSecret) { err.textContent = 'اكتب كلمة سر الأدمن.'; go.disabled = false; return; }
    }
    http('POST', mode === 'reg' ? '/auth/register' : '/auth/login', body).then(function (r) {
      try { localStorage.setItem(TK, r.token); } catch (e) {}
      ACC = r.name; ACC_EMAIL = r.email || em; ACC_ADM = !!r.admin;
      paintAdmin(); paintBtn(); mdl.classList.remove('on'); names(); pull();
      T('أهلاً ' + r.name);
    }).catch(function (e) {
      var el = g('aE'); if (el) el.textContent = e.message;
      if (go) go.disabled = false;
    });
  }

  function logout() {
    http('POST', '/auth/logout').catch(function () {}).then(function () {
      try { localStorage.removeItem(TK); } catch (e) {}
      ACC = null; ACC_EMAIL = ''; ACC_ADM = false; paintAdmin(); lastPushed = ''; paintBtn(); names(); mdl.classList.remove('on');
      T('تم تسجيل الخروج');
    });
  }

  var lastPushed = '';
  function snap() {
    try { return { fav: FAV, hist: HIST, seen: SEEN, recent: RECENT }; } catch (e) { return null; }
  }
  function mergeList(local, remote, max) {
    var ids = {}, out = [];
    local.concat(remote).forEach(function (x) {
      if (!x || x.id == null) return;
      var k = String(x.id);
      if (ids[k] !== undefined) {
        var o = out[ids[k]];
        if (o && !o.poster && x.poster) o.poster = x.poster;
        return;
      }
      ids[k] = out.length; out.push(x);
    });
    return out.slice(0, max);
  }
  function push(force) {
    if (!ACC) return;
    var o = snap(); if (!o) return;
    var s = JSON.stringify(o);
    if (!force && s === lastPushed) return;
    lastPushed = s;
    http('PUT', '/auth/data', o).catch(function () { lastPushed = ''; });
  }
  function pull() {
    http('GET', '/auth/data').then(function (d) {
      try {
        d = d || {};
        FAV = mergeList(FAV, d.fav || [], 500);
        HIST = mergeList(HIST, d.hist || [], 30);
        var s = d.seen || {};
        Object.keys(s).forEach(function (k) {
          var a = SEEN[k] || (SEEN[k] = []);
          (s[k] || []).forEach(function (x) { if (a.indexOf(x) < 0) a.push(x); });
        });
        (d.recent || []).forEach(function (x) { if (RECENT.indexOf(x) < 0) RECENT.push(x); });
        RECENT = RECENT.slice(0, 8);
        sv('fav', FAV); sv('hist', HIST); sv('seen', SEEN); sv('recent', RECENT);
      } catch (e) {}
      push(true);
      if (/^#\/(fav|hist|browse)?$/.test(location.hash)) { try { route(); } catch (e) {} }
    }).catch(function () {});
  }
  setInterval(function () { push(false); }, 5000);

  function names() {
    ['mName', 'jName'].forEach(function (id) {
      var e = g(id); if (!e) return;
      if (ACC) {
        if (e.value !== ACC) e.value = ACC;
        e.readOnly = true; e.setAttribute('data-lk', '1');
      } else if (e.getAttribute('data-lk')) {
        e.readOnly = false; e.removeAttribute('data-lk'); e.value = '';
      }
    });
  }
  setInterval(names, 700);

  if (tk()) {
    http('GET', '/auth/me').then(function (r) {
      ACC = r.name; ACC_EMAIL = r.email || ''; ACC_ADM = !!r.admin;
      paintAdmin(); paintBtn(); names(); pull();
    }).catch(function (e) {
      if (e && e.status === 401) { try { localStorage.removeItem(TK); } catch (x) {} }
    });
  }

  var SH = '<svg viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="m9 12 2 2 4-4"/></svg>';
  var admEl = document.createElement('div');
  admEl.id = 'admPanel';
  admEl.innerHTML = '<div class="adm-w">' +
    '<div class="adm-h"><h2>لوحة الإدارة</h2><span class="adm-sp"></span>' +
    '<button class="btn ic" id="admR" title="تحديث"><svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v5h-5"/></svg></button>' +
    '<button class="btn ic" id="admX" title="إغلاق">' + ic('x') + '</button></div>' +
    '<div id="admTiles" class="adm-g"></div>' +
    '<h3>الغرف</h3><div id="admRooms"></div>' +
    '<h3>المتصلين في الغرف الآن</h3><div id="admOnline"></div>' +
    '<h3>الحسابات</h3><input class="in" id="admQ" placeholder="ابحث باسم الحساب..."><div id="admAcc" style="margin-top:10px"></div>' +
    '<h3>الأكثر في المفضلة</h3><div id="admTop"></div>' +
    '<h3>السيرفر</h3><div id="admSrv" class="adm-kv"></div></div>';
  document.body.appendChild(admEl);
  var admTimer = null, admData = null, navItem = null;

  function ago(t) {
    if (!t) return 'لم يدخل بعد';
    var s = Math.max(0, (Date.now() - t) / 1000 | 0);
    if (s < 60) return 'الآن';
    if (s < 3600) return 'منذ ' + (s / 60 | 0) + ' د';
    if (s < 86400) return 'منذ ' + (s / 3600 | 0) + ' س';
    return 'منذ ' + (s / 86400 | 0) + ' يوم';
  }
  function dt(t) { try { return new Date(t).toLocaleDateString('ar-EG'); } catch (e) { return ''; } }
  function dur(s) {
    var d = s / 86400 | 0, h = (s % 86400) / 3600 | 0, m = (s % 3600) / 60 | 0;
    return (d ? d + ' يوم ' : '') + (h ? h + ' س ' : '') + m + ' د';
  }
  function clock(s) { var m = s / 60 | 0, x = s % 60; return m + ':' + (x < 10 ? '0' : '') + x; }
  function tile(label, val, sub) {
    return '<div class="adm-t"><b>' + E(val) + '</b><span>' + E(label) + '</span>' + (sub ? '<small>' + E(sub) + '</small>' : '') + '</div>';
  }

  function paintAdmin() {
    var nav = g('nav');
    if (nav && !navItem) {
      navItem = document.createElement('a');
      navItem.setAttribute('data-r', 'admin');
      navItem.setAttribute('role', 'button');
      navItem.style.cursor = 'pointer';
      navItem.innerHTML = '<span>' + SH + '</span><span>الإدارة</span>';
      navItem.onclick = function (e) { e.preventDefault(); openAdmin(); };
      nav.appendChild(navItem);
    }
    if (navItem) navItem.style.display = ACC_ADM ? '' : 'none';
    if (!ACC_ADM) closeAdmin();
  }
  function openAdmin() {
    if (!ACC_ADM) return;
    admEl.classList.add('on');
    document.body.classList.add('lock');
    loadAdmin();
    clearInterval(admTimer);
    admTimer = setInterval(loadAdmin, 5000);
  }
  function closeAdmin() {
    admEl.classList.remove('on');
    clearInterval(admTimer);
    if (!document.querySelector('#animeScr.overlay')) document.body.classList.remove('lock');
  }
  function loadAdmin() {
    http('GET', '/auth/admin/stats').then(function (d) { admData = d; renderAdmin(); }).catch(function (e) {
      if (e && (e.status === 401 || e.status === 403)) { ACC_ADM = false; paintAdmin(); return; }
      g('admTiles').innerHTML = '<p class="adm-note">تعذر تحميل الإحصائيات: ' + E(e && e.message) + '</p>';
    });
  }
  function renderAdmin() {
    var d = admData; if (!d) return;
    var t = d.totals, u = d.users, o = d.online, s = d.server;
    g('admTiles').innerHTML =
      tile('متصلين الآن', o.connections, o.inRooms + ' في غرف') +
      tile('حسابات متصلة', o.accounts, o.guests + ' زوار في الغرف') +
      tile('الغرف', d.rooms.total, d.rooms.active + ' فيها ناس') +
      tile('الحسابات', u.total, u.admins + ' أدمن') +
      tile('حسابات جديدة', u.today, 'آخر 24 ساعة') +
      tile('تسجيلات الدخول', t.logins, t.registers + ' حساب اتعمل') +
      tile('رسائل الشات', t.messages, t.chatStored + ' محفوظة') +
      tile('غرف اتعملت', t.roomsCreated, 'من آخر تشغيل') +
      tile('أعلى اتصال', t.peak, 'في نفس الوقت') +
      tile('اتصالات الغرف', t.wsTotal, 'WebSocket') +
      tile('طلبات الموقع', t.requests, t.api + ' للأنمي') +
      tile('مدة التشغيل', dur(s.uptime));

    g('admRooms').innerHTML = d.rooms.list.length ? d.rooms.list.map(function (r) {
      return '<div class="adm-r"><div class="t1"><b dir="ltr">' + E(r.id) + '</b>' +
        '<span class="adm-pill ' + (r.empty ? 'm' : 'g') + '">' + (r.empty ? 'فاضية' : (r.playing ? 'شغّالة' : 'متوقفة')) + '</span></div>' +
        '<div class="t2">' + (r.title ? E(r.title) + ' · ' : '') + 'الوقت ' + clock(r.time) + ' · ' + r.chat + ' رسالة</div>' +
        '<div class="t3">' + (r.users.length ? r.users.map(function (x) {
          return '<span>' + E(x.name) + (x.admin ? ' 👑' : '') + (x.mic ? ' 🎤' : '') + (x.account ? '' : ' (زائر)') + '</span>';
        }).join('') : '<span>لا أحد</span>') + '</div></div>';
    }).join('') : '<p class="adm-note">لا توجد غرف.</p>';

    g('admOnline').innerHTML = d.people.length ? d.people.map(function (p) {
      return '<div class="adm-r"><div class="t1"><b>' + E(p.name) + '</b>' +
        (p.account ? '<span class="adm-pill g">حساب</span>' : '<span class="adm-pill m">زائر</span>') +
        (p.admin ? '<span class="adm-pill">أدمن الغرفة</span>' : '') +
        '<span class="adm-pill m" dir="ltr">' + E(p.room) + '</span></div></div>';
    }).join('') : '<p class="adm-note">لا أحد في غرف الآن.</p>';

    renderAccounts();

    g('admTop').innerHTML = d.top.length ? d.top.map(function (x, i) {
      return '<div class="adm-r"><div class="t1"><span>' + (i + 1) + '.</span><b dir="ltr">' + E(x.title) + '</b>' +
        '<span class="adm-pill m">' + x.n + ' مفضلة</span></div></div>';
    }).join('') : '<p class="adm-note">لا توجد بيانات.</p>';

    g('admSrv').innerHTML =
      '<div><span>Node</span><b>' + E(s.node) + '</b></div>' +
      '<div><span>الذاكرة (RSS)</span><b>' + s.rss + ' MB</b></div>' +
      '<div><span>الذاكرة (Heap)</span><b>' + s.heap + ' MB</b></div>' +
      '<div><span>جلسات دخول نشطة</span><b>' + s.sessions + '</b></div>' +
      '<div><span>سيرفر الأنمي</span><b>' + E(s.upstream) + '</b></div>' +
      '<div><span>ملف الحسابات</span><b>' + E(s.dataFile) + ' (' + (s.dataSize / 1024).toFixed(1) + ' KB)</b></div>' +
      '<div><span>تخزين دائم</span><b>' + (s.persistent ? 'نعم' : 'لا - الحسابات هتضيع مع Restart') + '</b></div>';
  }
  function renderAccounts() {
    if (!admData) return;
    var q = (g('admQ').value || '').trim().toLowerCase();
    var list = admData.users.list.filter(function (a) { return !q || a.name.toLowerCase().indexOf(q) >= 0; });
    g('admAcc').innerHTML = list.length ? list.map(function (a) {
      return '<div class="adm-r"><div class="t1"><b>' + E(a.name) + '</b>' +
        (a.admin ? '<span class="adm-pill">أدمن</span>' : '') +
        (a.online ? '<span class="adm-pill g">متصل' + (a.room ? ' · ' + E(a.room) : '') + '</span>' : '') + '</div>' +
        '<div class="t2">انضم ' + dt(a.created) + ' · آخر ظهور ' + ago(a.last) + ' · دخل ' + a.logins + ' مرة<br>' +
        a.fav + ' مفضلة · ' + a.hist + ' في السجل · ' + a.seen + ' أنمي اتشاف</div></div>';
    }).join('') : '<p class="adm-note">لا توجد حسابات مطابقة.</p>';
  }
  g('admQ').oninput = renderAccounts;
  g('admX').onclick = closeAdmin;
  g('admR').onclick = loadAdmin;

  var bar = document.querySelector('#rplayer .rbar');
  if (bar) {
    var pv = document.createElement('button'), nx = document.createElement('button');
    pv.id = 'rprevEp'; pv.title = 'الحلقة السابقة';
    nx.id = 'rnextEp'; nx.title = 'الحلقة التالية';
    pv.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 5v14"/><path d="M19 5v14L9 12z"/></svg>';
    nx.innerHTML = '<svg viewBox="0 0 24 24"><path d="M18 5v14"/><path d="M5 5v14l10-7z"/></svg>';
    pv.style.display = nx.style.display = 'none';
    var back = g('rback'), fwd = g('rfwd');
    bar.insertBefore(pv, back || bar.firstChild);
    bar.insertBefore(nx, fwd ? fwd.nextSibling : null);

    var busy = false;
    var step = function (d) {
      var m = X.meta;
      if (busy || !m) return;
      var idx = m.idx + d;
      if (idx < 0 || idx >= m.n) { T(d > 0 ? 'دي آخر حلقة' : 'دي أول حلقة'); return; }
      busy = true;
      var ready = Promise.resolve();
      if (String(S.id) !== m.id || !S.eps || S.eps.length !== m.n) {
        ready = api('/anime/' + encodeURIComponent(m.id)).then(function (info) {
          S.id = m.id; S.info = info; S.eps = episodeList(info); S.cur = m.idx;
        });
      }
      ready.then(function () {
        if (idx >= S.eps.length) { T('الحلقة غير موجودة'); return; }
        return pushToRoom(idx);
      }).catch(function (e) { T('حدث خطأ: ' + e.message); }).then(function () { busy = false; });
    };
    pv.onclick = function () { step(-1); };
    nx.onclick = function () { step(1); };

    var pl = g('rplayer'), fsb = g('rfs'), rv = g('rv');
    var fit = document.createElement('button');
    fit.id = 'rfit'; fit.title = 'ملء الشاشة / احتواء';
    fit.innerHTML = '<svg viewBox="0 0 24 24"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>';
    bar.insertBefore(fit, fsb ? fsb.nextSibling : null);
    fit.onclick = function () { pl.classList.toggle('cover'); };

    var idleT = null;
    function wake() { pl.classList.remove('idle'); clearTimeout(idleT); }
    pl.addEventListener('click', function (e) {
      if (!pl.classList.contains('fs')) return;
      if (e.target.closest && e.target.closest('.rbar')) return;
      pl.classList.toggle('idle');
    });
    function fsEl() { return document.fullscreenElement || document.webkitFullscreenElement; }
    function onFs() {
      var el = fsEl(), on = !!el && (el === pl || el === rv);
      pl.classList.toggle('fs', on && el === pl);
      if (on) {
        try { screen.orientation.lock('landscape').catch(function () {}); } catch (e) {}
        wake();
      } else {
        try { screen.orientation.unlock(); } catch (e) {}
        pl.classList.remove('fs', 'cover', 'idle'); clearTimeout(idleT);
      }
    }
    document.addEventListener('fullscreenchange', onFs);
    document.addEventListener('webkitfullscreenchange', onFs);
    if (fsb) fsb.addEventListener('click', function (e) {
      e.stopImmediatePropagation(); e.preventDefault();
      if (fsEl()) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
      var f = pl.requestFullscreen || pl.webkitRequestFullscreen;
      if (f) { var p = f.call(pl); if (p && p.catch) p.catch(function () {}); }
      else if (rv && rv.webkitEnterFullscreen) rv.webkitEnterFullscreen();
    }, true);

    var seek = g('rseek');
    setInterval(function () {
      var room = g('roomScr'), inRoom = room && room.classList.contains('on');
      var bb = g('browseBtn'), admin = false;
      try { admin = !!inRoom && ((bb && bb.style.display !== 'none') || (me && me.admin)); } catch (e) {}
      var m = X.meta, show = !!(admin && m);
      pv.style.display = nx.style.display = show ? '' : 'none';
      if (show) { pv.disabled = m.idx <= 0; nx.disabled = m.idx >= m.n - 1; }
      if (seek) {
        var mx = parseFloat(seek.max) || 0;
        seek.style.setProperty('--p', (mx > 0 ? Math.min(100, parseFloat(seek.value) / mx * 100) : 0) + '%');
      }
    }, 300);
  }
})();
