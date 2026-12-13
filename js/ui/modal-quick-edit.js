// ============================================================
// UI - مودال ویرایش سریع (نسخه ۴.۴.۰ - رفع باگ تداخل + پاک‌سازی)
// ============================================================
// تغییرات نسبت به نسخه‌ی قبل:
//   • رفع باگ تداخل: از hasConflictForCourseData(courseObj, courseObj.id) استفاده
//     می‌شود (به‌جای hasConflictForCourse(tempId, tempId) که هیچ‌وقت تداخل تشخیص نمی‌داد).
//   • حذف تابع تکراری checkTermLock (در edit.js تعریف شده).
//   • حذف DOMContentLoaded handler (همه bind‌ها در main.js انجام می‌شوند).
//   • حذف console.log دیباگی.
//   • حذف window.qmUpdateRoomOptions1/2 (توابع داخلی هستند، نیازی به export ندارند).
//   • ادغام qmUpdateRoomOptions1 و qmUpdateRoomOptions2 به یک تابع _qmUpdateRoomOptions(sessionNum, ...).

// ===== توابع کمکی برای دسترسی به المان‌ها =====
function _getEl(id) {
    return document.getElementById(id);
}

// ===== تابع اصلی باز کردن مودال از برنامه دانشجو =====
function openQuickEditModal(day, time, courseId, degreeParam, groupParam) {
    const isProfSource = _getEl('qmSourceTable')?.value === "prof";

    _setupStudentGroup(degreeParam, groupParam, isProfSource);
    _setupHiddenFields(day, time, courseId);
    _setupProfSelect(isProfSource, courseId);
    _setupDayTimeSelects();
    _setupExamSelects(day, time);
    _setupTargetGroupSelect();
    _setupCourseNameDatalist();  // نسخه‌ی ۴.۳.۲ — پر کردن لیست دروس از دیتابیس
    _loadCourseData(courseId);
    _setupStudentCountHandler(courseId);
    _setupRoomOptionsDelayed(courseId);

    const quickModal = document.getElementById('quickEditModal');
    if (quickModal) quickModal.style.display = "flex";
}

// ===== تابع باز کردن مودال از برنامه استاد =====
function openQuickEditModalFromProf(day, time, profName, deg, grp, courseId) {
    if (_getEl('qmSourceTable')) _getEl('qmSourceTable').value = "prof";
    if (_getEl('qmSelectedProfName')) _getEl('qmSelectedProfName').value = profName || "";
    if (_getEl('qmOriginalDegree')) _getEl('qmOriginalDegree').value = deg || "";
    if (_getEl('qmOriginalGroup')) _getEl('qmOriginalGroup').value = grp || "";
    if (_getEl('qmOriginalCourseIndex')) _getEl('qmOriginalCourseIndex').value = courseId || "";

    const wrapper = _getEl('qmTargetGroupWrapper');
    if (wrapper) wrapper.style.display = "block";

    _populateTargetGroupSelect(deg, grp);

    if (deg && grp) {
        AppState.setCurrentStudentDegree(deg);
        AppState.setCurrentStudentGroup(grp);
        populateQuickEditDateSelects();
    }

    openQuickEditModal(day, time, courseId, AppState.currentStudentDegree, AppState.currentStudentGroup);
}

// ===== بستن مودال =====
function closeQuickEditModal() {
    const quickModal = document.getElementById('quickEditModal');
    if (quickModal) quickModal.style.display = "none";
    if (_getEl('qmSourceTable')) _getEl('qmSourceTable').value = "";
}

// ============================================================
// توابع داخلی (private)
// ============================================================

function _setupStudentGroup(degreeParam, groupParam, isProfSource) {
    if (degreeParam && groupParam) {
        AppState.setCurrentStudentDegree(degreeParam);
        AppState.setCurrentStudentGroup(groupParam);
        populateQuickEditDateSelects();
        return;
    }

    if (!isProfSource) {
        const selectEl = _getEl('studentGroupSelect');
        if (selectEl?.value) {
            const parts = selectEl.value.split("|");
            if (parts.length === 2) {
                AppState.setCurrentStudentDegree(parts[0]);
                AppState.setCurrentStudentGroup(parts[1]);
            }
        }
    }

    if (!AppState.currentStudentGroup || !AppState.currentStudentDegree) {
        AppState.setCurrentStudentDegree("");
        AppState.setCurrentStudentGroup("");
    }
}

