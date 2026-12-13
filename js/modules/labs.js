// ============================================================
// LABS - ماژول برنامه‌ی آزمایشگاه‌ها (نسخه‌ی ۴.۱.۰ — جدید)
// ============================================================
// این ماژول مسئول رندر یک جدول هفتگی جداگانه برای هر آزمایشگاه است.
// هر خانه‌ی جدول: نام درس + استاد + تعداد دانشجو (طبق انتخاب کاربر).
//
// منبع داده: همه‌ی درس‌هایی که course.isLab === true و class1/class2 برابر با
// نام این آزمایشگاه است (از AppState.scheduleData استخراج می‌شود).
//
// چیدمان: یک انتخابگر (dropdown) در بالا + یک جدول ۶ روز × ۶ زنگ در پایین.

// ============================================================
// تابع کمکی — استخراج همه‌ی درس‌های آزمایشگاهی در ترم جاری
// ============================================================

function _getAllLabCourses() {
    const scheduleData = AppState.scheduleData || {};
    const courses = [];
    Object.keys(scheduleData).forEach(deg => {
        Object.keys(scheduleData[deg] || {}).forEach(grp => {
            (scheduleData[deg][grp] || []).forEach(c => {
                if (c.isLab) {
                    courses.push({ course: c, degree: deg, group: grp });
                }
            });
        });
    });
    return courses;
}

// ============================================================
// محاسبه‌ی اشغال یک آزمایشگاه خاص در هر خانه‌ی جدول
// خروجی: یک Map با کلید "day|||time" و مقدار آرایه‌ای از درس‌ها
// ============================================================

function getLabOccupancy(labName) {
    const daysList = window.ACTIVE_DAYS_LIST || window.daysList || [];
    const timesList = window.timesList || [];
    const matrix = {};
    daysList.forEach(d => {
        matrix[d] = {};
        timesList.forEach(t => { matrix[d][t] = []; });
    });

    const labCourses = _getAllLabCourses();
    labCourses.forEach(({ course: c, degree, group }) => {
        // جلسه‌ی اول
        if (c.day1 && c.time1 && c.class1 === labName) {
            if (matrix[c.day1] && matrix[c.day1][c.time1]) {
                matrix[c.day1][c.time1].push({
                    name: c.name,
                    prof: c.prof,
                    studentCount: parseInt(c.studentCount) || 0,
                    degree,
                    group,
                    id: c.id
                });
            }
        }
        // جلسه‌ی دوم
        if (c.day2 && c.time2 && c.class2 === labName) {
            if (matrix[c.day2] && matrix[c.day2][c.time2]) {
                matrix[c.day2][c.time2].push({
                    name: c.name,
                    prof: c.prof,
                    studentCount: parseInt(c.studentCount) || 0,
                    degree,
                    group,
                    id: c.id,
                    session2: true
                });
            }
        }
    });

    return matrix;
}

// ============================================================
// رندر کل پنل برنامه‌ی آزمایشگاه‌ها
// ============================================================

function renderLabSchedulePanel() {
    const selector = Dom.get('labSelect');
    const tableContainer = Dom.get('labScheduleDisplay');
    const summaryContainer = Dom.get('labSummaryDisplay');
    if (!selector || !tableContainer) return;

    // ===== به‌روزرسانی انتخابگر =====
    const labs = AppState.labsDatabase || [];
    const currentValue = AppState.currentLabForView || (labs.length > 0 ? labs[0] : "");

    if (!AppState.currentLabForView || !labs.includes(AppState.currentLabForView)) {
        AppState.setCurrentLabForView(currentValue);
    }

    let options = `<option value="">انتخاب آزمایشگاه...</option>`;
    labs.forEach(lab => {
        options += `<option value="${escapeHtml(lab)}" ${AppState.currentLabForView === lab ? 'selected' : ''}>🧪 ${escapeHtml(lab)}</option>`;
    });
    selector.innerHTML = options;

    // ===== اگر هیچ آزمایشگاهی تعریف نشده =====
    if (labs.length === 0) {
        tableContainer.innerHTML = `<div class="info-msg" style="padding:30px; text-align:center;">
            <p style="font-size:2rem;">🧪</p>
            <p>هنوز هیچ آزمایشگاهی تعریف نشده است.</p>
            <p style="font-size:0.85rem; color:#64748b;">
                به تب «ویرایش درس‌ها و کلاس‌ها» بروید و در بخش «مدیریت آزمایشگاه‌ها» آزمایشگاه‌ها را اضافه کنید.
            </p>
        </div>`;
        if (summaryContainer) summaryContainer.innerHTML = "";
        return;
    }

    // ===== اگر آزمایشگاهی انتخاب نشده =====
    if (!AppState.currentLabForView) {
        tableContainer.innerHTML = `<div class="info-msg" style="padding:30px; text-align:center;">
            <p style="font-size:2rem;">👈</p>
            <p>یک آزمایشگاه از منوی کشویی بالا انتخاب کنید.</p>
        </div>`;
        if (summaryContainer) summaryContainer.innerHTML = "";
        return;
    }

    // ===== رندر جدول اصلی =====
    tableContainer.innerHTML = _renderLabTableHTML(AppState.currentLabForView);

    // ===== رندر خلاصه‌ی همه‌ی آزمایشگاه‌ها =====
    if (summaryContainer) {
        summaryContainer.innerHTML = _renderAllLabsSummaryHTML();
    }
}

