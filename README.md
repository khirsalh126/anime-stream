# أنمي ستريم — هيكل المشروع

```
index.html            ← الصفحة الرئيسية (HTML فقط)
server.js             ← تشغيل السيرفر وتوجيه الطلبات
Codes/
  CSS/
    style.css         ← التصميم الأساسي للصفحة
    fix.css           ← إصلاحات العرض والموبايل
    extra.css         ← تصميم الحسابات ولوحة الإدارة
    ui.css            ← تحسينات الواجهة
  js/
    app.js            ← منطق التطبيق (البحث، المشغل، الغرف، الشات)
    security.js       ← تشفير طلبات الـ API
    head.js           ← تجهيز الحساب والشات قبل التحميل
    body.js           ← الحسابات ولوحة الإدارة وأزرار المشغل
    ui.js             ← تحسينات الواجهة وزر الحساب
  server/
    config.js         ← الإعدادات (PORT, UPSTREAM, ADMIN_SECRET ...)
    state.js          ← الغرف والإحصائيات المشتركة
    pwa.js            ← المانيفست والـ Service Worker والأيقونات
    page.js           ← إرسال index.html وملفات Codes/CSS و Codes/js
    http-utils.js     ← قراءة الطلبات والرد بـ JSON وتحديد المعدل
    db.js             ← ملف الحسابات والجلسات
    auth.js           ← مسارات /auth/
    admin.js          ← إحصائيات لوحة الإدارة
    room-utils.js     ← أدوات الغرف ورسائل WebSocket
    websocket.js      ← دخول/خروج الغرف ومعالجة الرسائل
    links.js          ← فحص روابط الفيديو
    security.js       ← إخفاء بيانات السيرفر ومفتاح الـ API
    anime-api.js      ← تطبيع بيانات الأنمي
    proxy.js          ← البروكسي (/q و /api/ و /p/)
    download.js       ← التشغيل والتحميل: يجرب كل سيرفرات الجودة لحد ما واحد يشتغل
    source.js         ← مصدر البيانات (Algolia + Firestore) — الـ API المدمج
    local-api.js      ← مسارات الـ API المدمج (apiFetch)
```

التشغيل: `node server.js` (Node 18 أو أحدث، من غير npm install).

الموقع مبقاش محتاج Space الـ API (`khir123-khir`): البيانات بتيجي من جوه السيرفر.

ملفات `Codes/server` لا تُرسل للمتصفح أبداً؛ السيرفر يقدّم فقط ملفات `Codes/CSS/*.css` و `Codes/js/*.js`.
