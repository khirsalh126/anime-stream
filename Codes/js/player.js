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
 fit:'<svg viewBox="0 0 24 24"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>'
};
function epPlayerHTML(){
 return '<div class="rplayer" id="eplayer">'+
  '<video id="av" playsinline autoplay preload="auto"></video>'+
  '<div class="rbar">'+
   '<button type="button" id="eprev" title="الحلقة السابقة"></button>'+
   '<button type="button" id="eback" title="رجوع 10 ثوان"></button>'+
   '<button type="button" id="epp"></button>'+
   '<button type="button" id="efwd" title="تقديم 10 ثوان"></button>'+
   '<button type="button" id="enext" title="الحلقة التالية"></button>'+
   '<input id="eseek" type="range" min="0" max="0" step=".1" value="0">'+
   '<span id="etm">0:00 / 0:00</span>'+
   '<button type="button" id="emute"></button>'+
   '<input id="evol" type="range" min="0" max="1" step=".05" value="1">'+
   '<button type="button" id="efit" title="ملء الشاشة / احتواء"></button>'+
   '<button type="button" id="efs" title="ملء الشاشة"></button>'+
  '</div></div><div id="estatus"></div>';
}

// ربط أزرار المشغل بالفيديو. o = {idx, n, step(d)}
function bindEpPlayer(o){
 const v=$('av'),pl=$('eplayer'),seek=$('eseek'),st=$('estatus');
 fill('eprev',EP_ICONS.prevEp);fill('enext',EP_ICONS.nextEp);fill('efit',EP_ICONS.fit);
 fill('eback',IC.back10);fill('epp',IC.play);fill('efwd',IC.fwd10);fill('emute',IC.vol);fill('efs',IC.full);
 $('eprev').disabled=o.idx<=0;
 $('enext').disabled=o.idx>=o.n-1;
 $('eprev').onclick=function(){o.step(-1)};
 $('enext').onclick=function(){o.step(1)};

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
 $('efs').onclick=function(){
  if(fsEl()){(document.exitFullscreen||document.webkitExitFullscreen).call(document);return}
  const f=pl.requestFullscreen||pl.webkitRequestFullscreen;
  if(f){const p=f.call(pl);if(p&&p.catch)p.catch(function(){})}
  else if(v.webkitEnterFullscreen)v.webkitEnterFullscreen();
 };
 // الضغط على الفيديو: تشغيل/إيقاف، وفي ملء الشاشة: إظهار/إخفاء الشريط (زي مشغل الغرفة)
 pl.addEventListener('click',function(e){
  if(e.target.closest&&e.target.closest('.rbar'))return;
  if(pl.classList.contains('fs'))pl.classList.toggle('idle');
  else if(e.target===v)v.paused?v.play().catch(function(){}):v.pause();
 });

 if(!window.__epFsBound){
  window.__epFsBound=true;
  const onFs=function(){
   const p=$('eplayer');if(!p)return;
   const on=fsEl()===p;
   p.classList.toggle('fs',on);
   if(on){try{screen.orientation.lock('landscape').catch(function(){})}catch(e){}p.classList.remove('idle')}
   else{try{screen.orientation.unlock()}catch(e){}p.classList.remove('cover','idle')}
  };
  document.addEventListener('fullscreenchange',onFs);
  document.addEventListener('webkitfullscreenchange',onFs);
 }
 paint();
}
