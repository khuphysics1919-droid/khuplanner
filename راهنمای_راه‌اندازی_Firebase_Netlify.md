# راهنمای گام‌به‌گام راه‌اندازی Firebase + Netlify

این راهنما به شما کمک می‌کند برنامه‌ی خود را به‌صورت آنلاین در اختیار استادان قرار دهید.

---

## بخش ۱: ساخت پروژه در Firebase

### گام ۱: ورود به Firebase Console
1. به آدرس **console.firebase.google.com** بروید
2. با اکانت Gmail خود وارد شوید

### گام ۲: ساخت پروژه
1. روی دکمه‌ی **Add project** (یا «Create a project») کلیک کنید
2. نام پروژه را وارد کنید: مثلاً `khu-physics-planner`
3. Google Analytics را غیرفعال کنید (نیازی نیست) → **Continue**
4. روی **Create project** کلیک کنید
5. صبر کنید تا پروژه ساخته شود → روی **Continue** کلیک کنید

### گام ۳: فعال کردن Authentication
1. در منوی سمت چپ، روی **Authentication** کلیک کنید
2. روی **Get started** کلیک کنید
3. در تب **Sign-in method**، روی **Email/Password** کلیک کنید
4. اولین toggle (Email/Password) را روشن کنید → **Save**

### گام ۴: اضافه کردن کاربران
1. در همان صفحه‌ی Authentication، به تب **Users** بروید
2. روی **Add user** کلیک کنید
3. برای خودتان یک اکانت ادمین بسازید:
   - Email: `admin@khu.ac.ir` (یا ایمیل واقعی خودتان)
   - Password: یک رمز دلخواه (مثلاً `Admin123456!`)
4. برای استادان اکانت بسازید:
   - `prof1@khu.ac.ir` / رمز دلخواه
   - `prof2@khu.ac.ir` / رمز دلخواه
   - ...
5. برای معاون:
   - `deputy@khu.ac.ir` / رمز دلخواه

> **نکته:** ایمیل‌ها باید واقعی نباشند — فقط برای ورود به برنامه استفاده می‌شوند. رمزها را یادداشت کنید و به استادان بدهید.

### گام ۵: ساخت Realtime Database
1. در منوی سمت چپ ( زیر Build)، روی **Realtime Database** کلیک کنید
2. روی **Create Database** کلیک کنید
3. منطقه (Location) را **europe-west1** انتخاب کنید (نزدیک‌ترین به ایران)
4. **Locked mode** را انتخاب کنید → **Enable**
5. صبر کنید تا دیتابیس ساخته شود

### گام ۶: تنظیم قوانین امنیتی
1. در صفحه‌ی Realtime Database، تب **Rules** را باز کنید
2. کل متن را پاک کنید و این را جایگزین کنید:

```json
{
  "rules": {
    "schedule": {
      ".read": "auth != null",
      ".write": "auth.token.email == 'admin@khu.ac.ir'"
    }
  }
}
```

> **مهم:** `admin@khu.ac.ir` را با همان ایمیلی که در گام ۴ برای خودتان ساختید جایگزین کنید.

3. روی **Publish** کلیک کنید

### گام ۷: افزودن Web App و دریافت Config
1. در صفحه‌ی اصلی پروژه (Overview)، روی آیکون **`</>`** (Web) کلیک کنید
2. نام app را وارد کنید: مثلاً `khu-planner-web`
3. **Firebase Hosting** را غیرفعال کنید (چون از Netlify استفاده می‌کنیم)
4. روی **Register app** کلیک کنید
5. کد `firebaseConfig` نمایش داده می‌شود — آن را کپی کنید:

```javascript
const firebaseConfig = {
  apiKey: "AIzaSy...",
  authDomain: "khu-physics-planner.firebaseapp.com",
  databaseURL: "https://khu-physics-planner-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "khu-physics-planner",
  storageBucket: "khu-physics-planner.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef123456"
};
```

6. این مقادیر را برای گام بعدی نگه دارید

---

## بخش ۲: جایگزینی Config در برنامه

### گام ۸: ویرایش فایل firebase-sync.js
1. فایل `js/modules/firebase-sync.js` را با Notepad یا VS Code باز کنید
2. در ابتدای فایل، `FIREBASE_CONFIG` را با مقادیر واقعی خود جایگزین کنید:

```javascript
const FIREBASE_CONFIG = {
    apiKey: "AIzaSy...",  // ← مقدار واقعی
    authDomain: "khu-physics-planner.firebaseapp.com",  // ← مقدار واقعی
    databaseURL: "https://khu-physics-planner-default-rtdb.europe-west1.firebasedatabase.app",  // ← مقدار واقعی
    projectId: "khu-physics-planner",  // ← مقدار واقعی
    storageBucket: "khu-physics-planner.appspot.com",  // ← مقدار واقعی
    messagingSenderId: "1234567890",  // ← مقدار واقعی
    appId: "1:1234567890:web:abcdef123456"  // ← مقدار واقعی
};
```

3. `ADMIN_EMAIL` را با ایمیل ادمین خود جایگزین کنید:

```javascript
const ADMIN_EMAIL = "admin@khu.ac.ir";  // ← ایمیل ادمین خود
```

