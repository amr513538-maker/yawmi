# يومي

منظم يومي شخصي كتطبيق أندرويد: اليوم، الأكل، الكورسات، المتابعة، الإعدادات.

- الشاشات: ملفات HTML في `www/` (كل شاشة ملف، و`index.html` هو الإطار وشريط التنقل).
- التنبيهات: `src/native.js` (Capacitor Local Notifications)، بيتبني لـ`www/native.js`.
- البيانات: محفوظة على التليفون نفسه (localStorage)، من غير سيرفر.

## تنزيل التطبيق

كل push على `main` بيبني APK تلقائي. افتح **Releases** في الريبو ونزّل `yawmi.apk` على التليفون.

## البناء يدوي

```
npm ci
npm run sync
cd android && ./gradlew assembleDebug
```

محتاج Node 24 و Java 21 و Android SDK.
