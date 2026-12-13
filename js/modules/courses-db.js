// ============================================================
// COURSES-DB - ماژول دیتابیس درس‌ها (نسخه‌ی ۴.۳.۰ — جدید)
// ============================================================
// این ماژول مسئول مدیریت دیتابیس درس‌هاست: بارگذاری از اکسل،
// افزودن/ویرایش/حذف دستی، و رندر جدول کامل.
// هنگام ساخت درس جدید در آزمایشگاه/سرویسی، نام درس از این دیتابیس انتخاب می‌شود.
//
// ساختار هر درس در دیتابیس:
// {
//   id, name, courseType (نام نوع فارسی مثل "پایه", "الزامی", "اختیاری"),
//   unitCount, prerequisites, corequisites, description, syllabus, resources, assessment
// }
//
// ستون‌های فایل اکسل:
// id, نام درس, نوع, نام نوع, واحد, پیش‌نیاز, هم‌نیاز, توضیحات, رئوس مطالب, منابع, ارزیابی

// ============================================================
// ثابت‌های نگاشت ستون‌های اکسل به فیلدهای مدل داده
// ============================================================

const COURSE_DB_EXCEL_MAPPING = {
    'id': 'id',
    'نام درس': 'name',
    'نوع': 'courseTypeKey',
    'نام نوع': 'courseType',
    'واحد': 'unitCount',
    'پیش‌نیاز': 'prerequisites',
    'هم‌نیاز': 'corequisites',
    'توضیحات': 'description',
    'رئوس مطالب': 'syllabus',
    'منابع': 'resources',
    'ارزیابی': 'assessment'
};

// ============================================================
// رندر کل پنل دیتابیس درس‌ها
// ============================================================

function renderCoursesDatabasePanel() {
    const container = Dom.get('coursesDbDisplay');
    if (!container) return;

    const courses = AppState.coursesDatabase || [];

    if (courses.length === 0) {
        container.innerHTML = `<div class="info-msg" style="padding:40px; text-align:center;">
            <p style="font-size:2rem;">📚</p>
            <p>هنوز هیچ درسی در دیتابیس تعریف نشده است.</p>
            <p style="font-size:0.85rem; color:#64748b; margin-top:8px;">
                برای شروع، روی دکمه‌ی «📊 بارگذاری اکسل دروس» کلیک کنید تا فایل اکسل خود را بارگذاری کنید،
                یا با کلیک روی «➕ افزودن درس جدید» آن را دستی وارد کنید.
            </p>
        </div>`;
        _updateCoursesDbStats();
        return;
    }

    // گروه‌بندی بر اساس نوع
    const grouped = {};
    courses.forEach(c => {
        const t = c.courseType || 'بدون نوع';
        if (!grouped[t]) grouped[t] = [];
        grouped[t].push(c);
    });

    let html = `<div class="courses-db-table-wrapper">`;

    // جدول خلاصه‌ی انواع
    html += `<div class="courses-db-summary">
        <h4 style="margin:0 0 12px; color:var(--sidebar-title);">📊 خلاصه‌ی دیتابیس درس‌ها</h4>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">`;
    Object.keys(grouped).sort().forEach(t => {
        const count = grouped[t].length;
        const color = _getCourseTypeColor(t);
        html += `<span class="course-type-badge" style="background:${color};">${escapeHtml(t)}: ${toPersianDigits(count)} درس</span>`;
    });
    html += `<span class="course-type-badge" style="background:#1e293b; color:#fff;">مجموع: ${toPersianDigits(courses.length)} درس</span>`;
    html += `</div></div>`;

    // جدول اصلی
    html += `<table class="courses-db-table" id="coursesDbTable">
        <thead><tr>
            <th>ردیف</th>
            <th>نام درس</th>
            <th>نوع</th>
            <th>واحد</th>
            <th>پیش‌نیاز</th>
            <th>هم‌نیاز</th>
            <th>توضیحات</th>
            <th>عملیات</th>
        </tr></thead>
        <tbody>`;

    courses.forEach((c, i) => {
        const typeColor = _getCourseTypeColor(c.courseType || '');
        html += `<tr data-course-id="${escapeHtml(c.id)}">
            <td>${toPersianDigits(i + 1)}</td>
            <td style="font-weight:600; text-align:right;">
                <span class="course-name-cell">${escapeHtml(c.name || '')}</span>
            </td>
            <td>
                <span class="course-type-badge" style="background:${typeColor};">${escapeHtml(c.courseType || '—')}</span>
            </td>
            <td>${c.unitCount ? toPersianDigits(c.unitCount) : '—'}</td>
            <td style="font-size:0.8rem; max-width:150px; overflow:hidden; text-overflow:ellipsis;" title="${escapeHtml(c.prerequisites || '')}">${escapeHtml(c.prerequisites || '—')}</td>
            <td style="font-size:0.8rem; max-width:120px; overflow:hidden; text-overflow:ellipsis;" title="${escapeHtml(c.corequisites || '')}">${escapeHtml(c.corequisites || '—')}</td>
            <td style="font-size:0.8rem; max-width:200px; overflow:hidden; text-overflow:ellipsis;" title="${escapeHtml(c.description || '')}">${escapeHtml(c.description || '—')}</td>
            <td>
                <div class="action-cell" style="display:flex; gap:4px;">
                    <button class="info-btn" style="padding:4px 10px; font-size:0.75rem;" onclick="openEditCourseInDbModal('${escapeJsString(c.id)}')">✏️ ویرایش</button>
                    <button class="danger-btn" style="padding:4px 10px; font-size:0.75rem;" onclick="deleteCourseFromDb('${escapeJsString(c.id)}')">🗑️</button>
                </div>
            </td>
        </tr>`;
    });

    html += `</tbody></table></div>`;

    container.innerHTML = html;

    _updateCoursesDbStats();
}

