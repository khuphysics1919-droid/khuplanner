// ============================================================
// EDIT - ویرایش درس‌ها (نسخه ۳.۲.۰ - رفع باگ تداخل)
// ============================================================
// تغییرات:
//   • افزودن hasConflictForCourseData(courseData, excludeId) که مستقیماً
//     شیء درس را می‌پذیرد (به‌جای جستجو با ID). این مهم است چون قبل از
//     افزودن درس جدید به AppState، باید با همان داده‌ی جدید تداخل بررسی شود.
//   • افزودن hasRoomConflictForCourseData(courseData, excludeId) به‌عنوان
//     نسخه‌ی room-conflict مبتنی بر داده.
//   • بازنویسی hasConflictForCourse(courseId, excludeId) برای استفاده از
//     تابع جدید (رفع باگ قبلی که با tempId کار نمی‌کرد).

// ===== توابع کمکی =====
function generateUnitOptions(currentVal) {
    const unitOptions = window.unitOptions || [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    let h = "";
    unitOptions.forEach(opt => {
        const selected = String(currentVal) === String(opt) ? 'selected' : '';
        const displayVal = String(opt).includes('.') ?
            toPersianDigits(opt.toString().split('.')[0]) + '.' + toPersianDigits(opt.toString().split('.')[1]) :
            toPersianDigits(opt);
        h += `<option value="${opt}" ${selected}>${displayVal} واحد</option>`;
    });
    return h;
}

function generateStudentCountOptions(currentVal) {
    let h = `<option value="">انتخاب...</option>`;
    for (let i = 1; i <= 100; i++) {
        h += `<option value="${i}" ${String(currentVal) === String(i) ? 'selected' : ''}>${toPersianDigits(i)}</option>`;
    }
    return h;
}

function getTotalStudentCountForCourse(degree, group, courseId, session, excludeId = null) {
    const course = AppState.findCourseById(courseId)?.course;
    if (!course) return 0;

    let total = 0;
    const day = session === 1 ? course.day1 : course.day2;
    const time = session === 1 ? course.time1 : course.time2;
    if (!day || !time) return 0;

    const scheduleData = AppState.scheduleData;
    for (let deg of Object.keys(scheduleData)) {
        for (let grp of Object.keys(scheduleData[deg])) {
            const courses = scheduleData[deg][grp];
            for (let c of courses) {
                if (c.id === courseId || c.id === excludeId) continue;
                const cDay = session === 1 ? c.day1 : c.day2;
                const cTime = session === 1 ? c.time1 : c.time2;
                if (c.name === course.name && c.prof === course.prof && cDay === day && cTime === time) {
                    let count = parseInt(c.studentCount) || 0;
                    total += count;
                }
            }
        }
    }
    let selfCount = parseInt(course.studentCount) || 0;
    total += selfCount;
    return total;
}

// =====================================================================
// توابع تداخل (مهم: فقط تداخل اساتید و اتاق‌ها بررسی می‌شود، نه دانشجویان)
// =====================================================================
// منطق:
//   • استاد نمی‌تواند در یک زنگ دو درس مختلف داشته باشد (اجباری).
//   • استاد می‌تواند یک درس را به چند گروه همزمان برگزار کند (درس یکسان، اساد یکسان).
//   • اتاق فیزیکی نمی‌تواند همزمان به دو درس اختصاص یابد.
//   • دانشجویان یک مقطع می‌توانند در یک زنگ چند درس (گروه‌های مختلف) داشته باشند.

function isProfConflictExcludingCurrent(profName, day, time, excludeId, currentCourseName) {
    if (!profName) return false;
    const scheduleData = AppState.scheduleData;
    for (let deg of Object.keys(scheduleData)) {
        for (let grp of Object.keys(scheduleData[deg])) {
            for (let c of scheduleData[deg][grp]) {
                if (c.id === excludeId) continue;
                // اگر درس دیگری با همان نام و استاد باشد (همان درس برای چند گروه)، تداخل محسوب نشود
                if (c.name === currentCourseName && c.prof === profName) continue;
                if (c.prof === profName && ((c.day1 === day && c.time1 === time) || (c.day2 === day && c.time2 === time))) {
                    return true;
                }
            }
        }
    }
    return false;
}

function hasRoomConflictForCourseData(courseData, excludeId = null) {
    if (!courseData) return false;
    if (!courseData.class1 && !courseData.class2) return false;
    const scheduleData = AppState.scheduleData;
    for (let deg of Object.keys(scheduleData)) {
        for (let grp of Object.keys(scheduleData[deg])) {
            const courses = scheduleData[deg][grp];
            for (let c of courses) {
                if (c.id === excludeId) continue;
                // class1 در جلسه اول
                if (courseData.class1 && c.class1 && c.day1 === courseData.day1 && c.time1 === courseData.time1 && c.class1 === courseData.class1) return true;
                if (courseData.class1 && c.class2 && c.day2 === courseData.day1 && c.time2 === courseData.time1 && c.class2 === courseData.class1) return true;
                // class2 در جلسه دوم
                if (courseData.class2 && c.class1 && c.day1 === courseData.day2 && c.time1 === courseData.time2 && c.class1 === courseData.class2) return true;
                if (courseData.class2 && c.class2 && c.day2 === courseData.day2 && c.time2 === courseData.time2 && c.class2 === courseData.class2) return true;
            }
        }
    }
    return false;
}

// تابع جدید: تداخل را بر اساس داده‌ی درس بررسی می‌کند (نه ID در AppState)
function hasConflictForCourseData(courseData, excludeId = null) {
    if (!courseData) return { has: false };

    // تداخل استاد
    if (courseData.day1 && courseData.time1) {
        if (isProfConflictExcludingCurrent(courseData.prof, courseData.day1, courseData.time1, excludeId, courseData.name)) {
            return { has: true, day: courseData.day1, time: courseData.time1 };
        }
    }
    if (courseData.day2 && courseData.time2) {
        if (isProfConflictExcludingCurrent(courseData.prof, courseData.day2, courseData.time2, excludeId, courseData.name)) {
            return { has: true, day: courseData.day2, time: courseData.time2 };
        }
    }

    // تداخل اتاق
    if (hasRoomConflictForCourseData(courseData, excludeId)) {
        return { has: true, day: "اتاق", time: "همزمان" };
    }

    return { has: false };
}

// تابع قدیمی: تداخل را بر اساس ID درس ذخیره‌شده در AppState بررسی می‌کند
function hasConflictForCourse(courseId, excludeId = null) {
    const result = AppState.findCourseById(courseId);
    if (!result) return { has: false };
    return hasConflictForCourseData(result.course, excludeId);
}

// ============================================================
// سلکتورهای تاریخ امتحان (در مودال ویرایش سریع)
// ============================================================

function generateExamDateSelectors(courseId, currentDate) {
    const examStartDate = AppState.examStartDate;
    const examEndDate = AppState.examEndDate;

    if (!examStartDate || !examEndDate) {
        return `<span style="color:#b91c1c; font-size:0.8rem;">(بازه تعیین نشده)</span>
                <input type="hidden" id="examDate_${courseId}" value="${currentDate || ''}">`;
    }

    const startParsed = parseExamDate(examStartDate);
    const endParsed = parseExamDate(examEndDate);
    if (!startParsed || !endParsed) {
        return `<span style="color:#b91c1c; font-size:0.8rem;">(بازه نامعتبر)</span>
                <input type="hidden" id="examDate_${courseId}" value="${currentDate || ''}">`;
    }

    let currentYear = '', currentMonth = '', currentDay = '';
    if (currentDate) {
        const parts = currentDate.split('/');
        if (parts.length === 3) {
            currentYear = parts[0];
            currentMonth = parts[1];
            currentDay = parseInt(parts[2], 10).toString();
        }
    }

    const startDate = new persianDate([startParsed.year, startParsed.month, startParsed.day]);
    const endDate = new persianDate([endParsed.year, endParsed.month, endParsed.day]);

    const startYear = startDate.year();
    const endYear = endDate.year();
    const years = [];
    for (let y = startYear; y <= endYear; y++) {
        years.push(y);
    }

    const defaultYear = currentYear || startParsed.year;
    const defaultMonth = currentMonth || startParsed.month;
    const defaultDay = currentDay || startParsed.day.toString();

    let yearOptions = `<select class="editable-input" id="examYear_${courseId}"
                        onchange="updateExamDaysForCourse('${courseId}'); updateExamDateFromSelectors('${courseId}')"
                        style="width:100%;">`;
    years.forEach(y => {
        const selected = (String(y) === String(defaultYear)) ? 'selected' : '';
        yearOptions += `<option value="${y}" ${selected}>${toPersianDigits(y)}</option>`;
    });
    yearOptions += `</select>`;

    const availableMonths = getMonthsForYearInEdit(defaultYear, startDate, endDate);

    let monthOptions = `<select class="editable-input" id="examMonth_${courseId}"
                         onchange="updateExamDaysForCourse('${courseId}'); updateExamDateFromSelectors('${courseId}')"
                         style="width:100%;">`;
    availableMonths.forEach(m => {
        const selected = (String(m) === String(defaultMonth)) ? 'selected' : '';
        monthOptions += `<option value="${m}" ${selected}>${toPersianDigits(m)}</option>`;
    });
    monthOptions += `</select>`;

    const pDate = new persianDate([defaultYear, defaultMonth, 1]);
    const daysInMonth = pDate.daysInMonth();
    let dayOptions = `<select class="editable-input" id="examDay_${courseId}"
                       onchange="updateExamDateFromSelectors('${courseId}')"
                       style="width:100%;">`;
    dayOptions += `<option value="">روز</option>`;
    for (let d = 1; d <= daysInMonth; d++) {
        const selected = (String(d) === String(defaultDay)) ? 'selected' : '';
        dayOptions += `<option value="${d}" ${selected}>${toPersianDigits(d)}</option>`;
    }
    dayOptions += `</select>`;

    return `
        <div style="display:flex; gap:4px; align-items:center; justify-content:center; flex-wrap:wrap;">
            <div style="flex:1; min-width:60px;">${yearOptions}</div>
            <div style="flex:1; min-width:50px;">${monthOptions}</div>
            <div style="flex:1; min-width:50px;">${dayOptions}</div>
        </div>
        <input type="hidden" id="examDate_${courseId}" value="${currentDate || ''}">
    `;
}

// ===== به‌روزرسانی تاریخ از سلکتورها =====
function updateExamDateFromSelectors(courseId) {
    const year = document.getElementById(`examYear_${courseId}`)?.value;
    const month = document.getElementById(`examMonth_${courseId}`)?.value;
    const day = document.getElementById(`examDay_${courseId}`)?.value;
    const hidden = document.getElementById(`examDate_${courseId}`);

    if (year && month && day) {
        const dayNum = parseInt(day, 10);
        const dateStr = `${year}/${String(month).padStart(2, '0')}/${String(dayNum).padStart(2, '0')}`;
        if (hidden) hidden.value = dateStr;
        updateCourseFieldById(courseId, 'examDate', dateStr);
    } else {
        if (hidden) hidden.value = '';
        updateCourseFieldById(courseId, 'examDate', '');
    }
}

// ===== به‌روزرسانی روزها بر اساس سال و ماه =====
function updateExamDaysForCourse(courseId) {
    const year = parseInt(document.getElementById(`examYear_${courseId}`)?.value);
    const month = parseInt(document.getElementById(`examMonth_${courseId}`)?.value);
    const daySelect = document.getElementById(`examDay_${courseId}`);
    if (!daySelect || !year || !month) return;

    const pDate = new persianDate([year, month, 1]);
    const daysInMonth = pDate.daysInMonth();
    const currentDay = daySelect.value;

    daySelect.innerHTML = `<option value="">روز</option>`;
    for (let d = 1; d <= daysInMonth; d++) {
        const selected = (String(d) === currentDay) ? 'selected' : '';
        daySelect.innerHTML += `<option value="${d}" ${selected}>${toPersianDigits(d)}</option>`;
    }
}

// ===== تابع کمکی برای استخراج ماه‌های یک سال در بازه =====
function getMonthsForYearInEdit(year, startDate, endDate) {
    const months = [];
    let startMonth = 1;
    let endMonth = 12;

    if (year === startDate.year()) {
        startMonth = startDate.month();
    }
    if (year === endDate.year()) {
        endMonth = endDate.month();
    }

    if (year < startDate.year() || year > endDate.year()) {
        return [];
    }

    for (let m = startMonth; m <= endMonth; m++) {
        months.push(m);
    }
    return months;
}

// ============================================================
// بررسی قفل ترم (تنها نسخه‌ی فعال در کل پروژه)
// ============================================================

async function checkTermLock() {
    const termName = AppState.currentTerm;
    if (AppState.isTermLocked(termName)) {
        await showMessage(
            `⚠️ ترم "${termName}" قفل است. برای تغییرات، ابتدا آن را از بخش تنظیمات باز کنید.`,
            'ترم قفل است',
            'warning',
            '🔒'
        );
        return true;
    }
    return false;
}

// ============================================================
// رندر جدول ویرایش
// ============================================================

function renderEditTable() {
    const body = Dom.get('editTableBody');
    const msg = Dom.get('emptyEditMessage');
    if (!body) return;
    body.innerHTML = "";

    const daysList = window.daysList || [];
    const timesList = window.timesList || [];

    const degree = AppState.currentDegreeForEdit;
    const group = AppState.currentGroupForEdit;
    const courses = AppState.getCoursesForGroup(degree, group);

    if (courses.length === 0) {
        if (msg) msg.style.display = "block";
        return;
    }
    if (msg) msg.style.display = "none";

    courses.forEach((c, idx) => {
        const courseId = c.id || 'no-id';
        let tr = document.createElement("tr");
        tr.dataset.courseId = courseId;

        let sortedProfs = [...AppState.profsDatabase].sort((a, b) => a.localeCompare(b, 'fa'));
        let profOptions = `<option value="">انتخاب استاد...</option>` + sortedProfs.map(p =>
            `<option value="${escapeHtml(p)}" ${c.prof === p ? 'selected' : ''}>${escapeHtml(p)}</option>`
        ).join('');
        let day1Options = `<option value="">انتخاب روز...</option>` + daysList.map(d =>
            `<option value="${d}" ${c.day1 === d ? 'selected' : ''}>${d}</option>`).join('');
        let day2Options = `<option value="">انتخاب روز...</option>` + daysList.map(d =>
            `<option value="${d}" ${c.day2 === d ? 'selected' : ''}>${d}</option>`).join('');
        let time1Options = `<option value="">انتخاب ساعت...</option>` + timesList.map(t =>
            `<option value="${t}" ${c.time1 === t ? 'selected' : ''}>${t}</option>`).join('');
        let time2Options = `<option value="">انتخاب ساعت...</option>` + timesList.map(t =>
            `<option value="${t}" ${c.time2 === t ? 'selected' : ''}>${t}</option>`).join('');

        let total1 = getTotalStudentCountForCourse(degree, group, courseId, 1, courseId);
        let total2 = getTotalStudentCountForCourse(degree, group, courseId, 2, courseId);
        let studentCount = parseInt(c.studentCount) || 0;
        let effectiveCount1 = total1 > 0 ? total1 : studentCount;
        let effectiveCount2 = total2 > 0 ? total2 : studentCount;

        // ===== نسخه‌ی ۴.۱.۰: منبع کلاس/آزمایشگاه بر اساس isLab انتخاب می‌شود =====
        // اگر درس آزمایشگاهی است، از labsDatabase استفاده می‌شود (بدون فیلتر ظرفیت).
        // در غیر این‌صورت همان رفتار قبلی روی classesDatabase با فیلتر ظرفیت.
        const isLabCourse = !!c.isLab;
        let availableRooms1, availableRooms2;
        if (isLabCourse) {
            availableRooms1 = AppState.labsDatabase.map(name => ({ name, capacity: '' }));
            availableRooms2 = AppState.labsDatabase.map(name => ({ name, capacity: '' }));
        } else {
            availableRooms1 = effectiveCount1 === 0 ? AppState.classesDatabase :
                AppState.classesDatabase.filter(r => parseInt(r.capacity) >= effectiveCount1);
            availableRooms2 = effectiveCount2 === 0 ? AppState.classesDatabase :
                AppState.classesDatabase.filter(r => parseInt(r.capacity) >= effectiveCount2);
        }

        const emptyLabel = isLabCourse ? 'انتخاب آزمایشگاه...' : 'انتخاب کلاس...';
        const roomIcon = isLabCourse ? '🧪' : '🏛️';

        let class1Options = `<option value="">${emptyLabel}</option>`;
        availableRooms1.forEach(r => {
            const cap = r.capacity ? ` (${toPersianDigits(r.capacity)} ص)` : '';
            class1Options += `<option value="${escapeHtml(r.name)}" ${c.class1 === r.name ? 'selected' : ''}>${roomIcon} ${escapeHtml(r.name)}${cap}</option>`;
        });
        if (c.class1 && !availableRooms1.some(r => r.name === c.class1)) {
            class1Options += `<option value="${escapeHtml(c.class1)}" selected>${escapeHtml(c.class1)} (⚠️ ظرفیت ناکافی)</option>`;
        }

        let class2Options = `<option value="">${emptyLabel}</option>`;
        availableRooms2.forEach(r => {
            const cap = r.capacity ? ` (${toPersianDigits(r.capacity)} ص)` : '';
            class2Options += `<option value="${escapeHtml(r.name)}" ${c.class2 === r.name ? 'selected' : ''}>${roomIcon} ${escapeHtml(r.name)}${cap}</option>`;
        });
        if (c.class2 && !availableRooms2.some(r => r.name === c.class2)) {
            class2Options += `<option value="${escapeHtml(c.class2)}" selected>${escapeHtml(c.class2)} (⚠️ ظرفیت ناکافی)</option>`;
        }

        let totalHint = "";
        if (total1 > 0 && total1 != studentCount) {
            totalHint = `<span id="totalHint_${courseId}" class="total-student-hint">(مجموع دانشجویان این درس در گرایش‌های مختلف: ${toPersianDigits(total1)} نفر)</span>`;
        } else if (total2 > 0 && total2 != studentCount) {
            totalHint = `<span id="totalHint_${courseId}" class="total-student-hint">(مجموع دانشجویان این درس در گرایش‌های مختلف: ${toPersianDigits(total2)} نفر)</span>`;
        } else {
            totalHint = `<span id="totalHint_${courseId}" class="total-student-hint" style="display:none;"></span>`;
        }

        let studentButtons =
            `<div style="display:flex; gap:4px; justify-content:center; flex-wrap:wrap;">
                <button class="student-btn" onclick="openUploadStudentExcel('${courseId}')" style="background:#6b21a5;">📥 اکسل (اسامی)</button>
                <button class="student-btn" onclick="openAddStudentModal('${courseId}')" style="background:#6b21a5;">➕ دستی</button>
                <button class="student-btn" onclick="exportStudentsToAdvancedExcel('${courseId}')" style="background:#2c3e50;">📊 خروجی اکسل (حضور و غیاب)</button>
                <button class="student-btn" onclick="exportStudentsToWord('${courseId}')" style="background:#2b579a;">📝 خروجی Word</button>
            </div>`;

        const examDateValue = c.examDate || "";

        tr.innerHTML = `
            <td><input type="text" class="editable-input" value="${escapeHtml(c.name)}" onchange="updateCourseFieldById('${courseId}', 'name', this.value)" style="text-align:right; font-weight:bold;"></td>
            <td><select class="editable-input" onchange="updateCourseFieldById('${courseId}', 'prof', this.value)">${profOptions}</select></td>
            <td><select class="editable-input" onchange="updateCourseFieldById('${courseId}', 'unitCount', this.value)">${generateUnitOptions(c.unitCount)}</select></td>
            <td><select class="editable-input" onchange="updateCourseStudentCount('${courseId}', this.value)">${generateStudentCountOptions(c.studentCount)}</select>
                ${totalHint}
            </td>
            <td>
                <div style="display:flex; flex-direction:column; gap:4px; align-items:center; font-size:0.65rem;">
                    <label style="display:flex; align-items:center; gap:4px; cursor:pointer;">
                        <input type="checkbox" ${c.hasExercise ? 'checked' : ''} onchange="updateCourseFieldById('${courseId}', 'hasExercise', this.checked)">
                        با حل تمرین
                    </label>
                    <label style="display:flex; align-items:center; gap:4px; cursor:pointer;">
                        <input type="checkbox" ${c.isLab ? 'checked' : ''} onchange="updateCourseFieldById('${courseId}', 'isLab', this.checked)">
                        🧪 آزمایشگاه
                    </label>
                    <label style="display:flex; align-items:center; gap:4px; cursor:pointer; color:#b45309;">
                        <input type="checkbox" ${c.isFirstTime ? 'checked' : ''} onchange="updateCourseFieldById('${courseId}', 'isFirstTime', this.checked)">
                        اولین بار (ارشد/دکتری)
                    </label>
                    <span style="font-size:0.55rem; color:#64748b;">(فقط یکی فعال باشد)</span>
                </div>
            </td>
            <td>
                <div style="display:flex; flex-direction:column; gap:4px; align-items:center; font-size:0.65rem;">
                    <label style="display:flex; align-items:center; gap:4px; cursor:pointer; color:#7c3aed;">
                        <input type="checkbox" ${c.isService ? 'checked' : ''} onchange="updateCourseFieldById('${courseId}', 'isService', this.checked)">
                        🎓 درس سرویسی
                    </label>
                    <select class="editable-input" style="font-size:0.6rem; padding:2px;" onchange="updateCourseFieldById('${courseId}', 'serviceFaculty', this.value)" ${(c.isService) ? '' : 'disabled'}>
                        <option value="">مقصد...</option>
                        ${(window.serviceFaculties || []).map(f => `<option value="${escapeHtml(f)}" ${c.serviceFaculty === f ? 'selected' : ''}>${escapeHtml(f)}</option>`).join('')}
                    </select>
                    ${c.isService && c.serviceFaculty ? `<span style="font-size:0.55rem; color:#7c3aed;">→ ${escapeHtml(c.serviceFaculty)}</span>` : ''}
                </div>
            </td>
            <td><select class="editable-input" onchange="updateCourseFieldById('${courseId}', 'day1', this.value)">${day1Options}</select></td>
            <td><select class="editable-input" onchange="updateCourseFieldById('${courseId}', 'time1', this.value)">${time1Options}</select></td>
            <td><select class="editable-input" id="cellClass1_${courseId}" onchange="updateCourseFieldById('${courseId}', 'class1', this.value)">${class1Options}</select></td>
            <td><select class="editable-input" onchange="updateCourseFieldById('${courseId}', 'day2', this.value)">${day2Options}</select></td>
            <td><select class="editable-input" onchange="updateCourseFieldById('${courseId}', 'time2', this.value)">${time2Options}</select></td>
            <td><select class="editable-input" id="cellClass2_${courseId}" onchange="updateCourseFieldById('${courseId}', 'class2', this.value)">${class2Options}</select></td>
            <td><input type="text" class="editable-input" value="${escapeHtml(examDateValue)}" placeholder="مثال: ۱۴۰۳/۰۱/۱۵" onchange="updateCourseFieldById('${courseId}', 'examDate', this.value)" style="text-align:center; width:100%;"></td>
            <td>${studentButtons}</td>
            <td><div class="action-cell">
                <button class="danger-btn" onclick="deleteCourseById('${courseId}')" style="padding:4px 10px;">🗑️ حذف</button>
            </div></td>
        `;
        body.appendChild(tr);

        const class1Sel = document.getElementById(`cellClass1_${courseId}`);
        const class2Sel = document.getElementById(`cellClass2_${courseId}`);
        const hasValidCount = c.studentCount && parseInt(c.studentCount) > 0;
        if (class1Sel) class1Sel.disabled = !hasValidCount;
        if (class2Sel) class2Sel.disabled = !hasValidCount;
    });
}

// ===== به‌روزرسانی فیلد با استفاده از ID =====
async function updateCourseFieldById(courseId, field, value) {
    if (await checkTermLock()) return;

    const result = AppState.findCourseById(courseId);
    if (!result) return;
    const { degree, group, index, course } = result;

    let original = { ...course };

    if (field === "examDate") {
        if (value && AppState.examStartDate && AppState.examEndDate) {
            try {
                const parsed = parseExamDate(value);
                if (!parsed) throw new Error("Invalid format");
                const examDateObj = new persianDate([parsed.year, parsed.month, parsed.day]);

                const startParsed = parseExamDate(AppState.examStartDate);
                const endParsed = parseExamDate(AppState.examEndDate);
                if (!startParsed || !endParsed) throw new Error("Invalid range");
                const startObj = new persianDate([startParsed.year, startParsed.month, startParsed.day]);
                const endObj = new persianDate([endParsed.year, endParsed.month, endParsed.day]);

                if (examDateObj.valueOf() < startObj.valueOf() || examDateObj.valueOf() > endObj.valueOf()) {
                    await showMessage(
                        `❌ تاریخ ${toPersianDigits(value)} خارج از بازه‌ی مجاز (${toPersianDigits(AppState.examStartDate)} تا ${toPersianDigits(AppState.examEndDate)}) است.`,
                        "خطای تاریخ", "error", "⚠️"
                    );
                    course.examDate = original.examDate || "";
                    renderEditTable();
                    return;
                }
                course.examDate = value;
            } catch(e) {
                await showMessage(
                    `❌ تاریخ وارد شده (${toPersianDigits(value)}) معتبر نیست. فرمت صحیح: ۱۴۰۳/۰۱/۱۵`,
                    "خطای تاریخ", "error", "⚠️"
                );
                course.examDate = original.examDate || "";
                renderEditTable();
                return;
            }
        } else {
            course.examDate = value;
        }
    } else {
        course[field] = value;
    }

    // بررسی تداخل با داده‌ی جدید (نه با tempId)
    if (field !== "examDate" && field !== "examTime" && field !== "examYear" && field !== "examMonth" && field !== "examDay" && field !== "examLocation") {
        const conflict = hasConflictForCourseData(course, courseId);
        if (conflict.has) {
            let conflictMsg = conflict.day === "اتاق" ?
                "اتاق انتخاب شده در این روز و ساعت قبلاً رزرو شده است." :
                `استاد در روز ${toPersianDigits(conflict.day)} ساعت ${toPersianDigits(conflict.time)} کلاس دیگری دارد.`;
            await showMessage(
                `🚨 تداخل! ${conflictMsg} تغییر اعمال نشد.`,
                "تداخل زمانی", "error", "⚠️"
            );
            Object.assign(course, original);
        }
    }

    AppState.updateCourse(degree, group, index, course);
    window.safeSchedule(renderViewPanels, 'viewPanels');
    window.safeSchedule(renderEditTable, 'editTable');
}

// ===== به‌روزرسانی تعداد دانشجویان با استفاده از ID =====
async function updateCourseStudentCount(courseId, value) {
    if (await checkTermLock()) return;

    const result = AppState.findCourseById(courseId);
    if (!result) return;
    const { degree, group, index, course } = result;
    course.studentCount = value;
    AppState.updateCourse(degree, group, index, course);
    setTimeout(async () => {
        await refreshClassSelectorsForCourse(courseId);
        renderEditTable();
        renderViewPanels();
    }, 50);
}

// ===== حذف درس با استفاده از ID =====
async function deleteCourseById(courseId) {
    if (await checkTermLock()) return;

    const confirmed = await showConfirm(
        "آیا از حذف این سطر مطمئن هستید؟",
        "تأیید حذف", "warning", "⚠️"
    );
    if (!confirmed) return;

    const result = AppState.findCourseById(courseId);
    if (!result) return;
    const { degree, group, index } = result;

    const key = `${degree}|${group}|${courseId}`;
    if (typeof studentsDatabase !== 'undefined') {
        delete studentsDatabase[key];
    }
    await persistStudentsData();

    AppState.deleteCourse(degree, group, index);
    window.safeSchedule(renderEditTable, 'editTable');
    window.safeSchedule(renderViewPanels, 'viewPanels');
}

// ===== به‌روزرسانی انتخاب‌گرهای کلاس با استفاده از ID =====
async function refreshClassSelectorsForCourse(courseId) {
    const result = AppState.findCourseById(courseId);
    if (!result) return;
    const { degree, group, course } = result;

    let total1 = getTotalStudentCountForCourse(degree, group, courseId, 1, courseId);
    let total2 = getTotalStudentCountForCourse(degree, group, courseId, 2, courseId);
    let studentCount = parseInt(course.studentCount) || 0;
    let effectiveCount1 = total1 > 0 ? total1 : studentCount;
    let effectiveCount2 = total2 > 0 ? total2 : studentCount;

    let class1Select = document.getElementById(`cellClass1_${courseId}`);
    if (class1Select) {
        let oldVal = class1Select.value;
        let html = `<option value="">انتخاب کلاس...</option>`;

        if (effectiveCount1 === 0) {
            AppState.classesDatabase.forEach(r => {
                html += `<option value="${escapeHtml(r.name)}" ${oldVal === r.name ? 'selected' : ''}>${escapeHtml(r.name)} (${toPersianDigits(r.capacity)} ص)</option>`;
            });
        } else {
            let availableRooms1 = AppState.classesDatabase.filter(r => parseInt(r.capacity) >= effectiveCount1);
            availableRooms1.forEach(r => {
                html += `<option value="${escapeHtml(r.name)}" ${oldVal === r.name ? 'selected' : ''}>${escapeHtml(r.name)} (${toPersianDigits(r.capacity)} ص)</option>`;
            });
            if (oldVal && !availableRooms1.some(r => r.name === oldVal)) {
                html += `<option value="${escapeHtml(oldVal)}" selected>${escapeHtml(oldVal)} (⚠️ ظرفیت ناکافی)</option>`;
            }
        }
        class1Select.innerHTML = html;
        class1Select.disabled = studentCount === 0;
    }

    let class2Select = document.getElementById(`cellClass2_${courseId}`);
    if (class2Select) {
        let oldVal = class2Select.value;
        let html = `<option value="">انتخاب کلاس...</option>`;

        if (effectiveCount2 === 0) {
            AppState.classesDatabase.forEach(r => {
                html += `<option value="${escapeHtml(r.name)}" ${oldVal === r.name ? 'selected' : ''}>${escapeHtml(r.name)} (${toPersianDigits(r.capacity)} ص)</option>`;
            });
        } else {
            let availableRooms2 = AppState.classesDatabase.filter(r => parseInt(r.capacity) >= effectiveCount2);
            availableRooms2.forEach(r => {
                html += `<option value="${escapeHtml(r.name)}" ${oldVal === r.name ? 'selected' : ''}>${escapeHtml(r.name)} (${toPersianDigits(r.capacity)} ص)</option>`;
            });
            if (oldVal && !availableRooms2.some(r => r.name === oldVal)) {
                html += `<option value="${escapeHtml(oldVal)}" selected>${escapeHtml(oldVal)} (⚠️ ظرفیت ناکافی)</option>`;
            }
        }
        class2Select.innerHTML = html;
        class2Select.disabled = studentCount === 0;
    }

    let totalHintSpan = document.getElementById(`totalHint_${courseId}`);
    if (totalHintSpan) {
        let totalDisplay = (total1 > 0 ? total1 : total2);
        if (totalDisplay > 0 && totalDisplay !== studentCount) {
            totalHintSpan.textContent = `(مجموع دانشجویان این درس در گرایش‌های مختلف: ${toPersianDigits(totalDisplay)} نفر)`;
            totalHintSpan.style.display = "block";
        } else {
            totalHintSpan.style.display = "none";
        }
    }
}

// ===== رندر چیپ‌های کلاس‌ها =====
function renderClassesChips() {
    const container = Dom.get('classesChipContainer');
    if (!container) return;
    container.innerHTML = "";
    AppState.classesDatabase.sort((a, b) => a.name.localeCompare(b.name, 'fa')).forEach(c => {
        let chip = document.createElement("div");
        chip.className = "group-chip";
        chip.style.cursor = "default";
        chip.innerHTML = `<span>🏛️ کلاس ${escapeHtml(c.name)} (${toPersianDigits(c.capacity)} صندلی)</span><span class="delete-group-icon" style="cursor:pointer;" onclick="deleteClass('${escapeJsString(c.name)}')">&times;</span>`;
        container.appendChild(chip);
    });
    if (AppState.classesDatabase.length === 0) container.innerHTML = "<span class='empty-slot'>هیچ کلاسی تعریف نشده است.</span>";
}

// ===== رندر چیپ‌های آزمایشگاه‌ها (نسخه‌ی ۴.۱.۰) =====
function renderLabsChips() {
    const container = Dom.get('labsChipContainer');
    if (!container) return;
    container.innerHTML = "";
    const sortedLabs = [...AppState.labsDatabase].sort((a, b) => a.localeCompare(b, 'fa'));
    sortedLabs.forEach(lab => {
        let chip = document.createElement("div");
        chip.className = "group-chip";
        chip.style.cursor = "default";
        chip.style.background = "linear-gradient(135deg, #d1fae5, #a7f3d0)";
        chip.style.color = "#065f46";
        chip.innerHTML = `<span>🧪 ${escapeHtml(lab)}</span><span class="delete-group-icon" style="cursor:pointer;" onclick="deleteLab('${escapeJsString(lab)}')">&times;</span>`;
        container.appendChild(chip);
    });
    if (AppState.labsDatabase.length === 0) container.innerHTML = "<span class='empty-slot'>هیچ آزمایشگاهی تعریف نشده است.</span>";
}

// ===== افزودن آزمایشگاه جدید (نسخه‌ی ۴.۱.۰) =====
async function addLab() {
    if (await checkTermLock()) return;

    const input = Dom.get('newLabNameInput');
    if (!input) return;
    const name = input.value.trim();
    if (!name) {
        await showMessage("لطفاً نام آزمایشگاه را وارد کنید.", "خطا", "error", "⚠️");
        return;
    }
    if (AppState.labsDatabase.includes(name)) {
        await showMessage(`آزمایشگاه «${name}» از قبل وجود دارد.`, "خطا", "error", "⚠️");
        return;
    }
    AppState.addLab(name);
    input.value = "";
    renderLabsChips();
    renderEditTable();
    renderViewPanels();
    if (typeof renderLabSchedulePanel === 'function') renderLabSchedulePanel();
}

// ===== حذف آزمایشگاه (نسخه‌ی ۴.۱.۰) =====
async function deleteLab(name) {
    if (await checkTermLock()) return;
    const confirmed = await showConfirm(`آیا از حذف آزمایشگاه «${name}» مطمئن هستید؟`, "تأیید حذف", "warning", "⚠️");
    if (!confirmed) return;
    AppState.deleteLab(name);
    renderLabsChips();
    renderEditTable();
    renderViewPanels();
    if (typeof renderLabSchedulePanel === 'function') renderLabSchedulePanel();
}

// ===== رندر چیپ‌های دانشکده‌های مقصد (نسخه‌ی ۴.۲.۰) =====
function renderServiceFacultiesChips() {
    const container = Dom.get('serviceFacultiesChipContainer');
    if (!container) return;
    container.innerHTML = "";
    const sortedFacs = [...AppState.serviceFacultiesDatabase].sort((a, b) => a.localeCompare(b, 'fa'));
    sortedFacs.forEach(fac => {
        let chip = document.createElement("div");
        chip.className = "group-chip";
        chip.style.cursor = "default";
        chip.style.background = "linear-gradient(135deg, #ede9fe, #ddd6fe)";
        chip.style.color = "#5b21b6";
        chip.innerHTML = `<span>🎓 ${escapeHtml(fac)}</span><span class="delete-group-icon" style="cursor:pointer;" onclick="deleteServiceFaculty('${escapeJsString(fac)}')">&times;</span>`;
        container.appendChild(chip);
    });
    if (AppState.serviceFacultiesDatabase.length === 0) container.innerHTML = "<span class='empty-slot'>هیچ دانشکده‌ی مقصدی تعریف نشده است.</span>";

    // هم‌زمان‌سازی window.serviceFaculties برای استفاده در منوی کشویی درس
    window.serviceFaculties = AppState.serviceFacultiesDatabase;
}

// ===== افزودن دانشکده‌ی مقصد جدید (نسخه‌ی ۴.۲.۰) =====
async function addServiceFaculty() {
    if (await checkTermLock()) return;
    const input = Dom.get('newServiceFacultyInput');
    if (!input) return;
    const name = input.value.trim();
    if (!name) {
        await showMessage("لطفاً نام دانشکده را وارد کنید.", "خطا", "error", "⚠️");
        return;
    }
    if (AppState.serviceFacultiesDatabase.includes(name)) {
        await showMessage(`دانشکده‌ی «${name}» از قبل وجود دارد.`, "خطا", "error", "⚠️");
        return;
    }
    AppState.addServiceFaculty(name);
    input.value = "";
    renderServiceFacultiesChips();
    renderEditTable();
    if (typeof renderServiceSchedulePanel === 'function') renderServiceSchedulePanel();
}

// ===== حذف دانشکده‌ی مقصد (نسخه‌ی ۴.۲.۰) =====
async function deleteServiceFaculty(name) {
    if (await checkTermLock()) return;
    const confirmed = await showConfirm(`آیا از حذف دانشکده‌ی «${name}» مطمئن هستید؟ درس‌های سرویسی این دانشکده دیگر مقصد نخواهند داشت.`, "تأیید حذف", "warning", "⚠️");
    if (!confirmed) return;
    AppState.deleteServiceFaculty(name);
    renderServiceFacultiesChips();
    renderEditTable();
    if (typeof renderServiceSchedulePanel === 'function') renderServiceSchedulePanel();
}

// ===== رندر چیپ‌های دروس سرویسی (نسخه‌ی ۴.۳.۳) =====
function renderServiceCoursesChips() {
    const container = Dom.get('serviceCoursesChipContainer');
    if (!container) return;
    container.innerHTML = "";
    const sortedCourses = [...AppState.serviceCoursesDatabase].sort((a, b) => (a.name || '').localeCompare(b.name || '', 'fa'));
    sortedCourses.forEach(c => {
        let chip = document.createElement("div");
        chip.className = "group-chip";
        chip.style.cursor = "default";
        chip.style.background = "linear-gradient(135deg, #f3e8ff, #e9d5ff)";
        chip.style.color = "#6b21a8";
        const unitDisplay = c.defaultUnitCount ? ` — ${toPersianDigits(c.defaultUnitCount)} واحد` : '';
        chip.innerHTML = `<span>📘 ${escapeHtml(c.name)}${escapeHtml(unitDisplay)}</span><span class="delete-group-icon" style="cursor:pointer;" onclick="deleteServiceCourse('${escapeJsString(c.id)}')">&times;</span>`;
        container.appendChild(chip);
    });
    if (AppState.serviceCoursesDatabase.length === 0) container.innerHTML = "<span class='empty-slot'>هیچ درس سرویسی تعریف نشده است.</span>";
}

// ===== افزودن درس سرویسی جدید (نسخه‌ی ۴.۳.۳) =====
async function addServiceCourseBtnClick() {
    if (await checkTermLock()) return;
    const nameInput = Dom.get('newServiceCourseNameInput');
    const unitInput = Dom.get('newServiceCourseUnitInput');
    if (!nameInput) return;
    const name = nameInput.value.trim();
    if (!name) {
        await showMessage("لطفاً نام درس سرویسی را وارد کنید.", "خطا", "error", "⚠️");
        return;
    }
    if (AppState.serviceCoursesDatabase.some(c => c.name === name)) {
        await showMessage(`درس سرویسی «${name}» از قبل وجود دارد.`, "خطا", "error", "⚠️");
        return;
    }
    const unitCount = unitInput ? unitInput.value.trim() : '';
    AppState.addServiceCourse({ name, defaultUnitCount: unitCount || '3' });
    nameInput.value = '';
    if (unitInput) unitInput.value = '';
    renderServiceCoursesChips();
    if (typeof renderServiceSchedulePanel === 'function') renderServiceSchedulePanel();
}

// ===== حذف درس سرویسی (نسخه‌ی ۴.۳.۳) =====
async function deleteServiceCourse(id) {
    if (await checkTermLock()) return;
    const course = AppState.serviceCoursesDatabase.find(c => c.id === id);
    if (!course) return;
    const confirmed = await showConfirm(`آیا از حذف درس سرویسی «${course.name}» مطمئن هستید؟ درس‌های از پیش برنامه‌ریزی‌شده با این نام دست‌نخورده باقی می‌مانند.`, "تأیید حذف", "warning", "⚠️");
    if (!confirmed) return;
    AppState.deleteServiceCourse(id);
    renderServiceCoursesChips();
    if (typeof renderServiceSchedulePanel === 'function') renderServiceSchedulePanel();
}

// ===== رندر چیپ‌های گروه‌های مقصد (نسخه‌ی ۴.۳.۵ + ۴.۳.۶) =====
function renderTargetGroupsChips() {
    const container = Dom.get('targetGroupsChipContainer');
    if (!container) return;
    container.innerHTML = "";

    // به‌روزرسانی منوی کشویی دانشکده‌ها
    const facultySelect = Dom.get('newTargetGroupFacultySelect');
    if (facultySelect) {
        const faculties = AppState.serviceFacultiesDatabase || [];
        facultySelect.innerHTML = `<option value="">انتخاب دانشکده...</option>` +
            faculties.map(f => `<option value="${escapeHtml(f)}">${escapeHtml(f)}</option>`).join('');
    }

    const groups = AppState.targetGroupsDatabase || [];
    // گروه‌بندی بر اساس دانشکده برای نمایش بهتر
    const sortedGroups = [...groups].sort((a, b) => {
        const fa = a.faculty || '—';
        const fb = b.faculty || '—';
        if (fa !== fb) return fa.localeCompare(fb, 'fa');
        return (a.name || '').localeCompare(b.name || '', 'fa');
    });

    sortedGroups.forEach(g => {
        // پشتیبانی از فرمت قدیمی (رشته) و فرمت جدید (شیء)
        const groupName = (typeof g === 'string') ? g : (g.name || '');
        const faculty = (typeof g === 'string') ? '' : (g.faculty || '');
        const id = (typeof g === 'string') ? g : (g.id || g.name);

        let chip = document.createElement("div");
        chip.className = "group-chip";
        chip.style.cursor = "default";
        chip.style.background = "linear-gradient(135deg, #fce7f3, #fbcfe8)";
        chip.style.color = "#9d174d";
        const facultyLabel = faculty ? ` <span style="opacity:0.7; font-size:0.75em;">(${escapeHtml(faculty)})</span>` : '';
        chip.innerHTML = `<span>👥 ${escapeHtml(groupName)}${facultyLabel}</span><span class="delete-group-icon" style="cursor:pointer;" onclick="deleteTargetGroup('${escapeJsString(id)}')">&times;</span>`;
        container.appendChild(chip);
    });

    if (groups.length === 0) container.innerHTML = "<span class='empty-slot'>هیچ گروه مقصدی تعریف نشده است.</span>";
}

// ===== افزودن گروه مقصد جدید (نسخه‌ی ۴.۳.۵ + ۴.۳.۶) =====
async function addTargetGroupBtnClick() {
    if (await checkTermLock()) return;
    const input = Dom.get('newTargetGroupInput');
    const facultySelect = Dom.get('newTargetGroupFacultySelect');
    if (!input) return;
    const name = input.value.trim();
    const faculty = facultySelect ? facultySelect.value.trim() : '';

    if (!name) {
        await showMessage("لطفاً نام گروه مقصد را وارد کنید.", "خطا", "error", "⚠️");
        return;
    }
    if (!faculty) {
        await showMessage("لطفاً ابتدا دانشکده‌ی مقصد را انتخاب کنید.", "خطا", "error", "⚠️");
        return;
    }
    if (AppState.targetGroupsDatabase.some(g => g.name === name && g.faculty === faculty)) {
        await showMessage(`گروه مقصد «${name}» برای دانشکده‌ی «${faculty}» از قبل وجود دارد.`, "خطا", "error", "⚠️");
        return;
    }
    AppState.addTargetGroup({ name, faculty });
    input.value = "";
    renderTargetGroupsChips();
}

// ===== حذف گروه مقصد (نسخه‌ی ۴.۳.۵ + ۴.۳.۶) =====
async function deleteTargetGroup(id) {
    if (await checkTermLock()) return;
    const group = AppState.targetGroupsDatabase.find(g => (g.id || g.name) === id);
    const groupName = group ? (group.name || id) : id;
    const faculty = group ? (group.faculty || '') : '';
    const label = faculty ? `«${groupName}» (دانشکده‌ی ${faculty})` : `«${groupName}»`;
    const confirmed = await showConfirm(`آیا از حذف گروه مقصد ${label} مطمئن هستید؟`, "تأیید حذف", "warning", "⚠️");
    if (!confirmed) return;
    AppState.deleteTargetGroup(id);
    renderTargetGroupsChips();
}

// ===== رندر چیپ‌های گروه‌ها =====
function renderGroupsChips() {
    const container = Dom.get('groupsChipContainer');
    if (!container) return;
    container.innerHTML = "";
    const degree = AppState.currentDegree;
    const list = Object.keys(AppState.scheduleData[degree] || {});
    list.forEach(g => {
        let chip = document.createElement("div");
        chip.className = "group-chip" + (g === AppState.currentGroup ? " active-group" : "");
        chip.innerHTML = `<span>${escapeHtml(g)}</span><span class="delete-group-icon" onclick="deleteGroup(event, '${escapeJsString(g)}')">&times;</span>`;
        chip.onclick = () => {
            AppState.setCurrentGroup(g);
            renderGroupsChips();
            renderEditTable();
        };
        container.appendChild(chip);
    });
    if (list.length === 0) container.innerHTML = "<span class='empty-slot'>هیچ گروه درسیی در این مقطع تعریف نشده است.</span>";
}

// ===== رندر چیپ‌های استادان =====
function renderProfsChips() {
    const container = Dom.get('profsChipContainer');
    if (!container) return;
    container.innerHTML = "";
    const sortedProfs = [...AppState.profsDatabase].sort((a, b) => a.localeCompare(b, 'fa'));
    sortedProfs.forEach(p => {
        let chip = document.createElement("div");
        chip.className = "group-chip";
        chip.style.cursor = "default";
        const email = AppState.getProfEmail ? AppState.getProfEmail(p) : '';
        const emailDisplay = email ? ` <span style="opacity:0.6; font-size:0.75em; direction:ltr;">(${escapeHtml(email)})</span>` : '';
        chip.innerHTML = `<span>👤 ${escapeHtml(p)}${emailDisplay}</span><span class="delete-group-icon" style="cursor:pointer;" onclick="deleteProf('${escapeJsString(p)}')">&times;</span>`;
        container.appendChild(chip);
    });
    if (AppState.profsDatabase.length === 0) container.innerHTML = "<span class='empty-slot'>هیچ استادی تعریف نشده است.</span>";
}

// ===== توابع حذف کلاس، گروه، استاد =====
async function deleteClass(name) {
    if (await checkTermLock()) return;
    const confirmed = await showConfirm(`آیا از حذف کلاس «${name}» مطمئن هستید؟`, "تأیید حذف", "warning", "⚠️");
    if (!confirmed) return;
    AppState.deleteClass(name);
    renderClassesChips();
    renderEditTable();
    renderViewPanels();
}

async function deleteGroup(e, gName) {
    e.stopPropagation();
    if (await checkTermLock()) return;
    const confirmed = await showConfirm(`آیا از حذف گروه درسی «${gName}» و تمامی درس‌های آن مطمئن هستید؟`, "تأیید حذف", "warning", "⚠️");
    if (!confirmed) return;
    const degree = AppState.currentDegree;
    const scheduleData = AppState.scheduleData;
    delete scheduleData[degree][gName];
    AppState.setScheduleData(scheduleData);
    if (AppState.currentGroup === gName) {
        const groups = Object.keys(scheduleData[degree] || {});
        AppState.setCurrentGroup(groups[0] || "");
    }
    await persistAllData();
    renderGroupsChips();
    syncEditGroupSelectOptions();
    renderEditTable();
    renderViewPanels();
}

async function deleteProf(name) {
    if (await checkTermLock()) return;
    const confirmed = await showConfirm(`آیا از حذف استاد «${name}» مطمئن هستید؟`, "تأیید حذف", "warning", "⚠️");
    if (!confirmed) return;
    AppState.deleteProf(name);
    renderProfsChips();
    syncViewSelectOptions();
    renderEditTable();
    renderViewPanels();
}

// ===== همگام‌سازی انتخاب‌گر گروه در ویرایش =====
function syncEditGroupSelectOptions() {
    const select = Dom.get('editGroupSelect');
    if (!select) return;
    select.innerHTML = "";
    const degree = AppState.currentDegreeForEdit;
    const list = Object.keys(AppState.scheduleData[degree] || {});
    list.forEach(g => {
        select.innerHTML += `<option value="${escapeHtml(g)}">${escapeHtml(g)}</option>`;
    });
    if (AppState.currentGroupForEdit && list.includes(AppState.currentGroupForEdit)) {
        select.value = AppState.currentGroupForEdit;
    } else if (list.length > 0) {
        AppState.setCurrentGroupForEdit(list[0]);
        select.value = list[0];
    } else {
        AppState.setCurrentGroupForEdit("");
    }
}

// ===== رندر پنل ویرایش =====
function renderEditPanel() {
    window.safeSchedule(renderClassesChips, 'classesChips');
    window.safeSchedule(renderLabsChips, 'labsChips');
    window.safeSchedule(renderServiceFacultiesChips, 'serviceFacultiesChips');
    window.safeSchedule(renderServiceCoursesChips, 'serviceCoursesChips');
    window.safeSchedule(renderTargetGroupsChips, 'targetGroupsChips');
    window.safeSchedule(renderGroupsChips, 'groupsChips');
    window.safeSchedule(syncEditGroupSelectOptions, 'syncEditGroup');
    window.safeSchedule(renderProfsChips, 'profsChips');
    window.safeSchedule(renderEditTable, 'editTable');
}

// ===== گوش دادن به رویدادها =====
if (typeof EventBusInstance !== 'undefined') {
    EventBusInstance.on('course:added', () => {
        window.safeSchedule(renderEditTable, 'editTable');
        window.safeSchedule(renderViewPanels, 'viewPanels');
    });
    EventBusInstance.on('course:updated', () => {
        window.safeSchedule(renderEditTable, 'editTable');
        window.safeSchedule(renderViewPanels, 'viewPanels');
    });
    EventBusInstance.on('course:deleted', () => {
        window.safeSchedule(renderEditTable, 'editTable');
        window.safeSchedule(renderViewPanels, 'viewPanels');
    });
    EventBusInstance.on('class:added', () => {
        window.safeSchedule(renderClassesChips, 'classesChips');
        window.safeSchedule(renderEditTable, 'editTable');
    });
    EventBusInstance.on('class:deleted', () => {
        window.safeSchedule(renderClassesChips, 'classesChips');
        window.safeSchedule(renderEditTable, 'editTable');
    });
    EventBusInstance.on('prof:added', () => {
        window.safeSchedule(renderProfsChips, 'profsChips');
        window.safeSchedule(renderEditTable, 'editTable');
    });
    EventBusInstance.on('prof:deleted', () => {
        window.safeSchedule(renderProfsChips, 'profsChips');
        window.safeSchedule(renderEditTable, 'editTable');
    });

    // ===== رویدادهای آزمایشگاه (نسخه‌ی ۴.۱.۰) =====
    EventBusInstance.on('lab:added', () => {
        window.safeSchedule(renderLabsChips, 'labsChips');
        window.safeSchedule(renderEditTable, 'editTable');
        if (typeof renderLabSchedulePanel === 'function') {
            window.safeSchedule(renderLabSchedulePanel, 'labSchedulePanel');
        }
    });
    EventBusInstance.on('lab:deleted', () => {
        window.safeSchedule(renderLabsChips, 'labsChips');
        window.safeSchedule(renderEditTable, 'editTable');
        if (typeof renderLabSchedulePanel === 'function') {
            window.safeSchedule(renderLabSchedulePanel, 'labSchedulePanel');
        }
    });

    // ===== رویدادهای دانشکده‌ی سرویسی (نسخه‌ی ۴.۲.۰) =====
    EventBusInstance.on('serviceFaculty:added', () => {
        window.safeSchedule(renderServiceFacultiesChips, 'serviceFacultiesChips');
        window.safeSchedule(renderEditTable, 'editTable');
        if (typeof renderServiceSchedulePanel === 'function') {
            window.safeSchedule(renderServiceSchedulePanel, 'serviceSchedulePanel');
        }
    });
    EventBusInstance.on('serviceFaculty:deleted', () => {
        window.safeSchedule(renderServiceFacultiesChips, 'serviceFacultiesChips');
        window.safeSchedule(renderEditTable, 'editTable');
        if (typeof renderServiceSchedulePanel === 'function') {
            window.safeSchedule(renderServiceSchedulePanel, 'serviceSchedulePanel');
        }
    });

    // ===== رویدادهای دروس سرویسی (نسخه‌ی ۴.۳.۳) =====
    EventBusInstance.on('serviceCourse:added', () => {
        window.safeSchedule(renderServiceCoursesChips, 'serviceCoursesChips');
        if (typeof renderServiceSchedulePanel === 'function') {
            window.safeSchedule(renderServiceSchedulePanel, 'serviceSchedulePanel');
        }
    });
    EventBusInstance.on('serviceCourse:deleted', () => {
        window.safeSchedule(renderServiceCoursesChips, 'serviceCoursesChips');
        if (typeof renderServiceSchedulePanel === 'function') {
            window.safeSchedule(renderServiceSchedulePanel, 'serviceSchedulePanel');
        }
    });
}

// ============================================================
// صادرات به window
// ============================================================

if (typeof window !== 'undefined') {
    window.renderEditTable = renderEditTable;
    window.renderClassesChips = renderClassesChips;
    window.renderLabsChips = renderLabsChips;
    window.renderServiceFacultiesChips = renderServiceFacultiesChips;
    window.renderGroupsChips = renderGroupsChips;
    window.renderProfsChips = renderProfsChips;
    window.syncEditGroupSelectOptions = syncEditGroupSelectOptions;
    window.renderEditPanel = renderEditPanel;
    window.updateCourseFieldById = updateCourseFieldById;
    window.updateCourseStudentCount = updateCourseStudentCount;
    window.deleteCourseById = deleteCourseById;
    window.deleteClass = deleteClass;
    window.deleteGroup = deleteGroup;
    window.deleteProf = deleteProf;
    window.addLab = addLab;
    window.deleteLab = deleteLab;
    window.addServiceFaculty = addServiceFaculty;
    window.deleteServiceFaculty = deleteServiceFaculty;
    window.addServiceCourseBtnClick = addServiceCourseBtnClick;
    window.deleteServiceCourse = deleteServiceCourse;
    window.renderServiceCoursesChips = renderServiceCoursesChips;
    window.renderTargetGroupsChips = renderTargetGroupsChips;
    window.addTargetGroupBtnClick = addTargetGroupBtnClick;
    window.deleteTargetGroup = deleteTargetGroup;
    window.refreshClassSelectorsForCourse = refreshClassSelectorsForCourse;
    window.getTotalStudentCountForCourse = getTotalStudentCountForCourse;
    window.hasConflictForCourse = hasConflictForCourse;
    window.hasConflictForCourseData = hasConflictForCourseData;
    window.hasRoomConflictForCourseData = hasRoomConflictForCourseData;
    window.isProfConflictExcludingCurrent = isProfConflictExcludingCurrent;
    window.checkTermLock = checkTermLock;
    window.generateUnitOptions = generateUnitOptions;
    window.generateStudentCountOptions = generateStudentCountOptions;
    window.updateCourseField = updateCourseFieldById;
    window.deleteCourseRow = deleteCourseById;
}
