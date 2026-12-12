const $=id=>document.getElementById(id);
const qa=s=>document.querySelectorAll(s);
const app=$('app');
const UP_ORIGIN='';

/* ===== أيقونات ===== */
const IC={
 logo:'<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
 search:'<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
 home:'<svg viewBox="0 0 24 24"><path d="M3 11 12 3l9 8"/><path d="M5 10v10h14V10"/></svg>',
 heart:'<svg viewBox="0 0 24 24"><path d="M20.8 5.6a5.2 5.2 0 0 0-7.4 0L12 7l-1.4-1.4a5.2 5.2 0 0 0-7.4 7.4L12 21.7l8.8-8.7a5.2 5.2 0 0 0 0-7.4z"/></svg>',
 clock:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
 star:'<svg viewBox="0 0 24 24"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>',
 play:'<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
 pause:'<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>',
 dl:'<svg viewBox="0 0 24 24"><path d="M12 3v12"/><path d="m7 11 5 5 5-5"/><path d="M5 21h14"/></svg>',
 next:'<svg viewBox="0 0 24 24"><path d="m15 18-6-6 6-6"/></svg>',
 prev:'<svg viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></svg>',
 cal:'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/></svg>',
 film:'<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/></svg>',
 list:'<svg viewBox="0 0 24 24"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>',
 tv:'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="12" rx="3"/><path d="M8 21h8M12 17v4"/></svg>',
 x:'<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
 empty:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9 15c1-1.2 2-1.8 3-1.8s2 .6 3 1.8M9 9.5h.01M15 9.5h.01"/></svg>',
 mic:'<svg viewBox="0 0 24 24"><path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
 users:'<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.3-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14.5c2.4.1 4.1 1.6 4.5 4.5"/></svg>',
 user:'<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c.8-4.4 4-6.5 8-6.5s7.2 2.1 8 6.5"/></svg>',
 link:'<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
 exit:'<svg viewBox="0 0 24 24"><path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M9 8l-4 4 4 4M5 12h11"/></svg>',
 crown:'<svg viewBox="0 0 24 24"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/></svg>',
 send:'<svg viewBox="0 0 24 24"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/></svg>',
 video:'<svg viewBox="0 0 24 24"><rect x="3" y="6" width="12" height="12" rx="3"/><path d="m15 10 5-3v10l-5-3"/></svg>',
 dice:'<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01"/></svg>',
 door:'<svg viewBox="0 0 24 24"><path d="M10 4H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4M14 8l4 4-4 4M18 12H9"/></svg>',
 plus:'<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
 back10:'<svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/><text x="12" y="15.5" font-size="7.5" text-anchor="middle" fill="currentColor" stroke="none" font-weight="700">10</text></svg>',
 fwd10:'<svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/><text x="12" y="15.5" font-size="7.5" text-anchor="middle" fill="currentColor" stroke="none" font-weight="700">10</text></svg>',
 vol:'<svg viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>',
 mute:'<svg viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16 9 6 6M22 9l-6 6"/></svg>',
 full:'<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
 phone:'<svg viewBox="0 0 24 24"><rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M11 18.5h2"/></svg>'
};

function fill(id,html){const e=$(id);if(e)e.innerHTML=html}
fill('cbIc',IC.plus);fill('lg',IC.logo);fill('lgL',IC.logo);fill('isr',IC.search);
fill('n1',IC.film);fill('n2',IC.heart);fill('n3',IC.clock);fill('n4',IC.users);
fill('gi1',IC.film);fill('gi2',IC.plus);fill('gi3',IC.door);
fill('install',IC.phone+' تثبيت التطبيق');
fill('mRand',IC.dice);fill('closeBrowse',IC.x);
fill('rcI',IC.door+'<span>الغرفة: <b id="rId"></b></span>');
fill('rcU',IC.users+'<b id="rCount">1</b>');
fill('copyLink',IC.link+'<span>نسخ الدعوة</span>');
fill('browseBtn',IC.film+'<span>اختيار حلقة</span>');
fill('changeUrl',IC.video+'<span>رابط فيديو</span>');
fill('leave',IC.exit+'<span>خروج</span>');
fill('rback',IC.back10);fill('rpp',IC.play);fill('rfwd',IC.fwd10);
fill('rmute',IC.vol);fill('rfs',IC.full);
fill('mic',IC.mic+'<span>المايك</span>');fill('sendBtn',IC.send);