function _setupHiddenFields(day, time, courseId) {
    if (_getEl('qmDay')) _getEl('qmDay').value = day || '';
    if (_getEl('qmTime')) _getEl('qmTime').value = time || '';
    if (_getEl('qmCourseIndex')) _getEl('qmCourseIndex').value = courseId || '';
}

// ===== پر کردن لیست دروس از دیتابیس دروس‌ها (نسخه‌ی ۴.۳.۲) =====
// از HTML <datalist> استفاده می‌شود تا کاربر هم بتواند از لیست انتخاب کند و هم تایپ دستی.
function _setupCourseNameDatalist() {
    const datalist = _getEl('qmCourseNameList');
    if (!datalist) return;

    const coursesDb = (AppState.coursesDatabase || []).slice();
    if (coursesDb.length === 0) {
        datalist.innerHTML = '';
        return;
    }

    // مرتب‌سازی بر اساس نام درس
    coursesDb.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'fa'));

    // ساخت optionها — value نام درس، label اضافی شامل نوع و واحد
    let opts = '';
    coursesDb.forEach(c => {
        if (!c.name) return;
        const labelParts = [];
        if (c.courseType) labelParts.push(c.courseType);
        if (c.unitCount) labelParts.push(toPersianDigits(c.unitCount) + ' واحد');
        const label = labelParts.join(' — ');
        opts += `<option value="${escapeHtml(c.name)}"${label ? ' label="' + escapeHtml(label) + '"' : ''}></option>`;
    });
    datalist.innerHTML = opts;
}

