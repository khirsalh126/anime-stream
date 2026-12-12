/* ===== مشغل الحلقة: نفس مشغل الغرفة (شكل وأزرار) + أدوات الجودة والسيرفر والتنزيل التلقائي ===== */
/* بيتحمّل بعد app.js (بيستخدم $ و IC و fill و fmt و ld و sv و toast منه) */

// ---------- الجودات والسيرفرات ----------
function qualitiesOf(links){
 const out=[];
 links.forEach(function(l){if(out.indexOf(l.quality)<0)out.push(l.quality)});
 return out.sort(function(a,b){return b-a});
}
function serversOf(links,q){
 return links.filter(function(l){return l.quality===q});
}
function srvLabel(l,i){
 const mb=l.size?Math.round(l.size/1e6)+'MB':'';
 let nm=String(l.server||'').replace(/^www\./,'').replace(/\.(com|net|dev|io|org|co)$/i,'');
 if(nm.length>12)nm=nm.slice(0,12)+'…';
 return {name:'سيرفر '+(i+1),sub:nm||mb,title:(l.server||'')+(mb?' — '+mb:'')};
}
// رابط التشغيل عن طريق السيرفر؛ لو اتحدد سيرفر معيّن بنضيف s=
function playUrl(l,pick){
 return String(l.play||'')+(pick?(String(l.play||'').indexOf('?')<0?'?':'&')+'s='+encodeURIComponent(pick):'');
}
// صف أزرار (جودة/سيرفر): items = [{label, sub, title, on, auto}]
function chipsHTML(items){
 return items.map(function(x,i){
  return '<button type="button" data-i="'+i+'" class="'+(x.on?'on':'')+(x.auto?' auto':'')+'"'+(x.title?' title="'+esc(x.title)+'"':'')+'>'+
   esc(x.label)+(x.sub?'<small>'+esc(x.sub)+'</small>':'')+'</button>';
 }).join('');
}

// ---------- التنزيل ----------
function startDownload(href){
 const a=document.createElement('a');
 a.href=href;a.setAttribute('download','');a.style.display='none';
 document.body.appendChild(a);a.click();
 setTimeout(function(){a.remove()},1500);
}

// ---------- شكل المشغل (نفس عناصر مشغل الغرفة بأسماء e...) ----------
const EP_ICONS={
 prevEp:'<svg viewBox="0 0 24 24"><path d="M6 5v14"/><path d="M19 5v14L9 12z"/></svg>',
 nextEp:'<svg viewBox="0 0 24 24"><path d="M18 5v14"/><path d="M5 5v14l10-7z"/></svg>',
 fit:'<svg viewBox="0 0 24 24"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>',
 skip:'<svg viewBox="0 0 24 24"><path d="M4 3l6 5-6 5z"/><path d="M12 3l6 5-6 5z"/><text x="12" y="21.5" font-size="8" text-anchor="middle" fill="currentColor" stroke="none" font-weight="700">90</text></svg>',
 dl:'<svg viewBox="0 0 24 24"><path d="M12 3v12"/><path d="M7 11l5 5 5-5"/><path d="M5 20h14"/></svg>'
};
function epPlayerHTML(){
 return '<div class="rplayer" id="eplayer"><div id="ewrap">'+
  '<video id="av" playsinline autoplay preload="auto"></video>'+
  '<div class="eload" id="eload"><img alt="" src="/Codes/img/loader.gif" onerror="this.remove()"><span>جاري التحميل...</span></div>'+
  '<div class="rbar">'+
   '<button type="button" id="eprev" title="الحلقة السابقة"></button>'+
   '<button type="button" id="eback" title="رجوع 10 ثوان"></button>'+
   '<button type="button" id="epp"></button>'+
   '<button type="button" id="efwd" title="تقديم 10 ثوان"></button>'+
   '<button type="button" id="enext" title="الحلقة التالية"></button>'+
   '<button type="button" id="eskip" title="تخطي البداية (تقديم 90 ثانية)"></button>'+
   '<button type="button" id="edl" title="تحميل الحلقة"></button>'+
   '<input id="eseek" type="range" min="0" max="0" step=".1" value="0">'+
   '<span id="etm">0:00 / 0:00</span>'+
   '<button type="button" id="emute"></button>'+
   '<input id="evol" type="range" min="0" max="1" step=".05" value="1">'+
   '<button type="button" id="efit" title="ملء الشاشة / احتواء"></button>'+
   '<button type="button" id="efs" title="ملء الشاشة"></button>'+
  '</div></div></div><div id="estatus"></div>';
}

