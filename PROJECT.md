# أنمي ستريم — دليل المشروع

> الملف ده بيشرح المشروع كله: كل ملف بيعمل إيه، والملفات بتكلّم بعض إزاي.
> **لأي AI بيقرا الملف ده:** اقرأه كويس قبل ما تعدّل أي حاجة. ولو محتاج تعدّل ملف معيّن، اطلب محتواه الحالي الأول. متكتبش ملف من الذاكرة.

---

## 1. فكرة المشروع

موقع عربي (RTL) لمشاهدة الأنمي، شغال كـ PWA:
- **تصفّح وبحث** عن الأنمي، وصفحة لكل أنمي فيها الحلقات.
- **مشغّل فيديو** بجودات مختلفة (1080p / 720p / 480p) و**زرار تحميل**.
- **غرف مشاهدة جماعية**: كل اللي في الغرفة بيشوفوا الفيديو متزامن، وفيه شات وصوت (WebRTC).
- **حسابات**: تسجيل دخول، ومزامنة المفضلة وسجل المشاهدة، ولوحة إدارة للأدمن.

**الاستضافة:** Space واحد على Hugging Face (`khir123/vc`)، Node.js من غير أي مكتبات خارجية (`http` و`crypto` و`fs` و`fetch` المدمج بس، ومحتاج Node 18 أو أحدث).

**مصدر البيانات:** السيرفر نفسه بيجيب البيانات من Algolia (البحث) ومن Firestore (التفاصيل والحلقات والسيرفرات) بتوع تطبيق AnimeWitcher. ده كان API منفصل على Space `khir123/khir`، **واتدمج جوه المشروع** في `Codes/server/source.js` و`Codes/server/local-api.js`. يعني الموقع مبقاش محتاج أي API برّه.

---

## 2. شكل الملفات (Space الموقع `vc`)

```
index.html                ← الصفحة الوحيدة (HTML بس، من غير CSS أو JS جواها)
server.js                 ← نقطة التشغيل: سيرفر HTTP + توزيع الطلبات + WebSocket
Codes/
  CSS/                    ← ⚠️ اسم الفولدر بحروف كبيرة (CSS)
    style.css             ← التصميم الأساسي
    fix.css               ← إصلاحات العرض والموبايل
    extra.css             ← تصميم الحسابات ولوحة الإدارة
    ui.css                ← تحسينات الواجهة
    player.css            ← لوحة تحكم مشغل الحلقة (الجودة ← السيرفر ← التنزيل التلقائي)
  js/
    security.js           ← تشفير طلبات /api/ (لازم يشتغل قبل أي fetch)
    head.js               ← تجهيزات قبل تحميل الصفحة
    app.js                ← منطق التطبيق كله (أكبر ملف)
    body.js               ← الحسابات ولوحة الإدارة وأزرار المشغل
    ui.js                 ← تحسينات الواجهة وزر الحساب
    player.js             ← مشغل الحلقة (نفس شكل مشغل الغرفة) واختيار الجودة والسيرفر والتنزيل التلقائي
  server/
    config.js  state.js  pwa.js  page.js  http-utils.js
    db.js  auth.js  admin.js
    room-utils.js  websocket.js  links.js
    security.js  anime-api.js  proxy.js  download.js
    source.js  local-api.js     ← الـ API المدمج (Algolia + Firestore)
data/accounts.json        ← بيتعمل لوحده (الحسابات والجلسات)
```

**التشغيل:** `node server.js`، ومفيش `npm install` ولا `package.json` لازمين.

---

## 3. ترتيب تحميل الصفحة (`index.html`)

جوه `<head>`:
1. `/Codes/CSS/style.css` ← `fix.css` ← `extra.css` ← `ui.css`. **الترتيب مهم** لأن كل ملف بيكتب فوق اللي قبله.
2. `<!--SK-->`: السيرفر بيبدّل التعليق ده مع كل طلب بسكريبت `window.__S=[sid, key]`، وده مفتاح التشفير بتاع الجلسة.
3. `/Codes/js/security.js` ← `/Codes/js/head.js`

في آخر `<body>`:
4. `/Codes/js/app.js` ← `/Codes/js/body.js` ← `/Codes/js/ui.js`

