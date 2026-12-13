// ============================================================
// DOM CACHE - کش کردن المان‌های DOM برای افزایش سرعت
// ============================================================

class DomCache {
    constructor() {
        this._cache = new Map();
        this._selectors = {};
        this._debug = false;
    }

    // ===== ثبت یک selector =====
    register(name, selector, parent = document) {
        this._selectors[name] = { selector, parent };
        return this;
    }

    // ===== دریافت المان (با کش) =====
    get(name) {
        if (!this._cache.has(name)) {
            const config = this._selectors[name];
            if (!config) {
                if (this._debug) {
                    console.warn(`⚠️ Selector "${name}" ثبت نشده است.`);
                }
                return null;
            }
            const element = config.parent.querySelector(config.selector);
            this._cache.set(name, element);
        }
        return this._cache.get(name);
    }

    // ===== دریافت المان بدون کش =====
    getFresh(name) {
        const config = this._selectors[name];
        if (!config) {
            if (this._debug) {
                console.warn(`⚠️ Selector "${name}" ثبت نشده است.`);
            }
            return null;
        }
        return config.parent.querySelector(config.selector);
    }

    // ===== دریافت چندین المان =====
    getAll(name) {
        const config = this._selectors[name];
        if (!config) {
            if (this._debug) {
                console.warn(`⚠️ Selector "${name}" ثبت نشده است.`);
            }
            return [];
        }
        return [...config.parent.querySelectorAll(config.selector)];
    }

    // ===== مقداردهی المان با کش =====
    set(name, value) {
        const element = this.get(name);
        if (element) {
            if (typeof value === 'string') {
                element.textContent = value;
            } else if (typeof value === 'function') {
                value(element);
            } else if (value === null || value === undefined) {
                // nothing
            } else {
                Object.assign(element, value);
            }
        }
        return this;
    }

    // ===== پاک کردن کش =====
    clear(name) {
        if (name) {
            this._cache.delete(name);
        } else {
            this._cache.clear();
        }
        return this;
    }

    // ===== به‌روزرسانی کش بعد از تغییر DOM =====
    refresh(name) {
        if (name) {
            this._cache.delete(name);
            this.get(name);
        }
        return this;
    }

    // ===== ثبت گروهی selectorها =====
    registerGroup(group) {
        Object.entries(group).forEach(([name, config]) => {
            if (typeof config === 'string') {
                this.register(name, config);
            } else {
                this.register(name, config.selector, config.parent || document);
            }
        });
        return this;
    }

    // ===== فعال/غیرفعال کردن حالت دیباگ =====
    setDebug(enabled) {
        this._debug = enabled;
        return this;
    }
}

// ===== ایجاد نمونه سراسری =====
const Dom = new DomCache();