4. فایل را ذخیره کنید

---

## بخش ۳: آپلود روی Netlify

### گام ۹: ساخت اکانت Netlify
1. به آدرس **app.netlify.com** بروید
2. با اکانت Gmail (همان که برای Firebase استفاده کردید) وارد شوید
3. روی **Sign up» کلیک کنید و Gmail را انتخاب کنید

### گام ۱۰: آپلود پوشه
1. در داشبورد Netlify، روی **Add new site** → **Deploy manually** کلیک کنید
2. پنجره‌ی drag-and-drop باز می‌شود
3. **کل پوشه‌ی `khu_planner_v4.1.0`** را در آن بکشید و رها کنید
4. صبر کنید تا آپلود تمام شود (چند ثانیه)
5. Netlify یک لینک به شما می‌دهد: مثلاً `https://amazing-unicorn-12345.netlify.app`
6. روی لینک کلیک کنید → برنامه باز می‌شود!

### گام ۱۱: تغییر نام سایت (اختیاری)
1. در داشبورد Netlify، روی سایت خود کلیک کنید
2. به **Site settings** → **Change site name** بروید
3. نامی انتخاب کنید: مثلاً `khu-planner`
4. لینک جدید: `https://khu-planner.netlify.app`
5. این لینک را به استادان بدهید

---

## بخش ۴: استفاده

### گام ۱۲: ورود شما (ادمین)
1. به لینک Netlify بروید (مثلاً `khu-planner.netlify.app`)
2. روی **🔐 ورود** در هدر کلیک کنید
3. ایمیل ادمین و رمز را وارد کنید
4. دکمه‌ی **🌐 انتشار** ظاهر می‌شود
5. روی **🌐 انتشار** کلیک کنید → داده‌ها در Firebase ذخیره می‌شوند

### گام ۱۳: استفاده‌ی استادان
1. استادان به `khu-planner.netlify.app` می‌روند
2. روی **🔐 ورود** کلیک می‌کنند
3. ایمیل و رمز خود را وارد می‌کنند
4. برنامه‌ی هفتگی نمایش داده می‌شود (فقط خواندن)
5. وقتی شما تغییری می‌دهید و **🌐 انتشار** را می‌زنید، در عرض چند ثانیه در صفحه‌ی استادان به‌روزرسانی می‌شود

---

## بخش ۵: ارتقای برنامه

### وقتی برنامه را تغییر می‌دهید یا ارتقا می‌دهید:

#### روش ۱ (ساده): آپلود مجدد روی Netlify
1. تغییرات را در پوشه‌ی محلی اعمال کنید
2. در داشبورد Netlify، به **Deploys** بروید
3. پوشه‌ی به‌روز شده را drag-and-drop کنید
4. در عرض چند ثانیه، نسخه‌ی جدید فعال می‌شود
5. استادان فقط صفحه را رفرش کنند (Ctrl+F5)

> **توجه:** اگر `firebase-sync.js` را تغییر داده‌اید (مثلاً config)، باید دوباره آپلود کنید.

#### روش ۲ (پیشرفته): Git + Auto-deploy
اگر با Git آشنا هستید:
1. پوشه را به یک GitHub repository متصل کنید
2. در Netlify، **Site settings** → **Build & deploy** → **Link repository**
3. از این به بعد، هر بار که در Git تغییر می‌دهید و `git push` می‌زنید، Netlify به‌طور خودکار آپدیت می‌شود

---

## خلاصه‌ی سریع

| گام | کار | زمان |
|---|---|---|
| ۱ | ساخت پروژه Firebase | ۵ دقیقه |
| ۲ | فعال کردن Authentication + کاربران | ۳ دقیقه |
| ۳ | ساخت Realtime Database + Rules | ۲ دقیقه |
| ۴ | دریافت Config + جایگزینی در firebase-sync.js | ۲ دقیقه |
| ۵ | آپلود پوشه روی Netlify | ۱ دقیقه |
| ۶ | ورود + انتشار داده | ۱ دقیقه |
| ۷ | دادن لینک به استادان | — |
| **مجموع** | | **~۱۵ دقیقه** |

---

## عیب‌یابی

### مشکل: دکمه‌ی «🔐 ورود» کار نمی‌کند
- **علت:** Config جایگزین نشده است
- **راه‌حل:** گام ۸ را دوباره انجام دهید

### مشکل: ورود خطا می‌دهد
- **علت:** کاربر در Firebase ایجاد نشده است
- **راه‌حل:** گام ۴ را دوباره انجام دهید

### مشکل: استادان داده را نمی‌بینند
- **علت:** شما هنوز «🌐 انتشار» را نزده‌اید
- **راه‌حل:** وارد شوید و روی «🌐 انتشار» کلیک کنید

### مشکل: قوانین امنیتی اجازه نوشتن نمی‌دهند
- **علت:** Rules درست تنظیم نشده‌اند
- **راه‌حل:** گام ۶ را دوباره انجام دهید

### مشکل: Netlify از داخل ایران باز نمی‌شود
- **راه‌حل:** از VPN استفاده کنید یا از هاست ایرانی استفاده کنید
