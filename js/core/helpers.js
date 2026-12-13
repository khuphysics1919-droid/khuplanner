// ============================================================
// HELPERS - توابع کمکی عمومی (نسخه ۴ - پاک‌سازی‌شده)
// ============================================================

// ===== تابع safeSchedule (تنها نسخه فعال در کل پروژه) =====
function safeSchedule(renderFn, id) {
    if (typeof RenderScheduler !== 'undefined' &&
        RenderScheduler &&
        typeof RenderScheduler.schedule === 'function') {
        RenderScheduler.schedule(renderFn, id);
    } else {
        if (typeof renderFn === 'function') {
            renderFn();
        }
    }
}

// ===== توابع debounce و throttle =====
function debounce(fn, delay = 500) {
    let timeout;
    return function(...args) {
        clearTimeout(timeout);
        timeout = setTimeout(() => fn.apply(this, args), delay);
    };
}

function throttle(fn, limit = 500) {
    let inThrottle = false;
    return function(...args) {
        if (!inThrottle) {
            fn.apply(this, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

// ===== توابع گروه‌بندی =====
function groupCoursesByDay(courses) {
    const grouped = {};
    daysList.forEach(day => {
        grouped[day] = courses.filter(c =>
            c.day1 === day || c.day2 === day
        );
    });
    return grouped;
}

function groupCoursesByTime(courses) {
    const grouped = {};
    timesList.forEach(time => {
        grouped[time] = courses.filter(c =>
            c.time1 === time || c.time2 === time
        );
    });
    return grouped;
}

function groupCoursesByProf(courses) {
    const grouped = {};
    courses.forEach(c => {
        const prof = c.prof || 'بدون استاد';
        if (!grouped[prof]) grouped[prof] = [];
        grouped[prof].push(c);
    });
    return grouped;
}

// ===== توابع تاریخ شمسی =====
function toPersianDateString(dateStr) {
    if (!dateStr) return '';
    const parsed = parseExamDate(dateStr);
    if (!parsed) return dateStr;
    return `${parsed.year}/${String(parsed.month).padStart(2, '0')}/${String(parsed.day).padStart(2, '0')}`;
}

// این تابع با رشته‌ی تاریخ کار می‌کند (نه شیء persianDate)
// تابع getWeekdayNameFromDate در exam.js برای شیء persianDate تعریف شده است
function getWeekdayName(dateStr) {
    if (!dateStr) return '';
    const parsed = parseExamDate(dateStr);
    if (!parsed) return '';
    const pDate = new persianDate([parsed.year, parsed.month, parsed.day]);
    const dayNames = ["شنبه", "یک‌شنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنج‌شنبه", "جمعه"];
    const dayIndex = (pDate.day() + 6) % 7;
    return dayNames[dayIndex] || '';
}

// ===== اتصال به window =====
if (typeof window !== 'undefined') {
    window.safeSchedule = safeSchedule;
    window.debounce = debounce;
    window.throttle = throttle;
    window.groupCoursesByDay = groupCoursesByDay;
    window.groupCoursesByTime = groupCoursesByTime;
    window.groupCoursesByProf = groupCoursesByProf;
    window.toPersianDateString = toPersianDateString;
    window.getWeekdayName = getWeekdayName;
}
