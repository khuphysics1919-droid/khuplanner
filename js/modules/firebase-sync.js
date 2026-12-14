// ============================================================
// FIREBASE-SYNC - همگام‌سازی ابری با Firebase (نسخه‌ی ۴.۳.۱۰ + وصله‌ی ۵.۰.۲)
// ============================================================
// ۵.۰.۲: افزودن _pullCloudOnce — ادمین هنگام ورود، داده‌ی ابر را یک‌بار
//         دریافت می‌کند (پیش‌تر فقط viewer/supervisor داده را می‌گرفتند).
// این ماژول مسئول:
//  ۱. راه‌اندازی Firebase
//  ۲. احراز هویت (ورود/خروج)
//  ۳. انتشار داده‌ها در فضای ابری (فقط ادمین)
//  ۴. دریافت زنده‌ی داده‌ها (برای Viewer)
//  ۵. تشخیص نقش کاربر (ادمین / استاد / معاون)
//
// ساختار داده در Firebase Realtime Database:
//  /schedule/<facultyId>/allTerms         — کل داده‌ی ترم‌ها
//  /schedule/<facultyId>/facultyName     — نام دانشکده
//  /schedule/<facultyId>/lastUpdated      — زمان آخرین به‌روزرسانی
//  /schedule/<facultyId>/updatedBy        — ایمیل منتشرکننده
//
// قوانین امنیتی (Rules):
//  - خواندن: فقط کاربران وارد‌شده (auth != null)
//  - نوشتن: فقط ادمین (auth.token.email == ADMIN_EMAIL)
// ============================================================

// Your web app's Firebase configuration
const FIREBASE_CONFIG = {
    apiKey: "AIzaSyD9zw558LwekbHMLUBDM--0sjpnN5m18uQ",
    authDomain: "khu-physics-planner-7a9c9.firebaseapp.com",
    databaseURL: "https://khu-physics-planner-7a9c9-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "khu-physics-planner-7a9c9",
    storageBucket: "khu-physics-planner-7a9c9.firebasestorage.app",
    messagingSenderId: "989458836356",
    appId: "1:989458836356:web:65baebfdcf4b9a1c358bd1"
};
// ===== ایمیل ادمین (تنها کسی که می‌تواند داده را در فضای ابری ویرایش کند) =====
const ADMIN_EMAIL = "khu.physics1919@gmail.com";

// ===== شناسه‌ی دانشکده (برای جداسازی داده‌ی دانشکده‌های مختلف) =====
const FACULTY_ID = "physics_khu";

// ===== وضعیت همگام‌سازی =====
let _firebaseInitialized = false;
let _currentUser = null;
let _currentUserRole = null;  // 'admin' | 'viewer' | null
let _currentUserProfName = null;  // نام استاد اگر Viewer باشد
let _cloudListenerActive = false;

// ============================================================
// راه‌اندازی Firebase
// ============================================================

function initFirebase() {
    if (_firebaseInitialized) return;
    if (typeof firebase === 'undefined') {
        console.warn('Firebase SDK بارگذاری نشده. لطفاً اینترنت را بررسی کنید.');
        return;
    }

    try {
        firebase.initializeApp(FIREBASE_CONFIG);
        _firebaseInitialized = true;
        console.log('✅ Firebase راه‌اندازی شد.');

        // بررسی وضعیت احراز هویت هنگام لود برنامه
        firebase.auth().onAuthStateChanged(function(user) {
            if (user) {
                _currentUser = user;

                // نسخه‌ی ۴.۴.۱: سه نقش — admin / supervisor / viewer
                // admin: فقط ADMIN_EMAIL (شما) — کل برنامه + ویرایش + انتشار
                // supervisor: ایمیل در profEmailsDatabase نیست ولی admin هم نیست — کل برنامه بدون ویرایش
                // viewer: ایمیل در profEmailsDatabase هست — فقط برنامه‌ی خودش
                if (user.email === ADMIN_EMAIL) {
                    _currentUserRole = 'admin';
                    _currentUserProfName = null;
                } else {
                    const matchedProf = _matchProfByEmail(user.email);
                    if (matchedProf) {
                        _currentUserRole = 'viewer';
                        _currentUserProfName = matchedProf;
                    } else {
                        _currentUserRole = 'supervisor';
                        _currentUserProfName = null;
                    }
                }

                _updateCloudUI();
                _hideAppLock();
                console.log('🔐 کاربر وارد شده:', user.email, 'نقش:', _currentUserRole, 'استاد:', _currentUserProfName || '—');

                // اگر Viewer است، داده‌ی ابری را بارگذاری کن + فیلتر استاد
                if (_currentUserRole === 'viewer') {
                    _startCloudListener();
                    _applyProfFilter(user.email);
                } else if (_currentUserRole === 'supervisor') {
                    // supervisor هم داده‌ی ابری را بارگذاری کند (نسخه‌ی ۴.۴.۱)
                    _startCloudListener();
                } else if (_currentUserRole === 'admin') {
                    // نسخه‌ی ۵.۰.۲: ادمین هم داده‌ی ابر را یک‌بار دریافت کند.
                    // پیش‌تر داده‌ی ابر فقط برای viewer/supervisor بارگذاری می‌شد و
                    // ادمین در مرورگر/دستگاه تازه، برنامه را خالی می‌دید و به اشتباه
                    // نتیجه می‌گرفت داده‌ها منتشر نشده‌اند.
                    _pullCloudOnce();
                }
            } else {
                _currentUser = null;
                _currentUserRole = null;
                _currentUserProfName = null;
                _updateCloudUI();
                _showAppLock();
                console.log('🔒 کاربر خارج شده.');
            }
        });
    } catch (e) {
        console.error('خطا در راه‌اندازی Firebase:', e);
    }
}

