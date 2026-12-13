// ============================================================
// EXAM - مدیریت امتحانات (نسخه ۶.۱ - فقط نمایش و ویرایش دستی)
// ============================================================
// تغییرات نسبت به نسخه‌ی قبل:
//   • تابع getWeekdayName به getWeekdayNameFromDate تغییر نام یافت
//     (این نسخه یک شیء persianDate می‌گیرد، در حالی که getWeekdayName
//     در helpers.js یک رشته‌ی تاریخ می‌گیرد).
//   • حذف تابع تکراری formatDateForWord (حالا فقط در config.js تعریف می‌شود).
//   • حذف متغیر مرده _schedulerResults.

// ===== تابع نرمال‌سازی نام درس =====
function normalizeCourseName(name) {
    if (!name) return '';
    let normalized = name.replace(/\s*\([^)]*\)\s*$/, '');
    return normalized.trim();
}

// ===== تابع کمکی برای دریافت نام روز هفته (ورودی: شیء persianDate) =====
// توجه: تابع getWeekdayName در helpers.js رشته‌ی تاریخ می‌گیرد؛ اینجا برای شیء persianDate است.
function getWeekdayNameFromDate(pDate) {
    const dayNumber = pDate.day();
    const adjusted = (dayNumber + 6) % 7;
    const days = ["شنبه", "یک‌شنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنج‌شنبه", "جمعه"];
    return days[adjusted] || "";
}

// ============================================================
// کنترل نشانگر بارگذاری
// ============================================================

function showLoading(show) {
    const overlay = document.getElementById('loadingOverlay');
    if (!overlay) return;
    if (show) {
        overlay.style.display = 'flex';
        const progressBar = document.getElementById('loadingProgressBar');
        if (progressBar) {
            progressBar.style.width = '0%';
            let progress = 0;
            if (overlay._interval) clearInterval(overlay._interval);
            overlay._interval = setInterval(() => {
                progress += Math.random() * 15;
                if (progress > 95) progress = 95;
                progressBar.style.width = progress + '%';
            }, 200);
        }
    } else {
        if (overlay._interval) {
            clearInterval(overlay._interval);
            delete overlay._interval;
        }
        const progressBar = document.getElementById('loadingProgressBar');
        if (progressBar) progressBar.style.width = '100%';
        setTimeout(() => {
            overlay.style.display = 'none';
        }, 300);
    }
}

function updateLoadingProgress(percent) {
    const progressBar = document.getElementById('loadingProgressBar');
    if (progressBar) {
        progressBar.style.width = Math.min(percent, 95) + '%';
    }
}

// ============================================================
// رندر برنامه امتحانات (ثبت‌شده)
// ============================================================