// ربط أزرار المشغل بالفيديو. o = {idx, n, step(d)}
function bindEpPlayer(o){
 const v=$('av'),pl=$('eplayer'),seek=$('eseek'),st=$('estatus');
 pl._o=o;
 $('eprev').disabled=o.idx<=0;
 $('enext').disabled=o.idx>=o.n-1;
 // لو نفس المشغل اتربط قبل كده (الانتقال بين الحلقات من غير ما نعيد بناءه) نحدّث الحالة بس، فيفضل ملء الشاشة شغال
 if(pl._bound)return;
 pl._bound=true;
 fill('eprev',EP_ICONS.prevEp);fill('enext',EP_ICONS.nextEp);fill('efit',EP_ICONS.fit);fill('eskip',EP_ICONS.skip);fill('edl',EP_ICONS.dl);
 fill('eback',IC.back10);fill('epp',IC.play);fill('efwd',IC.fwd10);fill('emute',IC.vol);fill('efs',IC.full);
 $('eprev').onclick=function(){pl._o.step(-1)};
 $('enext').onclick=function(){pl._o.step(1)};
 $('edl').onclick=function(){if(pl._o.download)pl._o.download()};
 $('eskip').onclick=function(){
  const mx=Number.isFinite(v.duration)?v.duration-1:Infinity;
  v.currentTime=Math.min(mx,(v.currentTime||0)+90);
 };

 let scrubbing=false;
 function paint(){
  const mx=Number.isFinite(v.duration)?v.duration:0;
  seek.max=mx;
  if(!scrubbing)seek.value=v.currentTime||0;
  seek.style.setProperty('--p',(mx>0?Math.min(100,(v.currentTime||0)/mx*100):0)+'%');
  $('etm').textContent=fmt(v.currentTime)+' / '+fmt(v.duration);
 }
 v.addEventListener('timeupdate',paint);
 v.addEventListener('loadedmetadata',paint);
 v.addEventListener('durationchange',paint);
 v.addEventListener('play',function(){fill('epp',IC.pause)});
 v.addEventListener('pause',function(){fill('epp',IC.play)});
 // الشخصية الراقصة: بتظهر وقت التحميل/التعليق، ومع التقديم بتتأخر شوية عشان ما تومضش
 const ldEl=$('eload');let ldT=null;
 function showLoad(d){clearTimeout(ldT);ldT=setTimeout(function(){ldEl.style.height=pl.classList.contains('fs')?'':(v.offsetHeight||0)+'px';ldEl.classList.add('on')},d)}
 function hideLoad(){clearTimeout(ldT);ldEl.classList.remove('on')}
 v.addEventListener('loadstart',function(){showLoad(0)});
 v.addEventListener('waiting',function(){showLoad(250)});
 v.addEventListener('seeking',function(){showLoad(400)});
 v.addEventListener('playing',hideLoad);
 v.addEventListener('error',hideLoad);
 v.addEventListener('canplay',function(){if(v.readyState>=3)hideLoad()});
 v.addEventListener('seeked',function(){if(v.readyState>=3)hideLoad()});
 v.addEventListener('loadstart',function(){st.textContent='جاري تحميل الفيديو...'});
 v.addEventListener('waiting',function(){st.textContent='جاري التحميل...'});
 v.addEventListener('playing',function(){st.textContent=''});
 v.addEventListener('canplay',function(){if(!v.paused||v.readyState>=3)st.textContent=''});

 $('epp').onclick=function(){v.paused?v.play().catch(function(){}):v.pause()};
 $('eback').onclick=function(){v.currentTime=Math.max(0,v.currentTime-10)};
 $('efwd').onclick=function(){v.currentTime=v.currentTime+10};
 seek.oninput=function(){scrubbing=true;v.currentTime=Number(seek.value);paint()};
 seek.onchange=function(){scrubbing=false;v.currentTime=Number(seek.value)};
 $('emute').onclick=function(){v.muted=!v.muted;fill('emute',v.muted?IC.mute:IC.vol)};
 $('evol').oninput=function(){v.volume=Number($('evol').value);v.muted=false;fill('emute',IC.vol)};
 $('efit').onclick=function(){pl.classList.toggle('cover')};

 const fsEl=function(){return document.fullscreenElement||document.webkitFullscreenElement};
 // لما الموقع يكون متثبّت كتطبيق: ملء شاشة بالـ CSS بدل ملء شاشة المتصفح، فمبتظهرش رسالة «للخروج من وضع ملء الشاشة»
 const isApp=function(){
  return (window.matchMedia&&(matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches))||navigator.standalone===true;
 };
 // تدوير للعرض فوراً: أول ما المستخدم يكبّر الشاشة نقفل الاتجاه أفقي، ولو المتصفح رفض (آيفون/تطبيق متثبّت) ندوّر الواجهة بالـ CSS
 const touch=function(){return !!(window.matchMedia&&matchMedia('(pointer:coarse)').matches)};
 function isPortrait(){
  const de=document.documentElement;
  const w=window.innerWidth||de.clientWidth,h=window.innerHeight||de.clientHeight;
  return h>w;
 }
 function checkRot(){
  const on=pl.classList.contains('fs');
  pl.classList.toggle('rot',on&&isPortrait()&&!!pl._noLock&&touch());
  // بنراقب الاتجاه طول ما التكبير شغال، عشان لو لفّيت التلفون الواجهة ترجع طبيعية فوراً
  if(on&&!pl._poll)pl._poll=setInterval(function(){
   if(!pl.classList.contains('fs')){clearInterval(pl._poll);pl._poll=null;return}
   const rot=pl.classList.contains('rot'),por=isPortrait();
   if(rot&&!por)pl.classList.remove('rot');
   else if(!rot&&por&&pl._noLock&&touch())pl.classList.add('rot');
  },300);
 }
 function toLandscape(){
  pl._noLock=false;
  let p=null;
  try{if(screen.orientation&&screen.orientation.lock)p=screen.orientation.lock('landscape')}catch(e){}
  if(p&&p.then)p.then(function(){pl._noLock=false;checkRot()},function(){pl._noLock=true;checkRot()});
  else{pl._noLock=true;checkRot()}
  // لو القفل «نجح» لكن الشاشة لسه طولية (بعض المتصفحات/الأجهزة) ندوّر بالـ CSS
  clearTimeout(pl._lt);
  pl._lt=setTimeout(function(){
   if(pl.classList.contains('fs')&&window.innerHeight>window.innerWidth){pl._noLock=true;checkRot()}
  },700);
 }
 function leaveLandscape(){
  clearTimeout(pl._lt);clearInterval(pl._poll);pl._poll=null;pl._noLock=false;pl.classList.remove('rot');
  try{screen.orientation.unlock()}catch(e){}
 }
 pl._toLand=toLandscape;pl._leaveLand=leaveLandscape;pl._checkRot=checkRot;
 function pseudo(on){
  const was=!v.paused;
  if(on){pl._ph=document.createComment('p');pl.parentNode.insertBefore(pl._ph,pl);document.body.appendChild(pl)}
  else if(pl._ph&&pl._ph.parentNode){pl._ph.parentNode.insertBefore(pl,pl._ph);pl._ph.remove();pl._ph=null}
  pl.classList.toggle('fs',on);pl.classList.toggle('pseudo',on);
  document.documentElement.classList.toggle('pfs',on);
  if(on){pl.classList.remove('idle');toLandscape()}
  else{pl.classList.remove('cover','idle');leaveLandscape()}
  if(was)v.play().catch(function(){});
 }
 pl._pseudo=pseudo;
 if(!window.__epPseudoBound){
  window.__epPseudoBound=true;
  const out=function(){const p=$('eplayer');if(p&&p.classList.contains('pseudo')&&p._pseudo)p._pseudo(false)};
  window.addEventListener('hashchange',out);
  document.addEventListener('keydown',function(e){if(e.key==='Escape')out()});
 }
 $('efs').onclick=function(){
  if(pl.classList.contains('pseudo')){pseudo(false);return}
  if(!fsEl()&&isApp()){pseudo(true);return}
  if(fsEl()){(document.exitFullscreen||document.webkitExitFullscreen).call(document);return}
  const f=pl.requestFullscreen||pl.webkitRequestFullscreen;
  if(f){const p=f.call(pl);if(p&&p.then)p.then(function(){toLandscape()},function(){});else toLandscape()}
  else if(v.webkitEnterFullscreen)v.webkitEnterFullscreen();
 };
 // الضغط على الفيديو: تشغيل/إيقاف، وفي ملء الشاشة: إظهار/إخفاء الشريط (زي مشغل الغرفة)
 // ضغطتين على اليمين: تقديم 10 ثواني، وعلى الشمال: رجوع 10 ثواني (وكل ضغطة بعدها بسرعة بتكمّل)
 const hint=document.createElement('div');hint.className='dtap';$('ewrap').appendChild(hint);
 function showHint(side,txt){
  hint.textContent=txt;hint.className='dtap show '+(side>0?'r':'l');
  clearTimeout(hint._t);hint._t=setTimeout(function(){hint.className='dtap'},650);
 }
 let lastT=0,lastSide=0,single=null;
 pl.addEventListener('click',function(e){
  if(e.target.closest&&(e.target.closest('.rbar')||e.target.closest('a,select,input')))return;
  const r=pl.getBoundingClientRect(),rot=pl.classList.contains('rot'),side=(rot?(e.clientY-r.top)>r.height/2:(e.clientX-r.left)>r.width/2)?1:-1,now=Date.now();
  if(now-lastT<320&&side===lastSide){
   clearTimeout(single);
   const mx=Number.isFinite(v.duration)?v.duration:Infinity;
   v.currentTime=Math.max(0,Math.min(mx,(v.currentTime||0)+side*10));
   showHint(side,side>0?'+10':'−10');
   lastT=now;
   return;
  }
  lastT=now;lastSide=side;
  clearTimeout(single);
  const onVideo=e.target===v;
  single=setTimeout(function(){
   if(pl.classList.contains('fs'))pl.classList.toggle('idle');
   else if(onVideo)v.paused?v.play().catch(function(){}):v.pause();
  },300);
 });

 if(!window.__epFsBound){
  window.__epFsBound=true;
  const onFs=function(){
   const p=$('eplayer');if(!p||!p._toLand||p.classList.contains('pseudo'))return;
   const on=fsEl()===p;
   p.classList.toggle('fs',on);
   if(on){p.classList.remove('idle');p._toLand()}
   else{p.classList.remove('cover','idle');p._leaveLand()}
  };
  const rs=function(){const p=$('eplayer');if(p&&p._checkRot)setTimeout(p._checkRot,120)};
  window.addEventListener('resize',rs);
  window.addEventListener('orientationchange',rs);
  try{screen.orientation.addEventListener('change',rs)}catch(e){}
  try{window.visualViewport.addEventListener('resize',rs)}catch(e){}
  document.addEventListener('fullscreenchange',onFs);
  document.addEventListener('webkitfullscreenchange',onFs);
 }
 paint();
}