كل السكريبتات عادية (مش modules) وبتشتغل بالترتيب. `app.js` بيعرّف متغيرات عامة بـ `const` (زي `$` و`S` و`api`)، والملفات اللي بعده ممكن تستخدمها.

---

## 4. مسارات السيرفر (`server.js`)

| المسار | الملف اللي بيرد | الوظيفة |
|---|---|---|
| `POST /q` | `proxy.js` ← `secApi` | طلبات `/api/` المشفّرة بـ AES-GCM (المتصفح بيبعت كل `fetch('/api/...')` من هنا عن طريق `security.js`) |
| `GET /api/dl` | `download.js` ← `downloadProxy` | **التحميل**: يجرّب كل سيرفرات الجودة المختارة |
| `GET /api/anime/<a>/episode/<e>/stream?quality=` | `proxy.js` ← `download.js` ← `streamProxy` | **التشغيل**: نفس طريقة التحميل، يجرّب كل السيرفرات لحد ما واحد يشتغل |
| `GET /api/...` | `proxy.js` ← `proxy` | بروكسي للـ API وللفيديو (البث) |
| `GET /p/<roomId>` | `proxy.js` ← `partyProxy` | فيديو الغرفة الجماعية |
| `/auth/...` | `auth.js` ← `authRoute` | الحسابات ولوحة الإدارة |
| `/Codes/CSS/*.css` و`/Codes/js/*.js` | `page.js` ← `serveStatic` | ملفات الواجهة (**ملفات `Codes/server` مش بتتبعت للمتصفح أبداً**) |
| `/manifest.webmanifest` و`/sw.js` و`/icon-192.png` و`/icon-512.png` | `pwa.js` | ملفات الـ PWA |
| أي مسار تاني | `page.js` ← `sendPage` | `index.html` |
| WebSocket upgrade | `websocket.js` ← `wsAccept` + `attach` | الغرف الجماعية |

---

## 5. ملفات السيرفر (`Codes/server/`)

كل ملف CommonJS: بيطلب اللي محتاجه بـ `require('./x')`، وبيصدّر بـ `module.exports`.

| الملف | بيعمل إيه | بيصدّر |
|---|---|---|
| `config.js` | الإعدادات ومتغيرات البيئة | `ROOT, PORT, UPSTREAM, ADMIN_SECRET, MAX_PAYLOAD, ROOM_TTL, UA, AL` |
| `state.js` | الحالة المشتركة في الذاكرة | `rooms` (Map)، `STATS`، `allClients` (Set) |
| `pwa.js` | المانيفست والـ Service Worker، وبيرسم الأيقونات PNG بالكود | `MANIFEST, SW, ICON192, ICON512` |
| `page.js` | بيقرا `index.html` مرة واحدة ويبعته، وبيقدّم ملفات CSS وJS (بيلاقي فولدر `CSS` أو `css` مهما كانت حالة الحروف) | `sendPage, serveStatic` |
| `http-utils.js` | قراءة جسم الطلب، والرد بـ JSON، وتحديد عدد الطلبات لكل IP | `readBody, readRaw, sendJson, limit` |
| `db.js` | ملف الحسابات `data/accounts.json` (أو `/data` أو `DATA_DIR`)، وتشفير كلمات المرور (scrypt)، والجلسات (30 يوم) | `DB, DB_FILE, saveDB, hashPw, newSession, userFromToken` |
| `auth.js` | `/auth/register` و`/auth/login` و`/auth/logout` و`/auth/me` و`GET/PUT /auth/data` (مزامنة المفضلة والسجل) و`/auth/admin/stats` | `authRoute` |
| `admin.js` | التحقق من سر الأدمن، وإحصائيات لوحة الإدارة | `adminStats, checkAdminSecret, secretError` |
| `room-utils.js` | أدوات الغرف: إطارات WebSocket، والإرسال والبث، وقائمة المستخدمين، ووقت الفيديو الحالي، ورسائل النظام | `send, broadcast, frame, snapshot, usersList, currentTime, systemMessage, clean, ownerOf, historyFor, validMeta` |
| `websocket.js` | بروتوكول WebSocket يدوي، والدخول والخروج من الغرف، ومعالجة الرسائل | `wsAccept, attach` |
| `links.js` | تنظيف روابط الفيديو، ومنع العناوين الداخلية (SSRF)، والتأكد إن الرابط فيديو فعلاً | `normalizeVideoUrl, isPrivateHost, probeAny` |
| `security.js` | إخفاء عنوان الـ API الأصلي من الردود (`scrub`)، ومفتاح AES لكل جلسة | `scrub, apiKey, skScript` |
| `source.js` | **مصدر البيانات:** البحث وأحدث الأنميات من Algolia، والتفاصيل والحلقات والسيرفرات من Firestore، وتحويل بيانات Firestore لـ JSON، وأدوات Pixeldrain والجودة. فيه كاش في الذاكرة (الحلقات والسيرفرات 5 دقايق، التفاصيل 10، البحث دقيقتين) | `searchAnime, getLatestAnime, getAnimeDocument, getEpisodes, getServers, findEpisode, isPixeldrain, extractPixeldrain, qualityNumber, getPixeldrainServers, getAllServerLinks` |
| `local-api.js` | **الـ API المدمج:** نفس مسارات الـ API القديم بس من غير HTTP. `apiFetch(path)` بديل `fetch(UPSTREAM + path)` وبيرجّع `{ok, status, json(), text()}`. لو متغير البيئة `UPSTREAM` متحدد، بيكلّم الـ API الخارجي بداله | `apiFetch` |
| `anime-api.js` | بيكلّم الـ API (عن طريق `apiFetch`) ويعدّل شكل الرد: البحث، وتفاصيل الأنمي والحلقات، وروابط الحلقة، وتحويل رابط `/stream` لرابط Pixeldrain | `computeNormalizedJson, resolveTarget, upJson` |
| `proxy.js` | `/q` (المشفّر) و`/api/*` و`/p/<room>`، وبيمرّر الفيديو كـ stream ويدعم `Range` | `secApi, proxy, partyProxy` |
| `download.js` | التشغيل والتحميل: يجرّب كل سيرفرات الجودة المختارة (التفاصيل في قسم 8) | `downloadProxy, streamProxy` |

