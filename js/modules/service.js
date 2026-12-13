// ============================================================
// SERVICE - ماژول دروس سرویسی (نسخه‌ی ۴.۲.۰ — جدید)
// ============================================================
// این ماژول مسئول رندر یک جدول هفتگی جداگانه برای هر دانشکده‌ی مقصد است.
// منبع داده: همه‌ی درس‌هایی که course.isService === true و
// course.serviceFaculty === <نام دانشکده‌ی مقصد>.
// هر خانه شامل: نام درس + استاد + تعداد دانشجو + مقطع و گروه.
//
// مهم: این ماژول فقط خروجی نمایشی است. ویرایش از طریق جدول ویرایش درس‌ها انجام می‌شود
// (با فعال کردن تیک «🎓 درس سرویسی» و انتخاب دانشکده‌ی مقصد).
// درس‌های سرویسی هم‌زمان در جدول استادان و گروه‌های مربوطه هم نمایش داده می‌شوند.

// ============================================================
// تابع کمکی — پر کردن منوی کشویی گروه‌های مقصد (نسخه‌ی ۴.۳.۷ — قطعی)
// این تابع مستقیماً داده‌ها را نرمال‌سازی می‌کند و از fallback استفاده می‌کند.
// ============================================================

function _populateTargetGroupInline(selectId, facultyName, selectedGroupName) {
    const select = document.getElementById(selectId);
    if (!select) return;

    // مستقیماً targetGroupsDatabase را بررسی کن
    let groups = AppState.targetGroupsDatabase || [];
    // اگر خالی است، از DEFAULT استفاده کن
    if (groups.length === 0) {
        groups = (window.DEFAULT_TARGET_GROUPS || []).map((g, i) => ({ id: 'default_' + i, name: g.name, faculty: g.faculty }));
    }
    // نرمال‌سازی: اگر عناصر رشته هستند، به شیء تبدیل کن
    groups = groups.map(g => {
        if (typeof g === 'string') {
            const match = (window.DEFAULT_TARGET_GROUPS || []).find(dg => dg.name === g);
            return { id: g, name: g, faculty: match ? match.faculty : '' };
        }
        return g;
    });

    // فیلتر بر اساس دانشکده
    let filtered = groups.filter(g => (g.faculty || '') === facultyName);
    // اگر هیچ گروهی برای این دانشکده پیدا نشد، همه را نشان بده
    if (filtered.length === 0) {
        filtered = groups;
    }

    // ساخت options
    let opts = `<option value="">انتخاب گروه...</option>`;
    filtered.forEach(g => {
        const gName = g.name || '';
        const gFac = g.faculty || '';
        const label = gFac ? `${escapeHtml(gName)} (${escapeHtml(gFac)})` : escapeHtml(gName);
        const isSelected = gName === selectedGroupName;
        opts += `<option value="${escapeHtml(gName)}" ${isSelected ? 'selected' : ''}>${label}</option>`;
    });
    select.innerHTML = opts;
    // تنظیم مقدار انتخاب‌شده
    if (selectedGroupName) {
        select.value = selectedGroupName;
    }
}

// وقتی دانشکده‌ی مقصد در مودال افزودن عوض می‌شود
function onAsmTargetFacultyChange() {
    const facultySelect = document.getElementById('asmTargetFaculty');
    const faculty = facultySelect ? facultySelect.value : '';
    _populateTargetGroupInline('asmTargetGroup', faculty, '');
    // به‌روزرسانی نمایش نام دانشکده در هدر مودال
    const display = document.getElementById('asmFacultyDisplay');
    if (display) {
        display.textContent = faculty ? `🎓 ${faculty}` : '🎓 —';
    }
}

// وقتی دانشکده‌ی مقصد در مودال ویرایش عوض می‌شود
function onEsmTargetFacultyChange() {
    const facultySelect = document.getElementById('esmTargetFaculty');
    const faculty = facultySelect ? facultySelect.value : '';
    // حفظ گروه انتخاب‌شده‌ی فعلی
    const groupSelect = document.getElementById('esmTargetGroup');
    const currentGroup = groupSelect ? groupSelect.value : '';
    _populateTargetGroupInline('esmTargetGroup', faculty, currentGroup);
    // به‌روزرسانی نمایش نام دانشکده
    const display = document.getElementById('esmFacultyDisplay');
    if (display) {
        display.textContent = faculty ? `🎓 ${faculty}` : '🎓 —';
    }
}

function _getAllServiceCourses() {
    const scheduleData = AppState.scheduleData || {};
    const courses = [];
    Object.keys(scheduleData).forEach(deg => {
        Object.keys(scheduleData[deg] || {}).forEach(grp => {
            (scheduleData[deg][grp] || []).forEach(c => {
                if (c.isService && c.serviceFaculty) {
                    courses.push({ course: c, degree: deg, group: grp });
                }
            });
        });
    });
    return courses;
}

// ============================================================
// محاسبه‌ی اشغال یک دانشکده‌ی مقصد در هر خانه‌ی جدول
// ============================================================