function _updateCoursesDbStats() {
    const el = Dom.get('coursesDbCount');
    if (el) {
        const count = (AppState.coursesDatabase || []).length;
        el.textContent = `${toPersianDigits(count)} درس`;
    }
}

function _getCourseTypeColor(typeName) {
    const colorMap = {
        'عمومی': '#3b82f6',
        'پایه': '#10b981',
        'الزامی': '#f59e0b',
        'اختیاری': '#8b5cf6'
    };
    // اگر شامل «عمومی» است
    if (typeName && typeName.includes('عمومی') && !colorMap[typeName]) return '#3b82f6';
    return colorMap[typeName] || '#64748b';
}

// ============================================================
// باز کردن مودال افزودن/ویرایش درس در دیتابیس
// ============================================================

function openAddCourseInDbModal() {
    const modal = document.getElementById('courseInDbModal');
    if (!modal) return;

    // پاک کردن فیلدها
    const fields = ['cdmCourseName', 'cdmCourseType', 'cdmUnitCount', 'cdmPrerequisites', 'cdmCorequisites', 'cdmDescription', 'cdmSyllabus', 'cdmResources', 'cdmAssessment'];
    fields.forEach(f => {
        const el = document.getElementById(f);
        if (el) el.value = '';
    });

    // تنظیم عنوان مودال
    const titleEl = document.getElementById('courseInDbModalTitle');
    if (titleEl) titleEl.textContent = '➕ افزودن درس جدید به دیتابیس';

    // پاک کردن ID مخفی
    const idField = document.getElementById('cdmCourseId');
    if (idField) idField.value = '';

    modal.style.display = "flex";
}

