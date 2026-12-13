// ============================================================
// EXPORT - خروجی‌ها (نسخه ۳.۱.۱ پاک‌سازی‌شده)
// ============================================================
// تغییرات:
//   • حذف تابع تکراری formatDateForWord (حالا فقط در config.js تعریف می‌شود).
//   • console.log پایان فایل فعلا نگه داشته شده (در نسخه‌ی نهایی production حذف شود).

// ===== توابع کمکی تاریخ نام فایل =====
function getTodayShamsiForFileName() {
    const pDate = new persianDate();
    const year = pDate.year();
    const month = String(pDate.month()).padStart(2, '0');
    const day = String(pDate.date()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function getFileNameWithTermAndDate(baseName, extension) {
    const term = AppState.currentTerm || "بدون_ترم";
    const date = getTodayShamsiForFileName();
    const safeBaseName = baseName.replace(/[\\/:*?"<>|]/g, '_');
    const safeTerm = term.replace(/[\\/:*?"<>|]/g, '_');
    return `${safeBaseName}_${safeTerm}_${date}.${extension}`;
}

function cleanHtmlForWord(htmlString) {
    let cleaned = htmlString;
    cleaned = cleaned.replace(/<details[^>]*>[\s\S]*?<\/details>/g, '');
    cleaned = cleaned.replace(/<summary[^>]*>[\s\S]*?<\/summary>/g, '');
    cleaned = cleaned.replace(/<button[^>]*>[\s\S]*?<\/button>/g, '');
    cleaned = cleaned.replace(/<input[^>]*>/g, '');
    cleaned = cleaned.replace(/onclick\s*=\s*["'][^"']*["']/g, '');
    cleaned = cleaned.replace(/➕\s*زنگ\s*خالی/g, '');
    cleaned = cleaned.replace(/➕/g, '');
    cleaned = cleaned.replace(/<[^>]*class="[^"]*empty-slot[^"]*"[^>]*>.*?<\/[^>]*>/gs, '');
    cleaned = cleaned.replace(/[\u{1F600}-\u{1F6FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{1F300}-\u{1F5FF}\u{1F200}-\u{1F2FF}\u{1F100}-\u{1F1FF}\u{1F000}-\u{1F02F}\u{1F0A0}-\u{1F0FF}\u{1F0F0}-\u{1F0FF}]/gu, '');
    cleaned = cleaned.replace(/>\s+</g, '><');
    return cleaned.trim();
}

function generateWordDocumentBytes(htmlContent) {
    return `<!DOCTYPE html>
    <html xmlns:o='urn:schemas-microsoft-com:office:office'
          xmlns:w='urn:schemas-microsoft-com:office:word'
          xmlns='http://www.w3.org/TR/REC-html40'>
    <head><meta charset='utf-8'><title>برنامه درسی</title>
    <style>
        @page Section1 { size: 11.0in 8.5in; mso-page-orientation: landscape; margin: 0.5in 0.5in 0.5in 0.5in; }
        div.Section1 { page: Section1; }
        body {
            font-family: 'Calibri', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Vazirmatn', 'B Nazanin', Arial, sans-serif;
            direction: rtl;
            text-align: right;
            font-size: 11pt;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 10px;
            font-family: 'Calibri', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Vazirmatn', 'B Nazanin', Arial, sans-serif;
            font-size: 10pt;
        }
        th, td {
            border: 1px solid #000;
            padding: 6px 8px;
            text-align: center;
            font-size: 10pt;
        }
        th {
            background-color: #e8e8e8;
            font-weight: bold;
        }
        .course-item {
            margin: 2px 0;
            padding: 3px;
            border: 1px solid #ccc;
            border-radius: 4px;
            text-align: right;
        }
        .course-prof {
            font-size: 8pt;
            color: #555;
            display: block;
        }
        .header-title {
            text-align: center;
            font-size: 16pt;
            font-weight: bold;
            border-bottom: 3px double #000;
            padding-bottom: 10px;
            margin-bottom: 10px;
        }
        .sub-title {
            text-align: center;
            font-size: 12pt;
            margin-bottom: 15px;
            color: #555;
        }
        .prof-container {
            margin-top: 20px;
            page-break-inside: avoid;
        }
        .prof-container h2 {
            color: #0b3b5f;
            text-align: center;
            font-size: 16pt;
            border-bottom: 2px solid #0b3b5f;
            padding-bottom: 8px;
            margin-bottom: 15px;
        }
        .day-report {
            margin-bottom: 20px;
        }
        .day-report h4 {
            color: #b45309;
            margin: 10px 0 5px 0;
        }
        table {
            page-break-inside: auto;
        }
        tr {
            page-break-inside: avoid;
        }
        thead {
            display: table-header-group;
        }
    </style>
    </head>
    <body><div class="Section1">${htmlContent}</div></body>
    </html>`;
}

// ===== خروجی استاد تکی =====
async function exportSingleProfWord(profName) {
    if (!profName) {
        await showMessage("استاد انتخاب نشده", "خطا", "error", "⚠️");
        return;
    }
    const profSelect = document.getElementById("profSelect");
    if (profSelect) profSelect.value = profName;
    renderProfSchedule(true);
    const cleaned = cleanHtmlForWord(document.getElementById("profSchedule").innerHTML);
    const html = `<div class="header-title">برنامه هفتگی تدریس</div>
        <div class="sub-title">${escapeHtml(profName)} - ${escapeHtml(AppState.facultyName)} | ${escapeHtml(AppState.currentTerm)}</div>
        ${cleaned}`;
    const doc = generateWordDocumentBytes(html);
    await saveWordFile(doc, getFileNameWithTermAndDate(`برنامه_استاد_${profName}`, 'doc'));
}

// ===== خروجی همه اساتید =====
async function exportAllProfsWord() {
    if (!AppState.profsDatabase.length) {
        await showMessage("هیچ استادی تعریف نشده", "خطا", "error", "⚠️");
        return;
    }
    let html = `<div class="header-title">برنامه هفتگی کل اساتید</div>
        <div class="sub-title">دانشکده ${escapeHtml(AppState.facultyName)} | ${escapeHtml(AppState.currentTerm)}</div>`;
    const backup = document.getElementById("profSelect").value;
    const sorted = [...AppState.profsDatabase].sort((a,b) => a.localeCompare(b,'fa'));
    let first = true;
    for (const prof of sorted) {
        document.getElementById("profSelect").value = prof;
        renderProfSchedule(true);
        const cleaned = cleanHtmlForWord(document.getElementById("profSchedule").innerHTML);
        if (!first) {
            html += `<div style="page-break-before: always; clear: both; height: 1px; margin: 0; padding: 0;">&nbsp;</div>`;
        }
        html += `<div class="prof-container" style="margin-top:20px; page-break-inside: avoid; page-break-after: avoid;">
            <h2 style="color:#0b3b5f; text-align:center; font-size:18pt; border-bottom:2px solid #0b3b5f; padding-bottom:8px; margin-bottom:15px;">
                برنامه تدریس هفتگی: ${escapeHtml(prof)}
            </h2>
            ${cleaned}
        </div>`;
        first = false;
    }
    document.getElementById("profSelect").value = backup;
    renderProfSchedule(false);
    const doc = generateWordDocumentBytes(html);
    await saveWordFile(doc, getFileNameWithTermAndDate("برنامه_تمامی_اساتید", 'doc'));
}

// ===== خروجی گروه تکی =====
async function exportSingleGroupWord(degree, group) {
    if (!group) {
        await showMessage("گروه درسی انتخاب نشده", "خطا", "error", "⚠️");
        return;
    }
    const gs = document.getElementById("studentGroupSelect");
    if (gs) gs.value = `${degree}|${group}`;
    AppState.setCurrentStudentDegree(degree);
    AppState.setCurrentStudentGroup(group);
    renderStudentSchedule(true);
    const cleaned = cleanHtmlForWord(document.getElementById("studentScheduleDisplay").innerHTML);
    const html = `<div class="header-title">برنامه هفتگی دانشجویان</div>
        <div class="sub-title">${escapeHtml(degree)} - ${escapeHtml(group)} | ${escapeHtml(AppState.facultyName)} | ${escapeHtml(AppState.currentTerm)}</div>
        ${cleaned}`;
    const doc = generateWordDocumentBytes(html);
    await saveWordFile(doc, getFileNameWithTermAndDate(`برنامه_هفتگی_${degree}_${group}`, 'doc'));
}

// ===== خروجی همه گروه‌ها =====
async function exportAllGroupsWord() {
    const groups = [];
    const scheduleData = AppState.scheduleData;
    const daysList = window.daysList || [];
    const timesList = window.timesList || [];

    Object.keys(scheduleData).forEach(deg => {
        Object.keys(scheduleData[deg]).forEach(grp => {
            const courses = scheduleData[deg][grp] || [];
            if (courses.length > 0) {
                groups.push({ degree: deg, group: grp, courses: courses });
            }
        });
    });

    if (groups.length === 0) {
        await showMessage('هیچ گروه درسی با درس تعریف نشده است.', 'خطا', 'error', '⚠️');
        return;
    }

    groups.sort((a, b) => a.degree.localeCompare(b.degree, 'fa') || a.group.localeCompare(b.group, 'fa'));

    const validTimes = ["۷:۳۰ تا ۸:۴۵", "۹:۰۰ تا ۱۰:۱۵", "۱۰:۳۰ تا ۱۱:۴۵", "۱۳:۰۰ تا ۱۴:۱۵", "۱۴:۳۰ تا ۱۵:۴۵", "۱۶:۰۰ تا ۱۷:۱۵"];
    const displayTimes = timesList.filter(t => validTimes.includes(t));

    let html = `<div class="header-title">برنامه هفتگی تمام گروه‌های آموزشی</div>
        <div class="sub-title">دانشکده ${escapeHtml(AppState.facultyName)} | ${escapeHtml(AppState.currentTerm)}</div>`;

    groups.forEach((item, idx) => {
        if (idx > 0) {
            html += `<div style="page-break-before: always; clear: both; height: 1px; margin: 0; padding: 0;">&nbsp;</div>`;
        }

        html += `<div class="group-container" style="margin-top:10px; page-break-inside: avoid; page-break-after: avoid;">`;
        html += `<h2 style="color:#0b3b5f; text-align:center; font-size:16pt; border-bottom:2px solid #0b3b5f; padding-bottom:8px; margin-bottom:12px;">
            ${escapeHtml(item.degree)} - ${escapeHtml(item.group)}
        </h2>`;

        html += `<table style="width:100%; border-collapse:collapse; direction:rtl; font-size:10pt;">
            <thead>
                <tr>
                    <th style="background:#e8e8e8; font-weight:bold; border:1px solid #000; padding:6px; text-align:center;">ایام هفته</th>`;

        displayTimes.forEach(time => {
            html += `<th style="background:#e8e8e8; font-weight:bold; border:1px solid #000; padding:6px; text-align:center;">${time}</th>`;
        });
        html += `</tr></thead><tbody>`;

        daysList.forEach(day => {
            html += `<tr><td style="background:#f2f2f2; font-weight:700; border:1px solid #000; padding:6px; text-align:center;">${day}</td>`;
            displayTimes.forEach(time => {
                let cellContent = "";
                item.courses.forEach(c => {
                    const match1 = (c.day1 === day && c.time1 === time);
                    const match2 = (c.day2 === day && c.time2 === time);
                    if (match1 || match2) {
                        const room = match1 ? (c.class1 || "نامشخص") : (c.class2 || "نامشخص");

                        let examDisplay = '';
                        if (c.examDate && c.examTime) {
                            const examDateDisplay = formatDateForWord(c.examDate);
                            const examTimeShort = c.examTime.split(" تا ")[0];
                            examDisplay = `<br><span style="color:#b45309; font-size:0.7rem;">تاریخ امتحان: ${examDateDisplay} ساعت ${escapeHtml(examTimeShort)}</span>`;
                        }

                        let sCountStr = '';
                        if (c.studentCount) {
                            sCountStr = `<br><span style="font-size:0.7rem;">جمعیت: ${toPersianDigits(c.studentCount)}</span>`;
                        }

                        cellContent += `<div style="margin:2px 0; padding:3px 5px; border:1px solid #ccc; border-radius:4px; text-align:right; font-size:9pt;">
                            <b>${escapeHtml(c.name)}</b><br>
                            <span style="font-size:0.75rem;">${escapeHtml(c.prof || "نامشخص")}</span><br>
                            <span style="font-size:0.75rem;">کلاس: ${escapeHtml(room)}</span>
                            ${sCountStr}
                            ${examDisplay}
                        </div>`;
                    }
                });
                if (!cellContent) {
                    cellContent = `<span style="color:#ccc;">—</span>`;
                }
                html += `<td style="border:1px solid #000; padding:4px; text-align:center; vertical-align:middle;">${cellContent}</td>`;
            });
            html += `</tr>`;
        });
        html += `</tbody></table>`;
        html += `</div>`;
    });

    const doc = generateWordDocumentBytes(html);
    const fileName = getFileNameWithTermAndDate("برنامه_تمامی_گروه‌های_آموزشی", 'doc');
    await saveWordFile(doc, fileName);
}

// ===== خروجی ورد امتحانات گروه‌ها (اصلاح‌شده) =====
async function exportGroupExamWord() {
    const groups = [];
    Object.keys(AppState.scheduleData).forEach(deg => {
        Object.keys(AppState.scheduleData[deg]).forEach(grp => {
            const exams = (AppState.scheduleData[deg][grp] || []).filter(c => c.examDate && c.examTime);
            if (exams.length) {
                groups.push({ degree: deg, group: grp, courses: exams });
            }
        });
    });

    if (!groups.length) {
        await showMessage("هیچ گروه درسی با امتحان وجود ندارد", "خطا", "error", "⚠️");
        return;
    }

    groups.sort((a, b) => a.degree.localeCompare(b.degree, 'fa') || a.group.localeCompare(b.group, 'fa'));

    let html = `<div class="header-title">📅 برنامه امتحانات گروه‌های آموزشی</div>
        <div class="sub-title">دانشکده ${escapeHtml(AppState.facultyName)} | ${escapeHtml(AppState.currentTerm)}</div>`;

    groups.forEach((item, idx) => {
        if (idx > 0) {
            html += `<div style="page-break-before: always; clear: both; height: 1px; margin: 0; padding: 0;">&nbsp;</div>`;
        }

        html += `<div class="group-container" style="margin-top:20px; page-break-inside: avoid; page-break-after: avoid;">`;
        html += `<h2 style="color:#0b3b5f; text-align:center; font-size:18pt; border-bottom:2px solid #0b3b5f; padding-bottom:8px; margin-bottom:15px;">
            🎓 ${escapeHtml(item.degree)} - ${escapeHtml(item.group)}
        </h2>`;

        const byDate = {};
        item.courses.forEach(c => {
            if (!byDate[c.examDate]) byDate[c.examDate] = [];
            byDate[c.examDate].push(c);
        });

        const sortedDates = Object.keys(byDate).sort((a, b) => {
            const aParsed = parseExamDate(a);
            const bParsed = parseExamDate(b);
            if (!aParsed || !bParsed) return 0;
            const dateA = new persianDate([aParsed.year, aParsed.month, aParsed.day]);
            const dateB = new persianDate([bParsed.year, bParsed.month, bParsed.day]);
            return dateA.valueOf() - dateB.valueOf();
        });

        sortedDates.forEach((date, dateIndex) => {
            const parsed = parseExamDate(date);
            if (!parsed) return;

            const pDate = new persianDate([parsed.year, parsed.month, parsed.day]);
            const dayNames = ["شنبه", "یک‌شنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنج‌شنبه", "جمعه"];
            const dayIndex = (pDate.day() + 6) % 7;
            const dayName = dayNames[dayIndex] || "";
            const dateStr = formatDateForWord(date);

            if (dateIndex > 0) {
                html += `<div style="margin-top:20px;"></div>`;
            }

            html += `<h4 style="color:#b45309; margin:10px 0 5px 0; font-size:14pt;">📌 ${dayName} ${dateStr}</h4>`;
            html += `<table style="width:100%; border-collapse:collapse; direction:rtl; font-size:10pt;">
                <thead>
                    <tr>
                        <th style="background:#e8e8e8; font-weight:bold; border:1px solid #000; padding:6px; text-align:center; width:30%;">نام درس</th>
                        <th style="background:#e8e8e8; font-weight:bold; border:1px solid #000; padding:6px; text-align:center; width:20%;">استاد</th>
                        <th style="background:#e8e8e8; font-weight:bold; border:1px solid #000; padding:6px; text-align:center; width:20%;">ساعت شروع</th>
                        <th style="background:#e8e8e8; font-weight:bold; border:1px solid #000; padding:6px; text-align:center; width:30%;">مکان</th>
                    </tr>
                </thead>
                <tbody>`;

            const sorted = byDate[date].sort((a, b) => {
                const timeA = window.timesList ? window.timesList.indexOf(a.examTime) : 0;
                const timeB = window.timesList ? window.timesList.indexOf(b.examTime) : 0;
                return timeA - timeB;
            });

            sorted.forEach(c => {
                const start = c.examTime ? c.examTime.split(" تا ")[0] : "";
                html += `<tr>
                    <td style="border:1px solid #000; padding:4px; text-align:center;"><b>${escapeHtml(c.name)}</b></td>
                    <td style="border:1px solid #000; padding:4px; text-align:center;">${escapeHtml(c.prof || "نامشخص")}</td>
                    <td style="border:1px solid #000; padding:4px; text-align:center;">${escapeHtml(start)}</td>
                    <td style="border:1px solid #000; padding:4px; text-align:center;">${escapeHtml(c.examLocation || "تعیین نشده")}</td>
                </tr>`;
            });

            html += `</tbody></table>`;
        });

        html += `</div>`;
    });

    const cleanedHtml = cleanHtmlForWord(html);
    const doc = generateWordDocumentBytes(cleanedHtml);
    const fileName = getFileNameWithTermAndDate("برنامه_امتحانات_گروه‌های_آموزشی", 'doc');
    await saveWordFile(doc, fileName);
}

// ===== خروجی ورد امتحانات اساتید (اصلاح‌شده) =====
async function exportProfExamWord() {
    const profExams = {};
    Object.keys(AppState.scheduleData).forEach(deg => {
        Object.keys(AppState.scheduleData[deg]).forEach(grp => {
            (AppState.scheduleData[deg][grp] || []).forEach(c => {
                if (c.examDate && c.examTime && c.prof) {
                    if (!profExams[c.prof]) profExams[c.prof] = [];
                    profExams[c.prof].push({
                        name: c.name, degree: deg, group: grp,
                        examDate: c.examDate, examTime: c.examTime,
                        examLocation: c.examLocation || "تعیین نشده"
                    });
                }
            });
        });
    });

    const profs = Object.keys(profExams);
    if (!profs.length) {
        await showMessage("هیچ استادی با امتحان وجود ندارد", "خطا", "error", "⚠️");
        return;
    }

    profs.sort((a, b) => a.localeCompare(b, 'fa'));

    let html = `<div class="header-title">📅 برنامه امتحانات اساتید</div>
        <div class="sub-title">دانشکده ${escapeHtml(AppState.facultyName)} | ${escapeHtml(AppState.currentTerm)}</div>`;

    profs.forEach((prof, idx) => {
        if (idx > 0) {
            html += `<div style="page-break-before: always; clear: both; height: 1px; margin: 0; padding: 0;">&nbsp;</div>`;
        }

        html += `<div class="prof-container" style="margin-top:20px; page-break-inside: avoid; page-break-after: avoid;">`;
        html += `<h2 style="color:#0b3b5f; text-align:center; font-size:18pt; border-bottom:2px solid #0b3b5f; padding-bottom:8px; margin-bottom:15px;">
            👤 برنامه امتحانات: ${escapeHtml(prof)}
        </h2>`;

        const byDate = {};
        profExams[prof].forEach(c => {
            if (!byDate[c.examDate]) byDate[c.examDate] = [];
            byDate[c.examDate].push(c);
        });

        const sortedDates = Object.keys(byDate).sort((a, b) => {
            const aParsed = parseExamDate(a);
            const bParsed = parseExamDate(b);
            if (!aParsed || !bParsed) return 0;
            const dateA = new persianDate([aParsed.year, aParsed.month, aParsed.day]);
            const dateB = new persianDate([bParsed.year, bParsed.month, bParsed.day]);
            return dateA.valueOf() - dateB.valueOf();
        });

        sortedDates.forEach((date, dateIndex) => {
            const parsed = parseExamDate(date);
            if (!parsed) return;

            const pDate = new persianDate([parsed.year, parsed.month, parsed.day]);
            const dayNames = ["شنبه", "یک‌شنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنج‌شنبه", "جمعه"];
            const dayIndex = (pDate.day() + 6) % 7;
            const dayName = dayNames[dayIndex] || "";
            const dateStr = formatDateForWord(date);

            if (dateIndex > 0) {
                html += `<div style="margin-top:20px;"></div>`;
            }

            html += `<h4 style="color:#b45309; margin:10px 0 5px 0; font-size:14pt;">📌 ${dayName} ${dateStr}</h4>`;
            html += `<table style="width:100%; border-collapse:collapse; direction:rtl; font-size:10pt;">
                <thead>
                    <tr>
                        <th style="background:#e8e8e8; font-weight:bold; border:1px solid #000; padding:6px; text-align:center; width:25%;">نام درس</th>
                        <th style="background:#e8e8e8; font-weight:bold; border:1px solid #000; padding:6px; text-align:center; width:25%;">مقطع - گروه</th>
                        <th style="background:#e8e8e8; font-weight:bold; border:1px solid #000; padding:6px; text-align:center; width:20%;">ساعت شروع</th>
                        <th style="background:#e8e8e8; font-weight:bold; border:1px solid #000; padding:6px; text-align:center; width:30%;">مکان</th>
                    </tr>
                </thead>
                <tbody>`;

            const sorted = byDate[date].sort((a, b) => {
                const timeA = window.timesList ? window.timesList.indexOf(a.examTime) : 0;
                const timeB = window.timesList ? window.timesList.indexOf(b.examTime) : 0;
                return timeA - timeB;
            });

            sorted.forEach(c => {
                const start = c.examTime ? c.examTime.split(" تا ")[0] : "";
                html += `<tr>
                    <td style="border:1px solid #000; padding:4px; text-align:center;"><b>${escapeHtml(c.name)}</b></td>
                    <td style="border:1px solid #000; padding:4px; text-align:center;">${escapeHtml(c.degree)} - ${escapeHtml(c.group)}</td>
                    <td style="border:1px solid #000; padding:4px; text-align:center;">${escapeHtml(start)}</td>
                    <td style="border:1px solid #000; padding:4px; text-align:center;">${escapeHtml(c.examLocation)}</td>
                </tr>`;
            });

            html += `</tbody></table>`;
        });

        html += `</div>`;
    });

    const cleanedHtml = cleanHtmlForWord(html);
    const doc = generateWordDocumentBytes(cleanedHtml);
    const fileName = getFileNameWithTermAndDate("برنامه_امتحانات_اساتید", 'doc');
    await saveWordFile(doc, fileName);
}

// ===== خروجی گزارش روزانه =====
async function exportDaysReportWord() {
    let content = document.getElementById("daysReportPreview").innerHTML;
    let cleaned = cleanHtmlForWord(content);
    const regex = /<div[^>]*class="[^"]*day-report[^"]*"[^>]*>([\s\S]*?)<\/div>/g;
    let matches = [], m;
    while ((m = regex.exec(cleaned)) !== null) matches.push(m[0]);
    let html = `<div class="header-title">گزارش تجمیعی روزانه تشکیل کلاس‌ها</div>
        <div class="sub-title">دانشکده ${escapeHtml(AppState.facultyName)} | ${escapeHtml(AppState.currentTerm)}</div>`;
    if (!matches.length) {
        html += `<p style="text-align:center;">هیچ برنامه‌ای ثبت نشده است.</p>`;
    } else {
        matches.forEach((div, i) => {
            if (i) html += `<div style="page-break-before: always; clear: both;"></div>`;
            html += div;
        });
    }
    const doc = generateWordDocumentBytes(html);
    await saveWordFile(doc, getFileNameWithTermAndDate("گزارش_روزانه_کلاسها", 'doc'));
}

// ===== خروجی برنامه‌ی روزانه امتحانات (اصلاح‌شده) =====
async function exportAllExamsWord() {
    const exams = [];
    Object.keys(AppState.scheduleData).forEach(deg => {
        Object.keys(AppState.scheduleData[deg]).forEach(grp => {
            (AppState.scheduleData[deg][grp] || []).forEach(c => {
                if (c.examDate && c.examTime) {
                    exams.push({
                        degree: deg, group: grp, name: c.name,
                        prof: c.prof || "نامشخص", examDate: c.examDate,
                        examTime: c.examTime, examLocation: c.examLocation || "تعیین نشده"
                    });
                }
            });
        });
    });

    if (!exams.length) {
        await showMessage("هیچ امتحانی ثبت نشده", "خطا", "error", "⚠️");
        return;
    }

    exams.sort((a, b) => {
        const aParsed = parseExamDate(a.examDate);
        const bParsed = parseExamDate(b.examDate);
        if (!aParsed || !bParsed) return 0;
        const dateA = new persianDate([aParsed.year, aParsed.month, aParsed.day]);
        const dateB = new persianDate([bParsed.year, bParsed.month, bParsed.day]);
        return dateA.valueOf() - dateB.valueOf();
    });

    const byDate = {};
    exams.forEach(item => {
        if (!byDate[item.examDate]) byDate[item.examDate] = [];
        byDate[item.examDate].push(item);
    });

    const dates = Object.keys(byDate).sort((a, b) => {
        const aParsed = parseExamDate(a);
        const bParsed = parseExamDate(b);
        if (!aParsed || !bParsed) return 0;
        const dateA = new persianDate([aParsed.year, aParsed.month, aParsed.day]);
        const dateB = new persianDate([bParsed.year, bParsed.month, bParsed.day]);
        return dateA.valueOf() - dateB.valueOf();
    });

    let html = `<div class="header-title">📅 برنامه‌ی روزانه امتحانات</div>
        <div class="sub-title">دانشکده ${escapeHtml(AppState.facultyName)} | ${escapeHtml(AppState.currentTerm)}</div>`;

    dates.forEach((date, idx) => {
        if (idx > 0) {
            html += `<div style="page-break-before: always; clear: both; height: 1px; margin: 0; padding: 0;">&nbsp;</div>`;
        }

        const parsed = parseExamDate(date);
        if (!parsed) return;

        const pDate = new persianDate([parsed.year, parsed.month, parsed.day]);
        const dayNames = ["شنبه", "یک‌شنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنج‌شنبه", "جمعه"];
        const dayIndex = (pDate.day() + 6) % 7;
        const dayName = dayNames[dayIndex] || "";
        const dateStr = formatDateForWord(date);

        html += `<div class="day-report" style="margin-top:20px; page-break-inside: avoid; page-break-after: avoid;">`;
        html += `<h3 style="color:#b45309; background:#f2f2f2; padding:8px; border-radius:4px; font-size:16pt;">📌 ${dayName} ${dateStr}</h3>`;

        html += `<table style="width:100%; border-collapse:collapse; direction:rtl; font-size:10pt;">
            <thead>
                <tr>
                    <th style="background:#e8e8e8; font-weight:bold; border:1px solid #000; padding:6px; text-align:center; width:15%;">گروه درسی</th>
                    <th style="background:#e8e8e8; font-weight:bold; border:1px solid #000; padding:6px; text-align:center; width:25%;">نام درس</th>
                    <th style="background:#e8e8e8; font-weight:bold; border:1px solid #000; padding:6px; text-align:center; width:20%;">استاد</th>
                    <th style="background:#e8e8e8; font-weight:bold; border:1px solid #000; padding:6px; text-align:center; width:15%;">ساعت شروع</th>
                    <th style="background:#e8e8e8; font-weight:bold; border:1px solid #000; padding:6px; text-align:center; width:25%;">مکان</th>
                </tr>
            </thead>
            <tbody>`;

        const items = byDate[date].sort((a, b) => {
            const timeA = window.timesList ? window.timesList.indexOf(a.examTime) : 0;
            const timeB = window.timesList ? window.timesList.indexOf(b.examTime) : 0;
            return timeA - timeB;
        });

        items.forEach(item => {
            const start = item.examTime.split(" تا ")[0];
            html += `<tr>
                <td style="border:1px solid #000; padding:4px; text-align:center;">${escapeHtml(item.degree)} - ${escapeHtml(item.group)}</td>
                <td style="border:1px solid #000; padding:4px; text-align:center;"><b>${escapeHtml(item.name)}</b></td>
                <td style="border:1px solid #000; padding:4px; text-align:center;">${escapeHtml(item.prof)}</td>
                <td style="border:1px solid #000; padding:4px; text-align:center;">${escapeHtml(start)}</td>
                <td style="border:1px solid #000; padding:4px; text-align:center;">${escapeHtml(item.examLocation)}</td>
            </tr>`;
        });

        html += `</tbody></table>`;
        html += `</div>`;
    });

    const cleanedHtml = cleanHtmlForWord(html);
    const doc = generateWordDocumentBytes(cleanedHtml);
    const fileName = getFileNameWithTermAndDate("برنامه_روزانه_امتحانات", 'doc');
    await saveWordFile(doc, fileName);
}

// ===== خروجی اکسل استاد و گروه =====
async function exportProfExcel() {
    const p = document.getElementById("profSelect").value;
    if (!p) {
        await showMessage("استاد انتخاب نشده", "خطا", "error", "⚠️");
        return;
    }
    const tbl = document.getElementById("profScheduleTable").cloneNode(true);
    tbl.querySelectorAll("td").forEach(td => {
        if (td.innerHTML.includes("➕") || td.querySelector(".empty-slot")) td.innerHTML = "";
    });
    const wb = XLSX.utils.table_to_book(tbl);
    await saveExcelFile(wb, getFileNameWithTermAndDate(`برنامه_استاد_${p}`, 'xlsx'));
}

async function exportGroupExcel() {
    if (!AppState.currentStudentGroup) {
        await showMessage("گروه درسی انتخاب نشده", "خطا", "error", "⚠️");
        return;
    }
    const tbl = document.getElementById("studentScheduleTable").cloneNode(true);
    tbl.querySelectorAll("td").forEach(td => {
        if (td.innerHTML.includes("➕") || td.querySelector(".empty-slot")) td.innerHTML = "";
    });
    const wb = XLSX.utils.table_to_book(tbl);
    await saveExcelFile(wb, getFileNameWithTermAndDate(`برنامه_هفتگی_${AppState.currentStudentDegree}_${AppState.currentStudentGroup}`, 'xlsx'));
}

// ===== خروجی اکسل گزارش روزانه =====
async function exportDaysReportExcel() {
    const scheduleData = AppState.scheduleData;
    const daysList = window.daysList || [];
    const timesList = window.timesList || [];

    const wsData = [["روز", "زمان", "نام درس", "استاد", "کلاس", "مقطع"]];

    daysList.forEach(day => {
        let dayLessons = [];
        Object.keys(scheduleData).forEach(deg => {
            Object.keys(scheduleData[deg]).forEach(grp => {
                (scheduleData[deg][grp] || []).forEach(c => {
                    if (c.day1 === day && c.time1) {
                        dayLessons.push({
                            time: c.time1, name: c.name, prof: c.prof || "نامشخص",
                            room: c.class1 || "نامشخص", group: `${deg} ${grp}`
                        });
                    }
                    if (c.day2 === day && c.time2) {
                        dayLessons.push({
                            time: c.time2, name: c.name, prof: c.prof || "نامشخص",
                            room: c.class2 || "نامشخص", group: `${deg} ${grp}`
                        });
                    }
                });
            });
        });
        dayLessons.sort((a, b) => timesList.indexOf(a.time) - timesList.indexOf(b.time));
        dayLessons.forEach(item => {
            wsData.push([day, item.time, item.name, item.prof, item.room, item.group]);
        });
    });

    if (wsData.length === 1) {
        showMessage('هیچ داده‌ای برای خروجی وجود ندارد.', 'اطلاع', 'info', '📢');
        return;
    }

    const ws = XLSX.utils.aoa_to_sheet(wsData);
    ws['!cols'] = [{ wch: 12 }, { wch: 18 }, { wch: 25 }, { wch: 20 }, { wch: 15 }, { wch: 20 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "گزارش روزانه");
    const fileName = getFileNameWithTermAndDate("گزارش_روزانه_کلاسها", 'xlsx');
    await saveExcelFile(wb, fileName);
}

// ===== خروجی اکسل امتحانات گروه‌ها =====
async function exportGroupExamExcel() {
    const groups = [];
    Object.keys(AppState.scheduleData).forEach(deg => {
        Object.keys(AppState.scheduleData[deg]).forEach(grp => {
            const exams = (AppState.scheduleData[deg][grp] || []).filter(c => c.examDate && c.examTime);
            if (exams.length) {
                groups.push({ degree: deg, group: grp, courses: exams });
            }
        });
    });

    if (groups.length === 0) {
        await showMessage('هیچ داده‌ای برای خروجی وجود ندارد.', 'اطلاع', 'info', '📢');
        return;
    }

    const wsData = [["گروه درسی", "تاریخ امتحان", "نام درس", "استاد", "ساعت شروع", "مکان"]];
    groups.sort((a, b) => a.degree.localeCompare(b.degree, 'fa') || a.group.localeCompare(b.group, 'fa'));

    groups.forEach(item => {
        const sortedCourses = [...item.courses].sort((a, b) => {
            const dateA = new persianDate(a.examDate).valueOf();
            const dateB = new persianDate(b.examDate).valueOf();
            return dateA - dateB;
        });
        sortedCourses.forEach(c => {
            const startTime = c.examTime ? c.examTime.split(" تا ")[0] : '';
            wsData.push([
                `${item.degree} - ${item.group}`, c.examDate, c.name,
                c.prof || 'نامشخص', startTime, c.examLocation || 'تعیین نشده'
            ]);
        });
    });

    const ws = XLSX.utils.aoa_to_sheet(wsData);
    ws['!cols'] = [{ wch: 20 }, { wch: 15 }, { wch: 25 }, { wch: 20 }, { wch: 15 }, { wch: 20 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "امتحانات گروه‌ها");
    const fileName = getFileNameWithTermAndDate("امتحانات_گروه‌های_آموزشی", 'xlsx');
    await saveExcelFile(wb, fileName);
}

// ===== خروجی اکسل امتحانات استادان =====
async function exportProfExamExcel() {
    const profExams = {};
    Object.keys(AppState.scheduleData).forEach(deg => {
        Object.keys(AppState.scheduleData[deg]).forEach(grp => {
            (AppState.scheduleData[deg][grp] || []).forEach(c => {
                if (c.examDate && c.examTime && c.prof) {
                    if (!profExams[c.prof]) profExams[c.prof] = [];
                    profExams[c.prof].push({
                        name: c.name, degree: deg, group: grp,
                        examDate: c.examDate, examTime: c.examTime,
                        examLocation: c.examLocation || 'تعیین نشده'
                    });
                }
            });
        });
    });

    const profs = Object.keys(profExams);
    if (profs.length === 0) {
        await showMessage('هیچ داده‌ای برای خروجی وجود ندارد.', 'اطلاع', 'info', '📢');
        return;
    }

    const wsData = [["استاد", "تاریخ امتحان", "نام درس", "مقطع - گروه", "ساعت شروع", "مکان"]];
    profs.sort((a, b) => a.localeCompare(b, 'fa'));

    profs.forEach(prof => {
        const sortedExams = [...profExams[prof]].sort((a, b) => {
            const dateA = new persianDate(a.examDate).valueOf();
            const dateB = new persianDate(b.examDate).valueOf();
            return dateA - dateB;
        });
        sortedExams.forEach(c => {
            const startTime = c.examTime ? c.examTime.split(" تا ")[0] : '';
            wsData.push([
                prof, c.examDate, c.name, `${c.degree} - ${c.group}`,
                startTime, c.examLocation
            ]);
        });
    });

    const ws = XLSX.utils.aoa_to_sheet(wsData);
    ws['!cols'] = [{ wch: 20 }, { wch: 15 }, { wch: 25 }, { wch: 20 }, { wch: 15 }, { wch: 20 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "امتحانات اساتید");
    const fileName = getFileNameWithTermAndDate("امتحانات_اساتید", 'xlsx');
    await saveExcelFile(wb, fileName);
}

// ===== بارگذاری اکسل درس‌ها =====
async function handleCoursesExcelImport(event) {
    const file = event.target.files[0];
    if (!file) return;
    if (!AppState.currentGroupForEdit) {
        await showMessage("ابتدا یک گروه درسی در بخش ویرایش انتخاب کنید.", "خطا", "error", "⚠️");
        event.target.value = "";
        return;
    }
    const reader = new FileReader();
    reader.onload = async function(e) {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            const rows = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], { header: 1, defval: "" });
            if (!rows || rows.length < 2) {
                await showMessage("فایل خالی یا نامعتبر است.", "خطا", "error", "⚠️");
                event.target.value = "";
                return;
            }
            let startRow = rows[0].some(cell => String(cell||"").toLowerCase().includes("نام درس")) ? 1 : 0;
            const degree = AppState.currentDegreeForEdit;
            const group = AppState.currentGroupForEdit;
            let existing = AppState.getCoursesForGroup(degree, group);
            let parsed = [];
            for (let i=startRow; i<rows.length; i++) {
                const row = rows[i];
                if (!row || row.length < 2) continue;
                const name = (row[0]||"").toString().trim();
                if (!name) continue;
                const prof = (row[1]||"").toString().trim();
                if (prof && !AppState.profsDatabase.includes(prof)) AppState.addProf(prof);
                const unit = (row[2] && row[2].toString().trim()) ? cleanNum(row[2]) : "3";
                parsed.push({
                    name, prof, unitCount: unit, studentCount: "",
                    day1: (row[4]||"").toString().trim(), time1: (row[5]||"").toString().trim(), class1: "",
                    day2: (row[7]||"").toString().trim(), time2: (row[8]||"").toString().trim(), class2: "",
                    hasExercise: false, isFirstTime: false, isLab: false,
                    examDate: (row[10]||"").toString().trim(), examTime: (row[11]||"").toString().trim(),
                    examLocation: (row[12]||"").toString().trim()
                });
            }
            let added=0, updated=0;
            parsed.forEach(c => {
                const idx = existing.findIndex(e => e.name === c.name);
                if (idx !== -1) {
                    existing[idx] = { ...existing[idx], ...c };
                    updated++;
                } else {
                    existing.push(c);
                    added++;
                }
            });
            let scheduleData = AppState.scheduleData;
            if (!scheduleData[degree]) scheduleData[degree] = {};
            scheduleData[degree][group] = existing;
            AppState.setScheduleData(scheduleData);
            await showMessage(`${added} درس اضافه و ${updated} درس بروزرسانی شد.`, "موفقیت", "success", "✅");
            await persistAllData();
            window.safeSchedule(renderEditTable, 'editTable');
            window.safeSchedule(renderViewPanels, 'viewPanels');
            renderProfsChips();
        } catch(err) {
            await showMessage("خطا: " + err.message, "خطا", "error", "⚠️");
        } finally {
            event.target.value = "";
        }
    };
    reader.readAsArrayBuffer(file);
}

// ============================================================
// صادرات به window
// ============================================================

if (typeof window !== 'undefined') {
    window.exportSingleProfWord = exportSingleProfWord;
    window.exportAllProfsWord = exportAllProfsWord;
    window.exportSingleGroupWord = exportSingleGroupWord;
    window.exportAllGroupsWord = exportAllGroupsWord;
    window.exportGroupExamWord = exportGroupExamWord;
    window.exportProfExamWord = exportProfExamWord;
    window.exportDaysReportWord = exportDaysReportWord;
    window.exportDaysReportExcel = exportDaysReportExcel;
    window.exportAllExamsWord = exportAllExamsWord;
    window.exportExamScheduleWord = exportAllExamsWord;
    window.handleCoursesExcelImport = handleCoursesExcelImport;
    window.exportProfExcel = exportProfExcel;
    window.exportGroupExcel = exportGroupExcel;
    window.exportGroupExamExcel = exportGroupExamExcel;
    window.exportProfExamExcel = exportProfExamExcel;
    window.getFileNameWithTermAndDate = getFileNameWithTermAndDate;
    window.getTodayShamsiForFileName = getTodayShamsiForFileName;
    window.cleanHtmlForWord = cleanHtmlForWord;
    window.generateWordDocumentBytes = generateWordDocumentBytes;
}