// ============================================================
// رندر جدول هفتگی یک آزمایشگاه خاص (حالت قابل‌ویرایش — نسخه‌ی ۴.۲.۰)
// ============================================================

function _renderLabTableHTML(labName) {
    const daysList = window.ACTIVE_DAYS_LIST || window.daysList || [];
    const timesList = window.timesList || [];
    const matrix = getLabOccupancy(labName);

    let html = `<div class="lab-table-wrapper">
        <h3 style="text-align:center; margin:8px 0 16px; color:var(--sidebar-title);">
            🧪 برنامه‌ی هفتگی ${escapeHtml(labName)}
        </h3>
        <table class="schedule-table lab-schedule-table" id="labScheduleTable">
            <thead><tr>
                <th>ایام هفته</th>
                <th>۷:۳۰ تا ۸:۴۵</th>
                <th>۹:۰۰ تا ۱۰:۱۵</th>
                <th>۱۰:۳۰ تا ۱۱:۴۵</th>
                <th>۱۳:۰۰ تا ۱۴:۱۵</th>
                <th>۱۴:۳۰ تا ۱۵:۴۵</th>
                <th>۱۶:۰۰ تا ۱۷:۱۵</th>
            </tr></thead>
            <tbody>`;

    let occupiedCount = 0;
    let totalSlots = 0;

    daysList.forEach(day => {
        html += `<tr><td style="background:var(--bg-toolbar); font-weight:700;">${day}</td>`;
        timesList.forEach(time => {
            totalSlots++;
            const cellCourses = matrix[day][time];
            if (cellCourses.length === 0) {
                // خانه‌ی خالی — قابل کلیک برای افزودن درس آزمایشگاهی جدید
                html += `<td class="lab-cell-editable" onclick="openAddLabCourseModal('${escapeJsString(labName)}', '${escapeJsString(day)}', '${escapeJsString(time)}')">
                    <div class="lab-empty-add">➕ زنگ خالی</div>
                </td>`;
            } else {
                occupiedCount++;
                html += `<td class="lab-cell-occupied-editable">`;
                cellCourses.forEach(c => {
                    const targets = `${c.degree} ${c.group}`;
                    // جمع‌آوری همه‌ی اطلاعات برای نمایش کامل
                    const unitCount = c.unitCount ? toPersianDigits(c.unitCount) + ' واحد' : '';
                    const studentCount = c.studentCount ? toPersianDigits(c.studentCount) + ' نفر' : '';
                    const sessionLabel = c.session2 ? 'جلسه ۲' : 'جلسه ۱';

                    html += `<div class="lab-course-block" onclick="event.stopPropagation(); openQuickEditModalFromLab('${escapeJsString(labName)}', '${escapeJsString(day)}', '${escapeJsString(time)}', '${escapeJsString(c.id)}', '${escapeJsString(c.degree)}', '${escapeJsString(c.group)}')">
                        <div class="lab-course-name">🧪 ${escapeHtml(c.name)} <span class="lab-session-tag">${sessionLabel}</span></div>
                        <div class="lab-course-prof">👤 ${escapeHtml(c.prof || '—')}</div>
                        <div class="lab-course-meta">
                            ${unitCount ? `<span class="lab-meta-chip">${unitCount}</span>` : ''}
                            ${studentCount ? `<span class="lab-meta-chip lab-meta-students">👥 ${studentCount}</span>` : ''}
                        </div>
                        <div class="lab-course-meta">
                            <span class="lab-target">${escapeHtml(targets)}</span>
                            <span class="lab-edit-hint">✏️ ویرایش</span>
                        </div>
                    </div>`;
                });
                html += `</td>`;
            }
        });
        html += `</tr>`;
    });

    html += `</tbody></table>`;

    // نوار آمار پایین جدول
    const utilizationPct = totalSlots > 0 ? Math.round((occupiedCount / totalSlots) * 100) : 0;
    html += `<div class="lab-stats-bar">
        <span>📊 مجموع زنگ‌های هفته: ${toPersianDigits(totalSlots)}</span>
        <span>🟢 زنگ‌های اشغال: ${toPersianDigits(occupiedCount)}</span>
        <span>⚪ زنگ‌های آزاد: ${toPersianDigits(totalSlots - occupiedCount)}</span>
        <span>📈 نرخ اشغال: ${toPersianDigits(utilizationPct)}٪</span>
    </div>`;

    html += `</div>`;
    return html;
}