**مين بيطلب مين:**
```
server.js → config, state, pwa, auth, proxy, websocket, page, download
auth      → http-utils, admin, db, state
admin     → config, state, db, room-utils
websocket → room-utils, state, config, db, links
proxy     → http-utils, security, anime-api, config, links, state, download, local-api
download  → config, http-utils, anime-api, links, local-api
anime-api → config, links, local-api
local-api → config, source
source    → config
page      → config, security
security  → config      links → config      db → config
```
مفيش ملفين بيطلبوا بعض. **لو هتضيف ملف جديد،** لازم `server.js` أو ملف تاني يطلبه بـ `require`، Node مبيشغّلش الملفات الجديدة لوحده.

**مسارات `/api/` اللي `anime-api.js` بيعدّلها:**
- `/api/search?q=&page=`
- `/api/anime/<id>`: تفاصيل الأنمي والحلقات مع بعض
- `/api/links?data=<animeId>|<episodeId>`: روابط Pixeldrain مترتبة من الأعلى جودة. كل رابط شكله `{quality, server, size, original, play}`، و`play` = `/api/anime/<a>/episode/<e>/stream?quality=1080p`
- أي مسار تاني بيتبعت للـ API زي ما هو.

**رسائل WebSocket:**
- من المتصفح للسيرفر (`t`): `create`, `join`, `control`, `setUrl`, `chat`, `mic`, `signal`
- من السيرفر للمتصفح (`t`): `joined`, `state`, `url`, `users`, `chat`, `sys`, `signal`, `error`

---

## 6. ملفات الواجهة (`Codes/js/`)