function openEditCourseInDbModal(courseId) {
    const modal = document.getElementById('courseInDbModal');
    if (!modal) return;

    const course = (AppState.coursesDatabase || []).find(c => c.id === courseId);
    if (!course) {
        showMessage('درس مورد نظر در دیتابیس پیدا نشد.', 'خطا', 'error', '⚠️');
        return;
    }

    // تنظیم عنوان مودال
    const titleEl = document.getElementById('courseInDbModalTitle');
    if (titleEl) titleEl.textContent = '✏️ ویرایش درس';

    // پر کردن فیلدها
    const setVal = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.value = val || '';
    };
    setVal('cdmCourseId', course.id);
    setVal('cdmCourseName', course.name);
    setVal('cdmCourseType', course.courseType);
    setVal('cdmUnitCount', course.unitCount);
    setVal('cdmPrerequisites', course.prerequisites);
    setVal('cdmCorequisites', course.corequisites);
    setVal('cdmDescription', course.description);
    setVal('cdmSyllabus', course.syllabus);
    setVal('cdmResources', course.resources);
    setVal('cdmAssessment', course.assessment);

    modal.style.display = "flex";
}

function closeCourseInDbModal() {
    const modal = document.getElementById('courseInDbModal');
    if (modal) modal.style.display = "none";
}

// ============================================================
// ذخیره‌ی درس (افزودن یا ویرایش)
// ============================================================

async function saveCourseInDb() {
    const id = document.getElementById('cdmCourseId')?.value;
    const name = document.getElementById('cdmCourseName')?.value.trim();
    const courseType = document.getElementById('cdmCourseType')?.value.trim();
    const unitCount = document.getElementById('cdmUnitCount')?.value.trim();
    const prerequisites = document.getElementById('cdmPrerequisites')?.value.trim();
    const corequisites = document.getElementById('cdmCorequisites')?.value.trim();
    const description = document.getElementById('cdmDescription')?.value.trim();
    const syllabus = document.getElementById('cdmSyllabus')?.value.trim();
    const resources = document.getElementById('cdmResources')?.value.trim();
    const assessment = document.getElementById('cdmAssessment')?.value.trim();

    if (!name) {
        await showMessage('لطفاً نام درس را وارد کنید.', 'خطا', 'error', '⚠️');
        return;
    }

    const courseData = {
        name,
        courseType: courseType || 'بدون نوع',
        unitCount: unitCount || '',
        prerequisites,
        corequisites,
        description,
        syllabus,
        resources,
        assessment
    };

    if (id) {
        // ویرایش
        const success = AppState.updateCourseInDatabase(id, courseData);
        if (success) {
            await showMessage(`✅ درس «${name}» با موفقیت ویرایش شد.`, 'موفقیت', 'success', '✅');
        } else {
            await showMessage('درس مورد نظر برای ویرایش پیدا نشد.', 'خطا', 'error', '⚠️');
            return;
        }
    } else {
        // افزودن
        const success = AppState.addCourseToDatabase(courseData);
        if (success) {
            await showMessage(`✅ درس «${name}» با موفقیت به دیتابیس اضافه شد.`, 'موفقیت', 'success', '✅');
        } else {
            await showMessage(`درسی با نام «${name}» از قبل در دیتابیس وجود دارد.`, 'خطا', 'error', '⚠️');
            return;
        }
    }

    closeCourseInDbModal();
    renderCoursesDatabasePanel();
}

// ============================================================
// حذف درس از دیتابیس
// ============================================================

async function deleteCourseFromDb(courseId) {
    const course = (AppState.coursesDatabase || []).find(c => c.id === courseId);
    if (!course) return;

    const confirmed = await showConfirm(
        `آیا از حذف درس «${course.name}» از دیتابیس مطمئن هستید؟\n\n(توجه: این فقط درس را از دیتابیس حذف می‌کند. درس‌های از پیش برنامه‌ریزی‌شده با همین نام دست‌نخورده باقی می‌مانند.)`,
        'تأیید حذف', 'warning', '⚠️'
    );
    if (!confirmed) return;

    AppState.deleteCourseFromDatabase(courseId);
    await showMessage(`✅ درس «${course.name}» از دیتابیس حذف شد.`, 'موفقیت', 'success', '✅');
    renderCoursesDatabasePanel();
}

// ============================================================
// بارگذاری از فایل اکسل
// ============================================================