function renderExamSchedule() {
    const container = Dom.get('examScheduleDisplay');
    if (!container) return;

    let examCourses = [];
    const scheduleData = AppState.scheduleData;

    Object.keys(scheduleData).forEach(deg => {
        Object.keys(scheduleData[deg]).forEach(grp => {
            (scheduleData[deg][grp] || []).forEach(c => {
                if (c.examDate && c.examTime) {
                    examCourses.push({
                        id: c.id,
                        degree: deg,
                        group: grp,
                        name: c.name,
                        prof: c.prof || "نامشخص",
                        examDate: c.examDate,
                        examTime: c.examTime,
                        examLocation: c.examLocation || "تعیین نشده"
                    });
                }
            });
        });
    });

    if (examCourses.length === 0) {
        container.innerHTML = `<div class="info-msg">هیچ امتحانی برنامه‌ریزی نشده است.</div>`;
        return;
    }

    examCourses.sort((a, b) => {
        const aParsed = parseExamDate(a.examDate);
        const bParsed = parseExamDate(b.examDate);
        if (!aParsed || !bParsed) return 0;
        const dateA = new persianDate([aParsed.year, aParsed.month, aParsed.day]);
        const dateB = new persianDate([bParsed.year, bParsed.month, bParsed.day]);
        return dateA.valueOf() - dateB.valueOf();
    });

    const grouped = {};
    examCourses.forEach(item => {
        const parsed = parseExamDate(item.examDate);
        if (!parsed) return;
        const dateKey = `${parsed.year}/${String(parsed.month).padStart(2,'0')}/${String(parsed.day).padStart(2,'0')}`;
        if (!grouped[dateKey]) grouped[dateKey] = [];
        grouped[dateKey].push(item);
    });

    const sortedDates = Object.keys(grouped).sort((a, b) => {
        const aParsed = parseExamDate(a);
        const bParsed = parseExamDate(b);
        if (!aParsed || !bParsed) return 0;
        const dateA = new persianDate([aParsed.year, aParsed.month, aParsed.day]);
        const dateB = new persianDate([bParsed.year, bParsed.month, bParsed.day]);
        return dateA.valueOf() - dateB.valueOf();
    });

    let html = "";

    sortedDates.forEach((dateKey, index) => {
        const items = grouped[dateKey];
        const parsed = parseExamDate(dateKey);
        if (!parsed) return;

        const pDate = new persianDate([parsed.year, parsed.month, parsed.day]);
        const dayName = getWeekdayNameFromDate(pDate);
        const persianDateStr = formatDateForWord(dateKey);

        html += `<div style="margin-top: ${index > 0 ? '30px' : '0'}; margin-bottom: 10px;">`;
        html += `<span class="badge badge-day" style="font-size:0.9rem; padding:6px 14px; display:inline-block; margin-bottom:8px;">
            📌 ${dayName} ${persianDateStr}
        </span>`;

        html += `<table class="schedule-table" style="margin-top:0;">
            <thead>
                <tr>
                    <th style="width:15%;">گروه درسی</th>
                    <th style="width:18%;">تاریخ امتحان</th>
                    <th style="width:22%;">نام درس</th>
                    <th style="width:18%;">استاد</th>
                    <th style="width:12%;">ساعت شروع</th>
                    <th style="width:15%;">مکان امتحان</th>
                </tr>
            </thead>
            <tbody>`;

        items.sort((a, b) => window.timesList.indexOf(a.examTime) - window.timesList.indexOf(b.examTime));

        items.forEach(item => {
            const startTime = item.examTime.split(" تا ")[0];
            const groupDisplay = `${escapeHtml(item.degree)} - ${escapeHtml(item.group)}`;
            html += `<tr>
                <td>${groupDisplay}</td>
                <td>${formatDateForWord(item.examDate)}</td>
                <td><b>${escapeHtml(item.name)}</b></td>
                <td>${escapeHtml(item.prof)}</td>
                <td>${escapeHtml(startTime)}</td>
                <td>${escapeHtml(item.examLocation)}</td>
            </tr>`;
        });

        html += `</tbody></table>`;
        html += `</div>`;
    });

    container.innerHTML = html;
}

// ============================================================
// توابع کمکی (مودال ویرایش سریع، تنظیمات، ...)
// ============================================================

function generateExamDateSelect(courseId, currentDate) {
    return `<input type="text" class="editable-input" value="${escapeHtml(currentDate || '')}" placeholder="۱۴۰۳/۰۱/۱۵" onchange="updateCourseFieldById('${courseId}', 'examDate', this.value)" style="text-align:center; width:100%;">`;
}

function generateExamTimeSelect(courseId, currentTime) {
    let html = `<select class="editable-input" onchange="updateCourseFieldById('${courseId}', 'examTime', this.value)">`;
    html += `<option value="">انتخاب ساعت</option>`;
    const startTimes = ["۷:۳۰", "۹:۰۰", "۱۰:۳۰", "۱۳:۰۰", "۱۴:۳۰", "۱۶:۰۰"];
    const endTimes = ["۸:۴۵", "۱۰:۱۵", "۱۱:۴۵", "۱۴:۱۵", "۱۵:۴۵", "۱۷:۱۵"];
    startTimes.forEach((t, i) => {
        const fullTime = t + " تا " + endTimes[i];
        const selected = (fullTime === currentTime) ? 'selected' : '';
        html += `<option value="${fullTime}" ${selected}>${t}</option>`;
    });
    html += `</select>`;
    return html;
}