// ===== ثبت selectorهای اصلی =====
Dom.registerGroup({
    // مودال ویرایش سریع
    quickModal: '#quickEditModal',
    qmCourseName: '#qmCourseName',
    qmProfSelect: '#qmProfSelect',
    qmUnitSelect: '#qmUnitSelect',
    qmStudentCountSelect: '#qmStudentCountSelect',
    qmDay1: '#qmDay1',
    qmTime1: '#qmTime1',
    qmClass1: '#qmClass1',
    qmDay2: '#qmDay2',
    qmTime2: '#qmTime2',
    qmClass2: '#qmClass2',
    qmExamYear: '#qmExamYear',
    qmExamMonth: '#qmExamMonth',
    qmExamDay: '#qmExamDay',
    qmExamTime: '#qmExamTime',
    qmExamLocation: '#qmExamLocation',
    qmHasExercise: '#qmHasExercise',
    qmIsLab: '#qmIsLab',
    qmIsFirstTime: '#qmIsFirstTime',
    qmTargetGroupSelect: '#qmTargetGroupSelect',
    qmTotalStudentHint: '#qmTotalStudentHint',
    quickModalTitle: '#quickModalTitle',
    qmDay: '#qmDay',
    qmTime: '#qmTime',
    qmCourseIndex: '#qmCourseIndex',
    qmSourceTable: '#qmSourceTable',
    qmSelectedProfName: '#qmSelectedProfName',
    qmOriginalDegree: '#qmOriginalDegree',
    qmOriginalGroup: '#qmOriginalGroup',
    qmOriginalCourseIndex: '#qmOriginalCourseIndex',
    qmClearSession1Btn: '#qmClearSession1Btn',
    qmClearSession2Btn: '#qmClearSession2Btn',
    qmSaveBtn: '#qmSaveBtn',
    qmDeleteBtn: '#qmDeleteBtn',

    // جدول ویرایش
    editTableBody: '#editTableBody',
    emptyEditMessage: '#emptyEditMessage',
    editTipLabel: '#editTipLabel',

    // برنامه استاد و دانشجو
    profSchedule: '#profSchedule',
    profScheduleTable: '#profScheduleTable',
    profSelect: '#profSelect',
    studentScheduleDisplay: '#studentScheduleDisplay',
    studentScheduleTable: '#studentScheduleTable',
    studentGroupSelect: '#studentGroupSelect',

    // آمار
    profStatsTableBody: '#profStatsTableBody',
    timeStatsTableBody: '#timeStatsTableBody',
    densityChart: '#densityChart',
    examDensityStats: '#examDensityStats',
    examDensityChart: '#examDensityChart',

    // گزارش روزانه
    daysReportPreview: '#daysReportPreview',

    // تنظیمات
    settingsModal: '#settingsModal',
    settingFacultyName: '#settingFacultyName',
    settingMaxDensity: '#settingMaxDensity',
    settingNewTermName: '#settingNewTermName',
    settingCopyFromTerm: '#settingCopyFromTerm',
    termListContainerSettings: '#termListContainerSettings',

    // امتحانات
    examScheduleDisplay: '#examScheduleDisplay',
    examRangeStatus: '#examRangeStatus',
    examStartYear: '#examStartYear',
    examStartMonth: '#examStartMonth',
    examStartDay: '#examStartDay',
    examEndYear: '#examEndYear',
    examEndMonth: '#examEndMonth',
    examEndDay: '#examEndDay',

    // دیگر المان‌ها
    autoSaveIndicator: '#autoSaveIndicator',
    mainHeaderSubTitle: '#mainHeaderSubTitle',
    versionBadge: '#versionBadge',
    footerVersion: '#footerVersion',
    termSelector: '#termSelector',

    // مودال‌ها
    addStudentModal: '#addStudentModal',
    studentNameInput: '#studentNameInput',
    studentCodeInput: '#studentCodeInput',
    helpModal: '#helpModal',
    helpModalTitle: '#helpModalTitle',
    helpModalBody: '#helpModalBody',
    helpModalSample: '#helpModalSample',
    copyCourseFromOtherModal: '#copyCourseFromOtherModal',
    copyFromOtherSourceSelect: '#copyFromOtherSourceSelect',
    copyFromOtherTargetSelect: '#copyFromOtherTargetSelect',
    copyFromOtherPreview: '#copyFromOtherPreview',
    copyFromOtherPreviewContent: '#copyFromOtherPreviewContent',

    // گروه‌ها و کلاس‌ها
    classesChipContainer: '#classesChipContainer',
    groupsChipContainer: '#groupsChipContainer',
    profsChipContainer: '#profsChipContainer',
    newProfNameInput: '#newProfNameInput',
    newProfEmailInput: '#newProfEmailInput',
    editDegreeSelect: '#editDegreeSelect',
    editGroupSelect: '#editGroupSelect',
    editCourseDegreeSelect: '#editCourseDegreeSelect',

    // آزمایشگاه‌ها (نسخه‌ی ۴.۱.۰)
    labsChipContainer: '#labsChipContainer',
    newLabNameInput: '#newLabNameInput',
    labSelect: '#labSelect',
    labScheduleDisplay: '#labScheduleDisplay',
    labSummaryDisplay: '#labSummaryDisplay',

    // دروس سرویسی (نسخه‌ی ۴.۲.۰ + ۴.۳.۳ + ۴.۳.۵)
    serviceFacultiesChipContainer: '#serviceFacultiesChipContainer',
    newServiceFacultyInput: '#newServiceFacultyInput',
    serviceFacultySelect: '#serviceFacultySelect',
    serviceScheduleDisplay: '#serviceScheduleDisplay',
    serviceSummaryDisplay: '#serviceSummaryDisplay',
    serviceCoursesChipContainer: '#serviceCoursesChipContainer',
    newServiceCourseNameInput: '#newServiceCourseNameInput',
    newServiceCourseUnitInput: '#newServiceCourseUnitInput',
    targetGroupsChipContainer: '#targetGroupsChipContainer',
    newTargetGroupInput: '#newTargetGroupInput',
    newTargetGroupFacultySelect: '#newTargetGroupFacultySelect',

    // دیتابیس درس‌ها (نسخه‌ی ۴.۳.۰)
    coursesDbDisplay: '#coursesDbDisplay',
    coursesDbCount: '#coursesDbCount',

    // مودال نمایش جدول
    tablePreviewModal: '#tablePreviewModal',
    tablePreviewTitle: '#tablePreviewTitle',
    tablePreviewContent: '#tablePreviewContent',

    // مودال پیام سیستم
    systemMessageModal: '#systemMessageModal',
    systemModalIcon: '#systemModalIcon',
    systemModalTitle: '#systemModalTitle',
    systemModalMessage: '#systemModalMessage',
    systemModalActions: '#systemModalActions',
    systemModalConfirmBtn: '#systemModalConfirmBtn',
    systemModalCancelBtn: '#systemModalCancelBtn',
    systemModalInputContainer: '#systemModalInputContainer',
    systemModalInput: '#systemModalInput',

    // فضای ابری (نسخه‌ی ۴.۳.۹)
    btnCloudLogin: '#btnCloudLogin',
    btnCloudPublish: '#btnCloudPublish',
    cloudUserBadge: '#cloudUserBadge',
    loginModal: '#loginModal',
    loginEmail: '#loginEmail',
    loginPassword: '#loginPassword',
    loginError: '#loginError',
    btnDoLogin: '#btnDoLogin',
    loginFormContainer: '#loginFormContainer',
    loginLoading: '#loginLoading',
    loginSuccess: '#loginSuccess',
    loginSuccessText: '#loginSuccessText',
});

// ===== اتصال به window =====
if (typeof window !== 'undefined') {
    window.Dom = Dom;
}