// ============================================================
// دریافت داده از فضای ابری (نسخه‌ی ۵.۰.۳ — برای ادمین)
// ============================================================
// وصله‌ی ۵.۰.۲ اشکال داشت: برنامه در هر مرورگر تازه یک «ترم پیش‌فرض»
// خالی می‌سازد، پس شمارش ترم‌های محلی هرگز صفر نمی‌شد و واکشی ابر
// عملاً از کار می‌افتاد و ادمین فکر می‌کرد «داده‌ها منتشر نمی‌شوند».
//
// منطق نسخه‌ی ۵.۰.۳ — مقایسه با «برچسب همگام‌سازی»:
//   - بعد از هر انتشار موفق، زمان انتشار در localStorage ذخیره می‌شود.
//   - هنگام ورود ادمین: اگر برچسب ابر با برچسب ذخیره‌شده فرق داشته باشد،
//     یعنی از این مرورگر، انتشار تازه‌تری انجام شده است → داده‌ی ابر
//     جایگزین داده‌ی محلی می‌شود.
//   - اگر برچسب‌ها برابر باشند → داده‌ی محلی حفظ می‌شود.
//   - دکمه‌ی «دریافت از ابر» هر وقت ادمین بخواهد، داده‌ی ابر را
//     اجباری بارگذاری می‌کند (force=true).

let _pullCloudOnceBusy = false;
const CLOUD_SYNC_MARKER_KEY = 'khu_planner_lastCloudSync';

function _loadCloudDataIntoState(data) {
    AppState.setAllTerms(data.allTerms);
    if (data.facultyName) AppState.setFacultyName(data.facultyName);
    if (data.currentTerm) AppState.setCurrentTerm(data.currentTerm);
    if (data.profEmailsDatabase) AppState.setProfEmailsDatabase(data.profEmailsDatabase);

    if (data.currentTerm && data.allTerms[data.currentTerm]) {
        if (typeof loadTermData === 'function') loadTermData(data.currentTerm);
    }

    _updateCloudUI();
    if (typeof updateHeaderTitles === 'function') updateHeaderTitles();
    if (typeof updateTermSelector === 'function') updateTermSelector();
    if (typeof renderViewPanels === 'function') renderViewPanels();
    if (typeof renderLabSchedulePanel === 'function') renderLabSchedulePanel();
    if (typeof renderServiceSchedulePanel === 'function') renderServiceSchedulePanel();
    if (typeof EventBusInstance !== 'undefined') {
        EventBusInstance.emit('cloudDataUpdated', { timestamp: data.lastUpdated });
    }
}