/* ===== تخزين محلي ===== */
function ld(k,d){try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}}
function sv(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
let FAV=ld('fav',[]),HIST=ld('hist',[]),SEEN=ld('seen',{}),RECENT=ld('recent',[]);

function toast(m){
 const t=$('toast');t.textContent=m;t.classList.add('on');
 clearTimeout(toast.t);toast.t=setTimeout(function(){t.classList.remove('on')},2400);
}
async function api(p){
 const r=await fetch('/api'+p);
 if(!r.ok)throw new Error('HTTP '+r.status);
 return r.json();
}
function esc(s){
 return String(s==null?'':s).replace(/[&<>"']/g,function(c){
  return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
 });
}
function pad(n){return /^\d+$/.test(String(n))?String(n).padStart(3,'0'):String(n)}
function rnd(){return Math.random().toString(36).slice(2,8)}
function setCover(u){
 const c=$('cover');
 if(u){c.style.backgroundImage='url("'+u+'")';c.classList.add('on')}
 else c.classList.remove('on');
}
function setNav(r){
 qa('#nav a').forEach(function(a){a.classList.toggle('on',a.dataset.r===r)});
}

/* ===== حالة عامة ===== */
let roomBrowse=false,roomId='',me={id:null,admin:false},users=[];
let ws=null,connecting=false,myName='',autoJoining=false,pending=null,createMode=false;
function setCreateMode(on){
 createMode=on;
 $('cbanner').classList.toggle('on',on);
}
$('cbCancel').onclick=function(){setCreateMode(false);location.hash='#/'};

/* ===== الشاشات ===== */
function show(id){
 qa('.screen').forEach(function(x){x.classList.remove('on','overlay')});
 $(id).classList.add('on');
 roomBrowse=false;
 if(id!=='animeScr')setCreateMode(false);
 document.body.classList.remove('lock');
 document.body.classList.toggle('inroom',id==='roomScr');
 if(id!=='animeScr'){
  setCover(null);
  const av=$('av');if(av)av.pause();
 }
 fitRoom();
}
function openBrowse(){
 roomBrowse=true;
 $('animeScr').classList.add('on','overlay');
 document.body.classList.add('lock');
 if(location.hash==='#/browse')route();
 else location.hash='#/browse';
}
function closeBrowse(){
 roomBrowse=false;
 $('animeScr').classList.remove('on','overlay');
 document.body.classList.remove('lock');
 setCover(null);
}
$('closeBrowse').onclick=closeBrowse;
$('browseBtn').onclick=openBrowse;

/* ===== الكروت ===== */
function cardHTML(it,i,prog){
 return '<div class="card" data-id="'+esc(it.id)+'" style="animation-delay:'+Math.min(i*40,600)+'ms">'+
  '<div class="pw">'+
  '<span class="badge s">'+IC.star+(it.malScore==null?'—':it.malScore)+'</span>'+
  (it.kind?'<span class="badge k">'+esc(it.kind)+'</span>':'')+
  '<img loading="lazy" src="'+esc(it.poster)+'" alt="">'+
  '<div class="play"><span>'+IC.play+'</span></div>'+
  (prog?'<div class="pg" style="width:'+prog+'%"></div>':'')+
  '</div><div class="t">'+esc(it.title)+(it.ep?' — حلقة '+esc(it.ep):'')+'</div></div>';
}

function normT(x){return String(x||'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'')}
/* لو الـ ID غلط: يجيب الصحيح بالاسم ويصلّحه في المفضلة والسجل. يرجّع الـ ID الجديد أو null */
async function fixAnimeId(id){
 const lists=[FAV,HIST];
 let title='';
 lists.forEach(function(l){if(title)return;const x=l.find(function(y){return String(y.id)===String(id)});if(x)title=x.title||''});
 if(!title)return null;
 const r=await api('/search?type=anime&q='+encodeURIComponent(title)+'&sort=&page=0');
 const items=(r&&r.items)||[];
 const n=normT(title);
 const hit=items.find(function(x){return normT(x.title)===n})||items[0];
 if(!hit||!hit.id)return null;
 const nid=String(hit.id);
 [['fav',FAV],['hist',HIST]].forEach(function(p){
  const l=p[1];let ch=false;
  l.forEach(function(x){if(String(x.id)===String(id)){x.id=nid;if(!x.poster&&hit.poster)x.poster=hit.poster;ch=true}});
  if(ch){const seen={};const out=l.filter(function(x){const k=String(x.id);if(seen[k])return false;seen[k]=1;return true});l.length=0;out.forEach(function(x){l.push(x)});sv(p[0],l)}
 });
 return nid;
}
function bindCards(){
 app.querySelectorAll('.card').forEach(function(c){
  const im=c.querySelector('img');
  if(im)im.onerror=function(){this.style.visibility='hidden'};
  c.onclick=function(){location.hash='#/anime/'+encodeURIComponent(c.dataset.id)};
 });
}
function skeleton(n){let s='';for(let i=0;i<n;i++)s+='<div class="sk"></div>';return '<div class="grid">'+s+'</div>'}
function emptyBox(t){return '<div class="empty glass">'+IC.empty+'<p class="mut">'+t+'</p></div>'}

function goSearch(q){
 q=(q||'').trim();if(!q)return;
 RECENT=[q].concat(RECENT.filter(function(x){return x!==q})).slice(0,8);sv('recent',RECENT);
 location.hash='#/search/'+encodeURIComponent(q)+'/0';
}
$('f').onsubmit=function(e){e.preventDefault();goSearch($('q').value)};

/* ===== رئيسية الأنمي: موجز أحدث الحلقات ===== */
const animeHome=(function(){
  var items = [], next = 0, more = true, loading = false, failed = false, at = 0, sample = null;

  function pick(h, keys) {
    for (var i = 0; i < keys.length; i++) {
      var v = h[keys[i]];
      if (v !== undefined && v !== null && v !== '') return v;
    }
    return '';
  }
  function toTime(v) {
    if (v && typeof v === 'object') v = v._seconds || v.seconds || '';
    if (!v) return 0;
    var n = Number(v);
    if (!isNaN(n)) return n > 1e12 ? n : n > 1e9 ? n * 1000 : 0;
    return Date.parse(v) || 0;
  }
  function toCard(h) {
    var poster = pick(h, ['poster_uri', 'poster', 'posterLarge', 'poster_url', 'image', 'cover_uri', 'cover']);
    if (!poster) poster = Object.keys(h).map(function (k) { return h[k]; }).filter(function (v) {
      return typeof v === 'string' && /^https?:\/\/.+\.(jpe?g|png|webp)/i.test(v);
    })[0] || '';
    var ep = String(pick(h, ['episode_number', 'episodeNumber', 'episode', 'ep', 'episode_name', 'last_episode', 'episode_id']));
    var m = ep.match(/\d+(\.\d+)?/);
    return {
      id: String(pick(h, ['anime_id', 'animeId', 'objectID'])),
      title: String(pick(h, ['name', 'title', 'anime_name', 'name_en', 'objectID'])),
      poster: String(poster),
      ep: m ? String(Number(m[0])) : '',
      time: toTime(pick(h, ['updated_at', 'updatedAt', 'date', 'timestamp', 'time', 'created_at', 'createdAt', 'last_update', 'added_at', 'publish_date']))
    };
  }

  function ago(t) {
    if (!t) return '';
    var m = Math.max(1, Math.floor((Date.now() - t) / 60000));
    if (m < 60) return 'منذ ' + m + ' دقيقة';
    var h = Math.floor(m / 60);
    if (h < 24) return h === 1 ? 'منذ ساعة' : 'منذ ' + h + ' ساعة';
    var d = Math.floor(h / 24);
    if (d === 1) return 'منذ يوم';
    if (d === 2) return 'منذ يومين';
    return 'منذ ' + d + (d <= 10 ? ' أيام' : ' يوم');
  }

  function card(x, i) {
    return '<div class="fc" data-i="' + i + '"><div class="fp"><img loading="lazy" alt="" src="' + esc(x.poster) + '"></div><div class="fb">' +
      (x.ep ? '<span class="fe">الحلقة ' + esc(x.ep) + '</span>' : '') +
      '<div class="ft">' + esc(x.title) + '</div><div class="fa">' + ago(x.time) + '</div></div></div>';
  }

  function paint() {
    var box = document.getElementById('feed');
    if (!box) return;
    var h = '<div class="sec-t">' + IC.film + 'أحدث الحلقات</div>';
    if (items.length) h += '<div class="fg">' + items.map(card).join('') + '</div>';
    if (loading) h += skeleton(6);
    else if (failed) h += '<div class="pager"><button class="btn" id="fMore">تعذر التحميل، حاول تاني</button></div>';
    else if (!items.length) h += emptyBox('لا توجد حلقات حاليًا');
    else if (more) h += '<div class="pager"><button class="btn pri" id="fMore">عرض المزيد</button></div>';
    // يظهر فقط لو رقم الحلقة أو الوقت مش متعرف عليهم
    if (sample && items.length && (!items[0].ep || !items[0].time))
      h += '<details class="mut"><summary>بيانات للضبط</summary><pre class="fdbg">' + esc(JSON.stringify(sample, null, 1)) + '</pre></details>';
    box.innerHTML = h;
    var b = document.getElementById('fMore');
    if (b) b.onclick = load;
    box.querySelectorAll('.fc').forEach(function (c) {
      c.onclick = function () { open(items[Number(c.dataset.i)]); };
    });
  }

  // لو المعرّف مش موجود في سيرفر الأنمي نبحث بالاسم
  function open(x) {
    api('/anime/' + encodeURIComponent(x.id)).then(function () {
      location.hash = '#/anime/' + encodeURIComponent(x.id);
    }).catch(function () { goSearch(x.title); });
  }

  function load() {
    if (loading) return;
    loading = true; failed = false; paint();
    fetch('https://tvnesh8ozy-dsn.algolia.net/1/indexes/recent/query', {
      method: 'POST',
      headers: {
        'x-algolia-application-id': 'TVNESH8OZY',
        'x-algolia-api-key': '54098ae17637c217f486e6165c8a913c'
      },
      body: JSON.stringify({ query: '', hitsPerPage: 30, page: next })
    }).then(function (r) {
      if (!r.ok) throw 0;
      return r.json();
    }).then(function (j) {
      var hits = j.hits || [];
      if (!sample) sample = hits[0] || null;
      hits.map(toCard).forEach(function (x) {
        if (x.id && !items.some(function (a) { return a.id === x.id && a.ep === x.ep; })) items.push(x);
      });
      next++; more = next < (j.nbPages || 0); at = Date.now();
    }).catch(function () { failed = true; }).then(function () { loading = false; paint(); });
  }

  function showFeed() {
    setCover(null); setNav('home');
    app.innerHTML = '<div id="feed"></div>';
    if (!loading && at && Date.now() - at > 120000) { items = []; next = 0; more = true; at = 0; }
    if (!items.length && !loading) load(); else paint();
  }

  return showFeed;
})();
function favPage(){
 setCover(null);setNav('fav');
 app.innerHTML='<div class="sec-t">'+IC.heart+'المفضلة<small>'+FAV.length+' أنمي</small></div>'+
  (FAV.length?'<div class="grid">'+FAV.map(function(x,i){return cardHTML(x,i)}).join('')+'</div>':emptyBox('لم تضف أي أنمي للمفضلة بعد'));
 bindCards();
}
function histPage(){
 setCover(null);setNav('hist');
 app.innerHTML='<div class="sec-t">'+IC.clock+'سجل المشاهدة'+(HIST.length?'<small><a href="#/hist" id="ch" style="color:var(--mut)">مسح الكل</a></small>':'')+'</div>'+
  (HIST.length?'<div class="grid">'+HIST.map(function(x,i){return cardHTML(x,i,x.pct)}).join('')+'</div>':emptyBox('لا يوجد سجل مشاهدة'));
 const ch=$('ch');if(ch)ch.onclick=function(e){e.preventDefault();HIST=[];sv('hist',HIST);histPage()};
 bindCards();
}

/* بحث احتياطي من المتصفح مباشرة في Algolia */
async function algoliaSearch(q,page){
 const H={'x-algolia-application-id':'TVNESH8OZY','x-algolia-api-key':'54098ae17637c217f486e6165c8a913c'};
 const pick=function(h,ks){for(var i=0;i<ks.length;i++){var v=h[ks[i]];if(v!==undefined&&v!==null&&v!=='')return v}return ''};
 const items=[],seen={};let nb=0,more=false;
 for(const ix of ['series','recent']){
  let j;
  try{
   const r=await fetch('https://tvnesh8ozy-dsn.algolia.net/1/indexes/'+ix+'/query',{method:'POST',headers:H,body:JSON.stringify({query:q,hitsPerPage:30,page:page})});
   if(!r.ok)continue;j=await r.json();
  }catch(e){continue}
  if(ix==='series'){nb=j.nbHits||0;more=page+1<(j.nbPages||0)}
  (j.hits||[]).forEach(function(h){
   const id=String(ix==='series'?(h.objectID||pick(h,['anime_id','animeId'])):pick(h,['anime_id','animeId','objectID']));
   if(!id||seen[id])return;seen[id]=1;
   let poster=pick(h,['poster_uri','poster','posterLarge','poster_url','image','cover_uri','cover']);
   if(poster&&typeof poster==='object')poster=poster.medium||poster.large||'';
   const sc=pick(h,['malScore','mal_mean','average_rate']);
   items.push({id:id,title:String(pick(h,['name','title','name_en','anime_name'])||id),poster:String(poster||''),malScore:sc===''?null:(Number(sc)||null),kind:String(pick(h,['type','kind'])||'')});
  });
 }
 return {items:items,nbHits:Math.max(nb,items.length),hasMore:more,page:page};
}

async function search(q,page){
 setCover(null);setNav('home');
 $('q').value=q;
 app.innerHTML='<div class="sec-t">'+IC.search+'جاري البحث عن "'+esc(q)+'"</div>'+skeleton(12);
 let res={items:[],nbHits:0,hasMore:false};
 try{res=await api('/search?type=anime&q='+encodeURIComponent(q)+'&sort=&page='+page)}catch(e){}
 // لو السيرفر مرجعش نتايج، نبحث من المتصفح مباشرة (زي "أحدث الحلقات")
 if(!res.items||!res.items.length){try{res=await algoliaSearch(q,page)}catch(e){}}
 if(!res.items||!res.items.length){app.innerHTML=emptyBox('لا توجد نتائج لـ "'+esc(q)+'"');return}
 app.innerHTML=
  '<div class="sec-t">'+IC.search+'نتائج "'+esc(q)+'"<small>'+res.nbHits+' نتيجة</small></div>'+
  '<div class="grid">'+res.items.map(function(it,i){return cardHTML(it,i)}).join('')+'</div>'+
  '<div class="pager">'+
  (page>0?'<button class="btn" id="prev">'+IC.prev+' السابق</button>':'')+
  '<span class="mut">صفحة '+(page+1)+'</span>'+
  (res.hasMore?'<button class="btn pri" id="next">التالي '+IC.next+'</button>':'')+
  '</div>';
 bindCards();
 const base='#/search/'+encodeURIComponent(q)+'/';
 if($('prev'))$('prev').onclick=function(){location.hash=base+(page-1)};
 if($('next'))$('next').onclick=function(){location.hash=base+(page+1)};
 window.scrollTo(0,0);
 if(roomBrowse)$('animeScr').scrollTop=0;
}

/* ===== الحلقات ===== */
function episodeList(info){
 const eps=Array.isArray(info.episodes)?info.episodes:[];
 const list=eps.map(function(e,i){
  if(e&&typeof e==='object'){
   let id=e.id!=null?e.id:(e.number!=null?e.number:(e.episode!=null?e.episode:(e.episodeId!=null?e.episodeId:i+1)));
   return {id:pad(id),label:e.number!=null?e.number:(e.episode!=null?e.episode:id)};
  }
  return {id:pad(e),label:e};
 });
 if(list.length)return list;
 const n=Number(info.episodeCount)||0;
 const out=[];
 for(let i=1;i<=n;i++)out.push({id:pad(i),label:i});
 return out;
}

const S={id:null,info:null,eps:[],cur:-1,links:[],q:0,range:0};
const PER=50;

/* ===== السابق والتالي: بنجيبهم من المتصفح مباشرة (AniList + Algolia) من غير ما نحمّل السيرفر، والسيرفر احتياطي بس ===== */
function nTitle(x){return String(x||'').toLowerCase().replace(/\b(\d+)(?:st|nd|rd|th)\s+season\b/g,'$1').replace(/\bseason\s*(\d+)\b/g,'$1').replace(/[^a-z0-9؀-ۿ]+/g,'')}
function sameT(a,b){
 const x=nTitle(a),y=nTitle(b);
 if(!x||!y)return false;
 if(x===y)return true;
 return (x.indexOf(y)>=0||y.indexOf(x)>=0)&&x.replace(/\D/g,'')===y.replace(/\D/g,'');
}
function fetchT(url,opt,ms){
 const c=new AbortController(),t=setTimeout(function(){c.abort()},ms);
 opt.signal=c.signal;
 return fetch(url,opt).finally(function(){clearTimeout(t)});
}
const AL_NODE='id type format episodes title{romaji english} startDate{year month day}';
const AL_SEARCH='query($s:String){Page(perPage:4){media(search:$s,type:ANIME,sort:SEARCH_MATCH){id format episodes title{romaji english} synonyms startDate{year month day} relations{edges{relationType node{'+AL_NODE+'}}}}}}';
const AL_HOP='query($id:Int){Media(id:$id,type:ANIME){id relations{edges{relationType node{'+AL_NODE+'}}}}}';
function aniList(query,vars){
 return fetchT('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({query:query,variables:vars})},7000)
  .then(function(r){if(!r.ok)throw new Error('anilist '+r.status);return r.json()})
  .then(function(j){if(!j||!j.data)throw new Error('anilist data');return j.data});
}
const SITE_MEM={};
function siteFind(names){
 names=names.filter(Boolean);
 const ck=names.map(nTitle).join('|');
 if(SITE_MEM[ck])return SITE_MEM[ck];
 try{
  const c=JSON.parse(localStorage.getItem('sf1:'+ck)||'null');
  if(c&&Date.now()-c.t<(c.v?6048e5:36e5))return SITE_MEM[ck]=Promise.resolve(c.v);
 }catch(e){}
 const H={'x-algolia-application-id':'TVNESH8OZY','x-algolia-api-key':'54098ae17637c217f486e6165c8a913c'};
 const pk=function(h,ks){for(let i=0;i<ks.length;i++){const v=h[ks[i]];if(v!==undefined&&v!==null&&v!=='')return v}return ''};
 return SITE_MEM[ck]=Promise.all(names.map(function(n){
  return fetchT('https://tvnesh8ozy-dsn.algolia.net/1/indexes/series/query',{method:'POST',headers:H,body:JSON.stringify({query:n,hitsPerPage:5})},8000)
   .then(function(r){return r.ok?r.json():{hits:[]}}).then(function(j){return j.hits||[]}).catch(function(){return []});
 })).then(function(lists){
  const hits=[].concat.apply([],lists).map(function(h){
   let poster=pk(h,['poster_uri','poster','posterLarge','poster_url','image','cover_uri','cover']);
   if(poster&&typeof poster==='object')poster=poster.medium||poster.large||'';
   return {id:String(pk(h,['objectID','anime_id','animeId'])),title:String(pk(h,['name','title','name_en','anime_name'])),poster:String(poster||''),kind:String(pk(h,['type','kind'])||'')};
  }).filter(function(h){return h.id&&h.title});
  const keys=names.map(nTitle);
  const found=hits.filter(function(h){return keys.indexOf(nTitle(h.title))>=0})[0]
   ||hits.filter(function(h){return names.some(function(n){return sameT(n,h.title)})})[0]||null;
  try{localStorage.setItem('sf1:'+ck,JSON.stringify({t:Date.now(),v:found}))}catch(e){}
  return found;
 });
}
function nodeNames(n){return [n.title&&n.title.english,n.title&&n.title.romaji].filter(Boolean)}
function stampOf(n){const d=n.startDate||{};return (d.year||0)*100+(d.month||0)}
function monthIdx(n,dm){const d=n.startDate||{};return d.year?d.year*12+(d.month||dm):0}

function seasonsDirect(title){
 return aniList(AL_SEARCH,{s:String(title).slice(0,200)}).then(function(d){
  const list=(d.Page&&d.Page.media)||[];
  const m=list.filter(function(c){return [c.title.romaji,c.title.english].concat(c.synonyms||[]).some(function(n){return sameT(n,title)})})[0];
  if(!m)return [];
  const edges=((m.relations&&m.relations.edges)||[]).filter(function(e){return e&&e.node&&e.node.type==='ANIME'});
  const sumIds={};
  edges.forEach(function(e){if(e.relationType==='SUMMARY'||e.relationType==='COMPILATION')sumIds[e.node.id]=1});
  const isSeason=function(n){return !sumIds[n.id]&&(n.format==='TV'||((n.format==='TV_SHORT'||n.format==='ONA')&&(n.episodes||0)>=6))};
  const ofType=function(t){return edges.filter(function(e){return e.relationType===t}).map(function(e){return e.node})};
  // لو السابق/التالي المباشر مش موسم (OVA مثلاً) نخطو خطوة واحدة كمان
  function chain(t,latest){
   const all=ofType(t),seasons=all.filter(isSeason).sort(function(a,b){return latest?stampOf(b)-stampOf(a):stampOf(a)-stampOf(b)});
   if(seasons.length||!all.length)return Promise.resolve(seasons);
   return aniList(AL_HOP,{id:all[0].id}).then(function(h){
    const es=((h.Media&&h.Media.relations&&h.Media.relations.edges)||[]).filter(function(e){return e.relationType===t&&e.node&&e.node.type==='ANIME'&&isSeason(e.node)}).map(function(e){return e.node});
    return es.sort(function(a,b){return latest?stampOf(b)-stampOf(a):stampOf(a)-stampOf(b)});
   }).catch(function(){return []});
  }
  return Promise.all([chain('PREQUEL',true),chain('SEQUEL',false)]).then(function(r){
   const prevC=r[0].slice(0,3),nextC=r[1].slice(0,3);
   const used={};prevC.concat(nextC).forEach(function(n){used[n.id]=1});
   const low=monthIdx(m,1),high=nextC[0]?monthIdx(nextC[0],12)+1:Infinity;
   const FM={TV:'مسلسل',TV_SHORT:'مسلسل قصير',MOVIE:'فيلم',OVA:'OVA',ONA:'ONA',SPECIAL:'خاص',MUSIC:'موسيقى'};
   const seenX={},extraC=edges.map(function(e){return e.node}).filter(function(n){
    if(used[n.id]||seenX[n.id]||n.id===m.id||isSeason(n))return false;seenX[n.id]=1;
    if(!(sumIds[n.id]||['OVA','ONA','SPECIAL','TV_SHORT'].indexOf(n.format)>=0))return false;
    const i=monthIdx(n,6);return i&&i>=low&&i<=high;
   }).sort(function(a,b){return monthIdx(a,6)-monthIdx(b,6)}).slice(0,4);
   const first=function(nodes,rel){
    return Promise.all(nodes.map(function(n){return siteFind(nodeNames(n))})).then(function(rs){
     for(let i=0;i<rs.length;i++){if(rs[i]&&String(rs[i].id)!==String(S.id))return Object.assign({},rs[i],{rel:rel,format:nodes[i].format,year:(nodes[i].startDate||{}).year||''})}
     return null;
    });
   };
   return Promise.all([first(prevC,'السابق'),first(nextC,'التالي'),Promise.all(extraC.map(function(n){
    return siteFind(nodeNames(n)).then(function(f){return f&&String(f.id)!==String(S.id)?Object.assign({},f,{rel:sumIds[n.id]?'ملخص':(FM[n.format]||n.format||''),format:n.format,year:(n.startDate||{}).year||''}):null});
   }))]).then(function(x){
    const out=[],ids={};
    [x[0],x[1]].concat(x[2]).forEach(function(it){if(it&&!ids[it.id]){ids[it.id]=1;out.push(it)}});
    return out;
   });
  });
 });
}

let detailTok=0,nxTimer=null;
function drawSeasons(list,my){
 const box=$('seas');
 if(my!==detailTok||!box)return;
 if(!list||!list.length){box.innerHTML='';return}
 const KIND={TV:'مسلسل',TV_SHORT:'مسلسل قصير',MOVIE:'فيلم',OVA:'OVA',ONA:'ONA',SPECIAL:'خاص',MUSIC:'موسيقى'};
 function card(x){
  const cls=x.rel==='السابق'?'prv':(x.rel==='التالي'?'nxs':'');
  const meta=[KIND[x.format]||x.kind||'',x.year||''].filter(Boolean).join(' • ');
  return '<a class=\"seac '+cls+'\" href=\"#/anime/'+encodeURIComponent(x.id)+'\">'+
   '<div class=\"sepw\">'+(x.rel?'<span class=\"sebd\">'+esc(x.rel)+'</span>':'')+
   (x.poster?'<img src=\"'+esc(x.poster)+'\" alt=\"\" loading=\"lazy\" onerror=\"this.style.display=\'none\'\">':'')+
   '</div><div class=\"set\">'+esc(x.title)+'</div>'+(meta?'<div class=\"sek\">'+esc(meta)+'</div>':'')+'</a>';
 }
 box.innerHTML='<div class=\"seah\">السابق والتالي</div><div class=\"sear\">'+list.map(card).join('')+'</div>';
}
// احتياطي: من السيرفر (لو AniList مش متاح من المتصفح)
function seasonsServer(title,my){
 fetch('/api/seasons?title='+encodeURIComponent(title)+'&id='+encodeURIComponent(S.id||'')).then(function(r){return r.ok?r.json():null}).then(function(j){
  if(!j){drawSeasons([],my);return}
  const list=[];
  if(j.prev&&j.prev.id)list.push(Object.assign({},j.prev,{rel:'السابق'}));
  if(j.next&&j.next.id)list.push(Object.assign({},j.next,{rel:'التالي'}));
  (Array.isArray(j.extras)?j.extras:[]).forEach(function(x){if(x&&x.id&&!list.some(function(y){return y.id===x.id}))list.push(x)});
  drawSeasons(list,my);
 }).catch(function(){drawSeasons([],my)});
}
function showSeasons(title,my){
 const ck='seas3:'+nTitle(title);
 try{
  const c=JSON.parse(localStorage.getItem(ck)||'null');
  // نتيجة فيها أعمال: 7 أيام، ونتيجة فاضية: نص ساعة
  if(c&&Date.now()-c.t<((c.d&&c.d.length)?6048e5:18e5)){drawSeasons(c.d||[],my);return}
 }catch(e){}
 const box=$('seas');
 if(box)box.innerHTML='<div class=\"seah\">السابق والتالي</div><div class=\"sear\"><div class=\"seac sk\" style=\"aspect-ratio:2/3.2\"></div><div class=\"seac sk\" style=\"aspect-ratio:2/3.2\"></div></div>';
 seasonsDirect(title).then(function(list){
  try{localStorage.setItem(ck,JSON.stringify({t:Date.now(),d:list}))}catch(e){}
  drawSeasons(list,my);
 }).catch(function(){seasonsServer(title,my)});
}
function stopNx(){if(nxTimer){clearInterval(nxTimer);nxTimer=null}}
function showNext(title,my){
 fetch('/api/next-air?title='+encodeURIComponent(title)).then(function(r){return r.ok?r.json():null}).then(function(j){
  const box=$('nxt');
  if(my!==detailTok||!box||!j||!j.next||!j.next.airingAt)return;
  const at=j.next.airingAt*1000,ep=j.next.episode;
  function draw(){
   let d=Math.max(0,Math.floor((at-Date.now())/1000));
   if(d<=0){stopNx();box.innerHTML='';return}
   const u=[['يوم',Math.floor(d/86400)],['ساعة',Math.floor(d%86400/3600)],['دقيقة',Math.floor(d%3600/60)],['ثانية',d%60]];
   box.innerHTML='<div class="nxh">الحلقة '+esc(ep)+' بعد (وقت تقريبي):</div><div class="nxg">'+u.map(function(x){return '<div class="nxb"><b>'+x[1]+'</b><span>'+x[0]+'</span></div>'}).join('')+'</div>';
  }
  stopNx();draw();nxTimer=setInterval(function(){if(!$('nxt')){stopNx();return}draw()},1000);
 }).catch(function(){});
}
async function detail(id){
 const my=++detailTok;
 stopNx();
 setNav('home');
 app.innerHTML='<div class="detail glass" style="min-height:360px"><div class="sk" style="width:240px"></div></div>';
 let info;
 try{info=await api('/anime/'+encodeURIComponent(id))}
 catch(e){
  let nid=null;
  try{nid=await fixAnimeId(id)}catch(e2){}
  if(my!==detailTok)return;
  if(nid&&nid!==String(id)){location.replace('#/anime/'+encodeURIComponent(nid));return}
  throw e;
 }
 if(my!==detailTok)return;
 const studios=(info.studios||[]).map(function(s){return typeof s==='object'?(s.name||s.title):s}).join('، ');
 const eps=episodeList(info);
 S.id=id;S.info=info;S.eps=eps;S.cur=-1;S.range=0;
 const poster=info.posterLarge||info.poster;
 setCover(poster);
 const isFav=FAV.some(function(x){return String(x.id)===String(id)});

 app.innerHTML=
  '<section class="detail glass">'+
  '<img class="pimg" src="'+esc(poster)+'" alt="">'+
  '<div class="info">'+
  '<h1>'+esc(info.title)+'</h1>'+
  '<div class="stats">'+
  '<span class="stat star">'+IC.star+(info.malScore==null?'—':info.malScore)+'</span>'+
  (info.kind?'<span class="stat">'+IC.film+esc(info.kind)+'</span>':'')+
  (info.year?'<span class="stat">'+IC.cal+esc(info.year)+'</span>':'')+
  (info.state?'<span class="stat">'+IC.tv+esc(info.state)+'</span>':'')+
  (info.episodeCount?'<span class="stat">'+IC.list+info.episodeCount+' حلقة</span>':'')+
  '</div>'+
  '<div id="nxt" class="nxt"></div>'+
  '<div class="tags">'+(info.tags||[]).map(function(t){return '<span>'+esc(t)+'</span>'}).join('')+'</div>'+
  (studios?'<p class="mut" style="margin-top:12px;font-size:13.5px">الاستوديو: '+esc(studios)+'</p>':'')+
  '<p class="plot">'+esc(info.plot||info.plotEn||'')+'</p>'+
  (roomBrowse||createMode?'<div class="pick">'+IC.users+(roomBrowse?'اضغط على أي حلقة لتشغيلها لكل من في الغرفة':'اضغط على الحلقة اللي عايز تفتح بيها الغرفة')+'</div>':'')+
  '<div class="acts">'+
  (eps.length&&!roomBrowse&&!createMode?'<button class="btn pri" id="start">'+IC.play+' ابدأ المشاهدة</button>':'')+
  '<button class="btn ic'+(isFav?' on':'')+'" id="fav" title="المفضلة">'+IC.heart+'</button>'+
  '</div></div></section>'+
  '<div id="player"></div>'+
  '<section class="epsbox glass" id="epsbox"></section>'+
  '<div id="seas" class="seas"></div>';

 $('fav').onclick=function(){
  const i=FAV.findIndex(function(x){return String(x.id)===String(id)});
  if(i>=0){FAV.splice(i,1);this.classList.remove('on');toast('تمت الإزالة من المفضلة')}
  else{FAV.unshift({id:id,title:info.title,poster:poster,malScore:info.malScore,kind:info.kind});this.classList.add('on');toast('أُضيف إلى المفضلة')}
  sv('fav',FAV);
 };

 renderEps();
 showNext(info.title,my);
 showSeasons(info.title,my);
 const st=$('start');
 if(st)st.onclick=function(){
  const seen=SEEN[id]||[];
  let idx=0;
  for(let i=eps.length-1;i>=0;i--){if(seen.indexOf(eps[i].id)>=0){idx=Math.min(i+1,eps.length-1);break}}
  playEp(idx);
 };
 window.scrollTo(0,0);
 if(roomBrowse)$('animeScr').scrollTop=0;
}

function renderEps(){
 const eps=S.eps,box=$('epsbox');
 if(!box)return;
 if(!eps.length){box.innerHTML='<p class="mut">لا توجد حلقات</p>';return}
 const seen=SEEN[S.id]||[];
 const pages=Math.ceil(eps.length/PER);
 if(S.cur>=0)S.range=Math.floor(S.cur/PER);
 let rg='';
 if(pages>1){
  rg='<div class="ranges">';
  for(let p=0;p<pages;p++){
   const a=p*PER,b=Math.min(a+PER,eps.length)-1;
   rg+='<button data-p="'+p+'" class="'+(p===S.range?'on':'')+'">'+esc(eps[a].label)+' – '+esc(eps[b].label)+'</button>';
  }
  rg+='</div>';
 }
 const a=S.range*PER,b=Math.min(a+PER,eps.length);
 let grid='<div class="eps">';
 for(let i=a;i<b;i++){
  const e=eps[i];
  grid+='<button class="ep'+(seen.indexOf(e.id)>=0?' seen':'')+(i===S.cur?' on':'')+'" data-i="'+i+'">'+esc(e.label)+'</button>';
 }
 grid+='</div>';
 box.innerHTML=
  '<div class="ephead"><h2>'+IC.list+'الحلقات</h2><span class="cnt">'+eps.length+' حلقة</span>'+
  (eps.length>20?'<div class="jump">'+IC.search+'<input id="jp" type="number" min="1" placeholder="رقم الحلقة"></div>':'')+
  '</div>'+rg+grid;
 box.querySelectorAll('.ranges button').forEach(function(x){
  x.onclick=function(){S.range=Number(x.dataset.p);renderEps()};
 });
 box.querySelectorAll('.ep').forEach(function(x){
  x.onclick=function(){playEp(Number(x.dataset.i))};
 });
 const jp=$('jp');
 if(jp)jp.onkeydown=function(e){
  if(e.key!=='Enter')return;
  const n=jp.value;
  let i=eps.findIndex(function(x){return String(x.label)===String(n)});
  if(i<0)i=Number(n)-1;
  if(i>=0&&i<eps.length)playEp(i);else toast('الحلقة غير موجودة');
 };
}

/* ===== روابط الحلقة ===== */
// رقم ملف Pixeldrain من الرابط (لو الرابط مش Pixeldrain بيرجع '')
function pdId(l){
 const m=String((l&&l.original)||'').match(/pixeldrain\.(?:com|net)\/(?:api\/file|u|d)\/([A-Za-z0-9]+)/);
 return m?m[1]:'';
}

function pickLink(links){
 const pq=ld('q',720);
 for(let i=0;i<links.length;i++){if(links[i].quality<=pq)return links[i]}
 return links[links.length-1];
}
// رابط صالح لكل المشاركين: مسار نسبي عبر السيرفر بدل رابط السيرفر الأصلي
function roomUrl(l){
 const u=String(l.play||'');
 try{
  const a=new URL(u,location.href);
  if(a.origin===location.origin||(UP_ORIGIN&&a.origin===UP_ORIGIN))return a.pathname+a.search;
  return a.href;
 }catch(e){return u}
}

function saveHist(){
 const info=S.info,e=S.eps[S.cur];
 const pct=Math.round(((S.cur+1)/S.eps.length)*100);
 const item={id:S.id,title:info.title,poster:info.posterLarge||info.poster,malScore:info.malScore,kind:info.kind,ep:e.label,pct:pct};
 HIST=[item].concat(HIST.filter(function(x){return String(x.id)!==String(S.id)})).slice(0,30);
 sv('hist',HIST);
}
function markSeen(){
 const e=S.eps[S.cur];
 const arr=SEEN[S.id]||(SEEN[S.id]=[]);
 if(arr.indexOf(e.id)<0)arr.push(e.id);
 sv('seen',SEEN);
}

// الأدمن داخل الغرفة اختار حلقة: تتشغل عند الجميع
async function pushToRoom(idx){
 const ep=S.eps[idx];
 toast('جاري تجهيز الحلقة...');
 try{
  const r=await api('/links?data='+encodeURIComponent(S.id+'|'+ep.id));
  const links=(r.links||[]).sort(function(a,b){return b.quality-a.quality});
  if(!links.length){toast('لا توجد روابط لهذه الحلقة');return}
  const l=pickLink(links);
  S.cur=idx;
  tx({t:'setUrl',url:roomUrl(l),title:S.info.title+' — حلقة '+ep.label});
  markSeen();saveHist();
  closeBrowse();
  toast('تم تشغيل الحلقة '+ep.label+' للجميع');
 }catch(e){toast('حدث خطأ: '+e.message)}
}

// روابط الحلقات: بتتخزن 10 دقايق، وبنجهّز روابط الحلقة الجاية مقدماً عشان الانتقال يبقى لحظي
const LINKS_MEM={};
function epLinks(idx){
 const ep=S.eps[idx],k=S.id+'|'+ep.id;
 if(!LINKS_MEM[k]){
  LINKS_MEM[k]=api('/links?data='+encodeURIComponent(k)).then(function(r){
   const l=(r.links||[]).slice().sort(function(a,b){return b.quality-a.quality});
   if(!l.length)delete LINKS_MEM[k];
   else setTimeout(function(){delete LINKS_MEM[k]},600000);
   return l;
  }).catch(function(e){delete LINKS_MEM[k];throw e});
 }
 return LINKS_MEM[k];
}
function getPos(k){return Number(ld('pos',{})[k])||0}
function setPos(k,t){
 const m=ld('pos',{});m[k]=Math.floor(t);
 const ks=Object.keys(m);if(ks.length>200)delete m[ks[0]];
 sv('pos',m);
}

async function playEp(idx){
 if(idx<0||idx>=S.eps.length)return;
 if(roomBrowse)return pushToRoom(idx);
 if(createMode)return prepareCreate(idx);
 S.cur=idx;
 const ep=S.eps[idx];
 const box=$('player');
 // لو المشغل موجود بالفعل نكمّل فيه من غير ما نعيد بناءه (عشان ملء الشاشة ما يتقفلش)
 const reuse=!!($('eplayer')&&$('av'));
 const inFs=!!(document.fullscreenElement||document.webkitFullscreenElement);
 if(reuse){$('estatus').textContent='جاري جلب الروابط...'}
 else box.innerHTML='<div class="aplayer glass"><p class="mut">جاري جلب الروابط...</p></div>';
 renderEps();
 if(!inFs)box.scrollIntoView({behavior:'smooth',block:'start'});

 try{
  const links=await epLinks(idx);
  if(S.cur!==idx)return;
  if(!links.length){
   if(reuse&&$('estatus'))$('estatus').textContent='لا توجد روابط لهذه الحلقة';
   else box.innerHTML='<div class="aplayer glass"><p class="mut">لا توجد روابط لهذه الحلقة</p></div>';
   return;
  }
  S.links=links;
  S.q=0;
  const pq=ld('q',0);
  for(let i=0;i<links.length;i++){if(links[i].quality<=pq){S.q=i;break}}
  const title=S.info.title+' — حلقة '+ep.label;
  const quals=qualitiesOf(links);
  S.qv=links[S.q].quality;
  S.sv=-1; // السيرفر جوه الجودة: -1 = تلقائي (يجرّب كل السيرفرات)

  if(reuse&&$('eplayer')&&$('av')){
   const h=box.querySelector('.ptop h3');
   if(h)h.innerHTML=esc(S.info.title)+' — <b>حلقة '+esc(ep.label)+'</b>';
   $('estatus').textContent='';
   const pw=$('pdw');if(pw)pw.style.display='none';
  }else box.innerHTML=
   '<div class="aplayer glass">'+
   '<div class="ptop"><h3>'+esc(S.info.title)+' — <b>حلقة '+esc(ep.label)+'</b></h3></div>'+
   epPlayerHTML()+
   '<a id="pdw" target="_blank" rel="noopener noreferrer" style="display:none;margin:10px 0 0;padding:10px 14px;border-radius:12px;background:rgba(255,80,80,.12);color:inherit;text-decoration:none;font-size:14px">⚠️ الفيديو مش شغال من الموقع دلوقتي — <b>اضغط هنا تشوفه على Pixeldrain</b></a>'+
   '<div class="pctl">'+
    '<div class="prow"><span class="plbl">'+IC.film+' الجودة</span><div class="qs" id="qs"></div></div>'+
    '<div class="prow"><span class="plbl">'+IC.tv+' السيرفر</span><div class="qs" id="ss"></div></div>'+
    '<div class="prow pact">'+
     '<label class="speed" style="display:inline-flex;gap:8px;align-items:center"><span class="plbl" style="min-width:0">السرعة</span>'+
     '<select class="sel" id="sp"><option value="0.75">0.75x</option><option value="1" selected>1x</option><option value="1.25">1.25x</option><option value="1.5">1.5x</option><option value="2">2x</option></select></label>'+
     '<label class="tgl" title="ينزّل الحلقة تلقائيًا أول ما تفتحها (مرة واحدة لكل حلقة وجودة)"><input type="checkbox" id="adl"><i></i>'+IC.dl+'<span>تنزيل تلقائي</span></label>'+
     '<span class="spc"></span>'+
     '<button class="btn pri" id="wt">'+IC.users+' شاهد مع الناس</button>'+
     '<a id="dl"><button class="btn">'+IC.dl+' تحميل</button></a>'+
    '</div></div></div>';

  const v=$('av');
  const RK=S.id+'|'+ep.id;
  const grp=function(){return serversOf(links,S.qv)};
  const cur=function(){const g=grp();return (S.sv>=0&&g[S.sv])?g[S.sv]:g[0]};
  const pick=function(){const g=grp();return (S.sv>=0&&g[S.sv])?g[S.sv].original:''};
  const dlHref=function(){
   const l=cur(),pk=pick();
   return '/api/dl?data='+encodeURIComponent(S.id+'|'+ep.id)+'&q='+l.quality+'&name='+encodeURIComponent(title+' '+l.quality+'p')+(pk?'&s='+encodeURIComponent(pk):'');
  };

  function drawQ(){
   $('qs').innerHTML=chipsHTML(quals.map(function(q){return {label:q+'p',on:q===S.qv}}));
   $('qs').querySelectorAll('button').forEach(function(b){
    b.onclick=function(){
     S.qv=quals[Number(b.dataset.i)];S.sv=-1;
     sv('q',S.qv);S.q=links.indexOf(cur());
     drawQ();drawS();set(true);
    };
   });
  }
  function drawS(){
   const g=grp();
   const items=[{label:'تلقائي',sub:g.length>1?'الأفضل':'',on:S.sv<0,auto:true,title:'يجرّب كل السيرفرات لحد ما واحد يشتغل'}];
   g.forEach(function(l,i){const t=srvLabel(l,i);items.push({label:t.name,sub:t.sub,title:t.title,on:S.sv===i})});
   $('ss').innerHTML=chipsHTML(items);
   $('ss').querySelectorAll('button').forEach(function(b){
    b.onclick=function(){S.sv=Number(b.dataset.i)-1;S.q=links.indexOf(cur());drawS();set(true)};
   });
  }

  // تنزيل تلقائي: مرة واحدة لكل حلقة وجودة
  function maybeAutoDl(){
   if(!$('adl')||!$('adl').checked)return;
   const key=S.id+'|'+ep.id+'|'+cur().quality;
   const done=ld('adlDone',[]);
   if(done.indexOf(key)>=0)return;
   done.push(key);sv('adlDone',done.slice(-300));
   startDownload(dlHref());
   toast('بدأ التنزيل التلقائي: '+cur().quality+'p');
  }

  function set(keep){
   const l=cur(),pk=pick();
   const id=pdId(l);
   const w=$('pdw');
   w.style.display='none';
   S.q=links.indexOf(l);

   // مشغل الموقع: عن طريق السيرفر (تلقائي بيجرب كل السيرفرات، أو سيرفر محدد)
   let t=keep?v.currentTime:getPos(RK);
   if(!keep&&t<15)t=0;
   const sp=Number($('sp').value);
   let src=playUrl(l,pk);
   if(v._er)src+=(src.indexOf('?')<0?'?':'&')+'r='+Date.now();
   v.src=src;
   // لو الفيديو علّق أكتر من 10 ثواني نعيد التحميل من نفس المكان (3 مرات بالكتير)
   clearTimeout(v._wt);
   if(!keep){v._rt=0;v._er=0}
   v.onwaiting=function(){
    clearTimeout(v._wt);
    v._wt=setTimeout(function(){
     if(v.paused||v.readyState>=3||(v._rt||0)>=3)return;
     v._rt=(v._rt||0)+1;v._er=1;set(true);
    },8000);
   };
   v.onplaying=function(){clearTimeout(v._wt);v._rt=0;v._er=0};
   v.onloadedmetadata=function(){
    w.style.display='none';
    if(t&&(!Number.isFinite(v.duration)||t<v.duration-20))v.currentTime=t;
    v.playbackRate=sp;
    v.play().catch(function(){});
   };
   // لو السيرفر مقدرش يشغّل: نعرض رابط المشاهدة على Pixeldrain من جهاز المستخدم + نلمّح لتغيير السيرفر
   v.onerror=function(){
    // في الوضع التلقائي بنعيد المحاولة مرتين لوحدنا قبل ما نقول إن فيه مشكلة
    if(S.sv<0&&(v._ar||0)<2&&S.cur===idx){
     v._ar=(v._ar||0)+1;v._er=1;
     $('estatus').textContent='جاري إعادة المحاولة...';
     setTimeout(function(){if(S.cur===idx)set(true)},1200);
     return;
    }
    $('estatus').textContent=pk?'السيرفر ده مش شغال دلوقتي — جرّب سيرفر تاني أو اختار «تلقائي»':'تعذر تشغيل الفيديو — جرّب جودة تانية';
    if(!id)return;
    w.href='https://pixeldrain.com/u/'+id;
    w.style.display='block';
   };

   // التحميل: صفحة Pixeldrain (من جهاز المستخدم)، ولو مش Pixeldrain عن طريق السيرفر
   const dl=$('dl');
   if(id){
    dl.href='https://pixeldrain.com/u/'+id;
    dl.target='_blank';dl.rel='noopener noreferrer';
    dl.removeAttribute('download');
   }else{
    dl.href=dlHref();
    dl.removeAttribute('target');
    dl.setAttribute('download','');
   }
  }

  v._ar=0;v._m=0;v._sp=0;
  bindEpPlayer({idx:idx,n:S.eps.length,step:function(d){playEp(idx+d)},download:function(){startDownload(dlHref());toast('بدأ تحميل الحلقة '+ep.label+' ('+cur().quality+'p)')}});
  $('adl').checked=!!ld('adl',false);
  drawQ();drawS();set(false);
  $('adl').onchange=function(){
   sv('adl',this.checked);
   toast(this.checked?'التنزيل التلقائي شغال':'التنزيل التلقائي اتقفل');
   if(this.checked)maybeAutoDl();
  };
  maybeAutoDl();
  $('sp').onchange=function(){v.playbackRate=Number(this.value)};
  $('wt').onclick=function(){
   v.pause();
   openModal({links:links,q:S.q,qv:S.qv,sv:S.sv,title:title});
  };
  v.onended=function(){
   setPos(RK,0);markSeen();renderEps();
   if(idx<S.eps.length-1){toast('الحلقة التالية...');setTimeout(function(){if(S.cur===idx&&!roomId)playEp(idx+1)},1200)}
  };
  v.ontimeupdate=function(){
   if(v.duration&&v.currentTime/v.duration>.8&&!v._m){v._m=1;markSeen();renderEps()}
   if(Math.abs(v.currentTime-(v._sp||0))>=5){v._sp=v.currentTime;setPos(RK,v.currentTime)}
  };
  // نجهّز روابط الحلقة الجاية في الخلفية
  if(idx+1<S.eps.length)setTimeout(function(){if(S.cur===idx)epLinks(idx+1).catch(function(){})},4000);
  saveHist();
 }catch(e){
  if(reuse&&$('estatus'))$('estatus').textContent='حدث خطأ: '+e.message;
  else box.innerHTML='<div class="aplayer glass"><p class="mut">حدث خطأ: '+esc(e.message)+'</p></div>';
 }
}

document.addEventListener('keydown',function(e){
 const t=e.target.tagName;
 if(t==='INPUT'||t==='SELECT'||t==='TEXTAREA')return;
 const v=$('av');
 if(!v||!$('animeScr').classList.contains('on')||roomBrowse)return;
 if(e.key==='ArrowRight'){v.currentTime+=10}
 else if(e.key==='ArrowLeft'){v.currentTime-=10}
 else if(e.key==='n'||e.key==='N'){playEp(S.cur+1)}
 else if(e.key==='p'||e.key==='P'){playEp(S.cur-1)}
 else if(e.key==='f'||e.key==='F'){v.requestFullscreen&&v.requestFullscreen()}
 else if(e.key===' '){e.preventDefault();v.paused?v.play():v.pause()}
});

/* ===== نافذة إنشاء الغرفة ===== */
function pendingLink(){
 const g=serversOf(pending.links,pending.qv);
 return (pending.sv>=0&&g[pending.sv])?g[pending.sv]:g[0];
}
function drawMQ(){
 const quals=qualitiesOf(pending.links);
 $('mQ').innerHTML=chipsHTML(quals.map(function(q){return {label:q+'p',on:q===pending.qv}}));
 $('mQ').querySelectorAll('button').forEach(function(b){
  b.onclick=function(){
   pending.qv=quals[Number(b.dataset.i)];pending.sv=-1;
   sv('q',pending.qv);drawMQ();drawMS();
  };
 });
}
function drawMS(){
 const g=serversOf(pending.links,pending.qv);
 const items=[{label:'تلقائي',sub:g.length>1?'الأفضل':'',on:pending.sv<0,auto:true,title:'يجرّب كل السيرفرات لحد ما واحد يشتغل'}];
 g.forEach(function(l,i){const t=srvLabel(l,i);items.push({label:t.name,sub:t.sub,title:t.title,on:pending.sv===i})});
 $('mS').innerHTML=chipsHTML(items);
 $('mS').querySelectorAll('button').forEach(function(b){
  b.onclick=function(){pending.sv=Number(b.dataset.i)-1;drawMS()};
 });
}
function openModal(p){
 pending=p;
 if(pending.qv==null)pending.qv=pending.links[pending.q].quality;
 if(pending.sv==null)pending.sv=-1;
 $('mWhat').textContent=p.title;
 drawMQ();drawMS();
 $('mRoom').value='room-'+rnd();
 $('mName').value=localStorage.getItem('wp_name')||'';
 $('mErr').textContent='';
 $('mGo').disabled=false;
 $('mdl').classList.add('on');
}
function closeModal(){$('mdl').classList.remove('on');pending=null}
$('mCancel').onclick=closeModal;
$('mRand').onclick=function(){$('mRoom').value='room-'+rnd()};
$('mGo').onclick=function(){
 const name=$('mName').value.trim(),room=$('mRoom').value.trim();
 $('mErr').textContent='';
 if(!name||!room){$('mErr').textContent='اكتب اسمك ومعرّف الغرفة';return}
 if(!/^[a-zA-Z0-9_-]+$/.test(room)){$('mErr').textContent='المعرّف: حروف إنجليزية وأرقام و - _ فقط';return}
 if(!pending)return;
 localStorage.setItem('wp_name',name);
 myName=name;
 $('mGo').disabled=true;
 connect({t:'create',room:room,name:name,url:roomUrl(pendingLink())+(pending.sv>=0?'&s='+encodeURIComponent(pendingLink().original):''),title:pending.title,token:token}).catch(function(){
  $('mErr').textContent='تعذر الاتصال بالسيرفر';
 }).finally(function(){$('mGo').disabled=false});
};

// اختيار حلقة لإنشاء غرفة: نجيب الجودات ونفتح نافذة الإنشاء
async function prepareCreate(idx){
 const ep=S.eps[idx];
 S.cur=idx;renderEps();
 toast('جاري جلب الجودات...');
 try{
  const r=await api('/links?data='+encodeURIComponent(S.id+'|'+ep.id));
  const links=(r.links||[]).sort(function(a,b){return b.quality-a.quality});
  if(!links.length){toast('لا توجد روابط لهذه الحلقة');return}
  openModal({links:links,q:links.indexOf(pickLink(links)),title:S.info.title+' — حلقة '+ep.label});
 }catch(e){toast('حدث خطأ: '+e.message)}
}

/* ===== التوجيه ===== */
async function route(){
 const parts=location.hash.replace(/^#\/?/,'').split('/').map(decodeURIComponent);
 const p=parts[0];
 if(roomId&&!roomBrowse)return;
 if(['browse','search','anime','fav','hist'].indexOf(p)<0){
  if(!roomBrowse)show('home');
  return;
 }
 if(!roomBrowse&&!$('animeScr').classList.contains('on'))show('animeScr');
 try{
  if(p==='search')return await search(parts[1]||'',Number(parts[2])||0);
  if(p==='anime')return await detail(parts[1]);
  if(p==='fav')return favPage();
  if(p==='hist')return histPage();
  return animeHome();
 }catch(e){
  app.innerHTML=emptyBox('حدث خطأ: '+esc(e.message));
 }
}
window.addEventListener('hashchange',route);

/* =====================================================
   غرفة المشاهدة الجماعية
   ===================================================== */
$('goCreate').onclick=function(){
 setCreateMode(true);
 if(location.hash==='#/browse')route();else location.hash='#/browse';
};
$('goJoin').onclick=function(){show('joinScr')};
qa('[data-back]').forEach(function(x){x.onclick=function(){show('home')}});

const saved=localStorage.getItem('wp_name')||'';
$('jName').value=saved;
const invite=new URLSearchParams(location.search).get('room');

// معرّف ثابت للمتصفح: يسمح باسترجاع الأدمن بعد الريفرش
let token='';
try{
 token=localStorage.getItem('wp_token')||'';
 if(!token){
  token=(window.crypto&&crypto.randomUUID)?crypto.randomUUID():(String(Math.random()).slice(2)+Date.now());
  localStorage.setItem('wp_token',token);
 }
}catch(e){token=String(Math.random()).slice(2)+Date.now()}

function connect(first){
 if(connecting)return Promise.reject(new Error('Connecting'));
 if(ws&&ws.readyState===WebSocket.OPEN){tx(first);return Promise.resolve()}
 connecting=true;
 return new Promise(function(resolve,reject){
  const proto=location.protocol==='https:'?'wss://':'ws://';
  ws=new WebSocket(proto+location.host);
  ws.onopen=function(){connecting=false;ws.send(JSON.stringify(first));resolve()};
  ws.onmessage=function(e){try{onMsg(JSON.parse(e.data))}catch(err){console.error(err)}};
  ws.onerror=function(){connecting=false;reject(new Error('Connection failed'))};
  ws.onclose=function(){
   connecting=false;
   if($('roomScr').classList.contains('on'))addSys('انقطع الاتصال بالسيرفر');
  };
 });
}
function tx(o){if(ws&&ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify(o))}

$('doJoin').onclick=function(){
 const name=$('jName').value.trim(),room=$('jRoom').value.trim();
 $('jErr').textContent='';
 if(!name||!room){$('jErr').textContent='اكتب الاسم ومعرّف الغرفة';return}
 localStorage.setItem('wp_name',name);
 myName=name;
 connect({t:'join',room:room,name:name,token:token}).catch(function(){
  $('jErr').textContent='تعذر الاتصال بالسيرفر';
 });
};

function setTitle(t){
 $('rTitle').textContent=t||'';
 $('rTitleW').style.display=t?'':'none';
}

function onMsg(m){
 switch(m.t){
  case'error':
   if(autoJoining){
    autoJoining=false;
    try{sessionStorage.removeItem('wp_session')}catch(e){}
    show('home');
    break;
   }
   if($('mdl').classList.contains('on'))$('mErr').textContent=m.msg;
   else if($('joinScr').classList.contains('on'))$('jErr').textContent=m.msg;
   else if($('roomScr').classList.contains('on')){addSys(m.msg);toast(m.msg)}
   else toast(m.msg);
   break;
  case'joined':
   me.id=m.id;me.admin=m.admin;roomId=m.room;autoJoining=false;
   try{sessionStorage.setItem('wp_session',JSON.stringify({room:roomId,name:myName}))}catch(e){}
   users=m.users;
   $('rId').textContent=roomId;
   setTitle(m.title);
   closeModal();
   show('roomScr');
   setVideo(m.url,m.state,m.kind);
   renderUsers();
   updateRole();
   break;
  case'users':
   users=m.users;
   const mine=users.find(function(u){return u.id===me.id});
   if(mine)me.admin=mine.admin;
   renderUsers();voiceSync();updateRole();
   break;
  case'state':applyState(m);break;
  case'url':setTitle(m.title);setVideo(m.url,m.state,m.kind);break;
  case'chat':addChat(m);break;
  case'sys':addSys(m.text);break;
  case'signal':onSignal(m.from,m.data);break;
 }
}

/* ===== مشغل الغرفة ===== */
const rv=$('rv');
let hls=null,desired=null,scrubbing=false,hlsLoading=false,usingProxy=false,currentKind='video';

function fmt(n){
 n=Math.max(0,Math.floor(n||0));
 const h=Math.floor(n/3600),m=Math.floor(n%3600/60),s=n%60;
 return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s).padStart(2,'0');
}

function setVideo(url,state,kind){
 usingProxy=false;
 currentKind=kind||'video';
 desired={playing:!!state.playing,time:Number(state.time)||0,rt:Date.now()};
 if(hls){hls.destroy();hls=null}
 rv.pause();
 $('rstatus').textContent='جاري تحميل الفيديو...';
 if(location.protocol==='https:'&&/^http:\/\//i.test(url)){
  $('rstatus').textContent='تنبيه: الرابط HTTP والموقع HTTPS، قد يمنعه المتصفح';
 }
 const isHls=kind==='hls'||/\.m3u8(?:$|[?#])/i.test(url);
 if(isHls&&!rv.canPlayType('application/vnd.apple.mpegurl')){
  const attach=function(){
   if(!window.Hls||!Hls.isSupported()){$('rstatus').textContent='تعذر تحميل مشغل HLS';return}
   hls=new Hls();
   hls.loadSource(url);
   hls.attachMedia(rv);
   hls.on(Hls.Events.MANIFEST_PARSED,function(){$('rstatus').textContent='تم تحميل الفيديو';applyDesired()});
   hls.on(Hls.Events.ERROR,function(event,data){if(data.fatal)$('rstatus').textContent='حدث خطأ في بث الفيديو'});
  };
  if(window.Hls)attach();
  else if(!hlsLoading){
   hlsLoading=true;
   const script=document.createElement('script');
   script.src='https://cdn.jsdelivr.net/npm/hls.js@1';
   script.onload=function(){hlsLoading=false;attach()};
   script.onerror=function(){hlsLoading=false;$('rstatus').textContent='تعذر تحميل مشغل HLS'};
   document.head.appendChild(script);
  }
 }else{
  rv.src=url;
 }
 applyDesired();
}
function targetTime(){
 if(!desired)return 0;
 return desired.time+(desired.playing?(Date.now()-desired.rt)/1000:0);
}
function applyDesired(){
 if(!desired||rv.readyState<1)return;
 const t=Math.max(0,targetTime());
 try{if(Math.abs(rv.currentTime-t)>1.25)rv.currentTime=t}catch(e){}
 if(desired.playing){
  rv.play().catch(function(){$('rstatus').textContent='اضغط تشغيل الفيديو للسماح بالتشغيل'});
 }else rv.pause();
}
function applyState(s){
 desired={playing:!!s.playing,time:Number(s.time)||0,rt:Date.now()};
 applyDesired();
}
rv.onloadedmetadata=function(){
 $('rseek').max=Number.isFinite(rv.duration)?rv.duration:0;
 $('rstatus').textContent='تم تحميل الفيديو';
 applyDesired();
};
rv.onerror=function(){
 const src=rv.getAttribute('src')||'';
 // الروابط النسبية بتعدي على السيرفر أصلًا؛ غيرها نجرب عبر السيرفر لو التشغيل المباشر اترفض
 if(!usingProxy&&currentKind!=='hls'&&roomId&&src&&src.charAt(0)!=='/'){
  usingProxy=true;
  $('rstatus').textContent='التشغيل المباشر مرفوض، جاري التشغيل عبر السيرفر...';
  rv.src='/p/'+encodeURIComponent(roomId);
  rv.load();
  return;
 }
 $('rstatus').textContent='تعذر تشغيل الفيديو (قد تكون الصيغة أو الكودك غير مدعوم، أو الرابط منتهي)';
};
rv.onplay=function(){fill('rpp',IC.pause)};
rv.onpause=function(){fill('rpp',IC.play)};
rv.ontimeupdate=function(){
 if(!scrubbing)$('rseek').value=rv.currentTime;
 $('rtm').textContent=fmt(rv.currentTime)+' / '+fmt(rv.duration);
};

$('rpp').onclick=function(){
 if(!me.admin)return;
 tx({t:'control',action:rv.paused?'play':'pause',time:rv.currentTime});
};
$('rback').onclick=function(){if(me.admin)tx({t:'control',action:'seek',time:Math.max(0,rv.currentTime-10)})};
$('rfwd').onclick=function(){if(me.admin)tx({t:'control',action:'seek',time:rv.currentTime+10})};
$('rseek').oninput=function(){
 if(me.admin){scrubbing=true;rv.currentTime=Number($('rseek').value)}
};
$('rseek').onchange=function(){
 scrubbing=false;
 if(me.admin)tx({t:'control',action:'seek',time:Number($('rseek').value)});
};
$('rmute').onclick=function(){
 rv.muted=!rv.muted;
 fill('rmute',rv.muted?IC.mute:IC.vol);
};
$('rvol').oninput=function(){rv.volume=Number($('rvol').value);rv.muted=false;fill('rmute',IC.vol)};
$('rfs').onclick=async function(){
 const el=$('rplayer');
 try{
  if(document.fullscreenElement||document.webkitFullscreenElement){
   (document.exitFullscreen||document.webkitExitFullscreen).call(document);
  }else{
   await (el.requestFullscreen||el.webkitRequestFullscreen).call(el);
   try{await screen.orientation.lock('landscape')}catch(e){}
  }
 }catch(e){}
};
document.addEventListener('fullscreenchange',function(){
 if(!document.fullscreenElement){try{screen.orientation.unlock()}catch(e){}}
});

setInterval(function(){
 if(!desired)return;
 if(!me.admin)applyDesired();
 if(me.admin&&rv.readyState>=1){
  tx({t:'control',action:'sync',time:rv.currentTime,playing:!rv.paused});
 }
},3000);

function updateRole(){
 ['rpp','rback','rfwd','rseek'].forEach(function(id){$(id).disabled=!me.admin});
 $('changeUrl').style.display=me.admin?'':'none';
 $('browseBtn').style.display=me.admin?'':'none';
 if(!me.admin&&roomBrowse)closeBrowse();
 $('rrole').innerHTML=me.admin?(IC.crown+'<span>أنت الأدمن وتتحكم في الفيديو</span>'):'<span>الأدمن هو المسؤول عن تشغيل الفيديو</span>';
}
$('changeUrl').onclick=function(){
 const url=prompt('ضع رابط الفيديو الجديد');
 if(url)tx({t:'setUrl',url:url.trim()});
};

/* ===== المستخدمون والشات ===== */
function renderUsers(){
 $('rCount').textContent=users.length;
 const box=$('rusers');
 box.textContent='';
 users.forEach(function(u){
  const d=document.createElement('div');
  d.className=(u.admin?'adm ':'')+(u.mic?'mc':'');
  d.innerHTML=(u.admin?IC.crown:IC.user)+'<span></span>'+(u.mic?IC.mic:'');
  d.querySelector('span').textContent=u.name+(u.id===me.id?' (أنت)':'');
  box.appendChild(d);
 });
}
function addSys(text){
 const d=document.createElement('div');
 d.className='msg sys';
 d.textContent=text;
 pushMsg(d);
}
function addChat(m){
 const mine=m.id===me.id;
 const d=document.createElement('div');
 d.className='msg'+(mine?' me':'');
 if(!mine){const b=document.createElement('b');b.textContent=m.from;d.append(b)}
 const s=document.createElement('span');
 s.textContent=m.text;
 d.append(s);
 pushMsg(d,mine);
}
function pushMsg(d,force){
 const box=$('msgs');
 const near=box.scrollHeight-box.scrollTop-box.clientHeight<80;
 box.appendChild(d);
 if(force||near)box.scrollTop=box.scrollHeight;
}
$('chatForm').onsubmit=function(e){
 e.preventDefault();
 const text=$('chatIn').value.trim();
 if(text)tx({t:'chat',text:text});
 $('chatIn').value='';
};
$('copyLink').onclick=function(){
 const link=location.origin+'/?room='+encodeURIComponent(roomId);
 if(navigator.clipboard){
  navigator.clipboard.writeText(link).then(function(){toast('تم نسخ رابط الدعوة');addSys('تم نسخ رابط الدعوة')}).catch(function(){prompt('انسخ الرابط',link)});
 }else prompt('انسخ الرابط',link);
};
$('leave').onclick=function(){
 try{sessionStorage.removeItem('wp_session')}catch(e){}
 cleanupVoice();
 location.href=location.pathname;
};

/* ===== الصوت الجماعي WebRTC ===== */
const ICE={iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'}]};
let localStream=null;
const sendPcs=new Map(),recvPcs=new Map();

$('mic').onclick=async function(){
 if(localStream){micOff();return}
 if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){alert('المايك يحتاج HTTPS');return}
 try{
  localStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
 }catch(e){alert('لم نتمكن من تشغيل المايك');return}
 $('mic').classList.add('on');
 fill('mic',IC.mic+'<span>إيقاف المايك</span>');
 tx({t:'mic',on:true});
 voiceSync();
};
function closeSend(id){const pc=sendPcs.get(id);if(pc)pc.close();sendPcs.delete(id)}
function closeRecv(id){
 const pc=recvPcs.get(id);if(pc)pc.close();
 recvPcs.delete(id);
 const audio=$('a-'+id);if(audio)audio.remove();
}
function micOff(){
 if(!localStream)return;
 localStream.getTracks().forEach(function(t){t.stop()});
 localStream=null;
 for(const id of [...sendPcs.keys()]){tx({t:'signal',to:id,data:{kind:'bye'}});closeSend(id)}
 $('mic').classList.remove('on');
 fill('mic',IC.mic+'<span>المايك</span>');
 tx({t:'mic',on:false});
}
function cleanupVoice(){
 if(localStream)micOff();
 for(const id of [...recvPcs.keys()])closeRecv(id);
 for(const id of [...sendPcs.keys()])closeSend(id);
}
function voiceSync(){
 const ids=new Set(users.map(function(u){return u.id}));
 for(const id of [...sendPcs.keys()])if(!ids.has(id))closeSend(id);
 for(const id of [...recvPcs.keys()])if(!ids.has(id))closeRecv(id);
 if(!localStream)return;
 users.forEach(function(u){
  if(u.id!==me.id&&!sendPcs.has(u.id))connectTo(u.id);
 });
}
async function connectTo(id){
 if(!localStream||sendPcs.has(id))return;
 const pc=new RTCPeerConnection(ICE);
 sendPcs.set(id,pc);
 pc._ice=[];
 localStream.getTracks().forEach(function(track){pc.addTrack(track,localStream)});
 pc.onicecandidate=function(e){
  if(e.candidate)tx({t:'signal',to:id,data:{kind:'ice',role:'sender',cand:e.candidate}});
 };
 pc.onconnectionstatechange=function(){
  if(['failed','closed'].includes(pc.connectionState))closeSend(id);
 };
 try{
  const offer=await pc.createOffer();
  await pc.setLocalDescription(offer);
  tx({t:'signal',to:id,data:{kind:'offer',sdp:pc.localDescription}});
 }catch(e){closeSend(id)}
}
async function flushIce(pc){
 for(const c of pc._ice||[]){try{await pc.addIceCandidate(c)}catch(e){}}
 pc._ice=[];
}
async function onSignal(from,d){
 try{
  if(d.kind==='offer'){
   closeRecv(from);
   const pc=new RTCPeerConnection(ICE);
   recvPcs.set(from,pc);
   pc._ice=[];
   pc.ontrack=function(e){
    let audio=$('a-'+from);
    if(!audio){
     audio=document.createElement('audio');
     audio.id='a-'+from;
     audio.autoplay=true;
     audio.playsInline=true;
     $('audios').appendChild(audio);
    }
    audio.srcObject=e.streams[0];
    audio.play().catch(function(){});
   };
   pc.onicecandidate=function(e){
    if(e.candidate)tx({t:'signal',to:from,data:{kind:'ice',role:'receiver',cand:e.candidate}});
   };
   await pc.setRemoteDescription(d.sdp);
   await flushIce(pc);
   const answer=await pc.createAnswer();
   await pc.setLocalDescription(answer);
   tx({t:'signal',to:from,data:{kind:'answer',sdp:pc.localDescription}});
  }else if(d.kind==='answer'){
   const pc=sendPcs.get(from);
   if(pc){await pc.setRemoteDescription(d.sdp);await flushIce(pc)}
  }else if(d.kind==='ice'){
   const pc=d.role==='sender'?recvPcs.get(from):sendPcs.get(from);
   if(pc){
    if(pc.remoteDescription)await pc.addIceCandidate(d.cand);
    else pc._ice.push(d.cand);
   }
  }else if(d.kind==='bye'){
   closeRecv(from);
  }
 }catch(e){console.error('WebRTC error',e)}
}
window.addEventListener('beforeunload',cleanupVoice);

/* ===== PWA ===== */
if('serviceWorker' in navigator){
 window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){})});
}
let installEvt=null;
const standalone=window.matchMedia('(display-mode: standalone)').matches||navigator.standalone;
window.addEventListener('beforeinstallprompt',function(e){
 e.preventDefault();installEvt=e;
 if(!standalone)$('install').style.display='';
});
$('install').onclick=async function(){
 if(!installEvt)return;
 installEvt.prompt();
 try{await installEvt.userChoice}catch(err){}
 installEvt=null;
 $('install').style.display='none';
};
window.addEventListener('appinstalled',function(){$('install').style.display='none'});
if(!standalone&&/iphone|ipad|ipod/i.test(navigator.userAgent))$('iosHint').style.display='';

/* ===== ضبط ارتفاع الغرفة مع الكيبورد ===== */
function fitRoom(){
 const vv=window.visualViewport;
 const h=vv?vv.height:window.innerHeight;
 const top=vv?vv.offsetTop:0;
 const root=document.documentElement.style;
 root.setProperty('--app-h',Math.round(h)+'px');
 root.setProperty('--app-top',Math.round(top)+'px');
 if(document.body.classList.contains('inroom')){
  window.scrollTo(0,0);
  if(document.activeElement===$('chatIn')){
   const box=$('msgs');
   box.scrollTop=box.scrollHeight;
  }
 }
}
if(window.visualViewport){
 visualViewport.addEventListener('resize',fitRoom);
 visualViewport.addEventListener('scroll',fitRoom);
}
window.addEventListener('resize',fitRoom);
$('chatForm').querySelector('button').addEventListener('mousedown',function(e){e.preventDefault()});

/* ===== بدء التشغيل ===== */
route();
if(invite){$('jRoom').value=invite;show('joinScr')}

// الدخول التلقائي للغرفة بعد الريفرش
(function autoRejoin(){
 let s=null;
 try{s=JSON.parse(sessionStorage.getItem('wp_session')||'null')}catch(e){}
 if(!s||!s.room||!s.name)return;
 if(invite&&invite!==s.room)return;
 myName=s.name;
 autoJoining=true;
 connect({t:'join',room:s.room,name:s.name,token:token}).catch(function(){
  autoJoining=false;
  show('home');
 });
})();