function getServiceFacultyOccupancy(facultyName) {
    const daysList = window.ACTIVE_DAYS_LIST || window.daysList || [];
    const timesList = window.timesList || [];
    const matrix = {};
    daysList.forEach(d => {
        matrix[d] = {};
        timesList.forEach(t => { matrix[d][t] = []; });
    });

    const serviceCourses = _getAllServiceCourses();
    serviceCourses.forEach(({ course: c, degree, group }) => {
        if (c.serviceFaculty !== facultyName) return;
        // جلسه‌ی اول
        if (c.day1 && c.time1) {
            if (matrix[c.day1] && matrix[c.day1][c.time1]) {
                matrix[c.day1][c.time1].push({
                    name: c.name,
                    prof: c.prof,
                    studentCount: parseInt(c.studentCount) || 0,
                    unitCount: c.unitCount,
                    degree,
                    group,
                    targetGroup: c.targetGroup || '',
                    serviceFaculty: c.serviceFaculty || '',
                    id: c.id,
                    isLab: !!c.isLab,
                    class1: c.class1,
                    class2: c.class2,
                    session: 1
                });
            }
        }
        // جلسه‌ی دوم
        if (c.day2 && c.time2) {
            if (matrix[c.day2] && matrix[c.day2][c.time2]) {
                matrix[c.day2][c.time2].push({
                    name: c.name,
                    prof: c.prof,
                    studentCount: parseInt(c.studentCount) || 0,
                    unitCount: c.unitCount,
                    degree,
                    group,
                    targetGroup: c.targetGroup || '',
                    serviceFaculty: c.serviceFaculty || '',
                    id: c.id,
                    isLab: !!c.isLab,
                    class1: c.class1,
                    class2: c.class2,
                    session: 2
                });
            }
        }
    });

    return matrix;
}

// ============================================================
// رندر کل پنل دروس سرویسی
// ============================================================

function renderServiceSchedulePanel() {
    const selector = Dom.get('serviceFacultySelect');
    const tableContainer = Dom.get('serviceScheduleDisplay');
    const summaryContainer = Dom.get('serviceSummaryDisplay');
    if (!selector || !tableContainer) return;

    // ===== به‌روزرسانی انتخابگر =====
    const faculties = AppState.serviceFacultiesDatabase || [];
    const currentValue = AppState.currentServiceFacultyForView || (faculties.length > 0 ? faculties[0] : "");

    if (!AppState.currentServiceFacultyForView || !faculties.includes(AppState.currentServiceFacultyForView)) {
        AppState.setCurrentServiceFacultyForView(currentValue);
    }

    let options = `<option value="">انتخاب دانشکده...</option>`;
    faculties.forEach(fac => {
        options += `<option value="${escapeHtml(fac)}" ${AppState.currentServiceFacultyForView === fac ? 'selected' : ''}>🎓 ${escapeHtml(fac)}</option>`;
    });
    selector.innerHTML = options;

    // اگر هیچ دانشکده‌ای تعریف نشده
    if (faculties.length === 0) {
        tableContainer.innerHTML = `<div class="info-msg" style="padding:30px; text-align:center;">
            <p style="font-size:2rem;">🎓</p>
            <p>هنوز هیچ دانشکده‌ی مقصدی تعریف نشده است.</p>
            <p style="font-size:0.85rem; color:#64748b;">
                به تب «ویرایش درس‌ها و کلاس‌ها» بروید و در بخش «🎓 مدیریت دانشکده‌های مقصد» دانشکده‌ها را اضافه کنید.
            </p>
        </div>`;
        if (summaryContainer) summaryContainer.innerHTML = "";
        return;
    }

    // اگر دانشکده‌ای انتخاب نشده
    if (!AppState.currentServiceFacultyForView) {
        tableContainer.innerHTML = `<div class="info-msg" style="padding:30px; text-align:center;">
            <p style="font-size:2rem;">👈</p>
            <p>یک دانشکده از منوی کشویی بالا انتخاب کنید.</p>
        </div>`;
        if (summaryContainer) summaryContainer.innerHTML = "";
        return;
    }

    // رندر جدول اصلی
    tableContainer.innerHTML = _renderServiceTableHTML(AppState.currentServiceFacultyForView);

    // رندر خلاصه‌ی همه‌ی دانشکده‌ها
    if (summaryContainer) {
        summaryContainer.innerHTML = _renderAllFacultiesSummaryHTML();
    }
}

// ============================================================
// رندر جدول هفتگی یک دانشکده‌ی مقصد (حالت قابل‌ویرایش — نسخه‌ی ۴.۳.۰)
// ============================================================

