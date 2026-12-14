// ============================================================
// CONFIG - ثابت‌ها و توابع کمکی (نسخه ۵)
// ============================================================
// ===== ثابت‌های اصلی =====
// نسخه ۵.۰.۰: برنامه‌ی هفتگی از ۴ زنگ به ۶ زنگ تغییر کرد.
// نسخه ۵.۰.۱: افزودن قابلیت «فراموشی رمز عبور».
// نسخه ۵.۰.۲: ادمین هنگام ورود، داده‌ی منتشرشده را از ابر دریافت می‌کند (_pullCloudOnce).
// نسخه ۵.۰.۳: منطق همگام‌سازی با برچسب زمانی + دکمه‌ی «دریافت از ابر».
const VERSION = "5.0.3";
const daysList = ["شنبه", "یک‌شنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنج‌شنبه"];
// ===== زنگ‌های هفتگی (نسخه‌ی ۵.۰.۰ — شش زنگ) =====
// وقت اول: ۷:۳۰ تا ۸:۴۵ | وقت دوم: ۹:۰۰ تا ۱۰:۱۵ | وقت سوم: ۱۰:۳۰ تا ۱۱:۴۵
// وقت چهارم: ۱۳:۰۰ تا ۱۴:۱۵ | وقت پنجم: ۱۴:۳۰ تا ۱۵:۴۵ | وقت ششم: ۱۶:۰۰ تا ۱۷:۱۵
const timesList = ["۷:۳۰ تا ۸:۴۵", "۹:۰۰ تا ۱۰:۱۵", "۱۰:۳۰ تا ۱۱:۴۵", "۱۳:۰۰ تا ۱۴:۱۵", "۱۴:۳۰ تا ۱۵:۴۵", "۱۶:۰۰ تا ۱۷:۱۵"];

// ===== روزهای فعال (نسخه‌ی ۴.۳.۴) =====
// پنج‌شنبه‌ها کلاس نداریم، پس روزهای فعال ۵ روز است (شنبه تا چهارشنبه).
// این لیست برای محاسبه‌ی آمار (نرخ اشغال، تعداد زنگ‌های هفته) استفاده می‌شود.
// برای نمایش جدول، daysList کامل (شامل پنج‌شنبه) استفاده می‌شود تا کاربر ببیند آن روز خالی است.
const ACTIVE_DAYS_LIST = ["شنبه", "یک‌شنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه"];

// ===== گزینه‌های نیم‌واحد =====
const unitOptions = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7, 8, 9, 10];

// ===== لیست پیش‌فرض آزمایشگاه‌ها (نسخه‌ی ۴.۳.۱ — به‌روزرسانی نام‌ها) =====
// این ۷ آزمایشگاه به‌صورت پیش‌فرض در دیتابیس قرار می‌گیرند،
// اما کاربر می‌تواند آن‌ها را ویرایش/حذف یا آزمایشگاه جدید اضافه کند.
const DEFAULT_LABS = [
    "آزمایشگاه فیزیک پایه ۱",
    "آزمایشگاه فیزیک پایه ۲",
    "آزمایشگاه فیزیک پایه ۳",
    "آزمایشگاه فیزیک پایه ۴",
    "آزمایشگاه حالت جامد ۱",
    "آزمایشگاه اپتیک",
    "آزمایشگاه الکترونیک ۱"
];

// ===== لیست پیش‌فرض دانشکده‌های مقصد برای دروس سرویسی (نسخه‌ی ۴.۲.۰) =====
const DEFAULT_SERVICE_FACULTIES = [
    "علوم زمین",
    "فنی و مهندسی",
    "علوم زیستی",
    "شیمی",
    "ریاضی"
];

// ===== لیست دروس سرویسی پیش‌فرض (نسخه‌ی ۴.۳.۲) =====
// این دروس محدود هستند و در مودال افزودن درس سرویسی به‌صورت منوی کشویی نمایش داده می‌شوند.
const DEFAULT_SERVICE_COURSES = [
    "فیزیک عمومی ۱",
    "فیزیک عمومی ۲",
    "الکترومغناطیس رشته‌ی برق"
];

// ===== مقطع و گروه مجازی برای دروس سرویسی (نسخه‌ی ۴.۳.۲) =====
// چون دروس سرویسی به مقطع/گروه خاصی تعلق ندارند، در یک "مقطع مجازی" ذخیره می‌شوند.
const SERVICE_VIRTUAL_DEGREE = "سرویسی";
const SERVICE_VIRTUAL_GROUP_PREFIX = "سرویس";