async function uploadCoursesExcel(event) {
    const file = event.target.files[0];
    if (!file) return;

    try {
        const data = await file.arrayBuffer();
        const wb = XLSX.read(data, { type: 'array' });

        // اولین sheet را می‌خوانیم
        const sheetName = wb.SheetNames[0];
        if (!sheetName) {
            await showMessage('فایل اکسل خالی است.', 'خطا', 'error', '⚠️');
            return;
        }
        const ws = wb.Sheets[sheetName];
        const rows = XLSX.utils.sheet_to_json(ws, { defval: '' });

        if (rows.length === 0) {
            await showMessage('هیچ داده‌ای در فایل اکسل پیدا نشد.', 'خطا', 'error', '⚠️');
            return;
        }

        // تأیید کاربر
        const confirmed = await showConfirm(
            `فایل «${file.name}» شامل ${toPersianDigits(rows.length)} سطر است.\n` +
            `آیا می‌خواهید این دروس به دیتابیس اضافه شوند؟\n\n` +
            `(دروس تکراری با نام یکسان نادیده گرفته می‌شوند.)`,
            'تأیید بارگذاری', 'warning', '⚠️'
        );
        if (!confirmed) {
            event.target.value = '';
            return;
        }

        // تبدیل سطرها به اشیاء درس
        const newCourses = [];
        let skippedCount = 0;
        rows.forEach(row => {
            // پیدا کردن نام درس با کلیدهای مختلف
            const name = row['نام درس'] || row['name'] || row['Name'] || '';
            if (!name) {
                skippedCount++;
                return;
            }

            // جلوگیری از تکرار
            if (AppState.coursesDatabase.some(c => c.name === String(name).trim())) {
                skippedCount++;
                return;
            }

            const courseType = row['نام نوع'] || row['نوع'] || row['courseType'] || '';
            const unitCount = row['واحد'] || row['unitCount'] || '';
            const prerequisites = row['پیش‌نیاز'] || row['prerequisites'] || '';
            const corequisites = row['هم‌نیاز'] || row['corequisites'] || '';
            const description = row['توضیحات'] || row['description'] || '';
            const syllabus = row['رئوس مطالب'] || row['syllabus'] || '';
            const resources = row['منابع'] || row['resources'] || '';
            const assessment = row['ارزیابی'] || row['assessment'] || '';

            newCourses.push({
                name: String(name).trim(),
                courseType: String(courseType).trim() || 'بدون نوع',
                unitCount: String(unitCount).trim(),
                prerequisites: String(prerequisites).trim(),
                corequisites: String(corequisites).trim(),
                description: String(description).trim(),
                syllabus: String(syllabus).trim(),
                resources: String(resources).trim(),
                assessment: String(assessment).trim()
            });
        });

        // افزودن به state
        newCourses.forEach(c => AppState.addCourseToDatabase(c));

        await showMessage(
            `✅ ${toPersianDigits(newCourses.length)} درس جدید به دیتابیس اضافه شد.\n` +
            `${skippedCount > 0 ? `${toPersianDigits(skippedCount)} سطر نادیده گرفته شد (خالی یا تکراری).` : ''}`,
            'موفقیت', 'success', '✅'
        );

        renderCoursesDatabasePanel();

    } catch (err) {
        console.error('خطا در بارگذاری اکسل:', err);
        await showMessage('❌ خطا در بارگذاری فایل اکسل: ' + err.message, 'خطا', 'error', '⚠️');
    } finally {
        event.target.value = '';
    }
}

// ============================================================
// خروجی اکسل از دیتابیس درس‌ها
// ============================================================