function _renderServiceTableHTML(facultyName) {
    const daysList = window.ACTIVE_DAYS_LIST || window.daysList || [];
    const timesList = window.timesList || [];
    const matrix = getServiceFacultyOccupancy(facultyName);

    let html = `<div class="lab-table-wrapper service-table-wrapper">
        <h3 style="text-align:center; margin:8px 0 16px; color:var(--sidebar-title);">
            🎓 برنامه‌ی هفتگی دروس سرویسی برای دانشکده‌ی ${escapeHtml(facultyName)}
        </h3>
        <table class="schedule-table lab-schedule-table service-schedule-table" id="serviceScheduleTable">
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
                // خانه‌ی خالی — قابل کلیک برای افزودن درس سرویسی جدید
                html += `<td class="lab-cell-editable service-cell-editable" onclick="openAddServiceCourseModal('${escapeJsString(facultyName)}', '${escapeJsString(day)}', '${escapeJsString(time)}')">
                    <div class="lab-empty-add">➕ زنگ خالی</div>
                </td>`;
            } else {
                occupiedCount++;
                html += `<td class="service-cell-occupied">`;
                cellCourses.forEach(c => {
                    // گروه مقصد: اگر c.targetGroup وجود دارد آن را نشان می‌دهیم، وگرنه از نام گروه استخراج می‌کنیم
                    let targetGroupDisplay = c.targetGroup || '';
                    if (!targetGroupDisplay && c.group && c.group.includes('(')) {
                        const match = c.group.match(/\(([^)]+)\)/);
                        if (match) targetGroupDisplay = match[1];
                    }

                    // نام دانشکده‌ی مقصد (نسخه‌ی ۴.۳.۶) — از serviceFaculty یا facultyName
                    const facultyDisplay = c.serviceFaculty || facultyName || '';

                    // برچسب نمایش در جدول: «نام گروه — نام دانشکده» (نسخه‌ی ۴.۳.۶)
                    let groupLabel = '';
                    if (targetGroupDisplay && facultyDisplay) {
                        groupLabel = `${targetGroupDisplay} — ${facultyDisplay}`;
                    } else if (targetGroupDisplay) {
                        groupLabel = targetGroupDisplay;
                    } else if (facultyDisplay) {
                        groupLabel = facultyDisplay;
                    }

                    const targets = groupLabel
                        ? `${c.degree} — ${c.group.split(' (')[0]} (گروه ${groupLabel})`
                        : `${c.degree} ${c.group}`;
                    const unitCount = c.unitCount ? toPersianDigits(c.unitCount) + ' واحد' : '';
                    const studentCount = c.studentCount ? toPersianDigits(c.studentCount) + ' نفر' : '';
                    const sessionLabel = c.session === 2 ? 'جلسه ۲' : 'جلسه ۱';
                    const roomInfo = c.session === 2 ? c.class2 : c.class1;
                    const labIcon = c.isLab ? '🧪 ' : '📘 ';

                    // نام درس + برچسب «نام گروه — نام دانشکده» در پرانتز (نسخه‌ی ۴.۳.۶)
                    const courseNameWithGroup = groupLabel
                        ? `${escapeHtml(c.name)} <span class="lab-target-group-tag">(${escapeHtml(groupLabel)})</span>`
                        : escapeHtml(c.name);

                    html += `<div class="lab-course-block" onclick="event.stopPropagation(); openQuickEditModalFromService('${escapeJsString(facultyName)}', '${escapeJsString(day)}', '${escapeJsString(time)}', '${escapeJsString(c.id)}', '${escapeJsString(c.degree)}', '${escapeJsString(c.group)}')">
                        <div class="lab-course-name">${labIcon}${courseNameWithGroup} <span class="lab-session-tag">${sessionLabel}</span></div>
                        <div class="lab-course-prof">👤 ${escapeHtml(c.prof || '—')}</div>
                        <div class="lab-course-meta">
                            ${unitCount ? `<span class="lab-meta-chip">${unitCount}</span>` : ''}
                            ${studentCount ? `<span class="lab-meta-chip lab-meta-students">👥 ${studentCount}</span>` : ''}
                        </div>
                        <div class="lab-course-meta">
                            <span class="lab-target">${escapeHtml(targets)}</span>
                            ${roomInfo ? `<span class="lab-target">🏛️ ${escapeHtml(roomInfo)}</span>` : ''}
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
        <span>🟣 زنگ‌های اشغال: ${toPersianDigits(occupiedCount)}</span>
        <span>⚪ زنگ‌های آزاد: ${toPersianDigits(totalSlots - occupiedCount)}</span>
        <span>📈 نرخ اشغال: ${toPersianDigits(utilizationPct)}٪</span>
    </div>`;

    html += `</div>`;
    return html;
}

// ============================================================
// باز کردن مودال افزودن درس سرویسی جدید (نسخه‌ی ۴.۳.۲ — بازطراحی‌شده)
// این مودال درس جدیدی با isService=true و serviceFaculty=facultyName می‌سازد.
// دروس سرویسی به مقطع/گروه خاصی تعلق ندارند — در یک "مقطع مجازی سرویسی" ذخیره می‌شوند.
// ============================================================

function openAddServiceCourseModal(facultyName, day, time) {
    const modal = document.getElementById('addServiceCourseModal');
    if (!modal) {
        console.error('مودال افزودن درس سرویسی پیدا نشد.');
        return;
    }

    // پر کردن فیلدهای مخفی
    if (document.getElementById('asmFacultyName')) document.getElementById('asmFacultyName').value = facultyName;
    if (document.getElementById('asmDay')) document.getElementById('asmDay').value = day;
    if (document.getElementById('asmTime')) document.getElementById('asmTime').value = time;

    // نمایش نام دانشکده
    if (document.getElementById('asmFacultyDisplay')) {
        document.getElementById('asmFacultyDisplay').textContent = `🎓 ${facultyName}`;
    }

    // نمایش روز و زمان (از روی خانه‌ای که کلیک شده)
    if (document.getElementById('asmSlotDisplay')) {
        document.getElementById('asmSlotDisplay').textContent = `${day} — ${time}`;
    }

    // پر کردن منوی استاد
    const profSelect = document.getElementById('asmProf');
    if (profSelect) {
        const sortedProfs = [...AppState.profsDatabase].sort((a, b) => a.localeCompare(b, 'fa'));
        profSelect.innerHTML = `<option value="">انتخاب استاد...</option>` +
            sortedProfs.map(p => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join('');
    }

    // پر کردن منوی نام درس — از دیتابیس دروس سرویسی قابل‌ویرایش (نسخه‌ی ۴.۳.۳)
    const courseNameSelect = document.getElementById('asmCourseName');
    if (courseNameSelect) {
        const serviceCourses = AppState.serviceCoursesDatabase || [];
        if (serviceCourses.length > 0) {
            let opts = `<option value="">انتخاب درس...</option>`;
            serviceCourses.forEach(c => {
                const unitHint = c.defaultUnitCount ? ` — ${toPersianDigits(c.defaultUnitCount)} واحد` : '';
                opts += `<option value="${escapeHtml(c.name)}" data-unit="${escapeHtml(c.defaultUnitCount || '')}">${escapeHtml(c.name)}${escapeHtml(unitHint)}</option>`;
            });
            courseNameSelect.innerHTML = opts;
        } else {
            courseNameSelect.innerHTML = `<option value="">هیچ درس سرویسی تعریف نشده</option>`;
        }
        courseNameSelect.value = '';
    }

    // پر کردن منوی دانشکده‌ی مقصد + گروه مقصد (نسخه‌ی ۴.۳.۷ — inline، قطعی)
    const targetFacultySelect = document.getElementById('asmTargetFaculty');
    if (targetFacultySelect) {
        const faculties = AppState.serviceFacultiesDatabase || [];
        const fallbackFaculties = faculties.length > 0 ? faculties : (window.DEFAULT_SERVICE_FACULTIES || []);
        targetFacultySelect.innerHTML = `<option value="">انتخاب دانشکده...</option>` +
            fallbackFaculties.map(f => `<option value="${escapeHtml(f)}" ${f === facultyName ? 'selected' : ''}>${escapeHtml(f)}</option>`).join('');
    }

    // پر کردن منوی گروه مقصد — inline، بدون وابستگی به _populateTargetGroupSelect
    _populateTargetGroupInline('asmTargetGroup', facultyName, '');

    // پر کردن منوهای روز و زمان (نسخه‌ی ۴.۳.۲ + ۴.۳.۴)
    // فقط روزهای فعال (شنبه تا چهارشنبه) — پنج‌شنبه‌ها کلاس نداریم.
    const daysList = window.ACTIVE_DAYS_LIST || window.daysList || [];
    const timesList = window.timesList || [];

    const day1Select = document.getElementById('asmDay1');
    if (day1Select) {
        day1Select.innerHTML = `<option value="">انتخاب روز...</option>` +
            daysList.map(d => `<option value="${d}" ${d === day ? 'selected' : ''}>${d}</option>`).join('');
    }
    const time1Select = document.getElementById('asmTime1');
    if (time1Select) {
        time1Select.innerHTML = `<option value="">انتخاب زمان...</option>` +
            timesList.map(t => `<option value="${t}" ${t === time ? 'selected' : ''}>${t}</option>`).join('');
    }
    const day2Select = document.getElementById('asmDay2');
    if (day2Select) {
        day2Select.innerHTML = `<option value="">(بدون جلسه دوم)</option>` +
            daysList.map(d => `<option value="${d}">${d}</option>`).join('');
    }
    const time2Select = document.getElementById('asmTime2');
    if (time2Select) {
        time2Select.innerHTML = `<option value="">(بدون جلسه دوم)</option>` +
            timesList.map(t => `<option value="${t}">${t}</option>`).join('');
    }

    // پاک کردن فیلدهای دیگر
    const unitSelect = document.getElementById('asmUnitCount');
    if (unitSelect) unitSelect.value = '3';
    const studentCountInput = document.getElementById('asmStudentCount');
    if (studentCountInput) studentCountInput.value = '';
    const isLabCheckbox = document.getElementById('asmIsLab');
    if (isLabCheckbox) isLabCheckbox.checked = false;
    const examDateInput = document.getElementById('asmExamDate');
    if (examDateInput) examDateInput.value = '';

    modal.style.display = "flex";
}

function closeAddServiceCourseModal() {
    const modal = document.getElementById('addServiceCourseModal');
    if (modal) modal.style.display = "none";
}

// ============================================================
// ذخیره‌ی درس سرویسی جدید (نسخه‌ی ۴.۳.۲ — بازطراحی‌شده)
// دروس سرویسی در یک مقطع مجازی به نام "سرویسی" و گروهی به نام "سرویس - <دانشکده‌ی مقصد>"
// ذخیره می‌شوند تا در جدول استادان هم نمایش داده شوند.
// ============================================================

async function saveNewServiceCourse() {
    // دانشکده‌ی مقصد — از منوی کشویی جدید (نسخه‌ی ۴.۳.۶)
    const targetFaculty = document.getElementById('asmTargetFaculty')?.value || '';
    const facultyName = targetFaculty || document.getElementById('asmFacultyName')?.value || '';

    // نام درس — از دیتابیس دروس سرویسی
    const courseNameSelect = document.getElementById('asmCourseName');
    const name = courseNameSelect?.value || '';

    const prof = document.getElementById('asmProf')?.value;
    const unitCount = document.getElementById('asmUnitCount')?.value || '3';

    // نام گروه مقصد (نسخه‌ی ۴.۳.۶) — از منوی کشویی وابسته به دانشکده
    const targetGroup = document.getElementById('asmTargetGroup')?.value.trim() || '';

    // تعداد دانشجو — اختیاری
    const studentCountRaw = document.getElementById('asmStudentCount')?.value.trim();
    const studentCount = studentCountRaw ? parseInt(studentCountRaw) : 0;

    // روز و زمان جلسه اول
    const day1 = document.getElementById('asmDay1')?.value || document.getElementById('asmDay')?.value || '';
    const time1 = document.getElementById('asmTime1')?.value || document.getElementById('asmTime')?.value || '';

    // روز و زمان جلسه دوم — اختیاری
    const day2 = document.getElementById('asmDay2')?.value || '';
    const time2 = document.getElementById('asmTime2')?.value || '';

    const isLab = document.getElementById('asmIsLab')?.checked;
    const examDate = document.getElementById('asmExamDate')?.value.trim() || '';

    // اعتبارسنجی
    if (!name) {
        await showMessage('لطفاً نام درس را انتخاب کنید.', 'خطا', 'error', '⚠️');
        return;
    }
    if (!facultyName) {
        await showMessage('لطفاً دانشکده‌ی مقصد را انتخاب کنید.', 'خطا', 'error', '⚠️');
        return;
    }
    if (!prof) {
        await showMessage('لطفاً استاد را انتخاب کنید.', 'خطا', 'error', '⚠️');
        return;
    }
    if (!day1 || !time1) {
        await showMessage('لطفاً روز و زمان جلسه اول را انتخاب کنید.', 'خطا', 'error', '⚠️');
        return;
    }
    if ((day2 && !time2) || (!day2 && time2)) {
        await showMessage('برای جلسه دوم، هم روز و هم زمان را انتخاب کنید (یا هر دو را خالی بگذارید).', 'خطا', 'error', '⚠️');
        return;
    }
    if (await checkTermLock()) return;

    // بررسی وجود استاد
    if (!AppState.profsDatabase.includes(prof)) {
        const confirmed = await showConfirm(
            `استاد «${prof}» در دیتابیس اساتید نیست. آیا آن را اضافه کنیم؟`,
            'استاد جدید', 'warning', '⚠️'
        );
        if (!confirmed) return;
        AppState.addProf(prof);
    }

    // مقطع و گروه مجازی برای دروس سرویسی (نسخه‌ی ۴.۳.۲ + ۴.۳.۳)
    // گروه شامل نام دانشکده‌ی مقصد و نام گروه مقصد (اگر وارد شده) می‌شود.
    const virtualDegree = window.SERVICE_VIRTUAL_DEGREE || 'سرویسی';
    let virtualGroup = `${window.SERVICE_VIRTUAL_GROUP_PREFIX || 'سرویس'} - ${facultyName}`;
    if (targetGroup) {
        virtualGroup += ` (${targetGroup})`;
    }

    // اطمینان از وجود مقطع و گروه مجازی در scheduleData
    if (!AppState.scheduleData[virtualDegree]) {
        AppState.scheduleData[virtualDegree] = {};
    }
    if (!AppState.scheduleData[virtualDegree][virtualGroup]) {
        AppState.scheduleData[virtualDegree][virtualGroup] = [];
    }

    // اگر درس آزمایشگاهی است، یک آزمایشگاه پیش‌فرض انتخاب می‌کنیم
    let class1 = '';
    let class2 = '';
    if (isLab && AppState.labsDatabase.length > 0) {
        const relatedLab = AppState.labsDatabase.find(lab =>
            lab.includes(name) || name.includes(lab.replace('آزمایشگاه ', ''))
        );
        class1 = relatedLab || AppState.labsDatabase[0];
        if (day2 && time2) class2 = class1;
    }

    const newCourse = {
        id: (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'id_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
        name: name,
        prof: prof,
        unitCount: unitCount,
        studentCount: studentCount,
        hasExercise: false,
        isLab: !!isLab,
        isFirstTime: false,
        isService: true,
        serviceFaculty: facultyName,
        targetGroup: targetGroup,  // نسخه‌ی ۴.۳.۳
        day1: day1,
        time1: time1,
        class1: class1,
        day2: day2,
        time2: time2,
        class2: class2,
        examDate: examDate,
        examTime: '',
        examLocation: ''
    };

    // بررسی تداخل اساتید
    if (typeof hasConflictForCourseData === 'function') {
        const conflict = hasConflictForCourseData(newCourse, null);
        if (conflict.has) {
            const conflictMsg = conflict.day === "اتاق" ?
                `کلاس/آزمایشگاه در ${conflict.day === 'اتاق' ? 'این زمان' : conflict.day} ساعت ${conflict.time} قبلاً رزرو شده است.` :
                `استاد در روز ${conflict.day} ساعت ${conflict.time} کلاس دیگری دارد.`;
            await showMessage(`🚨 تداخل! ${conflictMsg}`, 'تداخل زمانی', 'error', '⚠️');
            return;
        }
    }

    // افزودن درس
    AppState.addCourse(virtualDegree, virtualGroup, newCourse);

    await showMessage(
        `✅ درس «${name}» به‌عنوان درس سرویسی برای دانشکده‌ی «${facultyName}»${targetGroup ? ` (گروه ${targetGroup})` : ''} اضافه شد.`,
        'موفقیت', 'success', '✅'
    );

    closeAddServiceCourseModal();

    // به‌روزرسانی UI
    renderServiceSchedulePanel();
    if (typeof renderViewPanels === 'function') renderViewPanels();
    if (typeof renderEditPanel === 'function') renderEditPanel();
}

// ============================================================
// باز کردن مودال تخصصی ویرایش درس سرویسی (نسخه‌ی ۴.۳.۴)
// این مودال مثل مودال افزودن درس سرویسی است، ولی برای ویرایش درس موجود.
// ============================================================

function openQuickEditModalFromService(facultyName, day, time, courseId, degree, group) {
    // درس را از state پیدا کن
    const result = AppState.findCourseById(courseId);
    if (!result) {
        console.error('درس سرویسی پیدا نشد:', courseId);
        showMessage('درس مورد نظر پیدا نشد.', 'خطا', 'error', '⚠️');
        return;
    }
    const { course: c } = result;

    const modal = document.getElementById('editServiceCourseModal');
    if (!modal) {
        console.error('مودال ویرایش درس سرویسی پیدا نشد.');
        return;
    }

    // پر کردن فیلدهای مخفی
    if (document.getElementById('esmCourseId')) document.getElementById('esmCourseId').value = courseId;
    if (document.getElementById('esmFacultyName')) document.getElementById('esmFacultyName').value = c.serviceFaculty || facultyName;

    // نمایش نام دانشکده‌ی مقصد
    if (document.getElementById('esmFacultyDisplay')) {
        document.getElementById('esmFacultyDisplay').textContent = `🎓 ${c.serviceFaculty || facultyName}`;
    }

    // پر کردن منوی استاد
    const profSelect = document.getElementById('esmProf');
    if (profSelect) {
        const sortedProfs = [...AppState.profsDatabase].sort((a, b) => a.localeCompare(b, 'fa'));
        profSelect.innerHTML = `<option value="">انتخاب استاد...</option>` +
            sortedProfs.map(p => `<option value="${escapeHtml(p)}" ${p === c.prof ? 'selected' : ''}>${escapeHtml(p)}</option>`).join('');
    }

    // پر کردن منوی نام درس — از دیتابیس دروس سرویسی
    const courseNameSelect = document.getElementById('esmCourseName');
    if (courseNameSelect) {
        const serviceCourses = AppState.serviceCoursesDatabase || [];
        if (serviceCourses.length > 0) {
            let opts = `<option value="">انتخاب درس...</option>`;
            serviceCourses.forEach(sc => {
                const unitHint = sc.defaultUnitCount ? ` — ${toPersianDigits(sc.defaultUnitCount)} واحد` : '';
                opts += `<option value="${escapeHtml(sc.name)}" ${sc.name === c.name ? 'selected' : ''}>${escapeHtml(sc.name)}${escapeHtml(unitHint)}</option>`;
            });
            // اگر نام درس فعلی در دیتابیس نیست، آن را هم اضافه کن
            if (c.name && !serviceCourses.some(sc => sc.name === c.name)) {
                opts += `<option value="${escapeHtml(c.name)}" selected>${escapeHtml(c.name)} (غیر موجود در دیتابیس)</option>`;
            }
            courseNameSelect.innerHTML = opts;
        } else {
            courseNameSelect.innerHTML = `<option value="${escapeHtml(c.name || '')}" selected>${escapeHtml(c.name || '—')}</option>`;
        }
    }

    // پر کردن منوی دانشکده‌ی مقصد + گروه مقصد (نسخه‌ی ۴.۳.۷ — قطعی)
    const targetFacultySelect = document.getElementById('esmTargetFaculty');
    const courseFaculty = c.serviceFaculty || facultyName;
    if (targetFacultySelect) {
        const faculties = AppState.serviceFacultiesDatabase || [];
        const fallbackFaculties = faculties.length > 0 ? faculties : (window.DEFAULT_SERVICE_FACULTIES || []);
        targetFacultySelect.innerHTML = `<option value="">انتخاب دانشکده...</option>` +
            fallbackFaculties.map(f => `<option value="${escapeHtml(f)}" ${f === courseFaculty ? 'selected' : ''}>${escapeHtml(f)}</option>`).join('');
    }

    // پر کردن منوی گروه مقصد — استفاده از تابع مشترک
    _populateTargetGroupInline('esmTargetGroup', courseFaculty, c.targetGroup || '');

    // تنظیم مقادیر موجود
    if (document.getElementById('esmUnitCount')) document.getElementById('esmUnitCount').value = c.unitCount || '3';
    if (document.getElementById('esmStudentCount')) document.getElementById('esmStudentCount').value = c.studentCount || '';
    if (document.getElementById('esmExamDate')) document.getElementById('esmExamDate').value = c.examDate || '';
    if (document.getElementById('esmIsLab')) document.getElementById('esmIsLab').checked = !!c.isLab;

    // پر کردن منوهای روز و زمان
    const daysList = window.ACTIVE_DAYS_LIST || window.daysList || [];
    const timesList = window.timesList || [];

    const day1Select = document.getElementById('esmDay1');
    if (day1Select) {
        day1Select.innerHTML = `<option value="">انتخاب روز...</option>` +
            daysList.map(d => `<option value="${d}" ${d === c.day1 ? 'selected' : ''}>${d}</option>`).join('');
    }
    const time1Select = document.getElementById('esmTime1');
    if (time1Select) {
        time1Select.innerHTML = `<option value="">انتخاب زمان...</option>` +
            timesList.map(t => `<option value="${t}" ${t === c.time1 ? 'selected' : ''}>${t}</option>`).join('');
    }
    const day2Select = document.getElementById('esmDay2');
    if (day2Select) {
        day2Select.innerHTML = `<option value="">(بدون جلسه دوم)</option>` +
            daysList.map(d => `<option value="${d}" ${d === c.day2 ? 'selected' : ''}>${d}</option>`).join('');
    }
    const time2Select = document.getElementById('esmTime2');
    if (time2Select) {
        time2Select.innerHTML = `<option value="">(بدون جلسه دوم)</option>` +
            timesList.map(t => `<option value="${t}" ${t === c.time2 ? 'selected' : ''}>${t}</option>`).join('');
    }

    modal.style.display = "flex";
}

function closeEditServiceCourseModal() {
    const modal = document.getElementById('editServiceCourseModal');
    if (modal) modal.style.display = "none";
}

// ============================================================
// ذخیره‌ی تغییرات درس سرویسی (نسخه‌ی ۴.۳.۴)
// ============================================================

async function saveEditServiceCourse() {
    const courseId = document.getElementById('esmCourseId')?.value;
    if (!courseId) {
        await showMessage('شناسه‌ی درس پیدا نشد.', 'خطا', 'error', '⚠️');
        return;
    }

    const result = AppState.findCourseById(courseId);
    if (!result) {
        await showMessage('درس مورد نظر پیدا نشد.', 'خطا', 'error', '⚠️');
        return;
    }
    const { degree, group, index, course: c } = result;

    // مقادیر جدید از مودال
    const name = document.getElementById('esmCourseName')?.value || '';
    const prof = document.getElementById('esmProf')?.value || '';
    // دانشکده‌ی مقصد از منوی کشویی (نسخه‌ی ۴.۳.۶)
    const targetFaculty = document.getElementById('esmTargetFaculty')?.value || '';
    const targetGroup = document.getElementById('esmTargetGroup')?.value.trim() || '';
    const unitCount = document.getElementById('esmUnitCount')?.value || '3';
    const studentCountRaw = document.getElementById('esmStudentCount')?.value.trim();
    const studentCount = studentCountRaw ? parseInt(studentCountRaw) : 0;
    const day1 = document.getElementById('esmDay1')?.value || '';
    const time1 = document.getElementById('esmTime1')?.value || '';
    const day2 = document.getElementById('esmDay2')?.value || '';
    const time2 = document.getElementById('esmTime2')?.value || '';
    const isLab = document.getElementById('esmIsLab')?.checked;
    const examDate = document.getElementById('esmExamDate')?.value.trim() || '';
    const facultyName = targetFaculty || c.serviceFaculty || '';

    // اعتبارسنجی
    if (!name) {
        await showMessage('لطفاً نام درس را انتخاب کنید.', 'خطا', 'error', '⚠️');
        return;
    }
    if (!facultyName) {
        await showMessage('لطفاً دانشکده‌ی مقصد را انتخاب کنید.', 'خطا', 'error', '⚠️');
        return;
    }
    if (!prof) {
        await showMessage('لطفاً استاد را انتخاب کنید.', 'خطا', 'error', '⚠️');
        return;
    }
    if (!day1 || !time1) {
        await showMessage('لطفاً روز و زمان جلسه اول را انتخاب کنید.', 'خطا', 'error', '⚠️');
        return;
    }
    if ((day2 && !time2) || (!day2 && time2)) {
        await showMessage('برای جلسه دوم، هم روز و هم زمان را انتخاب کنید (یا هر دو را خالی بگذارید).', 'خطا', 'error', '⚠️');
        return;
    }
    if (await checkTermLock()) return;

    // بررسی وجود استاد
    if (!AppState.profsDatabase.includes(prof)) {
        const confirmed = await showConfirm(
            `استاد «${prof}» در دیتابیس اساتید نیست. آیا آن را اضافه کنیم؟`,
            'استاد جدید', 'warning', '⚠️'
        );
        if (!confirmed) return;
        AppState.addProf(prof);
    }

    // محاسبه‌ی گروه مجازی جدید (اگر targetGroup تغییر کرده)
    const virtualDegree = window.SERVICE_VIRTUAL_DEGREE || 'سرویسی';
    let newVirtualGroup = `${window.SERVICE_VIRTUAL_GROUP_PREFIX || 'سرویس'} - ${facultyName}`;
    if (targetGroup) {
        newVirtualGroup += ` (${targetGroup})`;
    }

    // اگر درس آزمایشگاهی است، کلاس را تنظیم کن
    let class1 = c.class1 || '';
    let class2 = c.class2 || '';
    if (isLab && AppState.labsDatabase.length > 0) {
        if (!class1) {
            const relatedLab = AppState.labsDatabase.find(lab =>
                lab.includes(name) || name.includes(lab.replace('آزمایشگاه ', ''))
            );
            class1 = relatedLab || AppState.labsDatabase[0];
        }
        if (day2 && time2 && !class2) class2 = class1;
    } else if (!isLab) {
        // اگر آزمایشگاهی نیست، کلاس‌ها را خالی کن
        class1 = '';
        class2 = '';
    }

    // به‌روزرسانی درس
    const updates = {
        name: name,
        prof: prof,
        unitCount: unitCount,
        studentCount: studentCount,
        isLab: !!isLab,
        isService: true,
        serviceFaculty: facultyName,
        targetGroup: targetGroup,
        day1: day1,
        time1: time1,
        class1: class1,
        day2: day2,
        time2: time2,
        class2: class2,
        examDate: examDate
    };

    // اگر گروه مجازی تغییر کرده، درس را به گروه جدید منتقل کن
    if (group !== newVirtualGroup) {
        // حذف از گروه قدیمی
        const oldCourses = AppState.scheduleData[degree][group] || [];
        const oldIndex = oldCourses.findIndex(co => co.id === courseId);
        if (oldIndex !== -1) {
            oldCourses.splice(oldIndex, 1);
        }

        // افزودن به گروه جدید
        if (!AppState.scheduleData[virtualDegree]) {
            AppState.scheduleData[virtualDegree] = {};
        }
        if (!AppState.scheduleData[virtualDegree][newVirtualGroup]) {
            AppState.scheduleData[virtualDegree][newVirtualGroup] = [];
        }

        // درس به‌روزرسانی‌شده
        const updatedCourse = { ...c, ...updates };
        AppState.scheduleData[virtualDegree][newVirtualGroup].push(updatedCourse);

        // پاک‌سازی گروه قدیمی اگر خالی شد
        if (AppState.scheduleData[degree][group].length === 0) {
            delete AppState.scheduleData[degree][group];
        }
    } else {
        // فقط به‌روزرسانی
        AppState.updateCourseById(degree, group, courseId, updates);
    }

    await showMessage(
        `✅ درس «${name}» با موفقیت به‌روزرسانی شد.`,
        'موفقیت', 'success', '✅'
    );

    closeEditServiceCourseModal();

    // به‌روزرسانی UI
    renderServiceSchedulePanel();
    if (typeof renderViewPanels === 'function') renderViewPanels();
    if (typeof renderEditPanel === 'function') renderEditPanel();
}

// ============================================================
// حذف درس سرویسی از مودال ویرایش (نسخه‌ی ۴.۳.۴)
// ============================================================

async function deleteServiceCourseFromEditModal() {
    const courseId = document.getElementById('esmCourseId')?.value;
    if (!courseId) return;

    const result = AppState.findCourseById(courseId);
    if (!result) return;
    const { degree, group, course: c } = result;

    const confirmed = await showConfirm(
        `آیا از حذف درس «${c.name}» مطمئن هستید؟`,
        'تأیید حذف', 'warning', '⚠️'
    );
    if (!confirmed) return;

    AppState.deleteCourseById(degree, group, courseId);

    await showMessage(`✅ درس «${c.name}» حذف شد.`, 'موفقیت', 'success', '✅');

    closeEditServiceCourseModal();

    // به‌روزرسانی UI
    renderServiceSchedulePanel();
    if (typeof renderViewPanels === 'function') renderViewPanels();
    if (typeof renderEditPanel === 'function') renderEditPanel();
}

// ============================================================
// رندر خلاصه‌ی همه‌ی دانشکده‌های مقصد
// ============================================================

function _renderAllFacultiesSummaryHTML() {
    const faculties = AppState.serviceFacultiesDatabase || [];
    if (faculties.length === 0) return "";

    const daysList = window.ACTIVE_DAYS_LIST || window.daysList || [];
    const timesList = window.timesList || [];

    let html = `<h4 style="margin:30px 0 12px; text-align:center; color:var(--sidebar-title);">📋 خلاصه‌ی اشغال همه‌ی دانشکده‌های مقصد</h4>`;
    html += `<table class="lab-summary-table service-summary-table"><thead><tr>
        <th>دانشکده‌ی مقصد</th>
        <th>تعداد درس‌ها</th>
        <th>زنگ‌های اشغال</th>
        <th>نرخ اشغال</th>
        <th>جزئیات روزها</th>
    </tr></thead><tbody>`;

    faculties.forEach(fac => {
        const matrix = getServiceFacultyOccupancy(fac);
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

        html += `<tr style="cursor:pointer;" onclick="selectServiceFacultyFromSummary('${escapeJsString(fac)}')">
            <td><strong>🎓 ${escapeHtml(fac)}</strong></td>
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
// انتخاب دانشکده از جدول خلاصه
// ============================================================

function selectServiceFacultyFromSummary(facultyName) {
    AppState.setCurrentServiceFacultyForView(facultyName);
    const selector = Dom.get('serviceFacultySelect');
    if (selector) selector.value = facultyName;
    renderServiceSchedulePanel();

    const table = document.getElementById('serviceScheduleTable');
    if (table) table.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ============================================================
// انتخاب از منوی کشویی
// ============================================================

function onServiceFacultySelectChange() {
    const selector = Dom.get('serviceFacultySelect');
    if (!selector) return;
    AppState.setCurrentServiceFacultyForView(selector.value);
    renderServiceSchedulePanel();
}

// ============================================================
// گوش دادن به رویدادها
// ============================================================

if (typeof EventBusInstance !== 'undefined') {
    EventBusInstance.on('termLoaded', () => {
        if (typeof renderServiceSchedulePanel === 'function') {
            window.safeSchedule(renderServiceSchedulePanel, 'serviceSchedulePanel');
        }
    });
    EventBusInstance.on('course:added', () => {
        if (typeof renderServiceSchedulePanel === 'function') {
            window.safeSchedule(renderServiceSchedulePanel, 'serviceSchedulePanel');
        }
    });
    EventBusInstance.on('course:updated', () => {
        if (typeof renderServiceSchedulePanel === 'function') {
            window.safeSchedule(renderServiceSchedulePanel, 'serviceSchedulePanel');
        }
    });
    EventBusInstance.on('course:deleted', () => {
        if (typeof renderServiceSchedulePanel === 'function') {
            window.safeSchedule(renderServiceSchedulePanel, 'serviceSchedulePanel');
        }
    });
    EventBusInstance.on('dataLoaded', () => {
        if (typeof renderServiceSchedulePanel === 'function') {
            window.safeSchedule(renderServiceSchedulePanel, 'serviceSchedulePanel');
        }
    });
}

// ============================================================
// صادرات به window
// ============================================================

if (typeof window !== 'undefined') {
    window.renderServiceSchedulePanel = renderServiceSchedulePanel;
    window.getServiceFacultyOccupancy = getServiceFacultyOccupancy;
    window.onServiceFacultySelectChange = onServiceFacultySelectChange;
    window.selectServiceFacultyFromSummary = selectServiceFacultyFromSummary;
    window.openAddServiceCourseModal = openAddServiceCourseModal;
    window.closeAddServiceCourseModal = closeAddServiceCourseModal;
    window.saveNewServiceCourse = saveNewServiceCourse;
    window.openQuickEditModalFromService = openQuickEditModalFromService;
    window.closeEditServiceCourseModal = closeEditServiceCourseModal;
    window.saveEditServiceCourse = saveEditServiceCourse;
    window.deleteServiceCourseFromEditModal = deleteServiceCourseFromEditModal;
    window.onAsmTargetFacultyChange = onAsmTargetFacultyChange;
    window.onEsmTargetFacultyChange = onEsmTargetFacultyChange;
}