function _pullCloudOnce(force) {
    if (!_firebaseInitialized || !_currentUser || _currentUserRole !== 'admin') return;
    if (_pullCloudOnceBusy) return;
    _pullCloudOnceBusy = true;

    const db = firebase.database();
    const ref = db.ref(`schedule/${FACULTY_ID}`);

    ref.once('value').then(function(snapshot) {
        _pullCloudOnceBusy = false;
        const data = snapshot.val();

        // ابر خالی است — هنوز هیچ چیز منتشر نشده
        if (!data || !data.allTerms) {
            console.log('📭 داده‌ی ابری خالی است — داده‌ی محلی حفظ شد.');
            if (force) {
                showMessage(
                    'فضای ابری خالی است (هنوز هیچ داده‌ای منتشر نشده).\n\n' +
                    'داده‌ی فعلی این مرورگر را با دکمه‌ی «انتشار» به ابر بفرستید.',
                    'وضعیت ابر', 'info', '☁️'
                );
            }
            return;
        }

        const storedMarker = localStorage.getItem(CLOUD_SYNC_MARKER_KEY);
        const cloudMarker = data.lastUpdated || '';
        const shouldLoad = force || (storedMarker !== cloudMarker);

        if (shouldLoad) {
            _loadCloudDataIntoState(data);
            try { localStorage.setItem(CLOUD_SYNC_MARKER_KEY, cloudMarker); } catch (e) {}

            console.log('☁️ داده‌ی ابر بارگذاری شد (آخرین انتشار: ' + (cloudMarker || '—') + ')' + (force ? ' — دریافت اجباری.' : ' — داده‌ی ابر جدیدتر بود.'));

            const reasonText = force
                ? 'داده‌ی ابر با دستور شما جایگزین داده‌ی محلی شد.'
                : (storedMarker === null)
                    ? 'این اولین همگام‌سازی این مرورگر با ابر بود.'
                    : 'از آخرین همگام‌سازی، انتشار تازه‌تری انجام شده بود.';
            showMessage(
                'داده‌ی فضای ابری بارگذاری شد.\n\n' +
                'آخرین انتشار: ' + (cloudMarker ? new Date(cloudMarker).toLocaleString('fa-IR') : '—') + '\n' +
                'منتشرکننده: ' + (data.updatedBy || '—') + '\n\n' + reasonText,
                force ? 'دریافت از ابر' : 'همگام‌سازی با ابر', 'success', '☁️'
            );
        } else {
            // برچسب‌ها برابرند — داده‌ی محلی همین آخرین انتشار ابر است
            console.log('💾 داده‌ی محلی همان آخرین انتشار ابر است؛ بدون تغییر ماند.');
        }
    }).catch(function(e) {
        _pullCloudOnceBusy = false;
        console.error('خطا در دریافت داده از ابر:', e);
        showMessage(
            'دریافت داده از فضای ابری ناموفق بود.\n\n' +
            'خطا: ' + (e && e.message ? e.message : e) + '\n\n' +
            'اگر خطای شبکه است، احتمالاً اتصال به سرورهای گوگل برقرار نیست (VPN یا هات‌اسپات را امتحان کنید).',
            'خطای ابر', 'error', '⚠️'
        );
    });
}

// ============================================================
// احراز هویت — ورود
// ============================================================

async function cloudLogin(email, password) {
    if (!_firebaseInitialized) {
        return { success: false, error: 'Firebase راه‌اندازی نشده.' };
    }

    try {
        const userCredential = await firebase.auth().signInWithEmailAndPassword(email, password);
        const user = userCredential.user;
        _currentUser = user;
        _currentUserRole = (user.email === ADMIN_EMAIL) ? 'admin' : 'viewer';
        return { success: true, user: user, role: _currentUserRole };
    } catch (error) {
        let msg = 'خطا در ورود.';
        if (error.code === 'auth/invalid-email') msg = 'ایمیل نامعتبر است.';
        else if (error.code === 'auth/user-not-found') msg = 'کاربری با این ایمیل پیدا نشد.';
        else if (error.code === 'auth/wrong-password') msg = 'رمز عبور اشتباه است.';
        else if (error.code === 'auth/too-many-requests') msg = 'تلاش‌های زیاد. بعداً دوباره امتحان کنید.';
        else if (error.code === 'auth/network-request-failed') msg = 'خطای شبکه. اینترنت را بررسی کنید.';
        return { success: false, error: msg };
    }
}

// ============================================================
// احراز هویت — خروج
// ============================================================

async function cloudLogout() {
    if (!_firebaseInitialized) return;
    try {
        await firebase.auth().signOut();
        _currentUser = null;
        _currentUserRole = null;
        _stopCloudListener();
        _updateCloudUI();
        console.log('✅ خروج موفق.');
    } catch (e) {
        console.error('خطا در خروج:', e);
    }
}

// ============================================================
// انتشار داده‌ها در فضای ابری (فقط ادمین)
// ============================================================