async function exportCoursesDbToExcel() {
    const courses = AppState.coursesDatabase || [];
    if (courses.length === 0) {
        await showMessage('دیتابیس درس‌ها خالی است.', 'خطا', 'error', '⚠️');
        return;
    }

    const wb = XLSX.utils.book_new();

    // آماده‌سازی داده‌ها
    const aoa = [];
    aoa.push(['id', 'نام درس', 'نوع', 'نام نوع', 'واحد', 'پیش‌نیاز', 'هم‌نیاز', 'توضیحات', 'رئوس مطالب', 'منابع', 'ارزیابی']);
    courses.forEach((c, i) => {
        aoa.push([
            i + 1,
            c.name || '',
            '',  // نوع (انگلیسی) — در حال حاضر خالی
            c.courseType || '',
            c.unitCount || '',
            c.prerequisites || '',
            c.corequisites || '',
            c.description || '',
            c.syllabus || '',
            c.resources || '',
            c.assessment || ''
        ]);
    });

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = [
        { wch: 6 }, { wch: 35 }, { wch: 12 }, { wch: 20 }, { wch: 8 },
        { wch: 25 }, { wch: 20 }, { wch: 30 }, { wch: 40 }, { wch: 40 }, { wch: 30 }
    ];

    XLSX.utils.book_append_sheet(wb, ws, 'دروس');

    const defaultName = getFileNameWithTermAndDate('دیتابیس_دروس', 'xlsx');
    try {
        await saveExcelFile(wb, defaultName);
    } catch (err) {
        await showMessage('خطا در ساخت فایل اکسل: ' + err.message, 'خطا', 'error', '⚠️');
    }
}

// ============================================================
// پاک کردن کامل دیتابیس درس‌ها
// ============================================================

async function clearCoursesDb() {
    const courses = AppState.coursesDatabase || [];
    if (courses.length === 0) {
        await showMessage('دیتابیس درس‌ها از قبل خالی است.', 'اطلاع', 'info', 'ℹ️');
        return;
    }

    const confirmed = await showConfirm(
        `آیا از پاک کردن کامل دیتابیس درس‌ها مطمئن هستید؟\n` +
        `${toPersianDigits(courses.length)} درس حذف خواهد شد.\n\n` +
        `(توجه: درس‌های از پیش برنامه‌ریزی‌شده دست‌نخورده باقی می‌مانند.)`,
        'تأیید پاک‌سازی', 'warning', '⚠️'
    );
    if (!confirmed) return;

    AppState.setCoursesDatabase([]);
    await showMessage('✅ دیتابیس درس‌ها پاک شد.', 'موفقیت', 'success', '✅');
    renderCoursesDatabasePanel();
}

// ============================================================
// گوش دادن به رویدادها
// ============================================================

if (typeof EventBusInstance !== 'undefined') {
    EventBusInstance.on('termLoaded', () => {
        if (typeof renderCoursesDatabasePanel === 'function') {
            window.safeSchedule(renderCoursesDatabasePanel, 'coursesDbPanel');
        }
    });
    EventBusInstance.on('dataLoaded', () => {
        if (typeof renderCoursesDatabasePanel === 'function') {
            window.safeSchedule(renderCoursesDatabasePanel, 'coursesDbPanel');
        }
    });
    EventBusInstance.on('courseInDb:added', () => {
        if (typeof renderCoursesDatabasePanel === 'function') {
            window.safeSchedule(renderCoursesDatabasePanel, 'coursesDbPanel');
        }
    });
    EventBusInstance.on('courseInDb:updated', () => {
        if (typeof renderCoursesDatabasePanel === 'function') {
            window.safeSchedule(renderCoursesDatabasePanel, 'coursesDbPanel');
        }
    });
    EventBusInstance.on('courseInDb:deleted', () => {
        if (typeof renderCoursesDatabasePanel === 'function') {
            window.safeSchedule(renderCoursesDatabasePanel, 'coursesDbPanel');
        }
    });
}

// ============================================================
// صادرات به window
// ============================================================

if (typeof window !== 'undefined') {
    window.renderCoursesDatabasePanel = renderCoursesDatabasePanel;
    window.openAddCourseInDbModal = openAddCourseInDbModal;
    window.openEditCourseInDbModal = openEditCourseInDbModal;
    window.closeCourseInDbModal = closeCourseInDbModal;
    window.saveCourseInDb = saveCourseInDb;
    window.deleteCourseFromDb = deleteCourseFromDb;
    window.uploadCoursesExcel = uploadCoursesExcel;
    window.exportCoursesDbToExcel = exportCoursesDbToExcel;
    window.clearCoursesDb = clearCoursesDb;
}