| الملف | بيعمل إيه |
|---|---|
| `security.js` | بيبدّل `window.fetch`: أي طلب `GET` لـ `/api/...` بيتشفّر ويتبعت `POST /q`. بيعتمد على `window.__S` اللي السيرفر حاطه في الصفحة |
| `head.js` | بيعمل `window.__AS` وأدوات الشات، قبل ما الصفحة تكمّل تحميل |
| `app.js` | **التطبيق كله**. أقسامه بالترتيب: أيقونات (`IC`)، تخزين محلي (`ld`/`sv`)، الحالة العامة (`S`)، الشاشات (`show`)، الكروت، الرئيسية (أحدث الحلقات)، الحلقات (`renderEps`)، روابط الحلقة والمشغل (`playEp`، `pickLink`)، نافذة إنشاء غرفة (`openModal`)، التوجيه (`route`)، الاتصال بالغرفة (`connect`)، مشغل الغرفة (HLS وMP4)، المستخدمين والشات، الصوت الجماعي (WebRTC)، PWA، ضبط الكيبورد، وبدء التشغيل |
| `body.js` | نوافذ تسجيل الدخول والحساب، ومزامنة `fav` و`hist` و`seen` مع `/auth/data`، ولوحة الإدارة، وأزرار إضافية للمشغل |
| `ui.js` | تحسينات شكل الصفحة الرئيسية وزرار الحساب |

**التوجيه (hash):** `#/` الصفحة الأولى، `#/browse` التصفح، `#/search/<q>/<page>` البحث، `#/anime/<id>` صفحة الأنمي، `#/fav` المفضلة، `#/hist` سجل المشاهدة.

**localStorage:** `q` (الجودة المفضلة)، `fav`، `hist`، `seen`، `recent`، `wp_name` (الاسم في الغرف)، `authToken`.

**دوال مهمة في `app.js`:** `api(p)` ← `fetch('/api'+p)`، و`$(id)` ← `getElementById`، و`esc()` عشان الـ HTML ميتنفّذش، و`toast(msg)` لرسالة سريعة، و`tx(obj)` لإرسال رسالة WebSocket.

---

## 7. ملفات التصميم (`Codes/CSS/`)

| الملف | المحتوى |
|---|---|
| `style.css` | التصميم الأساسي: المتغيرات، الخلفية والدوائر المتحركة (`#bg .orb`)، الشاشات، الكروت، المشغل، الغرفة، النوافذ، والـ `nav` |
| `fix.css` | إصلاحات الأداء والارتفاع على الموبايل (`100dvh`) |
| `extra.css` | زرار الحساب، ونوافذ تسجيل الدخول، ولوحة الإدارة (`.adm-*`) |
| `ui.css` | منع السكرول بالعرض، وتظبيط الهيدر والصفحة الرئيسية |

---

## 8. التشغيل والتحميل (`/stream` و`/api/dl`)

**المشكلة اللي اتحلّت:** Pixeldrain بيرفض أي متصفح يفتح الرابط المباشر (`hotlink_detected`). عشان كده التحميل بيعدّي على السيرفر.

**من المتصفح (`app.js` جوه `playEp` ← `set()`):**
```js
$('dl').href='/api/dl?data='+encodeURIComponent(S.id+'|'+ep.id)+'&q='+l.quality+'&name='+encodeURIComponent(title+' '+l.quality+'p');
```
والزرار نفسه: `<a id="dl" download>`

**في السيرفر (`download.js`):**
1. يطلب من الـ API `GET /anime/<a>/episode/<e>/links?quality=<q>p`، فيرجع كل السيرفرات بالجودة دي.
2. لو الـ API قديم ومفيهوش `/links`، يستخدم `/api/links` (Pixeldrain) و`/anime/<a>/episode/<e>/servers` بداله.
3. يسيب السيرفرات اللي بالجودة المختارة **بس** (`FHD`=1080، `HD`=720، `SD`=480).
4. يجرّب كل رابط بالترتيب. رابط Pixeldrain بيتجرّب بأكتر من شكل (`/api/file/ID` و`?download` و`pixeldrain.net`). وكل محاولة ليها 20 ثانية.
5. لو الرد مش فيديو (JSON أو HTML)، يروح للي بعده. أول رابط يشتغل، الفيديو بيتبعت للمستخدم بـ `Content-Disposition: attachment`.
6. لو كلهم فشلوا، تظهر صفحة خطأ بالعربي. وفي الـ Logs بيتكتب `download: ok/failed <url>` لكل محاولة.