async function publishToCloud() {
    if (!_firebaseInitialized) {
        await showMessage('Firebase راه‌اندازی نشده.', 'خطا', 'error', '⚠️');
        return;
    }
    if (!_currentUser || _currentUserRole !== 'admin') {
        await showMessage('فقط ادمین می‌تواند داده را در فضای ابری منتشر کند.', 'خطا', 'error', '⚠️');
        return;
    }

    try {
        const db = firebase.database();
        const ref = db.ref(`schedule/${FACULTY_ID}`);

        // پاکسازی کلیدهای نامعتبر قبل از انتشار
        const sanitizedAllTerms = _sanitizeKeysForFirebase(AppState.allTerms || {});

        // داده‌ای که منتشر می‌شود — شامل profEmailsDatabase (نسخه‌ی ۴.۴.۱)
        const dataToPublish = {
            facultyName: AppState.facultyName || 'دانشکده',
            allTerms: sanitizedAllTerms,
            currentTerm: _sanitizeKey(AppState.currentTerm || ''),
            profEmailsDatabase: AppState.profEmailsDatabase || {},
            lastUpdated: new Date().toISOString(),
            updatedBy: _currentUser.email,
            version: window.VERSION || '4.4.1'
        };

        await ref.set(dataToPublish);

        // نسخه‌ی ۵.۰.۳: ثبت برچسب همگام‌سازی — برای تشخیص «انتشار تازه‌تر»
        // در ورودهای بعدی ادمین از مرورگرهای دیگر
        try { localStorage.setItem(CLOUD_SYNC_MARKER_KEY, dataToPublish.lastUpdated); } catch (e) {}

        await showMessage(
            `✅ داده‌ها با موفقیت در فضای ابری منتشر شد.\n\n` +
            `دانشکده: ${AppState.facultyName || '—'}\n` +
            `ترم فعال: ${AppState.currentTerm || '—'}\n` +
            `زمان: ${new Date().toLocaleString('fa-IR')}`,
            'انتشار موفق', 'success', '✅'
        );
        console.log('🌐 داده‌ها در Firebase منتشر شد.');
    } catch (e) {
        console.error('خطا در انتشار:', e);
        await showMessage('خطا در انتشار داده‌ها: ' + e.message, 'خطا', 'error', '⚠️');
    }
}

// ============================================================
// پاکسازی کلیدها برای Firebase (نسخه‌ی ۴.۳.۱۱)
// Firebase اجازه نمی‌دهد کلیدها حاوی . # $ / [ ] یا خالی باشند
// ============================================================