// ============================================================
// باز کردن مودال افزودن درس آزمایشگاهی جدید (نسخه‌ی ۴.۲.۰)
// این مودال درس جدیدی با isLab=true و class1=labName می‌سازد.
// ============================================================

function openAddLabCourseModal(labName, day, time) {
    const modal = document.getElementById('addLabCourseModal');
    if (!modal) {
        console.error('مودال افزودن درس آزمایشگاهی پیدا نشد.');
        return;
    }

    // پر کردن فیلدهای مخفی
    const labField = document.getElementById('almLabName');
    const dayField = document.getElementById('almDay');
    const timeField = document.getElementById('almTime');
    if (labField) labField.value = labName;
    if (dayField) dayField.value = day;
    if (timeField) timeField.value = time;

    // نمایش نام آزمایشگاه
    const labDisplay = document.getElementById('almLabDisplay');
    if (labDisplay) labDisplay.textContent = `🧪 ${labName}`;

    // نمایش روز و زمان
    const slotDisplay = document.getElementById('almSlotDisplay');
    if (slotDisplay) slotDisplay.textContent = `${day} — ${time}`;

    // پر کردن منوی استاد
    const profSelect = document.getElementById('almProf');
    if (profSelect) {
        const sortedProfs = [...AppState.profsDatabase].sort((a, b) => a.localeCompare(b, 'fa'));
        profSelect.innerHTML = `<option value="">انتخاب استاد...</option>` +
            sortedProfs.map(p => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join('');
    }

    // پر کردن منوی مقطع
    const degreeSelect = document.getElementById('almDegree');
    if (degreeSelect) {
        const degrees = Object.keys(AppState.scheduleData || {});
        degreeSelect.innerHTML = `<option value="">انتخاب مقطع...</option>` +
            degrees.map(d => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`).join('');
    }

    // پاک کردن فیلدها (نسخه‌ی ۴.۳.۷ — فیلد نام درس حذف شد، نام از آزمایشگاه گرفته می‌شود)
    const unitSelect = document.getElementById('almUnitCount');
    if (unitSelect) unitSelect.value = '1';

    // پر کردن منوی تعداد دانشجو
    const studentCountSelect = document.getElementById('almStudentCount');
    if (studentCountSelect) {
        let opts = `<option value="">انتخاب تعداد...</option>`;
        for (let i = 1; i <= 100; i++) {
            opts += `<option value="${i}">${toPersianDigits(i)}</option>`;
        }
        studentCountSelect.innerHTML = opts;
        studentCountSelect.value = '';
    }
    const groupSelect = document.getElementById('almGroup');
    if (groupSelect) groupSelect.innerHTML = `<option value="">ابتدا مقطع را انتخاب کنید</option>`;

    // اتصال onchange برای مقطع → پر کردن گروه‌ها
    if (degreeSelect) {
        degreeSelect.onchange = function() {
            const deg = this.value;
            const groups = Object.keys(AppState.scheduleData[deg] || {});
            if (groupSelect) {
                groupSelect.innerHTML = `<option value="">انتخاب گروه...</option>` +
                    groups.map(g => `<option value="${escapeHtml(g)}">${escapeHtml(g)}</option>`).join('');
            }
        };
    }

    modal.style.display = "flex";
}

function closeAddLabCourseModal() {
    const modal = document.getElementById('addLabCourseModal');
    if (modal) modal.style.display = "none";
}

// ============================================================
// ذخیره‌ی درس آزمایشگاهی جدید (نسخه‌ی ۴.۲.۰)
// ============================================================

async function saveNewLabCourse() {
    const labName = document.getElementById('almLabName')?.value;
    const day = document.getElementById('almDay')?.value;
    const time = document.getElementById('almTime')?.value;

    // نام درس — در نسخه‌ی ۴.۳.۷، فیلد نام درس از مودال حذف شد.
    // نام درس به‌صورت خودکار برابر با نام آزمایشگاه تنظیم می‌شود.
    const name = labName || '';

    const prof = document.getElementById('almProf')?.value;
    const degree = document.getElementById('almDegree')?.value;
    const group = document.getElementById('almGroup')?.value;
    const unitCount = document.getElementById('almUnitCount')?.value;
    const studentCount = document.getElementById('almStudentCount')?.value;

    // اعتبارسنجی
    if (!prof) {
        await showMessage('لطفاً استاد را انتخاب کنید.', 'خطا', 'error', '⚠️');
        return;
    }
    if (!degree) {
        await showMessage('لطفاً مقطع را انتخاب کنید.', 'خطا', 'error', '⚠️');
        return;
    }
    if (!group) {
        await showMessage('لطفاً گروه را انتخاب کنید.', 'خطا', 'error', '⚠️');
        return;
    }
    if (!studentCount || parseInt(studentCount) <= 0) {
        await showMessage('لطفاً تعداد دانشجو را انتخاب کنید.', 'خطا', 'error', '⚠️');
        return;
    }
    if (await checkTermLock()) return;

    // بررسی وجود استاد در دیتابیس (اگر نبود، هشدار)
    if (!AppState.profsDatabase.includes(prof)) {
        const confirmed = await showConfirm(
            `استاد «${prof}» در دیتابیس اساتید نیست. آیا آن را اضافه کنیم؟`,
            'استاد جدید', 'warning', '⚠️'
        );
        if (!confirmed) return;
        AppState.addProf(prof);
    }

    // بررسی وجود گروه در scheduleData
    if (!AppState.scheduleData[degree]) {
        AppState.scheduleData[degree] = {};
    }
    if (!AppState.scheduleData[degree][group]) {
        AppState.scheduleData[degree][group] = [];
    }

    // بررسی تداخل استاد
    const newCourse = {
        id: (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'id_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
        name: name,
        prof: prof,
        unitCount: unitCount,
        studentCount: parseInt(studentCount),
        hasExercise: false,
        isLab: true,
        isFirstTime: false,
        isService: false,
        serviceFaculty: '',
        day1: day,
        time1: time,
        class1: labName,
        day2: '',
        time2: '',
        class2: '',
        examDate: '',
        examTime: '',
        examLocation: ''
    };

    // بررسی تداخل اساتید با استفاده از تابع موجود
    if (typeof hasConflictForCourseData === 'function') {
        const conflict = hasConflictForCourseData(newCourse, null);
        if (conflict.has) {
            const conflictMsg = conflict.day === "اتاق" ?
                `آزمایشگاه «${labName}» در ${day} ساعت ${time} قبلاً رزرو شده است.` :
                `استاد در روز ${conflict.day} ساعت ${conflict.time} کلاس دیگری دارد.`;
            await showMessage(`🚨 تداخل! ${conflictMsg}`, 'تداخل زمانی', 'error', '⚠️');
            return;
        }
    }

    // افزودن درس
    AppState.addCourse(degree, group, newCourse);

    await showMessage(
        `✅ درس «${name}» با موفقیت به آزمایشگاه «${labName}» در ${day} ساعت ${time} اضافه شد.`,
        'موفقیت', 'success', '✅'
    );

    closeAddLabCourseModal();

    // به‌روزرسانی UI
    renderLabSchedulePanel();
    if (typeof renderViewPanels === 'function') renderViewPanels();
    if (typeof renderEditPanel === 'function') renderEditPanel();
}

// ============================================================
// باز کردن مودال ویرایش درس آزمایشگاهی موجود (نسخه‌ی ۴.۲.۰)
// از openQuickEditModal موجود استفاده می‌کند.
// ============================================================

function openQuickEditModalFromLab(labName, day, time, courseId, degree, group) {
    if (typeof openQuickEditModal === 'function') {
        // منبع را به‌عنوان lab تنظیم نمی‌کنیم چون openQuickEditModal از ساختار student/prof پیروی می‌کند.
        // کافی است degree/group/courseId را بدهیم تا مودال همان درس را برای ویرایش باز کند.
        openQuickEditModal(day, time, courseId, degree, group);
    } else {
        console.error('openQuickEditModal در دسترس نیست.');
    }
}

// ============================================================
// رندر خلاصه‌ی همه‌ی آزمایشگاه‌ها (گرید فشرده)
// ============================================================

function _renderAllLabsSummaryHTML() {
    const labs = AppState.labsDatabase || [];
    if (labs.length === 0) return "";

    const daysList = window.ACTIVE_DAYS_LIST || window.daysList || [];
    const timesList = window.timesList || [];

    let html = `<h4 style="margin:30px 0 12px; text-align:center; color:var(--sidebar-title);">📋 خلاصه‌ی اشغال همه‌ی آزمایشگاه‌ها</h4>`;
    html += `<table class="lab-summary-table"><thead><tr>
        <th>آزمایشگاه</th>
        <th>تعداد درس‌ها</th>
        <th>زنگ‌های اشغال</th>
        <th>نرخ اشغال</th>
        <th>جزئیات روزها</th>
    </tr></thead><tbody>`;

    labs.forEach(lab => {
        const matrix = getLabOccupancy(lab);
        let occupiedSlots = 0;
        let totalCourses = 0;
        const dayBreakdown = {};
        daysList.forEach(d => { dayBreakdown[d] = 0; });

        daysList.forEach(day => {
            timesList.forEach(time => {
                if (matrix[day][time].length > 0) {
                    occupiedSlots++;
                    totalCourses += matrix[day][time].length;
                    dayBreakdown[day]++;
                }
            });
        });

        const totalSlots = daysList.length * timesList.length;
        const pct = totalSlots > 0 ? Math.round((occupiedSlots / totalSlots) * 100) : 0;
        const dayDetails = daysList.filter(d => dayBreakdown[d] > 0)
            .map(d => `${d} (${toPersianDigits(dayBreakdown[d])})`).join('، ') || '—';

        // قابل کلیک — هنگام کلیک، آزمایشگاه انتخاب می‌شود
        html += `<tr style="cursor:pointer;" onclick="selectLabFromSummary('${escapeJsString(lab)}')">
            <td><strong>🧪 ${escapeHtml(lab)}</strong></td>
            <td>${toPersianDigits(totalCourses)}</td>
            <td>${toPersianDigits(occupiedSlots)} از ${toPersianDigits(totalSlots)}</td>
            <td>${toPersianDigits(pct)}٪</td>
            <td style="font-size:0.8rem;">${escapeHtml(dayDetails)}</td>
        </tr>`;
    });

    html += `</tbody></table>`;
    return html;
}

// ============================================================
// انتخاب آزمایشگاه از جدول خلاصه
// ============================================================

function selectLabFromSummary(labName) {
    AppState.setCurrentLabForView(labName);
    const selector = Dom.get('labSelect');
    if (selector) selector.value = labName;
    renderLabSchedulePanel();

    // اسکرول به جدول اصلی
    const table = document.getElementById('labScheduleTable');
    if (table) table.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ============================================================
// انتخاب آزمایشگاه از منوی کشویی
// ============================================================

function onLabSelectChange() {
    const selector = Dom.get('labSelect');
    if (!selector) return;
    AppState.setCurrentLabForView(selector.value);
    renderLabSchedulePanel();
}

// ============================================================
// خروجی اکسل ۹-شیت: ۱ خلاصه + ۸ جدول برای هر آزمایشگاه
// ============================================================

async function exportLabsToExcel() {
    const labs = AppState.labsDatabase || [];
    const daysList = window.ACTIVE_DAYS_LIST || window.daysList || [];
    const timesList = window.timesList || [];

    if (labs.length === 0) {
        await showMessage("هیچ آزمایشگاهی برای خروجی وجود ندارد.", "خطا", "error", "⚠️");
        return;
    }

    // ساخت workbook
    const wb = XLSX.utils.book_new();

    // ===== شیت ۱: خلاصه =====
    const summaryAOA = [];
    summaryAOA.push(["خلاصه‌ی اشغال آزمایشگاه‌ها", "", "", "", ""]);
    summaryAOA.push(["دانشکده:", AppState.facultyName || "—", "", "ترم:", AppState.currentTerm || "—"]);
    summaryAOA.push(["تاریخ خروجی:", new Date().toLocaleDateString('fa-IR'), "", "", ""]);
    summaryAOA.push([]);
    summaryAOA.push(["ردیف", "نام آزمایشگاه", "تعداد درس‌ها", "زنگ‌های اشغال", "نرخ اشغال (%)"]);

    labs.forEach((lab, i) => {
        const matrix = getLabOccupancy(lab);
        let occupiedSlots = 0;
        let totalCourses = 0;
        daysList.forEach(day => {
            timesList.forEach(time => {
                if (matrix[day][time].length > 0) {
                    occupiedSlots++;
                    totalCourses += matrix[day][time].length;
                }
            });
        });
        const totalSlots = daysList.length * timesList.length;
        const pct = totalSlots > 0 ? Math.round((occupiedSlots / totalSlots) * 100) : 0;
        summaryAOA.push([i + 1, lab, totalCourses, `${occupiedSlots}/${totalSlots}`, pct]);
    });

    const summaryWS = XLSX.utils.aoa_to_sheet(summaryAOA);
    summaryWS['!cols'] = [{ wch: 6 }, { wch: 32 }, { wch: 14 }, { wch: 16 }, { wch: 14 }];
    XLSX.utils.book_append_sheet(wb, summaryWS, "خلاصه");

    // ===== شیت‌های ۲ تا N: یک شیت برای هر آزمایشگاه =====
    labs.forEach(lab => {
        const matrix = getLabOccupancy(lab);
        const aoa = [];
        aoa.push([`برنامه‌ی هفتگی ${lab}`]);
        aoa.push([`دانشکده: ${AppState.facultyName || '—'} | ترم: ${AppState.currentTerm || '—'}`]);
        aoa.push([]);

        // هدر جدول
        const headerRow = ["ایام هفته", ...timesList];
        aoa.push(headerRow);

        daysList.forEach(day => {
            const row = [day];
            timesList.forEach(time => {
                const cellCourses = matrix[day][time];
                if (cellCourses.length === 0) {
                    row.push("آزاد");
                } else {
                    // چند درس را با line break جدا می‌کنیم
                    const cellText = cellCourses.map(c => {
                        const targets = `${c.degree} ${c.group}`;
                        return `${c.name} | ${c.prof || '—'} | ${c.studentCount} نفر | ${targets}`;
                    }).join('\n---\n');
                    row.push(cellText);
                }
            });
            aoa.push(row);
        });

        // نوار آمار
        aoa.push([]);
        let totalSlots = daysList.length * timesList.length;
        let occupiedSlots = 0;
        daysList.forEach(day => {
            timesList.forEach(time => {
                if (matrix[day][time].length > 0) occupiedSlots++;
            });
        });
        aoa.push(["آمار", `زنگ‌های اشغال: ${occupiedSlots} از ${totalSlots}`, `نرخ اشغال: ${Math.round((occupiedSlots/totalSlots)*100)}%`]);

        const ws = XLSX.utils.aoa_to_sheet(aoa);
        ws['!cols'] = [{ wch: 14 }, { wch: 32 }, { wch: 32 }, { wch: 32 }, { wch: 32 }];

        // تنظیم ارتفاع ردیف‌ها برای multi-line cells
        if (!ws['!rows']) ws['!rows'] = [];
        aoa.forEach((row, i) => {
            const maxLines = row.reduce((max, cell) => {
                const lines = String(cell || '').split('\n').length;
                return Math.max(max, lines);
            }, 1);
            ws['!rows'][i] = { hpt: Math.max(20, maxLines * 18) };
        });

        // نام شیت — حداکثر ۳۱ کاراکتر
        const sheetName = (lab.length > 31 ? lab.substring(0, 31) : lab).replace(/[\\/?*[\]:]/g, '_');
        XLSX.utils.book_append_sheet(wb, ws, sheetName);
    });

    // ===== ذخیره‌ی فایل =====
    const defaultName = getFileNameWithTermAndDate(
        `برنامه_آزمایشگاه‌ها_${AppState.facultyName}`,
        'xlsx'
    );

    try {
        await saveExcelFile(wb, defaultName);
    } catch (err) {
        await showMessage("خطا در ساخت فایل اکسل: " + err.message, "خطا", "error", "⚠️");
    }
}

// ============================================================
// خروجی Word — هر آزمایشگاه در یک صفحه‌ی جداگانه (لنداسکیپ)
// ============================================================

async function exportLabsToWord() {
    const labs = AppState.labsDatabase || [];
    const daysList = window.ACTIVE_DAYS_LIST || window.daysList || [];
    const timesList = window.timesList || [];

    if (labs.length === 0) {
        await showMessage("هیچ آزمایشگاهی برای خروجی وجود ندارد.", "خطا", "error", "⚠️");
        return;
    }

    // ساخت محتوای HTML با فرمت MS Word
    let bodyContent = '';

    // ===== عنوان کلی =====
    bodyContent += `<h1 style="text-align:center; color:#1e3a8a; font-size:18pt; margin-bottom:5px;">برنامه‌ی هفتگی آزمایشگاه‌ها</h1>`;
    bodyContent += `<h2 style="text-align:center; color:#475569; font-size:14pt; margin-top:0; font-weight:normal;">دانشکده‌ی ${escapeHtml(AppState.facultyName || '—')} | ترم: ${escapeHtml(AppState.currentTerm || '—')}</h2>`;

    // ===== هر آزمایشگاه در یک صفحه‌ی جداگانه =====
    labs.forEach((lab, labIndex) => {
        // page-break-before برای هر آزمایشگاه (به‌جز اولی که بعد از عنوان می‌آید)
        if (labIndex > 0 || true) {
            bodyContent += `<div style="page-break-before: always; clear: both; height: 1px; margin: 0; padding: 0;">&nbsp;</div>`;
        }

        const matrix = getLabOccupancy(lab);
        bodyContent += `<h3 style="color:#1e3a8a; font-size:14pt; text-align:center; margin-top:0; margin-bottom:10px;">🧪 ${escapeHtml(lab)}</h3>`;
        bodyContent += `<table style="width:100%; border-collapse:collapse;"><thead><tr>`;
        bodyContent += `<th style="background:#1e3a8a; color:white; padding:8px 6px; text-align:center; font-size:11pt; border:1px solid #1e3a8a; width:12%;">ایام هفته</th>`;
        timesList.forEach(t => {
            bodyContent += `<th style="background:#1e3a8a; color:white; padding:8px 6px; text-align:center; font-size:11pt; border:1px solid #1e3a8a;">${escapeHtml(t)}</th>`;
        });
        bodyContent += `</tr></thead><tbody>`;

        let occupiedCount = 0;
        let totalSlots = 0;

        daysList.forEach(day => {
            bodyContent += `<tr><td style="background:#e2e8f0; font-weight:bold; text-align:center; border:1px solid #94a3b8; padding:6px;">${escapeHtml(day)}</td>`;
            timesList.forEach(time => {
                totalSlots++;
                const cellCourses = matrix[day][time];
                if (cellCourses.length === 0) {
                    bodyContent += `<td style="background:#f8fafc; color:#94a3b8; text-align:center; border:1px solid #94a3b8; padding:6px;">آزاد</td>`;
                } else {
                    occupiedCount++;
                    bodyContent += `<td style="border:1px solid #94a3b8; padding:6px; vertical-align:top; font-size:10pt;">`;
                    cellCourses.forEach(c => {
                        const targets = `${c.degree} ${c.group}`;
                        const sessionLabel = c.session2 ? 'جلسه ۲' : 'جلسه ۱';
                        bodyContent += `<div style="margin-bottom:4px;">`;
                        bodyContent += `<div style="font-weight:bold;">${escapeHtml(c.name)} <span style="font-size:8pt; color:#64748b;">(${sessionLabel})</span></div>`;
                        bodyContent += `<div style="font-size:9pt; color:#475569;">👤 ${escapeHtml(c.prof || '—')}</div>`;
                        bodyContent += `<div style="font-size:9pt; color:#64748b;">👥 ${toPersianDigits(c.studentCount)} نفر | ${escapeHtml(targets)}</div>`;
                        bodyContent += `</div>`;
                    });
                    bodyContent += `</td>`;
                }
            });
            bodyContent += `</tr>`;
        });

        bodyContent += `</tbody></table>`;

        const utilizationPct = totalSlots > 0 ? Math.round((occupiedCount / totalSlots) * 100) : 0;
        bodyContent += `<div style="margin-top:8px; padding:6px 10px; background:#f1f5f9; font-size:10pt; text-align:center;">📊 مجموع زنگ‌ها: ${toPersianDigits(totalSlots)} | 🟢 اشغال: ${toPersianDigits(occupiedCount)} | 📈 نرخ اشغال: ${toPersianDigits(utilizationPct)}٪</div>`;
    });

    // ساخت فایل Word با فرمت MS Word-compatible
    const html = `<!DOCTYPE html>
    <html xmlns:o='urn:schemas-microsoft-com:office:office'
          xmlns:w='urn:schemas-microsoft-com:office:word'
          xmlns='http://www.w3.org/TR/REC-html40'>
    <head><meta charset='utf-8'><title>برنامه آزمایشگاه‌ها</title>
    <style>
        @page Section1 { size: 11.0in 8.5in; mso-page-orientation: landscape; margin: 0.5in 0.5in 0.5in 0.5in; }
        div.Section1 { page: Section1; }
        body { font-family: 'Calibri', 'Vazirmatn', 'B Nazanin', Arial, sans-serif; direction: rtl; text-align: right; font-size: 11pt; }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; }
        th, td { border: 1px solid #000; padding: 6px 8px; text-align: center; font-size: 10pt; }
        th { background-color: #e8e8e8; font-weight: bold; }
        tr { page-break-inside: avoid; }
        thead { display: table-header-group; }
    </style>
    </head>
    <body><div class="Section1">${bodyContent}</div></body>
    </html>`;

    // ذخیره‌ی فایل Word
    const defaultName = getFileNameWithTermAndDate(
        `برنامه_آزمایشگاه‌ها_${AppState.facultyName}`,
        'doc'
    );

    try {
        await saveWordFile(html, defaultName);
    } catch (err) {
        await showMessage("خطا در ساخت فایل Word: " + err.message, "خطا", "error", "⚠️");
    }
}

// ============================================================
// گوش دادن به رویدادها
// ============================================================

if (typeof EventBusInstance !== 'undefined') {
    EventBusInstance.on('termLoaded', () => {
        if (typeof renderLabSchedulePanel === 'function') {
            window.safeSchedule(renderLabSchedulePanel, 'labSchedulePanel');
        }
    });
    EventBusInstance.on('course:added', () => {
        if (typeof renderLabSchedulePanel === 'function') {
            window.safeSchedule(renderLabSchedulePanel, 'labSchedulePanel');
        }
    });
    EventBusInstance.on('course:updated', () => {
        if (typeof renderLabSchedulePanel === 'function') {
            window.safeSchedule(renderLabSchedulePanel, 'labSchedulePanel');
        }
    });
    EventBusInstance.on('course:deleted', () => {
        if (typeof renderLabSchedulePanel === 'function') {
            window.safeSchedule(renderLabSchedulePanel, 'labSchedulePanel');
        }
    });
    EventBusInstance.on('dataLoaded', () => {
        if (typeof renderLabSchedulePanel === 'function') {
            window.safeSchedule(renderLabSchedulePanel, 'labSchedulePanel');
        }
    });
}

// ============================================================
// صادرات به window
// ============================================================

if (typeof window !== 'undefined') {
    window.renderLabSchedulePanel = renderLabSchedulePanel;
    window.getLabOccupancy = getLabOccupancy;
    window.onLabSelectChange = onLabSelectChange;
    window.selectLabFromSummary = selectLabFromSummary;
    window.exportLabsToExcel = exportLabsToExcel;
    window.exportLabsToWord = exportLabsToWord;
    window.openAddLabCourseModal = openAddLabCourseModal;
    window.closeAddLabCourseModal = closeAddLabCourseModal;
    window.saveNewLabCourse = saveNewLabCourse;
    window.openQuickEditModalFromLab = openQuickEditModalFromLab;
}