**التشغيل** (`/api/anime/<a>/episode/<e>/stream?quality=1080p`، وكمان `/p/<room>` في الغرف) بيستخدم نفس الدالة `openSource` في `download.js`:
- بيجرّب نفس قائمة السيرفرات بنفس الترتيب، ويبعت أول واحد يشتغل للمشغل (ويدعم `Range` عشان التقديم في الفيديو).
- **الرابط اللي اشتغل بيتحفظ 10 دقايق**، فلما المستخدم يقدّم في الفيديو بيتجرّب الأول من غير ما يعيد كل المحاولات. ولو وقف، بيتشال ويرجع يجرّب الباقي.
- قائمة السيرفرات بتتحفظ 5 دقايق.
- في الـ Logs: `stream: ok/failed <url>`، ولو كله فشل: `stream: all failed`.

**تنبيه:** Pixeldrain المجاني ليه حد يومي لكل IP، والتشغيل والتحميل الاتنين بيعدّوا على IP السيرفر. لو الحد خلص، روابط Pixeldrain هتفشل لحد ما يرجع.


### المشاهدة والتحميل من جهاز المستخدم
- **Pixeldrain بيمنع عرض مشغله جوه مواقع تانية** (iframe بيظهر "رفض الاتصال")، عشان كده المشاهدة في الموقع بتعدّي على السيرفر (`/stream`).
- **لو السيرفر مقدرش يشغّل الفيديو** (مثلاً حد Pixeldrain بتاع السيرفر خلص)، بيظهر تحت المشغل شريط `#pdw` فيه رابط لصفحة الحلقة على Pixeldrain (`https://pixeldrain.com/u/<id>`). المستخدم يشوفها هناك، والاستهلاك يتحسب على الـ IP بتاعه، وحد كل مستخدم 6 GB.
- **التحميل:** لو الرابط Pixeldrain، الزرار بيفتح `https://pixeldrain.com/u/<id>` في تاب جديد، والمستخدم بينزّل من هناك. لو مش Pixeldrain، بيستخدم `/api/dl` عن طريق السيرفر.
- الدالة `pdId(l)` في `app.js` بتطلّع رقم ملف Pixeldrain من `l.original`.

---

## 9. الـ API المدمج (`local-api.js`)

نفس مسارات الـ API القديم بالظبط (كان على `khir123-khir.hf.space`)، بس بقى دوال جوه السيرفر:

| المسار | الرد |
|---|---|
| `/search?q=&limit=` | نتايج البحث |
| `/latest?page=&limit=` | أحدث الأنميات |
| `/anime/:id` | تفاصيل أنمي واحد |
| `/anime/:id/episodes` | قائمة الحلقات (`doc_id` هو رقم الحلقة) |
| `/anime/:id/episode/:ep` | حلقة واحدة |
| `/anime/:id/episode/:ep/servers` | كل السيرفرات الظاهرة (`{name, quality, link, visible}`) |
| `/anime/:id/episode/:ep/pixeldrain[?quality=1080p]` | سيرفرات Pixeldrain بس، و`direct` = `https://pixeldrain.com/api/file/<id>`. المشغل بيستخدم المسار ده |
| `/anime/:id/episode/:ep/links[?quality=1080p]` | **كل** السيرفرات: `{server, host, quality, quality_num, original, direct, pixeldrain}`، مترتبة من الأعلى جودة وPixeldrain الأول. التشغيل والتحميل بيستخدموا المسار ده |
| `/api/download?link=` | بيحوّل رابط Pixeldrain لرابط مباشر |

الملفات التانية بتطلبها كده: `apiFetch('/anime/' + aid + '/episode/' + eid + '/links?quality=1080p')`. وأي طلب `/api/...` من المتصفح مش متعدّل في `anime-api.js` بيروح لـ `apiFetch` على طول.

**صفحة الفحص:** افتح `/diag?q=naruto` في المتصفح. هتلاقي فيها حالة كل طلب لـ Algolia (`series` و`recent`) وFirestore: كود الخطأ، وعدد النتايج، والوقت. استخدمها لو البحث أو صفحة الأنمي وقفوا.

**الاتصال:** `source.js` بيستخدم `https` المدمج في Node بنفس طريقة axios في الـ API الأصلي (فك الضغط، والتحويلات، والبروكسي من `HTTPS_PROXY`)، مش `fetch`.

**اتشال من الـ API القديم:** تدوير البروكسيات (`PROXIES`) ومسار `/play` اللي كان بيفحص الروابط من خلالها.