// ===== لیست پیش‌فرض گروه‌های مقصد (نسخه‌ی ۴.۳.۵ + ۴.۳.۶) =====
// هر گروه: { name, faculty } — name نام گروه، faculty نام دانشکده‌ی مقصد
const DEFAULT_TARGET_GROUPS = [
    { name: "برق", faculty: "فنی و مهندسی" },
    { name: "مکانیک", faculty: "فنی و مهندسی" },
    { name: "عمران", faculty: "فنی و مهندسی" },
    { name: "صنایع", faculty: "فنی و مهندسی" },
    { name: "مواد", faculty: "فنی و مهندسی" },
    { name: "کامپیوتر", faculty: "فنی و مهندسی" },
    { name: "شیمی", faculty: "شیمی" },
    { name: "زمین‌شناسی", faculty: "علوم زمین" },
    { name: "زیستی", faculty: "علوم زیستی" },
    { name: "ریاضی", faculty: "ریاضی" }
];

// ===== افزودن به window برای دسترسی سراسری =====
if (typeof window !== 'undefined') {
    window.VERSION = VERSION;
    window.daysList = daysList;
    window.timesList = timesList;
    window.ACTIVE_DAYS_LIST = ACTIVE_DAYS_LIST;
    window.unitOptions = unitOptions;
    window.DEFAULT_LABS = DEFAULT_LABS;
    window.DEFAULT_SERVICE_FACULTIES = DEFAULT_SERVICE_FACULTIES;
    window.DEFAULT_SERVICE_COURSES = DEFAULT_SERVICE_COURSES;
    window.DEFAULT_TARGET_GROUPS = DEFAULT_TARGET_GROUPS;
    window.SERVICE_VIRTUAL_DEGREE = SERVICE_VIRTUAL_DEGREE;
    window.SERVICE_VIRTUAL_GROUP_PREFIX = SERVICE_VIRTUAL_GROUP_PREFIX;
}

// ============================================================
// توابع کمکی (تنها نسخه‌ی فعال)
// ============================================================

function toPersianDigits(str) {
    if (str === undefined || str === null) return "";
    const p = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
    return String(str).replace(/\d/g, d => p[parseInt(d)]);
}

function cleanNum(s) {
    if (!s) return "";
    return String(s).replace(/[۰-۹]/g, d => '0123456789'['۰۱۲۳۴۵۶۷۸۹'.indexOf(d)]).replace(/[٠-٩]/g, d =>
        '0123456789'['٠١٢٣٤٥٦٧٨٩'.indexOf(d)]);
}

function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' } [m]));
}

function escapeJsString(str) {
    if (!str) return '';
    return String(str).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '\\"');
}

function parseExamDate(dateStr) {
    if (!dateStr) return null;
    let cleaned = dateStr.replace(/[۰-۹]/g, d => '0123456789'['۰۱۲۳۴۵۶۷۸۹'.indexOf(d)]);
    cleaned = cleaned.replace(/[-.]/g, '/');
    cleaned = cleaned.trim();
    const parts = cleaned.split('/').map(Number);
    if (parts.length !== 3) return null;
    const [year, month, day] = parts;
    if (isNaN(year) || isNaN(month) || isNaN(day)) return null;
    if (year < 1300 || year > 1500 || month < 1 || month > 12 || day < 1 || day > 31) return null;
    return { year, month, day };
}

// ===== فرمت تاریخ برای خروجی ورد (با جداکننده -) =====
// این تنها نسخه‌ی فعال است؛ export.js و exam.js از همین استفاده می‌کنند.
function formatDateForWord(dateStr) {
    if (!dateStr) return '---';
    const parsed = parseExamDate(dateStr);
    if (!parsed) return dateStr;
    const year = toPersianDigits(parsed.year);
    const month = toPersianDigits(String(parsed.month).padStart(2, '0'));
    const day = toPersianDigits(String(parsed.day).padStart(2, '0'));
    return `<span style="white-space: nowrap; direction: ltr; unicode-bidi: embed;">${year}-${month}-${day}</span>`;
}

// ===== اضافه کردن توابع کمکی به window =====
if (typeof window !== 'undefined') {
    window.toPersianDigits = toPersianDigits;
    window.cleanNum = cleanNum;
    window.escapeHtml = escapeHtml;
    window.escapeJsString = escapeJsString;
    window.parseExamDate = parseExamDate;
    window.formatDateForWord = formatDateForWord;
}
