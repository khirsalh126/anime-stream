// تحسينات الواجهة وزر الحساب
(function clientUI() {
  var $ = function (id) { return document.getElementById(id); };
  var ab = $('acctBtn');

  var land = document.querySelector('#home .land');
  var brand = land && land.querySelector('.brand');
  if (ab && land && brand && !land.querySelector('.home-bar')) {
    var bar = document.createElement('div');
    bar.className = 'home-bar';
    land.insertBefore(bar, land.firstChild);
    bar.appendChild(brand);
    bar.appendChild(ab);
    var oldTop = land.querySelector('.home-top');
    if (oldTop && oldTop.parentNode) oldTop.parentNode.removeChild(oldTop);
  }

  var hdr = document.querySelector('#animeScr header');
  if (hdr && ab && !$('acctMini')) {
    var mb = document.createElement('button');
    mb.className = 'btn ic'; mb.id = 'acctMini'; mb.type = 'button'; mb.title = 'حسابي';
    hdr.appendChild(mb);
    mb.onclick = function () { ab.click(); };
    var sync = function () {
      var av = ab.querySelector('.av');
      mb.innerHTML = av ? '<span class="av">' + av.innerHTML + '</span>' : '';
    };
    sync();
    new MutationObserver(sync).observe(ab, { childList: true, subtree: true });
  }

  var pl = $('rplayer'), rv = $('rv');
  if (!pl || !rv) return;
  if (!$('rwrap')) {
    var w = document.createElement('div');
    w.id = 'rwrap';
    while (pl.firstChild) w.appendChild(pl.firstChild);
    pl.appendChild(w);
  }
  var fit = $('rfit');
  var PREF = 'fsfill';
  function getPref() { try { return localStorage.getItem(PREF) === '1'; } catch (e) { return false; } }
  function setPref(v) { try { localStorage.setItem(PREF, v ? '1' : '0'); } catch (e) {} }
  function mark() { if (fit) fit.classList.toggle('on', pl.classList.contains('cover')); }
  if (fit) {
    fit.title = 'ملء الشاشة بالكامل / احتواء';
    fit.addEventListener('click', function () { setPref(pl.classList.contains('cover')); mark(); });
  }

  function fsEl() { return document.fullscreenElement || document.webkitFullscreenElement; }
  function checkRot() {
    var inFs = fsEl() === pl;
    if (!inFs) { pl.classList.remove('rot'); return; }
    var portrait = window.innerHeight > window.innerWidth;
    pl.classList.toggle('rot', portrait);
  }
  function onFs() {
    if (fsEl() === pl) {
      if (getPref()) pl.classList.add('cover');
      mark();
      setTimeout(checkRot, 450);
    } else {
      pl.classList.remove('rot');
    }
  }
  document.addEventListener('fullscreenchange', onFs);
  document.addEventListener('webkitfullscreenchange', onFs);
  window.addEventListener('resize', function () { setTimeout(checkRot, 150); });
  window.addEventListener('orientationchange', function () { setTimeout(checkRot, 350); });
})();