function _sanitizeKey(key) {
    if (key === null || key === undefined) return '_null';
    let s = String(key);
    // جایگزینی کاراکترهای غیرمجاز
    s = s.replace(/[.#$/[\]]/g, '_');
    // اگر خالی است
    if (s.trim() === '') return '_empty';
    return s;
}

function _sanitizeKeysForFirebase(obj) {
    if (obj === null || obj === undefined) return obj;
    if (typeof obj !== 'object') return obj;
    if (Array.isArray(obj)) {
        return obj.map(item => _sanitizeKeysForFirebase(item));
    }
    const result = {};
    for (const key in obj) {
        if (obj.hasOwnProperty(key)) {
            const newKey = _sanitizeKey(key);
            result[newKey] = _sanitizeKeysForFirebase(obj[key]);
        }
    }
    return result;
}

// ============================================================
// دریافت زنده‌ی داده‌ها از فضای ابری (برای Viewer)
// ============================================================

function _startCloudListener() {
    if (!_firebaseInitialized || _cloudListenerActive) return;

    const db = firebase.database();
    const ref = db.ref(`schedule/${FACULTY_ID}`);

    // گوش دادن به تغییرات به‌صورت زنده
    ref.on('value', function(snapshot) {
        const data = snapshot.val();
        if (!data) {
            console.log('📭 داده‌ی ابری خالی است.');
            return;
        }

        console.log('🔄 داده‌ی ابری به‌روزرسانی شد:', data.lastUpdated);

        // نمایش پیام به‌روزرسانی (نسخه‌ی ۴.۳.۱۰)
        _showUpdateNotification(data.lastUpdated, data.updatedBy);

        // بارگذاری داده در AppState
        if (data.allTerms) {
            AppState.setAllTerms(data.allTerms);
        }
        if (data.facultyName) {
            AppState.setFacultyName(data.facultyName);
        }
        if (data.currentTerm) {
            AppState.setCurrentTerm(data.currentTerm);
        }
        // بارگذاری profEmailsDatabase از ابری (نسخه‌ی ۴.۴.۱)
        if (data.profEmailsDatabase) {
            AppState.setProfEmailsDatabase(data.profEmailsDatabase);
        }

        // بارگذاری ترم فعلی
        if (data.currentTerm && data.allTerms && data.allTerms[data.currentTerm]) {
            if (typeof loadTermData === 'function') {
                loadTermData(data.currentTerm);
            }
        }

        // به‌روزرسانی UI
        _updateCloudUI();
        if (typeof updateHeaderTitles === 'function') updateHeaderTitles();
        if (typeof updateTermSelector === 'function') updateTermSelector();
        if (typeof renderViewPanels === 'function') renderViewPanels();
        if (typeof renderLabSchedulePanel === 'function') renderLabSchedulePanel();
        if (typeof renderServiceSchedulePanel === 'function') renderServiceSchedulePanel();

        if (typeof EventBusInstance !== 'undefined') {
            EventBusInstance.emit('cloudDataUpdated', { timestamp: data.lastUpdated });
        }
    });

    _cloudListenerActive = true;
    console.log('👂 گوش دادن به تغییرات ابری فعال شد.');
}

function _stopCloudListener() {
    if (!_firebaseInitialized || !_cloudListenerActive) return;
    const db = firebase.database();
    const ref = db.ref(`schedule/${FACULTY_ID}`);
    ref.off();
    _cloudListenerActive = false;
    console.log('👂 گوش دادن به تغییرات ابری متوقف شد.');
}

// ============================================================
// نمایش پیام به‌روزرسانی (نسخه‌ی ۴.۳.۱۰)
// وقتی ادمین داده‌ها را منتشر می‌کند، استادان این پیام را می‌بینند.
// ============================================================

let _lastUpdateTimestamp = null;

function _showUpdateNotification(timestamp, updatedBy) {
    // اگر اولین بار است (لود اولیه)، پیام نشان نده
    if (!_lastUpdateTimestamp) {
        _lastUpdateTimestamp = timestamp;
        return;
    }

    // اگر زمان تغییر نکرده، کاری نکن
    if (_lastUpdateTimestamp === timestamp) return;
    _lastUpdateTimestamp = timestamp;

    // ساخت پیام
    const updateTime = new Date(timestamp).toLocaleString('fa-IR');
    const updater = updatedBy || 'ادمین';

    // نمایش نوار اعلان
    const existing = document.getElementById('cloudUpdateBanner');
    if (existing) existing.remove();

    const banner = document.createElement('div');
    banner.id = 'cloudUpdateBanner';
    banner.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        background: linear-gradient(135deg, #10b981, #059669);
        color: white;
        text-align: center;
        padding: 10px 20px;
        font-size: 0.9rem;
        z-index: 9999;
        box-shadow: 0 2px 10px rgba(0,0,0,0.2);
        animation: slideDown 0.3s ease-out;
    `;
    banner.innerHTML = `
        🔄 برنامه به‌روزرسانی شد! (${updateTime} — توسط ${updater})
        <span style="margin-right:15px; opacity:0.9;">در حال بارگذاری...</span>
    `;

    // افزودن انیمیشن
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideDown {
            from { transform: translateY(-100%); }
            to { transform: translateY(0); }
        }
    `;
    document.head.appendChild(style);
    document.body.appendChild(banner);

    // حذف پیام بعد از ۵ ثانیه
    setTimeout(() => {
        if (banner && banner.parentNode) {
            banner.style.transition = 'opacity 0.5s, transform 0.5s';
            banner.style.opacity = '0';
            banner.style.transform = 'translateY(-100%)';
            setTimeout(() => {
                if (banner && banner.parentNode) banner.remove();
            }, 500);
        }
    }, 5000);
}

// ============================================================
// تطبیق ایمیل با نام استاد در دیتابیس (نسخه‌ی ۴.۴.۰)
// از profEmailsDatabase استفاده می‌کند: { "دکتر احمدی": "ahmadi@khu.ac.ir" }
// ============================================================

function _matchProfByEmail(userEmail) {
    if (!userEmail) return null;

    // روش اصلی: جستجو در profEmailsDatabase
    if (AppState.profEmailsDatabase && Object.keys(AppState.profEmailsDatabase).length > 0) {
        const matchedProf = AppState.getProfNameByEmail(userEmail);
        if (matchedProf) {
            console.log('🎯 استاد شناسایی شد از طریق ایمیل:', matchedProf);
            return matchedProf;
        }
    }

    // روش fallback: تبدیل ایمیل به نام (برای سازگاری با نسخه‌های قبلی)
    const allProfs = AppState.profsDatabase || [];
    if (allProfs.length === 0) return null;

    const localPart = userEmail.split('@')[0];
    let profName = '';

    if (localPart.toLowerCase().startsWith('prof.')) {
        const namePart = localPart.substring(5);
        profName = 'دکتر ' + namePart.charAt(0).toUpperCase() + namePart.slice(1);
    } else if (localPart.toLowerCase().startsWith('dr.')) {
        const namePart = localPart.substring(3);
        profName = 'دکتر ' + namePart.charAt(0).toUpperCase() + namePart.slice(1);
    } else if (localPart.toLowerCase().startsWith('دکتر.')) {
        const namePart = localPart.substring(5);
        profName = 'دکتر ' + namePart.charAt(0).toUpperCase() + namePart.slice(1);
    } else {
        profName = 'دکتر ' + localPart.charAt(0).toUpperCase() + localPart.slice(1);
    }

    if (allProfs.includes(profName)) {
        return profName;
    }

    const profNameWithoutTitle = profName.replace('دکتر ', '').trim();
    const matched = allProfs.find(p =>
        p === profNameWithoutTitle ||
        p === 'دکتر ' + profNameWithoutTitle ||
        p.replace('دکتر ', '').trim() === profNameWithoutTitle
    );

    return matched || null;
}

// ============================================================
// فیلتر خودکار استاد — فقط برنامه‌ی همان استاد نمایش داده شود (نسخه‌ی ۴.۳.۱۲)
// ============================================================

function _applyProfFilter(userEmail) {
    if (!userEmail) return;

    const matchedProf = _matchProfByEmail(userEmail);
    if (!matchedProf) {
        console.log('👁️ استاد شناسایی نشد — نام در دیتابیس نیست');
        return;
    }

    console.log('🎯 استاد شناسایی شد:', matchedProf);
    _currentUserProfName = matchedProf;

    // تنظیم سلکتور استاد روی این استاد و نمایش عنوان
    setTimeout(() => {
        const profSelect = document.getElementById('profSelect');
        if (profSelect) {
            profSelect.value = matchedProf;
            if (typeof renderProfSchedule === 'function') {
                renderProfSchedule();
            }
        }

        // نمایش عنوان «برنامه‌ی هفتگی شما» به‌جای «برنامه هفتگی استادان»
        const profCol = document.querySelector('#combinedPanel .two-columns .col:nth-child(1)');
        if (profCol) {
            const oldTitle = profCol.querySelector('h3');
            if (oldTitle) {
                oldTitle.textContent = 'برنامه‌ی هفتگی شما';
                oldTitle.style.display = '';
                oldTitle.style.textAlign = 'center';
                oldTitle.style.marginBottom = '15px';
            }
        }

        // اطمینان از اینکه تب «combined» فعال است
        const combinedTab = document.querySelector('.main-tab[data-tab="combined"]');
        if (combinedTab) {
            combinedTab.click();
        }
    }, 500);
}

// ============================================================
// قفل برنامه — فقط کاربران وارد‌شده به برنامه دسترسی دارند (نسخه‌ی ۴.۳.۱۱)
// ============================================================

function _showAppLock() {
    const overlay = document.getElementById('appLockOverlay');
    if (overlay) {
        overlay.style.display = 'flex';
    }
    // پنهان کردن لندینگ اگر نمایش داده شده بود
    const landing = document.getElementById('landingPage');
    if (landing) landing.style.display = 'none';
    sessionStorage.removeItem('khu_planner_landing_dismissed');
}

function _hideAppLock() {
    const overlay = document.getElementById('appLockOverlay');
    if (overlay) {
        overlay.style.display = 'none';
    }
}

// ============================================================
// به‌روزرسانی UI دکمه‌های ابری
// ============================================================

function _updateCloudUI() {
    const loginBtn = document.getElementById('btnCloudLogin');
    const publishBtn = document.getElementById('btnCloudPublish');
    const pullBtn = document.getElementById('btnCloudPull');
    const userBadge = document.getElementById('cloudUserBadge');

    if (loginBtn) loginBtn.style.display = '';
    if (userBadge) userBadge.style.display = 'none';

    if (_currentUser) {
        // کاربر وارد شده
        if (loginBtn) loginBtn.textContent = '🚪 خروج';

        if (_currentUserRole === 'admin') {
            // ادمین — دکمه‌های انتشار و دریافت از ابر نمایش داده شوند
            if (publishBtn) publishBtn.style.display = '';
            if (pullBtn) pullBtn.style.display = '';
            if (userBadge) {
                userBadge.style.display = '';
                userBadge.textContent = `👑 ${_currentUser.email}`;
                userBadge.style.background = 'rgba(245, 158, 11, 0.3)';
            }
        } else if (_currentUserRole === 'supervisor') {
            // supervisor — دکمه‌های ابری مخفی، ولی کل برنامه قابل دیدن
            if (publishBtn) publishBtn.style.display = 'none';
            if (pullBtn) pullBtn.style.display = 'none';
            if (userBadge) {
                userBadge.style.display = '';
                userBadge.textContent = `👁️ ${_currentUser.email}`;
                userBadge.style.background = 'rgba(59, 130, 246, 0.3)';
            }
            // اعمال حالت supervisor — مخفی کردن دکمه‌های ویرایش ولی نگه‌داشتن کل برنامه
            _applySupervisorMode();
        } else {
            // Viewer — دکمه‌های ابری مخفی، فقط برنامه‌ی خودش
            if (publishBtn) publishBtn.style.display = 'none';
            if (pullBtn) pullBtn.style.display = 'none';
            if (userBadge) {
                userBadge.style.display = '';
                userBadge.textContent = `👁️ ${_currentUser.email}`;
                userBadge.style.background = 'rgba(16, 185, 129, 0.3)';
            }

            // مخفی کردن دکمه‌های ویرایش برای Viewer
            _applyViewerMode();
        }
    } else {
        // کاربر وارد نشده
        if (loginBtn) loginBtn.textContent = '🔐 ورود';
        if (publishBtn) publishBtn.style.display = 'none';
        if (pullBtn) pullBtn.style.display = 'none';
        if (userBadge) userBadge.style.display = 'none';
    }
}

// ============================================================
// اعمال حالت Supervisor — کل برنامه بدون ویرایش (نسخه‌ی ۴.۴.۱)
// supervisor می‌تواند کل برنامه را ببیند (همه‌ی تب‌ها) ولی دکمه‌های ویرایش مخفی است
// ============================================================

function _applySupervisorMode() {
    // مخفی کردن دکمه‌های ویرایش و خروجی (مثل Viewer)
    const elementsToHide = [
        '#exportProfExcel', '#exportAllProfsWord',
        '#exportGroupExcel', '#exportAllGroupsWord',
        '#copyFromOtherBtn',
        '#exportLabsExcelBtn', '#exportLabsWordBtn',
        '#exportDaysReportWord',
        '#exportExamWordBtn',
        '#exportGroupExamWord',
        '#exportProfExamWord'
    ];
    elementsToHide.forEach(selector => {
        const el = document.querySelector(selector);
        if (el) el.style.display = 'none';
    });

    // مخفی کردن دکمه‌های تنظیمات، ذخیره، بارگذاری
    const settingsBtn = document.querySelector('button[onclick="openSettingsModal()"]');
    if (settingsBtn) settingsBtn.style.display = 'none';

    const saveBtn = document.querySelector('button[onclick="exportToKHUFile()"]');
    if (saveBtn) saveBtn.style.display = 'none';

    const loadBtn = document.querySelector('button[onclick="document.getElementById(\'khuFileInput\').click()"]');
    if (loadBtn) loadBtn.style.display = 'none';

    // مخفی کردن تب ویرایش و دیتابیس درس‌ها (supervisor نباید بتواند ویرایش کند)
    const editTab = document.querySelector('.main-tab[data-tab="edit"]');
    if (editTab) editTab.style.display = 'none';

    const coursesDbTab = document.querySelector('.main-tab[data-tab="coursesDb"]');
    if (coursesDbTab) coursesDbTab.style.display = 'none';

    // غیرفعال کردن onclick در جدول برنامه‌ی هفتگی (supervisor نباید بتواند کلیک کند)
    // این در schedule.js با بررسی getCurrentUserRole() انجام می‌شود

    console.log('👁️ حالت Supervisor اعمال شد — کل برنامه بدون ویرایش.');
}

// ============================================================
// اعمال حالت Viewer — مخفی کردن دکمه‌های ویرایش (فقط برنامه‌ی خودش)
// ============================================================

function _applyViewerMode() {
    // ===== مخفی کردن تب‌های اضافی =====
    // فقط تب «برنامه‌ی هفتگی استادان و دانشجویان» نمایش داده شود
    const tabsToHide = ['stats', 'labs', 'service', 'coursesDb', 'edit'];
    tabsToHide.forEach(tabName => {
        const tab = document.querySelector(`.main-tab[data-tab="${tabName}"]`);
        if (tab) tab.style.display = 'none';
    });

    // ===== مخفی کردن دکمه‌های خروجی و گزارش‌ها =====
    const elementsToHide = [
        '#exportProfExcel', '#exportAllProfsWord',
        '#exportGroupExcel', '#exportAllGroupsWord',
        '#copyFromOtherBtn',
        '#exportLabsExcelBtn', '#exportLabsWordBtn',
        '#exportDaysReportWord',
        '#exportExamWordBtn',
        '#exportGroupExamWord',
        '#exportProfExamWord'
    ];
    elementsToHide.forEach(selector => {
        const el = document.querySelector(selector);
        if (el) el.style.display = 'none';
    });

    // مخفی کردن بخش گزارش روزانه و برنامه‌ی امتحانات
    const daysReportSection = document.querySelector('.report-section');
    if (daysReportSection) daysReportSection.style.display = 'none';

    const examSection = document.querySelector('#examScheduleDisplay');
    if (examSection) {
        const examParent = examSection.closest('div[style*="margin-top"]');
        if (examParent) examParent.style.display = 'none';
    }

    // مخفی کردن دکمه‌های تنظیمات، ذخیره، بارگذاری
    const settingsBtn = document.querySelector('button[onclick="openSettingsModal()"]');
    if (settingsBtn) settingsBtn.style.display = 'none';

    const saveBtn = document.querySelector('button[onclick="exportToKHUFile()"]');
    if (saveBtn) saveBtn.style.display = 'none';

    const loadBtn = document.querySelector('button[onclick="document.getElementById(\'khuFileInput\').click()"]');
    if (loadBtn) loadBtn.style.display = 'none';

    // ===== مخفی کردن ستون برنامه‌ی دانشجویان =====
    const studentCol = document.querySelector('#combinedPanel .two-columns .col:nth-child(2)');
    if (studentCol) studentCol.style.display = 'none';

    // ===== مخفی کردن عنوان «برنامه هفتگی استادان» و سلکتور =====
    const profColTitle = document.querySelector('#combinedPanel .two-columns .col:nth-child(1) h3');
    if (profColTitle) profColTitle.style.display = 'none';

    const profToolbar = document.querySelector('#combinedPanel .two-columns .col:nth-child(1) .toolbar');
    if (profToolbar) profToolbar.style.display = 'none';

    // ===== مخفی کردن دکمه‌های پایین جدول =====
    const bottomToolbar = document.querySelector('#combinedPanel > .toolbar');
    if (bottomToolbar) bottomToolbar.style.display = 'none';

    console.log('👁️ حالت Viewer اعمال شد — فقط جدول برنامه‌ی استاد نمایش داده می‌شود.');
}

// ============================================================
// تشخیص آیا Firebase پیکربندی شده (config واقعی دارد)
// ============================================================

function isFirebaseConfigured() {
    return FIREBASE_CONFIG.apiKey !== 'YOUR_API_KEY' &&
           FIREBASE_CONFIG.projectId !== 'YOUR_PROJECT_ID';
}

// ============================================================
// دریافت نقش کاربر فعلی
// ============================================================

function getCurrentUserRole() {
    return _currentUserRole;
}

function getCurrentUserEmail() {
    return _currentUser ? _currentUser.email : null;
}

// ============================================================
// بازیابی رمز عبور (نسخه‌ی ۵.۰.۱)
// ============================================================
// یک ایمیل بازنشانی رمز عبور به آدرس داده‌شده ارسال می‌کند.
// این کار از طریق سرویس Firebase Authentication انجام می‌شود؛
// رمزها در کد برنامه ذخیره نمی‌شوند و قابل خواندن نیستند.

async function cloudSendPasswordReset(email) {
    if (!_firebaseInitialized) {
        return { success: false, error: 'Firebase راه‌اندازی نشده. اینترنت را بررسی کنید.' };
    }
    if (!email || !email.includes('@')) {
        return { success: false, error: 'لطفاً یک ایمیل معتبر وارد کنید.' };
    }

    try {
        await firebase.auth().sendPasswordResetEmail(email);
        return { success: true };
    } catch (error) {
        let msg = 'خطا در ارسال ایمیل بازیابی.';
        if (error.code === 'auth/invalid-email') msg = 'ایمیل نامعتبر است.';
        else if (error.code === 'auth/user-not-found') msg = 'کاربری با این ایمیل ثبت نشده است.';
        else if (error.code === 'auth/too-many-requests') msg = 'تلاش‌های زیاد. لطفاً بعداً دوباره امتحان کنید.';
        else if (error.code === 'auth/network-request-failed') msg = 'خطای شبکه. اینترنت را بررسی کنید.';
        return { success: false, error: msg };
    }
}

// ============================================================
// صادرات به window
// ============================================================

if (typeof window !== 'undefined') {
    window.initFirebase = initFirebase;
    window.cloudLogin = cloudLogin;
    window.cloudLogout = cloudLogout;
    window.cloudSendPasswordReset = cloudSendPasswordReset;
    window.publishToCloud = publishToCloud;
    window._pullCloudOnce = _pullCloudOnce;
    window.isFirebaseConfigured = isFirebaseConfigured;
    window.getCurrentUserRole = getCurrentUserRole;
    window.getCurrentUserEmail = getCurrentUserEmail;
    window.ADMIN_EMAIL = ADMIN_EMAIL;
    window.FACULTY_ID = FACULTY_ID;
}
