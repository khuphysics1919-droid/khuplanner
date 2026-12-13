// ============================================================
// STORAGE - مدیریت ذخیره‌سازی (نسخه ۴.۰.۰ پاک‌سازی‌شده)
// ============================================================

// ===== پیکربندی localforage =====
localforage.config({
    name: 'KhuPlanner'
});

// ============================================================
// توابع کمکی
// ============================================================

function isTauriAvailable() {
    return typeof window.__TAURI__ !== 'undefined' && window.__TAURI__ !== null;
}

function downloadBlob(content, fileName, contentType) {
    const blob = new Blob([content], { type: contentType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

async function saveWordFile(content, defaultName) {
    if (isTauriAvailable()) {
        try {
            const { save } = window.__TAURI__.dialog;
            const { writeFile } = window.__TAURI__.fs;
            const path = await save({
                defaultPath: defaultName,
                filters: [{ name: 'Word Document', extensions: ['doc'] }]
            });
            if (!path) return;
            const encoder = new TextEncoder();
            await writeFile(path, encoder.encode(content));
            await showMessage("فایل ورد با موفقیت ذخیره شد.", "موفقیت", "success", "✅");
        } catch (err) {
            await showMessage("خطا در ذخیره فایل ورد: " + err.message, "خطا", "error", "⚠️");
        }
    } else {
        downloadBlob(content, defaultName, "application/msword");
    }
}

async function saveExcelFile(wb, defaultName) {
    if (isTauriAvailable()) {
        try {
            const { save } = window.__TAURI__.dialog;
            const { writeFile } = window.__TAURI__.fs;
            const path = await save({
                defaultPath: defaultName,
                filters: [{ name: 'Excel Workbook', extensions: ['xlsx'] }]
            });
            if (!path) return;
            const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
            await writeFile(path, new Uint8Array(wbout));
            await showMessage("فایل اکسل با موفقیت ذخیره شد.", "موفقیت", "success", "✅");
        } catch (err) {
            await showMessage("خطا در ذخیره فایل اکسل: " + err.message, "خطا", "error", "⚠️");
        }
    } else {
        const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
        const blob = new Blob([wbout], { type: 'application/octet-stream' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = defaultName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
}

// ============================================================
// ذخیره‌سازی و بارگذاری داده‌ها
// ============================================================

async function persistAllTerms() {
    try {
        const state = AppState.state;

        await localforage.setItem("db_allTerms", state.allTerms);
        await localforage.setItem("lastTerm", state.currentTerm);
        await localforage.setItem("facultyName", state.facultyName);
        await localforage.setItem("maxDensity", state.maxDensity);

        if (typeof EventBusInstance !== 'undefined') {
            EventBusInstance.emit('dataSaved', { timestamp: new Date() });
        }
    } catch (e) {
        console.error("خطا در ذخیره‌سازی:", e);
        if (typeof EventBusInstance !== 'undefined') {
            EventBusInstance.emit('dataSaveError', { error: e });
        }
    }
}

// ============================================================
// مقداردهی اولیه‌ی آزمایشگاه‌ها و دانشکده‌های سرویسی (نسخه‌ی ۴.۱.۰ + ۴.۲.۰ + ۴.۳.۱)
// ============================================================

// نگاشت نام‌های قدیمی آزمایشگاه‌ها به نام‌های جدید (نسخه‌ی ۴.۳.۱)
const LAB_NAME_MIGRATION_MAP = {
    "آزمایشگاه فیزیک ۱": "آزمایشگاه فیزیک پایه ۱",
    "آزمایشگاه فیزیک ۲": "آزمایشگاه فیزیک پایه ۲",
    "آزمایشگاه فیزیک ۳": "آزمایشگاه فیزیک پایه ۳",
    "آزمایشگاه فیزیک ۴": "آزمایشگاه فیزیک پایه ۴",
    "آزمایشگاه فیزیک حالت جامد": "آزمایشگاه حالت جامد ۱",
    "آزمایشگاه الکترونیک": "آزمایشگاه الکترونیک ۱",
    // "آزمایشگاه اپتیک" بدون تغییر
    // "کارگاه ماشین افزار" حذف شد (کاربر درخواست نکرد)
};

// لیست نام‌های قدیمی که باید در صورت وجود حذف شوند
const DEPRECATED_LAB_NAMES = [
    "کارگاه ماشین افزار"
];

function _migrateLabNames(labsArray) {
    if (!Array.isArray(labsArray)) return labsArray;
    let migrated = labsArray.map(name => LAB_NAME_MIGRATION_MAP[name] || name);
    // حذف نام‌های deprecated
    migrated = migrated.filter(name => !DEPRECATED_LAB_NAMES.includes(name));
    // حذف تکراری‌ها
    return Array.from(new Set(migrated));
}

// مهاجرت نام آزمایشگاه‌ها در class1/class2 همه‌ی دروس
function _migrateCourseLabNames(scheduleData) {
    if (!scheduleData || typeof scheduleData !== 'object') return scheduleData;
    let changed = false;
    Object.keys(scheduleData).forEach(deg => {
        const groups = scheduleData[deg] || {};
        Object.keys(groups).forEach(grp => {
            const courses = groups[grp] || [];
            courses.forEach(c => {
                if (c.class1 && LAB_NAME_MIGRATION_MAP[c.class1]) {
                    c.class1 = LAB_NAME_MIGRATION_MAP[c.class1];
                    changed = true;
                }
                if (c.class2 && LAB_NAME_MIGRATION_MAP[c.class2]) {
                    c.class2 = LAB_NAME_MIGRATION_MAP[c.class2];
                    changed = true;
                }
                // اگر class1 یا class2 در DEPRECATED است، خالی کن
                if (c.class1 && DEPRECATED_LAB_NAMES.includes(c.class1)) {
                    c.class1 = '';
                    changed = true;
                }
                if (c.class2 && DEPRECATED_LAB_NAMES.includes(c.class2)) {
                    c.class2 = '';
                    changed = true;
                }
            });
        });
    });
    return changed;
}

// مهاجرت targetGroupsDatabase از فرمت قدیمی (آرایه‌ی رشته) به فرمت جدید (آرایه‌ی {id, name, faculty})
// نسخه‌ی ۴.۳.۶: هر رشته‌ی قدیمی به یک شیء تبدیل می‌شود. faculty آن از defaultTargetGroups استخراج می‌شود.
function _migrateTargetGroupsFormat(targetGroupsArray, defaultTargetGroups) {
    if (!Array.isArray(targetGroupsArray)) return targetGroupsArray;
    let changed = false;
    const migrated = targetGroupsArray.map(g => {
        if (typeof g === 'string') {
            changed = true;
            // اگر این نام در defaultTargetGroups وجود دارد، faculty آن را استفاده کن
            const defaultMatch = (defaultTargetGroups || []).find(dg => dg.name === g);
            return {
                id: 'migrated_' + Math.random().toString(36).substr(2, 9),
                name: g,
                faculty: defaultMatch ? defaultMatch.faculty : ''
            };
        }
        return g;
    });
    return changed ? migrated : targetGroupsArray;
}

async function ensureDefaultLabsSeeded() {
    try {
        const state = AppState.state;
        const defaultLabs = window.DEFAULT_LABS || [];
        const defaultFaculties = window.DEFAULT_SERVICE_FACULTIES || [];
        const defaultServiceCourses = window.DEFAULT_SERVICE_COURSES || [];
        const defaultTargetGroups = window.DEFAULT_TARGET_GROUPS || [];
        if (!defaultLabs.length && !defaultFaculties.length && !defaultServiceCourses.length && !defaultTargetGroups.length) return;

        const termNames = Object.keys(state.allTerms);
        if (termNames.length === 0) return;

        let changed = false;
        termNames.forEach(termName => {
            const term = state.allTerms[termName];
            if (!term) return;

            // مهاجرت نام‌های قدیمی آزمایشگاه‌ها به نام‌های جدید (نسخه‌ی ۴.۳.۱)
            if (Array.isArray(term.labsDatabase) && term.labsDatabase.length > 0) {
                const before = JSON.stringify(term.labsDatabase);
                term.labsDatabase = _migrateLabNames(term.labsDatabase);
                const after = JSON.stringify(term.labsDatabase);
                if (before !== after) {
                    changed = true;
                }
                defaultLabs.forEach(lab => {
                    if (!term.labsDatabase.includes(lab)) {
                        term.labsDatabase.push(lab);
                        changed = true;
                    }
                });
            } else if (!Array.isArray(term.labsDatabase) || term.labsDatabase.length === 0) {
                term.labsDatabase = [...defaultLabs];
                changed = true;
            }

            // مهاجرت نام آزمایشگاه‌ها در class1/class2 دروس (نسخه‌ی ۴.۳.۱)
            if (term.scheduleData && _migrateCourseLabNames(term.scheduleData)) {
                changed = true;
            }

            if (!Array.isArray(term.serviceFacultiesDatabase) || term.serviceFacultiesDatabase.length === 0) {
                term.serviceFacultiesDatabase = [...defaultFaculties];
                changed = true;
            }

            // seed دروس سرویسی پیش‌فرض (نسخه‌ی ۴.۳.۳)
            if (!Array.isArray(term.serviceCoursesDatabase) || term.serviceCoursesDatabase.length === 0) {
                term.serviceCoursesDatabase = defaultServiceCourses.map((name, i) => ({
                    id: 'default_' + i,
                    name: name,
                    defaultUnitCount: '3'
                }));
                changed = true;
            }

            // مهاجرت + seed گروه‌های مقصد پیش‌فرض (نسخه‌ی ۴.۳.۵ + ۴.۳.۶)
            if (!Array.isArray(term.targetGroupsDatabase) || term.targetGroupsDatabase.length === 0) {
                // seed اولیه با فرمت شیء
                term.targetGroupsDatabase = defaultTargetGroups.map((g, i) => ({
                    id: 'default_' + i,
                    name: g.name,
                    faculty: g.faculty
                }));
                changed = true;
            } else {
                // مهاجرت از فرمت قدیمی (آرایه‌ی رشته) به فرمت جدید (آرایه‌ی شیء)
                const beforeMig = JSON.stringify(term.targetGroupsDatabase);
                const migrated = _migrateTargetGroupsFormat(term.targetGroupsDatabase, defaultTargetGroups);
                const afterMig = JSON.stringify(migrated);
                if (beforeMig !== afterMig) {
                    term.targetGroupsDatabase = migrated;
                    changed = true;
                }
                // اضافه کردن گروه‌های پیش‌فرض اگر موجود نبودند
                defaultTargetGroups.forEach(dg => {
                    if (!term.targetGroupsDatabase.some(g => g.name === dg.name && g.faculty === dg.faculty)) {
                        term.targetGroupsDatabase.push({
                            id: 'default_' + Math.random().toString(36).substr(2, 9),
                            name: dg.name,
                            faculty: dg.faculty
                        });
                        changed = true;
                    }
                });
            }
        });

        // مهاجرت در state فعلی هم اعمال شود
        if (Array.isArray(state.labsDatabase) && state.labsDatabase.length > 0) {
            const before = JSON.stringify(state.labsDatabase);
            const migratedLabs = _migrateLabNames(state.labsDatabase);
            defaultLabs.forEach(lab => {
                if (!migratedLabs.includes(lab)) {
                    migratedLabs.push(lab);
                }
            });
            const after = JSON.stringify(migratedLabs);
            if (before !== after) {
                AppState.setLabsDatabase(migratedLabs);
                changed = true;
            }
        } else if (!state.labsDatabase || state.labsDatabase.length === 0) {
            if (state.allTerms[state.currentTerm] && state.allTerms[state.currentTerm].labsDatabase) {
                AppState.setLabsDatabase(state.allTerms[state.currentTerm].labsDatabase);
            } else {
                AppState.setLabsDatabase([...defaultLabs]);
            }
            changed = true;
        }

        // مهاجرت در scheduleData فعلی هم اعمال شود
        if (state.scheduleData && _migrateCourseLabNames(state.scheduleData)) {
            changed = true;
        }

        if (!state.serviceFacultiesDatabase || state.serviceFacultiesDatabase.length === 0) {
            if (state.allTerms[state.currentTerm] && state.allTerms[state.currentTerm].serviceFacultiesDatabase) {
                AppState.setServiceFacultiesDatabase(state.allTerms[state.currentTerm].serviceFacultiesDatabase);
            } else {
                AppState.setServiceFacultiesDatabase([...defaultFaculties]);
            }
            changed = true;
        }

        // seed دروس سرویسی در state فعلی
        if (!state.serviceCoursesDatabase || state.serviceCoursesDatabase.length === 0) {
            if (state.allTerms[state.currentTerm] && state.allTerms[state.currentTerm].serviceCoursesDatabase && state.allTerms[state.currentTerm].serviceCoursesDatabase.length > 0) {
                AppState.setServiceCoursesDatabase(state.allTerms[state.currentTerm].serviceCoursesDatabase);
            } else {
                AppState.setServiceCoursesDatabase(defaultServiceCourses.map((name, i) => ({
                    id: 'default_' + i,
                    name: name,
                    defaultUnitCount: '3'
                })));
            }
            changed = true;
        }

        // مهاجرت + seed گروه‌های مقصد در state فعلی (نسخه‌ی ۴.۳.۵ + ۴.۳.۶)
        if (!state.targetGroupsDatabase || state.targetGroupsDatabase.length === 0) {
            if (state.allTerms[state.currentTerm] && state.allTerms[state.currentTerm].targetGroupsDatabase && state.allTerms[state.currentTerm].targetGroupsDatabase.length > 0) {
                AppState.setTargetGroupsDatabase(state.allTerms[state.currentTerm].targetGroupsDatabase);
            } else {
                AppState.setTargetGroupsDatabase(defaultTargetGroups.map((g, i) => ({
                    id: 'default_' + i,
                    name: g.name,
                    faculty: g.faculty
                })));
            }
            changed = true;
        } else {
            // مهاجرت از فرمت قدیمی در state فعلی
            const beforeMig = JSON.stringify(state.targetGroupsDatabase);
            const migrated = _migrateTargetGroupsFormat(state.targetGroupsDatabase, defaultTargetGroups);
            const afterMig = JSON.stringify(migrated);
            if (beforeMig !== afterMig) {
                AppState.setTargetGroupsDatabase(migrated);
                changed = true;
            }
            // اضافه کردن گروه‌های پیش‌فرض اگر موجود نبودند
            let currentGroups = AppState.targetGroupsDatabase;
            let groupsChanged = false;
            defaultTargetGroups.forEach(dg => {
                if (!currentGroups.some(g => g.name === dg.name && g.faculty === dg.faculty)) {
                    currentGroups.push({
                        id: 'default_' + Math.random().toString(36).substr(2, 9),
                        name: dg.name,
                        faculty: dg.faculty
                    });
                    groupsChanged = true;
                }
            });
            if (groupsChanged) {
                AppState.setTargetGroupsDatabase(currentGroups);
                changed = true;
            }
        }

        // به‌روزرسانی window.serviceFaculties برای استفاده‌ی edit.js
        window.serviceFaculties = AppState.serviceFacultiesDatabase;

        if (changed) {
            await persistAllTerms();
        }
    } catch (e) {
        console.error("خطا در seed آزمایشگاه‌های پیش‌فرض:", e);
    }
}

async function loadAllTerms() {
    try {
        const stored = await localforage.getItem("db_allTerms");
        if (stored) {
            AppState.setAllTerms(stored);
        } else {
            AppState.setAllTerms({});
        }

        const last = await localforage.getItem("lastTerm");
        const faculty = await localforage.getItem("facultyName");
        const maxDensityVal = await localforage.getItem("maxDensity");

        if (faculty) AppState.setFacultyName(faculty);
        if (maxDensityVal) AppState.setMaxDensity(maxDensityVal);

        const allTerms = AppState.allTerms;
        let targetTerm = last || "";

        if (targetTerm && allTerms[targetTerm]) {
            AppState.setCurrentTerm(targetTerm);
        } else {
            const termNames = Object.keys(allTerms);
            if (termNames.length > 0) {
                targetTerm = termNames[0];
                AppState.setCurrentTerm(targetTerm);
            } else {
                const defaultTerm = "ترم پیش‌فرض";
                const defaultData = {
                    scheduleData: JSON.parse(JSON.stringify({ "کارشناسی": {}, "کارشناسی ارشد": {}, "دکتری": {} })),
                    classesDatabase: [],
                    labsDatabase: [...(window.DEFAULT_LABS || [])],
                    serviceFacultiesDatabase: [...(window.DEFAULT_SERVICE_FACULTIES || [])],
                    serviceCoursesDatabase: (window.DEFAULT_SERVICE_COURSES || []).map((name, i) => ({ id: 'default_' + i, name, defaultUnitCount: '3' })),
                    targetGroupsDatabase: (window.DEFAULT_TARGET_GROUPS || []).map((g, i) => ({ id: 'default_' + i, name: g.name, faculty: g.faculty })),
                    coursesDatabase: [],
                    profsDatabase: [],
                    studentsDatabase: {}
                };
                AppState.addTerm(defaultTerm, defaultData);
                AppState.setCurrentTerm(defaultTerm);
                await persistAllTerms();
            }
        }

        // اطمینان از وجود آزمایشگاه‌های پیش‌فرض در همه‌ی ترم‌ها (نسخه‌ی ۴.۱.۰)
        await ensureDefaultLabsSeeded();

        await loadTermData(AppState.currentTerm);

        if (typeof EventBusInstance !== 'undefined') {
            EventBusInstance.emit('dataLoaded', { term: AppState.currentTerm });
        }

    } catch (err) {
        console.error("خطا در بارگذاری داده‌ها:", err);
        const defaultTerm = "ترم پیش‌فرض";
        const defaultData = {
            scheduleData: JSON.parse(JSON.stringify({ "کارشناسی": {}, "کارشناسی ارشد": {}, "دکتری": {} })),
            classesDatabase: [],
            labsDatabase: [...(window.DEFAULT_LABS || [])],
            serviceFacultiesDatabase: [...(window.DEFAULT_SERVICE_FACULTIES || [])],
            serviceCoursesDatabase: (window.DEFAULT_SERVICE_COURSES || []).map((name, i) => ({ id: 'default_' + i, name, defaultUnitCount: '3' })),
            targetGroupsDatabase: (window.DEFAULT_TARGET_GROUPS || []).map((g, i) => ({ id: 'default_' + i, name: g.name, faculty: g.faculty })),
            coursesDatabase: [],
            profsDatabase: [],
            studentsDatabase: {}
        };
        AppState.addTerm(defaultTerm, defaultData);
        AppState.setCurrentTerm(defaultTerm);
        await persistAllTerms();
        await loadTermData(defaultTerm);
    }
}

async function loadTermData(termName) {
    if (!AppState.allTerms[termName]) {
        console.warn(`ترم "${termName}" وجود ندارد.`);
        return false;
    }

    const data = AppState.allTerms[termName];

    // مهاجرت targetGroupsDatabase از فرمت قدیمی به جدید (نسخه‌ی ۴.۳.۷)
    let targetGroupsDb = data.targetGroupsDatabase;
    if (!Array.isArray(targetGroupsDb) || targetGroupsDb.length === 0) {
        // اگر وجود ندارد یا خالی است، از DEFAULT استفاده کن
        targetGroupsDb = (window.DEFAULT_TARGET_GROUPS || []).map((g, i) => ({ id: 'default_' + i, name: g.name, faculty: g.faculty }));
    } else {
        // مهاجرت از فرمت قدیمی (رشته) به فرمت جدید (شیء)
        targetGroupsDb = _migrateTargetGroupsFormat(targetGroupsDb, window.DEFAULT_TARGET_GROUPS || []);
        // اضافه کردن گروه‌های پیش‌فرض اگر موجود نبودند
        (window.DEFAULT_TARGET_GROUPS || []).forEach(dg => {
            if (!targetGroupsDb.some(g => g.name === dg.name && g.faculty === dg.faculty)) {
                targetGroupsDb.push({ id: 'default_' + Math.random().toString(36).substr(2, 9), name: dg.name, faculty: dg.faculty });
            }
        });
        // ذخیره در ترم
        data.targetGroupsDatabase = targetGroupsDb;
    }

    AppState.setState({
        scheduleData: data.scheduleData || {},
        classesDatabase: data.classesDatabase || [],
        labsDatabase: data.labsDatabase || [...(window.DEFAULT_LABS || [])],
        serviceFacultiesDatabase: data.serviceFacultiesDatabase || [...(window.DEFAULT_SERVICE_FACULTIES || [])],
        serviceCoursesDatabase: data.serviceCoursesDatabase || (window.DEFAULT_SERVICE_COURSES || []).map((name, i) => ({ id: 'default_' + i, name, defaultUnitCount: '3' })),
        targetGroupsDatabase: targetGroupsDb,
        coursesDatabase: data.coursesDatabase || [],
        profsDatabase: data.profsDatabase || [],
        profEmailsDatabase: data.profEmailsDatabase || {},
        studentsDatabase: data.studentsDatabase || {},
        examStartDate: data.examStartDate || "",
        examEndDate: data.examEndDate || ""
    }, true);

    // به‌روزرسانی window.serviceFaculties
    window.serviceFaculties = AppState.serviceFacultiesDatabase;

    // لاگ برای دیباگ
    console.log('loadTermData: targetGroupsDatabase loaded, count =', AppState.targetGroupsDatabase.length);
    console.log('loadTermData: targetGroupsDatabase =', JSON.stringify(AppState.targetGroupsDatabase));

    AppState.setCurrentTerm(termName);

    const degrees = Object.keys(AppState.scheduleData);
    if (degrees.length > 0) {
        const firstDegree = degrees[0];
        AppState.setCurrentDegreeForEdit(firstDegree);
        AppState.setCurrentDegree(firstDegree);

        const groups = Object.keys(AppState.scheduleData[firstDegree] || {});
        if (groups.length > 0) {
            AppState.setCurrentGroupForEdit(groups[0]);
            AppState.setCurrentGroup(groups[0]);
            AppState.setCurrentStudentDegree(firstDegree);
            AppState.setCurrentStudentGroup(groups[0]);
        }
    }

    if (typeof EventBusInstance !== 'undefined') {
        EventBusInstance.emit('termLoaded', {
            term: termName,
            data: AppState.state
        });
    }

    setTimeout(() => {
        if (typeof updateTermSelector === 'function') {
            updateTermSelector();
        }
    }, 50);

    if (typeof updateHeaderTitles === 'function') {
        updateHeaderTitles();
    }

    return true;
}

function loadTerm(termName) {
    return loadTermData(termName);
}

async function saveCurrentTerm() {
    const termName = AppState.currentTerm;
    if (!termName) return;

    const data = {
        scheduleData: AppState.scheduleData,
        classesDatabase: AppState.classesDatabase,
        labsDatabase: AppState.labsDatabase,
        serviceFacultiesDatabase: AppState.serviceFacultiesDatabase,
        serviceCoursesDatabase: AppState.serviceCoursesDatabase,
        targetGroupsDatabase: AppState.targetGroupsDatabase,
        coursesDatabase: AppState.coursesDatabase,
        profsDatabase: AppState.profsDatabase,
        profEmailsDatabase: AppState.profEmailsDatabase,
        studentsDatabase: AppState.studentsDatabase,
        examStartDate: AppState.examStartDate,
        examEndDate: AppState.examEndDate
    };

    AppState.allTerms[termName] = data;
    await persistAllTerms();
}

// این دو تابع عملاً یک کار می‌کنند — صرفاً به‌خاطر سازگاری با کد قدیمی نگه داشته شده‌اند
async function persistAllData() {
    await saveCurrentTerm();
}

async function persistStudentsData() {
    await saveCurrentTerm();
}

// ============================================================
// به‌روزرسانی UI بعد از بارگذاری
// ============================================================

function updateUIAfterLoad() {
    window.safeSchedule(() => {
        if (typeof renderViewPanels === 'function') renderViewPanels();
    }, 'viewPanels');

    window.safeSchedule(() => {
        if (typeof renderEditPanel === 'function') renderEditPanel();
    }, 'editPanel');

    window.safeSchedule(() => {
        if (typeof renderStatsPanel === 'function') renderStatsPanel();
    }, 'statsPanel');

    window.safeSchedule(() => {
        if (typeof updateHeaderTitles === 'function') updateHeaderTitles();
    }, 'headerTitles');

    window.safeSchedule(() => {
        if (typeof updateTermSelector === 'function') updateTermSelector();
    }, 'termSelector');
}

// ============================================================
// AutoSave
// ============================================================

function updateAutoSaveIndicator(success) {
    const el = Dom.get('autoSaveIndicator');
    if (!el) return;

    const prefix = " ⏳ ذخیره‌سازی خودکار (هر ۵ دقیقه)";

    if (success) {
        el.innerHTML = `✅${prefix}`;
        el.style.color = "rgba(46,204,113,0.8)";
        el.style.opacity = "1";
        setTimeout(() => {
            el.innerHTML = prefix;
            el.style.color = "rgba(255,255,255,0.8)";
            el.style.opacity = "1";
        }, 3000);
    } else {
        el.innerHTML = prefix;
        el.style.color = "rgba(255,255,255,0.8)";
        el.style.opacity = "1";
    }
}

function startAutoSave() {
    if (AppState.autoSaveTimer) {
        clearInterval(AppState.autoSaveTimer);
    }

    updateAutoSaveIndicator(false);

    const timer = setInterval(function() {
        if (AppState.currentTerm) {
            saveCurrentTerm();
            updateAutoSaveIndicator(true);
        }
    }, 300000);

    AppState.setAutoSaveTimer(timer);
}

// ============================================================
// خروجی و ورودی فایل .khu
// ============================================================

async function exportToKHUFile() {
    await saveCurrentTerm();
    const dataToSave = {
        version: window.VERSION || "4.0.0",
        type: "khu_planner_schedule",
        facultyName: AppState.facultyName,
        maxDensity: AppState.maxDensity,
        currentTerm: AppState.currentTerm,
        allTerms: AppState.allTerms,
        exportedAt: new Date().toISOString()
    };
    const jsonStr = JSON.stringify(dataToSave, null, 2);

    if (isTauriAvailable()) {
        try {
            const { save } = window.__TAURI__.dialog;
            const { writeFile } = window.__TAURI__.fs;
            const path = await save({
                defaultPath: getFileNameWithTermAndDate(`برنامه_درسی_${AppState.facultyName}`, 'khu'),
                filters: [{ name: 'KHU Plan File', extensions: ['khu'] }]
            });
            if (!path) return;
            const encoder = new TextEncoder();
            await writeFile(path, encoder.encode(jsonStr));
            await showMessage('فایل .khu با موفقیت ذخیره شد.', 'موفقیت', 'success', '✅');
        } catch (err) {
            await showMessage('خطا در ذخیره فایل .khu: ' + err.message, 'خطا', 'error', '⚠️');
        }
    } else {
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.download = getFileNameWithTermAndDate(`برنامه_درسی_${AppState.facultyName}`, 'khu');
        a.href = url;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
}

async function importFromKHUFile(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async function(e) {
        try {
            const data = JSON.parse(e.target.result);

            // اعتبارسنجی
            if (!data) {
                await showMessage('❌ فایل خالی است.', 'خطا', 'error', '⚠️');
                return;
            }

            if (!data.allTerms || typeof data.allTerms !== 'object') {
                await showMessage('❌ فایل فاقد allTerms معتبر است.', 'خطا', 'error', '⚠️');
                return;
            }

            const termNames = Object.keys(data.allTerms);
            if (termNames.length === 0) {
                await showMessage('❌ فایل هیچ ترمی ندارد.', 'خطا', 'error', '⚠️');
                return;
            }

            // تأیید کاربر
            const confirmed = await showConfirm(
                `آیا از بارگذاری فایل "${file.name}" و جایگزینی تمام داده‌های فعلی مطمئن هستید؟\n\n` +
                `ترم‌های موجود در فایل: ${termNames.join('، ')}`,
                "تأیید بارگذاری",
                "warning",
                "⚠️"
            );
            if (!confirmed) return;

            // ذخیره داده‌ها
            AppState.setFacultyName(data.facultyName || 'دانشکده');
            AppState.setMaxDensity(data.maxDensity || 10);
            AppState.setAllTerms(data.allTerms);

            // انتخاب ترم
            let targetTerm = data.currentTerm || termNames[0] || "";
            if (targetTerm && data.allTerms[targetTerm]) {
                AppState.setCurrentTerm(targetTerm);
            } else if (termNames.length > 0) {
                AppState.setCurrentTerm(termNames[0]);
            } else {
                const defaultTerm = "ترم پیش‌فرض";
                const defaultData = {
                    scheduleData: JSON.parse(JSON.stringify({ "کارشناسی": {}, "کارشناسی ارشد": {}, "دکتری": {} })),
                    classesDatabase: [],
                    profsDatabase: [],
                    studentsDatabase: {}
                };
                AppState.addTerm(defaultTerm, defaultData);
                AppState.setCurrentTerm(defaultTerm);
            }

            await persistAllTerms();
            await loadTermData(AppState.currentTerm);

            // به‌روزرسانی UI
            setTimeout(() => {
                if (typeof updateTermSelector === 'function') updateTermSelector();

                const degrees = Object.keys(AppState.scheduleData);
                if (degrees.length > 0) {
                    AppState.setCurrentDegreeForEdit(degrees[0]);
                    const groups = Object.keys(AppState.scheduleData[degrees[0]] || {});
                    if (groups.length > 0) {
                        AppState.setCurrentGroupForEdit(groups[0]);
                    }
                }

                if (typeof syncEditGroupSelectOptions === 'function') syncEditGroupSelectOptions();
                if (typeof renderViewPanels === 'function') renderViewPanels();
                if (typeof renderEditPanel === 'function') renderEditPanel();
                if (typeof renderStatsPanel === 'function') renderStatsPanel();
                if (typeof updateHeaderTitles === 'function') updateHeaderTitles();

                const degreeSelect = Dom.get('editCourseDegreeSelect');
                if (degreeSelect && AppState.currentDegreeForEdit) {
                    degreeSelect.value = AppState.currentDegreeForEdit;
                }
            }, 250);

            await showMessage(`✅ فایل "${file.name}" با موفقیت بارگذاری شد.\n\n${termNames.length} ترم بارگذاری شد.`, 'موفقیت', 'success', '✅');

        } catch (err) {
            console.error('❌ خطا در خواندن فایل:', err);
            await showMessage('❌ خطا در خواندن فایل: ' + err.message, 'خطا', 'error', '⚠️');
        } finally {
            event.target.value = '';
        }
    };
    reader.readAsText(file);
}

// ============================================================
// گوش دادن به رویدادها
// ============================================================

if (typeof EventBusInstance !== 'undefined') {
    EventBusInstance.on('termLoaded', () => {
        updateUIAfterLoad();
    });
}

// ============================================================
// صادرات به window
// ============================================================

if (typeof window !== 'undefined') {
    window.persistAllTerms = persistAllTerms;
    window.loadAllTerms = loadAllTerms;
    window.loadTerm = loadTerm;
    window.saveCurrentTerm = saveCurrentTerm;
    window.persistAllData = persistAllData;
    window.persistStudentsData = persistStudentsData;
    window.updateUIAfterLoad = updateUIAfterLoad;
    window.startAutoSave = startAutoSave;
    window.updateAutoSaveIndicator = updateAutoSaveIndicator;
    window.isTauriAvailable = isTauriAvailable;
    window.saveWordFile = saveWordFile;
    window.saveExcelFile = saveExcelFile;
    window.exportToKHUFile = exportToKHUFile;
    window.importFromKHUFile = importFromKHUFile;
    window.loadTermData = loadTermData;
    window.ensureDefaultLabsSeeded = ensureDefaultLabsSeeded;
}