---

## 10. متغيرات البيئة (Settings ← Variables and secrets في الـ Space)

| المتغير | الافتراضي | الاستخدام |
|---|---|---|
| `PORT` | `3000` | بورت السيرفر |
| `UPSTREAM` | (فاضي) | **سيبه فاضي.** لو حطيت فيه عنوان API خارجي، الموقع هيستخدمه بدل الـ API المدمج |
| `ALGOLIA_APP_ID` / `ALGOLIA_API_KEY` | القيم المكتوبة في `source.js` | لو المفاتيح اتغيّرت، حط الجديدة هنا من غير ما تعدّل الكود |
| `ADMIN_SECRET` | قيمة مكتوبة في `config.js` | سر الأدمن، وبيتعمل منه مفتاح تشفير `/q`. **الأحسن تحطه في Secrets** |
| `DATA_DIR` | `/data` لو موجود، غير كده `./data` | مكان ملف الحسابات |
| `ROOM_TTL_MIN` | `360` | الغرفة الفاضية بتتمسح بعد كام دقيقة |

---

## 11. حاجات لازم تاخد بالك منها

- **حروف الأسماء مهمة:** Hugging Face شغال على Linux، و`CSS` غير `css`. اللينكات في `index.html` بتشاور على `/Codes/CSS/`.
- **متكتبش ملف من الذاكرة:** اطلب النسخة الحالية الأول، الملفات اتعدّلت أكتر من مرة.
- **أي ملف جديد في `Codes/server`** لازم يتطلب بـ `require` من `server.js` أو من ملف تاني، وكمان يتعمله مسار في `server.js` لو محتاج.
- **أي ملف جديد في `Codes/CSS` أو `Codes/js`** لازم يتضاف كـ `<link>` أو `<script>` في `index.html`. السيرفر بيقدّم أي ملف `.css` أو `.js` في الفولدرين دول.
- **المتصفح مبيكلّمش Firestore ولا Pixeldrain مباشرة** (ما عدا صفحة Pixeldrain في التحميل والشريط الأحمر). استثناء: الصفحة الرئيسية بتجيب "أحدث الحلقات" من Algolia مباشرة جوه `app.js`.
- **السيرفر بيمنع العناوين الداخلية:** أي رابط جاي من برّه بيتفحص بـ `isPrivateHost` قبل ما السيرفر يطلبه.
- **بعد أي تعديل** الـ Space بيعمل restart لوحده. ولو فيه خطأ، الـ Logs بتقول اسم الملف ورقم السطر.


---

## 10. مشغل الحلقة واختيار السيرفر (`player.js` + `player.css`)

- مشغل الحلقة بقى **نفس مشغل الغرفة** (نفس الكلاسات `.rplayer` و`.rbar`)، بأسماء عناصر تبدأ بـ `e` (`epp` و`eseek` و`etm` ...) والفيديو id بتاعه `av`. تصميمه بيتشارك مع مشغل الغرفة عن طريق selectors من نوع `:is(#rpp,#epp)` في ملفات الـ CSS، فأي تعديل في شكل مشغل الغرفة بيظهر في مشغل الحلقة.
- تحت المشغل لوحة تحكم: **الجودة ← السيرفر ← (السرعة، تنزيل تلقائي، شاهد مع الناس، تحميل)**. نفس صفي الجودة والسيرفر موجودين في نافذة «شاهد مع الناس» (`mQ` و`mS`).
- **السيرفر:** «تلقائي» (يجرّب كل السيرفرات) أو سيرفر محدد. المحدد بيتبعت في الرابط كـ `&s=<رابط السيرفر الأصلي>` لـ `/api/.../stream` و`/api/dl`، و`download.js` (`openSource`) بيجرّب السيرفر ده بس. لو الرابط مش من سيرفرات الحلقة نفسها بيرجع للتلقائي (عشان السيرفر ميبقاش بروكسي لأي رابط).
- **التنزيل التلقائي:** مفتاح محفوظ في `localStorage` (`adl`). لما يكون شغال، أول ما تفتح حلقة بتتنزّل تلقائي عن طريق `/api/dl` (مرة واحدة لكل حلقة وجودة، والمتنزّل بيتسجّل في `adlDone`).
