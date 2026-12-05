# أنمي ستريم — تطبيق React Native (Expo)

يستخدم نفس السيرفر (`/api/latest` و`/api/search` و`/api/anime/:id` و`/api/links`).

```
cd mobile
npm install
EXPO_PUBLIC_API_URL=https://<your-service>.up.railway.app npx expo start
```
افتح التطبيق بـ Expo Go على موبايلك. شاشات: الرئيسية والبحث، تفاصيل الأنمي والحلقات، المشغّل بجودات.

## بناء APK
```
cd mobile
npm install
npx eas-cli login
npx eas-cli build -p android --profile apk
```
البناء بيتم على سيرفرات Expo (مجاني)، وفي الآخر بيدّيك رابط تحميل الـ APK. عنوان السيرفر متثبّت جوه الـ APK من `eas.json`.