function _setupProfSelect(isProfSource, courseId) {
    const pSelect = _getEl('qmProfSelect');
    if (!pSelect) return;

    const currentValue = pSelect.value;

    const sortedProfs = [...AppState.profsDatabase].sort((a, b) => a.localeCompare(b, 'fa'));
    pSelect.innerHTML = `<option value="">انتخاب استاد</option>` +
        sortedProfs.map(p => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join('');

    if (isProfSource) {
        const profName = _getEl('qmSelectedProfName')?.value;
        if (profName && AppState.profsDatabase.includes(profName)) {
            pSelect.value = profName;
            return;
        }
    }

    if (courseId && courseId !== '' && courseId !== 'undefined' && courseId !== 'null') {
        const result = AppState.findCourseById(courseId);
        if (result && result.course && result.course.prof) {
            pSelect.value = result.course.prof;
            return;
        }
    }

    if (currentValue && AppState.profsDatabase.includes(currentValue)) {
        pSelect.value = currentValue;
    } else {
        pSelect.value = "";
    }
}

function _setupDayTimeSelects() {
    const dayOptions = `<option value="">انتخاب روز...</option>` +
        window.daysList.map(d => `<option value="${d}">${d}</option>`).join('');
    const timeOptions = `<option value="">انتخاب ساعت...</option>` +
        window.timesList.map(t => `<option value="${t}">${t}</option>`).join('');

    if (_getEl('qmDay1')) _getEl('qmDay1').innerHTML = dayOptions;
    if (_getEl('qmTime1')) _getEl('qmTime1').innerHTML = timeOptions;
    if (_getEl('qmDay2')) _getEl('qmDay2').innerHTML = dayOptions;
    if (_getEl('qmTime2')) _getEl('qmTime2').innerHTML = timeOptions;
}

function _setupExamSelects(day, time) {
    const examTimeSelect = _getEl('qmExamTime');
    if (examTimeSelect) {
        examTimeSelect.innerHTML = `<option value="">انتخاب ساعت</option>`;
        const startTimes = ["۷:۳۰", "۹:۰۰", "۱۰:۳۰", "۱۳:۰۰", "۱۴:۳۰", "۱۶:۰۰"];
        const endTimes = ["۸:۴۵", "۱۰:۱۵", "۱۱:۴۵", "۱۴:۱۵", "۱۵:۴۵", "۱۷:۱۵"];
        startTimes.forEach((t, i) => {
            const fullTime = t + " تا " + endTimes[i];
            examTimeSelect.innerHTML += `<option value="${fullTime}">${t}</option>`;
        });
    }

    _populateExamLocationSelect();
    _populateTargetGroupSelect();

    const qmDay1 = _getEl('qmDay1');
    const qmTime1 = _getEl('qmTime1');
    if (qmDay1 && !qmDay1.value) qmDay1.value = day || '';
    if (qmTime1 && !qmTime1.value) qmTime1.value = time || '';
}

function _populateExamLocationSelect() {
    const locationSelect = _getEl('qmExamLocation');
    if (!locationSelect) return;

    locationSelect.innerHTML = `<option value="">انتخاب کلاس...</option>`;
    AppState.classesDatabase.forEach(cls => {
        locationSelect.innerHTML +=
            `<option value="${escapeHtml(cls.name)}">${escapeHtml(cls.name)} (${toPersianDigits(cls.capacity)} ص)</option>`;
    });
}

function _populateTargetGroupSelect(deg, grp) {
    const groupSelect = _getEl('qmTargetGroupSelect');
    if (!groupSelect) return;

    let optionsHtml = `<option value="">-- انتخاب مقطع و گروه --</option>`;
    const scheduleData = AppState.scheduleData;
    Object.keys(scheduleData).forEach(d => {
        Object.keys(scheduleData[d]).forEach(g => {
            optionsHtml += `<option value="${escapeHtml(d)}|${escapeHtml(g)}">${escapeHtml(d)} - ${escapeHtml(g)}</option>`;
        });
    });
    groupSelect.innerHTML = optionsHtml;

    if (deg && grp) {
        groupSelect.value = `${deg}|${grp}`;
    } else if (AppState.currentStudentDegree && AppState.currentStudentGroup) {
        groupSelect.value = `${AppState.currentStudentDegree}|${AppState.currentStudentGroup}`;
    }
}

function _setupTargetGroupSelect() {
    const groupSelect = _getEl('qmTargetGroupSelect');
    if (!groupSelect) return;

    groupSelect.onchange = (e) => {
        if (e.target.value) {
            const parts = e.target.value.split("|");
            AppState.setCurrentStudentDegree(parts[0]);
            AppState.setCurrentStudentGroup(parts[1]);
        }
    };
}

// ============================================================
// تابع کمکی برای تولید گزینه‌های تعداد دانشجو (Fallback)
// ============================================================
function _generateStudentCountOptions(currentVal) {
    let h = `<option value="">انتخاب...</option>`;
    for (let i = 1; i <= 100; i++) {
        h += `<option value="${i}" ${String(currentVal) === String(i) ? 'selected' : ''}>${toPersianDigits(i)}</option>`;
    }
    return h;
}

// ============================================================
// تابع loadCourseData با تنظیم صحیح استاد و تعداد دانشجو
// ============================================================
function _loadCourseData(courseId) {
    const quickModalTitle = _getEl('quickModalTitle');
    const qmCourseName = _getEl('qmCourseName');
    const pSelect = _getEl('qmProfSelect');
    const qmUnitSelect = _getEl('qmUnitSelect');
    const qmStudentCountSelect = _getEl('qmStudentCountSelect');
    const qmDay1 = _getEl('qmDay1');
    const qmTime1 = _getEl('qmTime1');
    const qmDay2 = _getEl('qmDay2');
    const qmTime2 = _getEl('qmTime2');
    const qmHasExercise = _getEl('qmHasExercise');
    const qmIsLab = _getEl('qmIsLab');
    const qmIsFirstTime = _getEl('qmIsFirstTime');
    const locationSelect = _getEl('qmExamLocation');

    const generateUnitOptions = window.generateUnitOptions || function(currentVal) {
        const unitOptions = window.unitOptions || [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7, 8, 9, 10];
        let h = "";
        unitOptions.forEach(opt => {
            const selected = String(currentVal) === String(opt) ? 'selected' : '';
            const displayVal = String(opt).includes('.') ?
                toPersianDigits(opt.toString().split('.')[0]) + '.' + toPersianDigits(opt.toString().split('.')[1]) :
                toPersianDigits(opt);
            h += `<option value="${opt}" ${selected}>${displayVal} واحد</option>`;
        });
        return h;
    };

    const generateStudentCountOptions = window.generateStudentCountOptions || _generateStudentCountOptions;

    if (courseId && courseId !== '' && courseId !== 'undefined' && courseId !== 'null' && courseId !== 'no-id') {
        const result = AppState.findCourseById(courseId);
        if (result) {
            const c = result.course;

            if (qmCourseName) qmCourseName.value = c.name || "";
            if (pSelect) pSelect.value = c.prof || "";

            if (qmUnitSelect) qmUnitSelect.innerHTML = generateUnitOptions(c.unitCount || "3");

            if (qmStudentCountSelect) {
                const studentCount = c.studentCount || "";
                qmStudentCountSelect.innerHTML = generateStudentCountOptions(studentCount);
                qmStudentCountSelect.value = studentCount;
            }

            if (qmDay1) qmDay1.value = c.day1 || "";
            if (qmTime1) qmTime1.value = c.time1 || "";
            if (qmDay2) qmDay2.value = c.day2 || "";
            if (qmTime2) qmTime2.value = c.time2 || "";
            if (qmHasExercise) qmHasExercise.checked = c.hasExercise || false;
            if (qmIsLab) qmIsLab.checked = c.isLab || false;
            if (qmIsFirstTime) qmIsFirstTime.checked = c.isFirstTime || false;

            _loadExamDate(c.examDate);
            if (c.examTime) {
                const examTimeSelect = _getEl('qmExamTime');
                if (examTimeSelect) examTimeSelect.value = c.examTime;
            }
            if (locationSelect) locationSelect.value = c.examLocation || "";

            if (quickModalTitle) quickModalTitle.textContent = `📝 ویرایش درس: ${c.name}`;
            _setupRoomOptions(c, courseId);
            _updateTotalStudentHint(c, courseId);
            return;
        }
    }

    // حالت افزودن درس جدید
    if (qmCourseName) qmCourseName.value = "";
    if (pSelect) pSelect.value = _getEl('qmSelectedProfName')?.value || "";

    if (qmUnitSelect) qmUnitSelect.innerHTML = generateUnitOptions("3");

    if (qmStudentCountSelect) {
        qmStudentCountSelect.innerHTML = generateStudentCountOptions("");
        qmStudentCountSelect.value = "";
    }

    if (qmHasExercise) qmHasExercise.checked = false;
    if (qmIsLab) qmIsLab.checked = false;
    if (qmIsFirstTime) qmIsFirstTime.checked = false;
    if (locationSelect) locationSelect.value = "";

    _clearRoomOptions();
    if (quickModalTitle) quickModalTitle.textContent = `➕ افزودن درس جدید برای زنگ مشخص`;
    const hintSpan = _getEl('qmTotalStudentHint');
    if (hintSpan) hintSpan.textContent = "";
}

function _loadExamDate(examDate) {
    const qmExamYear = document.getElementById('qmExamYear');
    const qmExamMonth = document.getElementById('qmExamMonth');
    const qmExamDay = document.getElementById('qmExamDay');

    if (!qmExamYear || !qmExamMonth || !qmExamDay) return;

    if (!AppState.examStartDate || !AppState.examEndDate) {
        qmExamYear.value = "";
        qmExamMonth.value = "";
        qmExamDay.value = "";
        return;
    }

    if (examDate) {
        const parts = examDate.split('/');
        if (parts.length === 3 && parts[0] && parts[1] && parts[2]) {
            const yearOptions = qmExamYear.options;
            for (let i = 0; i < yearOptions.length; i++) {
                if (yearOptions[i].value === parts[0]) {
                    qmExamYear.value = parts[0];
                    break;
                }
            }
            const monthOptions = qmExamMonth.options;
            for (let i = 0; i < monthOptions.length; i++) {
                if (monthOptions[i].value === parts[1]) {
                    qmExamMonth.value = parts[1];
                    break;
                }
            }
            updateQuickEditDays();

            const dayValue = parseInt(parts[2], 10);
            const dayOptions = qmExamDay.options;
            for (let i = 0; i < dayOptions.length; i++) {
                if (parseInt(dayOptions[i].value, 10) === dayValue) {
                    qmExamDay.value = dayOptions[i].value;
                    break;
                }
            }
            return;
        }
    }

    qmExamDay.value = "";
}

function _setupRoomOptions(c, courseId) {
    const class1Sel = _getEl('qmClass1');
    const class2Sel = _getEl('qmClass2');
    if (class1Sel) class1Sel.disabled = true;
    if (class2Sel) class2Sel.disabled = true;

    if (c.studentCount && parseInt(c.studentCount) > 0) {
        let total1 = getTotalStudentCountForCourse(
            AppState.currentStudentDegree, AppState.currentStudentGroup,
            courseId, 1, courseId
        );
        let total2 = getTotalStudentCountForCourse(
            AppState.currentStudentDegree, AppState.currentStudentGroup,
            courseId, 2, courseId
        );
        _qmUpdateRoomOptions(1, total1 > 0 ? total1 : (c.studentCount || ""), c.class1 || "");
        _qmUpdateRoomOptions(2, total2 > 0 ? total2 : (c.studentCount || ""), c.class2 || "");
        if (class1Sel) class1Sel.disabled = false;
        if (class2Sel) class2Sel.disabled = false;
    } else {
        _qmUpdateRoomOptions(1, "", "");
        _qmUpdateRoomOptions(2, "", "");
    }
}

function _clearRoomOptions() {
    const class1Sel = _getEl('qmClass1');
    const class2Sel = _getEl('qmClass2');
    if (class1Sel) class1Sel.disabled = true;
    if (class2Sel) class2Sel.disabled = true;
    _qmUpdateRoomOptions(1, "", "");
    _qmUpdateRoomOptions(2, "", "");
}

function _updateTotalStudentHint(c, courseId) {
    let total1 = getTotalStudentCountForCourse(
        AppState.currentStudentDegree, AppState.currentStudentGroup,
        courseId, 1, courseId
    );
    let total2 = getTotalStudentCountForCourse(
        AppState.currentStudentDegree, AppState.currentStudentGroup,
        courseId, 2, courseId
    );

    let hintSpan = _getEl('qmTotalStudentHint');
    if (!hintSpan) return;

    if (total1 > 0 && total1 != (parseInt(c.studentCount) || 0)) {
        hintSpan.textContent = `(مجموع دانشجویان این درس در گرایش‌های مختلف برای جلسه اول: ${toPersianDigits(total1)} نفر)`;
    } else if (total2 > 0 && total2 != (parseInt(c.studentCount) || 0)) {
        hintSpan.textContent = `(مجموع دانشجویان این درس در گرایش‌های مختلف برای جلسه دوم: ${toPersianDigits(total2)} نفر)`;
    } else {
        hintSpan.textContent = "";
    }
}

function _setupStudentCountHandler(courseId) {
    const studentCountSelect = _getEl('qmStudentCountSelect');
    if (!studentCountSelect) return;

    studentCountSelect.onchange = null;
    studentCountSelect.onchange = (e) => {
        const newVal = e.target.value;
        const class1Sel = _getEl('qmClass1');
        const class2Sel = _getEl('qmClass2');

        if (newVal && parseInt(newVal) > 0) {
            if (class1Sel) class1Sel.disabled = false;
            if (class2Sel) class2Sel.disabled = false;

            // به‌روزرسانی row فعلی
            if (courseId && courseId !== '' && courseId !== 'undefined' && courseId !== 'null') {
                const result = AppState.findCourseById(courseId);
                if (result) {
                    result.course.studentCount = newVal;
                    AppState.updateCourse(result.degree, result.group, result.index, result.course);
                }
            }

            let total1 = getTotalStudentCountForCourse(
                AppState.currentStudentDegree, AppState.currentStudentGroup,
                courseId || 'temp', 1, courseId || null
            );
            let total2 = getTotalStudentCountForCourse(
                AppState.currentStudentDegree, AppState.currentStudentGroup,
                courseId || 'temp', 2, courseId || null
            );

            _qmUpdateRoomOptions(1, total1 > 0 ? total1 : newVal, _getEl('qmClass1')?.value || "");
            _qmUpdateRoomOptions(2, total2 > 0 ? total2 : newVal, _getEl('qmClass2')?.value || "");

            let hintSpan = _getEl('qmTotalStudentHint');
            if (hintSpan) {
                if (total1 > 0 && total1 != (parseInt(newVal) || 0)) {
                    hintSpan.textContent = `(مجموع دانشجویان این درس در گرایش‌های مختلف برای جلسه اول: ${toPersianDigits(total1)} نفر)`;
                } else if (total2 > 0 && total2 != (parseInt(newVal) || 0)) {
                    hintSpan.textContent = `(مجموع دانشجویان این درس در گرایش‌های مختلف برای جلسه دوم: ${toPersianDigits(total2)} نفر)`;
                } else {
                    hintSpan.textContent = "";
                }
            }
        } else {
            if (class1Sel) class1Sel.disabled = true;
            if (class2Sel) class2Sel.disabled = true;
            _qmUpdateRoomOptions(1, "", "");
            _qmUpdateRoomOptions(2, "", "");
            const hintSpan = _getEl('qmTotalStudentHint');
            if (hintSpan) hintSpan.textContent = "";
        }
    };
}

function _setupRoomOptionsDelayed(courseId) {
    setTimeout(() => {
        const stdCount = _getEl('qmStudentCountSelect')?.value;
        const hasValidCount = stdCount && parseInt(stdCount) > 0;
        const class1Sel = _getEl('qmClass1');
        const class2Sel = _getEl('qmClass2');

        if (class1Sel) class1Sel.disabled = !hasValidCount;
        if (class2Sel) class2Sel.disabled = !hasValidCount;

        if (hasValidCount && courseId && courseId !== '' && courseId !== 'undefined' && courseId !== 'null') {
            const result = AppState.findCourseById(courseId);
            if (result) {
                const c = result.course;
                let total1 = getTotalStudentCountForCourse(
                    AppState.currentStudentDegree, AppState.currentStudentGroup,
                    courseId, 1, courseId
                );
                let total2 = getTotalStudentCountForCourse(
                    AppState.currentStudentDegree, AppState.currentStudentGroup,
                    courseId, 2, courseId
                );
                _qmUpdateRoomOptions(1, total1 > 0 ? total1 : stdCount, c.class1 || "");
                _qmUpdateRoomOptions(2, total2 > 0 ? total2 : stdCount, c.class2 || "");
            }
        } else if (hasValidCount) {
            _qmUpdateRoomOptions(1, stdCount, "");
            _qmUpdateRoomOptions(2, stdCount, "");
        }
    }, 50);
}

// ============================================================
// توابع کمکی Room Options (یکپارچه برای جلسه اول و دوم)
// ============================================================
function _qmUpdateRoomOptions(sessionNum, studentCountVal, currentRoom) {
    const roomSelect = _getEl(sessionNum === 1 ? 'qmClass1' : 'qmClass2');
    if (!roomSelect) return;

    const sessionLabel = sessionNum === 1 ? 'اول' : 'دوم';

    if (!studentCountVal || studentCountVal === "" || parseInt(studentCountVal) <= 0) {
        roomSelect.innerHTML = `<option value="">انتخاب کلاس جلسه ${sessionLabel}...</option>`;
        roomSelect.disabled = true;
        return;
    }

    let sCount = parseInt(studentCountVal);
    if (isNaN(sCount)) {
        roomSelect.innerHTML = `<option value="">انتخاب کلاس جلسه ${sessionLabel}...</option>`;
        roomSelect.disabled = true;
        return;
    }

    let available = AppState.classesDatabase.filter(room => parseInt(room.capacity) >= sCount);
    let html = `<option value="">انتخاب کلاس جلسه ${sessionLabel}...</option>`;
    available.forEach(room => {
        html += `<option value="${escapeHtml(room.name)}" ${currentRoom === room.name ? 'selected' : ''}>${escapeHtml(room.name)} (${toPersianDigits(room.capacity)} ص)</option>`;
    });
    roomSelect.innerHTML = html;
    roomSelect.disabled = false;
}

// ============================================================
// تابع ذخیره‌سازی درس (با رفع باگ تداخل)
// ============================================================
async function _saveCourseFromModal() {
    if (await checkTermLock()) return;

    const source = _getEl('qmSourceTable').value;
    const isProfSource = (source === "prof");
    const courseId = _getEl('qmCourseIndex').value;

    const name = _getEl('qmCourseName').value.trim();
    const prof = _getEl('qmProfSelect').value;
    const unit = _getEl('qmUnitSelect').value;
    const stdCount = _getEl('qmStudentCountSelect').value;
    const d1 = _getEl('qmDay1').value;
    const t1 = _getEl('qmTime1').value;
    const c1 = _getEl('qmClass1').value;
    const d2 = _getEl('qmDay2').value;
    const t2 = _getEl('qmTime2').value;
    const c2 = _getEl('qmClass2').value;

    const examYear = _getEl('qmExamYear').value;
    const examMonth = _getEl('qmExamMonth').value;
    const examDay = _getEl('qmExamDay').value;
    const examDate = (examYear && examMonth && examDay) ?
        `${examYear}/${String(examMonth).padStart(2,'0')}/${String(examDay).padStart(2,'0')}` : "";
    const examTime = _getEl('qmExamTime').value;
    const examLocation = _getEl('qmExamLocation').value;

    // اعتبارسنجی
    if ((examTime || examLocation) && !examDate) {
        await showMessage("⚠️ برای ثبت امتحان، لطفاً تاریخ (سال، ماه و روز) را کامل انتخاب کنید.", "خطا", "error", "⚠️");
        return;
    }

    if (!name) {
        await showMessage("لطفاً نام درس را وارد کنید.", "خطا", "error", "⚠️");
        return;
    }
    if (!d1 && !t1 && !d2 && !t2) {
        await showMessage("درس باید حداقل دارای یک جلسه زمانی فعال باشد.", "خطا", "error", "⚠️");
        return;
    }

    // اعتبارسنجی تاریخ امتحان
    if (examDate) {
        if (!AppState.examStartDate || !AppState.examEndDate) {
            await showMessage("⚠️ ابتدا بازه‌ی زمانی امتحانات را در تنظیمات مشخص کنید.", "خطا", "error", "⚠️");
            return;
        }
        const parsed = parseExamDate(examDate);
        if (!parsed) {
            await showMessage("❌ تاریخ وارد شده معتبر نیست. فرمت صحیح: ۱۴۰۳/۰۱/۱۵", "خطا", "error", "⚠️");
            return;
        }
        const examDateObj = new persianDate([parsed.year, parsed.month, parsed.day]);
        const startParsed = parseExamDate(AppState.examStartDate);
        const endParsed = parseExamDate(AppState.examEndDate);
        if (!startParsed || !endParsed) {
            await showMessage("❌ بازه‌ی ذخیره‌شده نامعتبر است.", "خطا", "error", "⚠️");
            return;
        }
        const startObj = new persianDate([startParsed.year, startParsed.month, startParsed.day]);
        const endObj = new persianDate([endParsed.year, endParsed.month, endParsed.day]);

        if (examDateObj.valueOf() < startObj.valueOf() || examDateObj.valueOf() > endObj.valueOf()) {
            await showMessage(
                `❌ تاریخ امتحان (${toPersianDigits(examDate)}) خارج از بازه‌ی مجاز (${toPersianDigits(AppState.examStartDate)} تا ${toPersianDigits(AppState.examEndDate)}) است.`,
                "خطای تاریخ", "error", "⚠️"
            );
            return;
        }
    }

    // تعیین گروه مقصد
    let targetDegree = AppState.currentStudentDegree;
    let targetGroup = AppState.currentStudentGroup;

    const groupSelect = _getEl('qmTargetGroupSelect');
    if (groupSelect && groupSelect.value) {
        const parts = groupSelect.value.split("|");
        targetDegree = parts[0];
        targetGroup = parts[1];
    }

    // بررسی گروه (انتخاب شده و وجود دارد)
    if (!targetDegree || !targetGroup ||
        !AppState.scheduleData[targetDegree] ||
        !AppState.scheduleData[targetDegree][targetGroup]) {
        await showMessage(
            "⚠️ لطفاً یک مقطع و گروه درسی معتبر را از لیست انتخاب کنید.\n\n" +
            "اگر گروه مورد نظر در لیست وجود ندارد، ابتدا آن را در تب «ویرایش درس‌ها و کلاس‌ها» ایجاد کنید.",
            "انتخاب گروه", "warning", "⚠️"
        );
        return;
    }

    // ساخت شیء درس
    let courseObj = {
        name: name,
        prof: prof,
        unitCount: unit,
        studentCount: stdCount,
        day1: d1, time1: t1, class1: c1,
        day2: d2, time2: t2, class2: c2,
        hasExercise: _getEl('qmHasExercise').checked,
        isLab: _getEl('qmIsLab').checked,
        isFirstTime: _getEl('qmIsFirstTime').checked,
        examDate: examDate,
        examTime: examTime,
        examLocation: examLocation
    };

    // اگر در حال ویرایش هستیم، id را نگه می‌داریم
    if (courseId && courseId !== '' && courseId !== 'undefined' && courseId !== 'null') {
        const existing = AppState.findCourseById(courseId);
        if (existing) {
            courseObj.id = courseId;
        }
    }

    // ===== بررسی تداخل با داده‌ی جدید (نه با tempId) =====
    const excludeId = courseObj.id || null;
    const conflict = hasConflictForCourseData(courseObj, excludeId);
    if (conflict.has) {
        let conflictMsg = conflict.day === "اتاق" ?
            "اتاق انتخاب شده در این روز و ساعت قبلاً رزرو شده است." :
            `استاد در روز ${conflict.day} ساعت ${conflict.time} کلاس دیگری دارد.`;
        await showMessage(
            `🚨 تداخل! ${conflictMsg}`,
            "خطای تداخل", "error", "⚠️"
        );
        return;
    }

    // حذف درس قدیمی در صورت کپی از استاد
    if (isProfSource) {
        const originalId = _getEl('qmOriginalCourseIndex').value;
        if (originalId && originalId !== '' && originalId !== 'undefined' && originalId !== 'null') {
            const result = AppState.findCourseById(originalId);
            if (result) {
                AppState.deleteCourse(result.degree, result.group, result.index);
                await new Promise(resolve => setTimeout(resolve, 50));
            }
        }
    }

    // ذخیره درس با استفاده از upsert
    AppState.addCourse(targetDegree, targetGroup, courseObj);

    // به‌روزرسانی انتخاب‌گر گروه دانشجویی
    AppState.setCurrentStudentDegree(targetDegree);
    AppState.setCurrentStudentGroup(targetGroup);
    const gSelect = _getEl('studentGroupSelect');
    if (gSelect && targetDegree && targetGroup) {
        gSelect.value = `${targetDegree}|${targetGroup}`;
    }

    // بستن مودال
    closeQuickEditModal();

    // رندر مجدد
    window.safeSchedule(renderViewPanels, 'viewPanels');
    window.safeSchedule(renderEditPanel, 'editPanel');
    await showMessage("✅ درس با موفقیت ذخیره شد.", "موفقیت", "success", "✅");
}

// ===== تابع حذف درس از مودال =====
async function _deleteCourseFromModal() {
    if (await checkTermLock()) return;

    const courseId = _getEl('qmCourseIndex').value;
    if (!courseId || courseId === '' || courseId === 'undefined' || courseId === 'null') {
        await showMessage("هیچ درسی برای حذف انتخاب نشده است.", "خطا", "error", "⚠️");
        return;
    }
    const confirmed = await showConfirm(
        "آیا از حذف کامل این درس مطمئن هستید؟",
        "تأیید حذف", "warning", "⚠️"
    );
    if (!confirmed) return;

    const result = AppState.findCourseById(courseId);
    if (!result) {
        await showMessage("درس یافت نشد.", "خطا", "error", "⚠️");
        return;
    }

    AppState.deleteCourse(result.degree, result.group, result.index);
    closeQuickEditModal();
    window.safeSchedule(renderViewPanels, 'viewPanels');
    window.safeSchedule(renderEditPanel, 'editPanel');
    await showMessage("✅ درس با موفقیت حذف شد.", "موفقیت", "success", "✅");
}

// ============================================================
// صادرات به window
// ============================================================

if (typeof window !== 'undefined') {
    window.openQuickEditModal = openQuickEditModal;
    window.openQuickEditModalFromProf = openQuickEditModalFromProf;
    window.closeQuickEditModal = closeQuickEditModal;
    window._saveCourseFromModal = _saveCourseFromModal;
    window._deleteCourseFromModal = _deleteCourseFromModal;
}