function populateQuickEditDateSelects() {
    const yearSelect = document.getElementById('qmExamYear');
    const monthSelect = document.getElementById('qmExamMonth');
    const daySelect = document.getElementById('qmExamDay');

    if (!yearSelect || !monthSelect || !daySelect) return;

    const examStartDate = AppState.examStartDate;
    const examEndDate = AppState.examEndDate;

    if (examStartDate && examEndDate) {
        const startParsed = parseExamDate(examStartDate);
        const endParsed = parseExamDate(examEndDate);
        if (!startParsed || !endParsed) {
            setDefaultDateSelects(yearSelect, monthSelect);
            updateQuickEditDays();
            yearSelect.onchange = updateQuickEditDays;
            monthSelect.onchange = updateQuickEditDays;
            return;
        }

        try {
            const startDate = new persianDate([startParsed.year, startParsed.month, startParsed.day]);
            const endDate = new persianDate([endParsed.year, endParsed.month, endParsed.day]);

            const startYear = startDate.year();
            const endYear = endDate.year();
            const years = [];
            for (let y = startYear; y <= endYear; y++) {
                years.push(y);
            }

            yearSelect.innerHTML = `<option value="">سال</option>`;
            years.forEach(y => {
                const selected = (y === startDate.year()) ? 'selected' : '';
                yearSelect.innerHTML += `<option value="${y}" ${selected}>${toPersianDigits(y)}</option>`;
            });

            const currentYear = parseInt(yearSelect.value) || startDate.year();
            const availableMonths = getMonthsForYear(currentYear, startDate, endDate);

            monthSelect.innerHTML = `<option value="">ماه</option>`;
            availableMonths.forEach(m => {
                const selected = (m === startDate.month()) ? 'selected' : '';
                monthSelect.innerHTML += `<option value="${m}" ${selected}>${toPersianDigits(m)}</option>`;
            });

            yearSelect.value = startDate.year();
            monthSelect.value = startDate.month();

            updateQuickEditDays();

            yearSelect.onchange = function() {
                const selectedYear = parseInt(this.value);
                if (selectedYear) {
                    const newMonths = getMonthsForYear(selectedYear, startDate, endDate);
                    monthSelect.innerHTML = `<option value="">ماه</option>`;
                    newMonths.forEach(m => {
                        const selected = (m === startDate.month()) ? 'selected' : '';
                        monthSelect.innerHTML += `<option value="${m}" ${selected}>${toPersianDigits(m)}</option>`;
                    });
                    if (newMonths.length > 0 && !newMonths.includes(parseInt(monthSelect.value))) {
                        monthSelect.value = newMonths[0];
                    }
                    updateQuickEditDays();
                }
            };

            monthSelect.onchange = function() {
                updateQuickEditDays();
            };

        } catch (e) {
            setDefaultDateSelects(yearSelect, monthSelect);
        }
    } else {
        setDefaultDateSelects(yearSelect, monthSelect);
        updateQuickEditDays();
        yearSelect.onchange = updateQuickEditDays;
        monthSelect.onchange = updateQuickEditDays;
    }
}

function getMonthsForYear(year, startDate, endDate) {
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

function setDefaultDateSelects(yearSelect, monthSelect) {
    yearSelect.innerHTML = `<option value="">سال</option>`;
    for (let y = 1400; y <= 1415; y++) {
        yearSelect.innerHTML += `<option value="${y}">${toPersianDigits(y)}</option>`;
    }

    monthSelect.innerHTML = `<option value="">ماه</option>`;
    for (let m = 1; m <= 12; m++) {
        monthSelect.innerHTML += `<option value="${m}">${toPersianDigits(m)}</option>`;
    }
}

function updateQuickEditDays() {
    const year = parseInt(document.getElementById('qmExamYear').value) || 1400;
    const month = parseInt(document.getElementById('qmExamMonth').value) || 1;
    const daySelect = document.getElementById('qmExamDay');
    if (!daySelect) return;

    const pDate = new persianDate([year, month, 1]);
    const daysInMonth = pDate.daysInMonth();

    daySelect.innerHTML = `<option value="">روز</option>`;
    for (let d = 1; d <= daysInMonth; d++) {
        daySelect.innerHTML += `<option value="${d}">${toPersianDigits(d)}</option>`;
    }
}

function populateDateSelects() {
    function yearOptions(start, end) {
        let html = `<option value="">سال</option>`;
        for (let y = start; y <= end; y++) {
            html += `<option value="${y}">${toPersianDigits(y)}</option>`;
        }
        return html;
    }

    const examStartYear = document.getElementById('examStartYear');
    const examEndYear = document.getElementById('examEndYear');
    const examStartMonth = document.getElementById('examStartMonth');
    const examEndMonth = document.getElementById('examEndMonth');
    const examStartDay = document.getElementById('examStartDay');
    const examEndDay = document.getElementById('examEndDay');

    if (examStartYear) examStartYear.innerHTML = yearOptions(1400, 1410);
    if (examEndYear) examEndYear.innerHTML = yearOptions(1400, 1410);

    let monthHtml = `<option value="">ماه</option>`;
    for (let m = 1; m <= 12; m++) {
        monthHtml += `<option value="${m}">${toPersianDigits(m)}</option>`;
    }
    if (examStartMonth) examStartMonth.innerHTML = monthHtml;
    if (examEndMonth) examEndMonth.innerHTML = monthHtml;

    updateDaysForMonth("examStartYear", "examStartMonth", "examStartDay");
    updateDaysForMonth("examEndYear", "examEndMonth", "examEndDay");

    if (examStartYear) examStartYear.onchange = () => updateDaysForMonth("examStartYear", "examStartMonth", "examStartDay");
    if (examStartMonth) examStartMonth.onchange = () => updateDaysForMonth("examStartYear", "examStartMonth", "examStartDay");
    if (examEndYear) examEndYear.onchange = () => updateDaysForMonth("examEndYear", "examEndMonth", "examEndDay");
    if (examEndMonth) examEndMonth.onchange = () => updateDaysForMonth("examEndYear", "examEndMonth", "examEndDay");

    const examStartDate = AppState.examStartDate;
    const examEndDate = AppState.examEndDate;
    const examRangeStatus = document.getElementById('examRangeStatus');

    if (examStartDate && examEndDate) {
        const startParsed = parseExamDate(examStartDate);
        const endParsed = parseExamDate(examEndDate);
        if (startParsed && endParsed) {
            try {
                if (examStartYear) examStartYear.value = startParsed.year;
                if (examStartMonth) examStartMonth.value = startParsed.month;
                updateDaysForMonth("examStartYear", "examStartMonth", "examStartDay");
                if (examStartDay) examStartDay.value = startParsed.day;

                if (examEndYear) examEndYear.value = endParsed.year;
                if (examEndMonth) examEndMonth.value = endParsed.month;
                updateDaysForMonth("examEndYear", "examEndMonth", "examEndDay");
                if (examEndDay) examEndDay.value = endParsed.day;

                if (examRangeStatus) examRangeStatus.innerHTML = `✅ بازه فعلی: ${examStartDate} تا ${examEndDate}`;
            } catch(e) {
                console.error("خطا در تنظیم مقادیر بازه:", e);
            }
        } else {
            if (examRangeStatus) examRangeStatus.innerHTML = "⚠️ فرمت تاریخ ذخیره‌شده نامعتبر است. دوباره تنظیم کنید.";
        }
    } else {
        if (examRangeStatus) examRangeStatus.innerHTML = "⚠️ هیچ بازه‌ای ذخیره نشده است.";
    }
}

function updateDaysForMonth(yearId, monthId, dayId) {
    const year = parseInt(document.getElementById(yearId)?.value) || 1400;
    const month = parseInt(document.getElementById(monthId)?.value) || 1;
    const daySelect = document.getElementById(dayId);
    if (!daySelect) return;

    const pDate = new persianDate([year, month, 1]);
    const daysInMonth = pDate.daysInMonth();

    daySelect.innerHTML = `<option value="">روز</option>`;
    for (let d = 1; d <= daysInMonth; d++) {
        daySelect.innerHTML += `<option value="${d}">${toPersianDigits(d)}</option>`;
    }
}

function getPersianDateFromSelects(yearId, monthId, dayId) {
    const year = parseInt(document.getElementById(yearId)?.value);
    const month = parseInt(document.getElementById(monthId)?.value);
    const day = parseInt(document.getElementById(dayId)?.value);
    if (!year || !month || !day) return null;
    try {
        return new persianDate([year, month, day]);
    } catch(e) { return null; }
}

function formatPersianDate(pDate) {
    if (!pDate) return "";
    return `${pDate.year()}/${String(pDate.month()).padStart(2,'0')}/${String(pDate.date()).padStart(2,'0')}`;
}

async function exportExamScheduleWord() {
    let allExamCourses = [];
    const scheduleData = AppState.scheduleData;

    Object.keys(scheduleData).forEach(deg => {
        Object.keys(scheduleData[deg]).forEach(grp => {
            (scheduleData[deg][grp] || []).forEach(c => {
                if (c.examDate && c.examTime) {
                    allExamCourses.push({
                        id: c.id,
                        degree: deg,
                        group: grp,
                        name: c.name,
                        prof: c.prof || "نامشخص",
                        examDate: c.examDate,
                        examTime: c.examTime,
                        examLocation: c.examLocation || "تعیین نشده"
                    });
                }
            });
        });
    });

    if (allExamCourses.length === 0) {
        await showMessage("هیچ درسی با تاریخ و ساعت امتحان مشخص وجود ندارد.", "خطا", "error", "⚠️");
        return;
    }

    allExamCourses.sort((a, b) => {
        const aParsed = parseExamDate(a.examDate);
        const bParsed = parseExamDate(b.examDate);
        if (!aParsed || !bParsed) return 0;
        const dateA = new persianDate([aParsed.year, aParsed.month, aParsed.day]);
        const dateB = new persianDate([bParsed.year, bParsed.month, bParsed.day]);
        return dateA.valueOf() - dateB.valueOf();
    });

    const groupedByDate = {};
    allExamCourses.forEach(item => {
        const parsed = parseExamDate(item.examDate);
        if (!parsed) return;
        const dateKey = `${parsed.year}-${String(parsed.month).padStart(2,'0')}-${String(parsed.day).padStart(2,'0')}`;
        if (!groupedByDate[dateKey]) groupedByDate[dateKey] = [];
        groupedByDate[dateKey].push(item);
    });

    const sortedDates = Object.keys(groupedByDate).sort((a, b) => {
        const aParsed = parseExamDate(a);
        const bParsed = parseExamDate(b);
        if (!aParsed || !bParsed) return 0;
        const dateA = new persianDate([aParsed.year, aParsed.month, aParsed.day]);
        const dateB = new persianDate([bParsed.year, bParsed.month, bParsed.day]);
        return dateA.valueOf() - dateB.valueOf();
    });

    let html = `<h2 style="text-align:center;">📅 برنامه‌ی امتحانات پایان ترم</h2>
        <p style="text-align:center;">دانشکده ${escapeHtml(AppState.facultyName)} - ترم ${escapeHtml(AppState.currentTerm)}</p>`;

    sortedDates.forEach((dateKey, index) => {
        const courses = groupedByDate[dateKey];
        const parsed = parseExamDate(dateKey);
        if (!parsed) return;

        const persianDateStr = formatDateForWord(dateKey);
        const pDate = new persianDate([parsed.year, parsed.month, parsed.day]);
        const dayName = getWeekdayNameFromDate(pDate);

        const pageBreak = index > 0 ? 'page-break-before: always;' : '';

        html += `<div style="${pageBreak} margin-top:20px;">`;
        html += `<h3 style="color:#0b3b5f; background:#f2f2f2; padding:8px; border-radius:4px;">📌 ${dayName} ${persianDateStr}</h3>`;

        html += `<table style="width:100%; border-collapse:collapse; margin-top:10px; direction:rtl;">
            <thead>
                <tr>
                    <th style="border:1px solid #000; padding:8px; text-align:center; background:#e8e8e8; width:15%;">گروه درسی</th>
                    <th style="border:1px solid #000; padding:8px; text-align:center; background:#e8e8e8; width:15%;">تاریخ امتحان</th>
                    <th style="border:1px solid #000; padding:8px; text-align:center; background:#e8e8e8; width:25%;">نام درس</th>
                    <th style="border:1px solid #000; padding:8px; text-align:center; background:#e8e8e8; width:20%;">استاد</th>
                    <th style="border:1px solid #000; padding:8px; text-align:center; background:#e8e8e8; width:10%;">ساعت شروع</th>
                    <th style="border:1px solid #000; padding:8px; text-align:center; background:#e8e8e8; width:15%;">مکان امتحان</th>
                </tr>
            </thead>
            <tbody>`;

        courses.sort((a, b) => window.timesList.indexOf(a.examTime) - window.timesList.indexOf(b.examTime));

        courses.forEach(item => {
            const startTime = item.examTime.split(" تا ")[0];
            const groupDisplay = `${escapeHtml(item.degree)} - ${escapeHtml(item.group)}`;
            html += `<tr>
                <td style="border:1px solid #000; padding:8px; text-align:center;">${groupDisplay}</td>
                <td style="border:1px solid #000; padding:8px; text-align:center;" dir="ltr">${formatDateForWord(item.examDate)}</td>
                <td style="border:1px solid #000; padding:8px; text-align:center;"><b>${escapeHtml(item.name)}</b></td>
                <td style="border:1px solid #000; padding:8px; text-align:center;">${escapeHtml(item.prof)}</td>
                <td style="border:1px solid #000; padding:8px; text-align:center;">${escapeHtml(startTime)}</td>
                <td style="border:1px solid #000; padding:8px; text-align:center;">${escapeHtml(item.examLocation)}</td>
            </tr>`;
        });

        html += `</tbody></table>`;
        html += `</div>`;
    });

    const doc = generateWordDocumentBytes(html);
    const fileName = getFileNameWithTermAndDate("برنامه_امتحانات", 'doc');
    await saveWordFile(doc, fileName);
}

async function saveExamRange() {
    const startYear = document.getElementById('examStartYear')?.value;
    const startMonth = document.getElementById('examStartMonth')?.value;
    const startDay = document.getElementById('examStartDay')?.value;
    const endYear = document.getElementById('examEndYear')?.value;
    const endMonth = document.getElementById('examEndMonth')?.value;
    const endDay = document.getElementById('examEndDay')?.value;

    if (!startYear || !startMonth || !startDay || !endYear || !endMonth || !endDay) {
        await showMessage("لطفاً تاریخ شروع و پایان را کامل انتخاب کنید.", "خطا", "error", "⚠️");
        return;
    }

    const startDate = new persianDate([parseInt(startYear), parseInt(startMonth), parseInt(startDay)]);
    const endDate = new persianDate([parseInt(endYear), parseInt(endMonth), parseInt(endDay)]);

    if (!startDate || !endDate) {
        await showMessage("تاریخ وارد شده معتبر نیست.", "خطا", "error", "⚠️");
        return;
    }

    if (startDate.valueOf() > endDate.valueOf()) {
        await showMessage("تاریخ شروع نباید از تاریخ پایان بزرگ‌تر باشد.", "خطا", "error", "⚠️");
        return;
    }

    const examStartDate = startDate.format("YYYY/MM/DD");
    const examEndDate = endDate.format("YYYY/MM/DD");

    AppState.setExamRange(examStartDate, examEndDate);
    await persistAllData();

    const examRangeStatus = document.getElementById('examRangeStatus');
    if (examRangeStatus) {
        examRangeStatus.innerHTML = `✅ بازه ذخیره شد: ${examStartDate} تا ${examEndDate}`;
    }
    await showMessage("بازه‌ی امتحانات با موفقیت ذخیره شد.", "موفقیت", "success", "✅");

    populateDateSelects();
    populateQuickEditDateSelects();
}

// ============================================================
// صادرات به window
// ============================================================

if (typeof window !== 'undefined') {
    window.renderExamSchedule = renderExamSchedule;
    window.generateExamDateSelect = generateExamDateSelect;
    window.generateExamTimeSelect = generateExamTimeSelect;
    window.populateQuickEditDateSelects = populateQuickEditDateSelects;
    window.setDefaultDateSelects = setDefaultDateSelects;
    window.updateQuickEditDays = updateQuickEditDays;
    window.populateDateSelects = populateDateSelects;
    window.updateDaysForMonth = updateDaysForMonth;
    window.getPersianDateFromSelects = getPersianDateFromSelects;
    window.formatPersianDate = formatPersianDate;
    window.exportExamScheduleWord = exportExamScheduleWord;
    window.saveExamRange = saveExamRange;
    window.showLoading = showLoading;
    window.updateLoadingProgress = updateLoadingProgress;
    window.getWeekdayNameFromDate = getWeekdayNameFromDate;
    window.normalizeCourseName = normalizeCourseName;
}
