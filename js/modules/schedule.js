// ============================================================
// SCHEDULE - برنامه هفتگی (نسخه ۳.۰.۱ - پاک‌سازی‌شده)
// ============================================================
// تغییرات نسبت به نسخه‌ی قبل:
//   • حذف تابع تکراری getOccupiedRoomsCount (تنها در stats.js نگه داشته شد).

function renderProfSchedule(forWord = false) {
    const profSelect = Dom.get('profSelect');
    const profName = profSelect ? profSelect.value : "";
    const container = Dom.get('profSchedule');
    if (!container) return;

    const daysList = window.daysList || [];
    const timesList = window.timesList || [];

    let html = `<table class="schedule-table" id="profScheduleTable">
        <thead><tr>
            <th>ایام هفته</th>
            <th>۷:۳۰ تا ۸:۴۵</th>
            <th>۹:۰۰ تا ۱۰:۱۵</th>
            <th>۱۰:۳۰ تا ۱۱:۴۵</th>
            <th>۱۳:۰۰ تا ۱۴:۱۵</th>
            <th>۱۴:۳۰ تا ۱۵:۴۵</th>
            <th>۱۶:۰۰ تا ۱۷:۱۵</th>
        </tr></thead><tbody>`;

    const scheduleData = AppState.scheduleData;

    daysList.forEach(day => {
        html += `<tr><td style="background:var(--bg-toolbar); font-weight:700;">${day}</td>`;
        timesList.forEach(time => {
            let cellContent = "";
            if (profName) {
                const uniqueLessons = new Map();

                Object.keys(scheduleData).forEach(deg => {
                    Object.keys(scheduleData[deg]).forEach(grp => {
                        (scheduleData[deg][grp] || []).forEach((c) => {
                            if (c.prof === profName && ((c.day1 === day && c.time1 === time) ||
                                    (c.day2 === day && c.time2 === time))) {
                                const room = (c.day1 === day && c.time1 === time) ? (c.class1 || "نامشخص") : (c.class2 || "نامشخص");
                                const lessonKey = `${c.name}|||${c.prof}|||${day}|||${time}|||${room}`;
                                if (!uniqueLessons.has(lessonKey)) {
                                    uniqueLessons.set(lessonKey, {
                                        id: c.id,
                                        name: c.name,
                                        prof: c.prof,
                                        room: room,
                                        examDate: c.examDate || null,
                                        examTime: c.examTime || null,
                                        targets: [],
                                        degree: deg,
                                        group: grp
                                    });
                                }
                                const targetStr = `${deg} ${grp}`;
                                const entry = uniqueLessons.get(lessonKey);
                                if (!entry.targets.includes(targetStr)) {
                                    entry.targets.push(targetStr);
                                }
                            }
                        });
                    });
                });

                uniqueLessons.forEach((info) => {
                    let targetsStr = info.targets[0];
                    if (info.targets.length > 1) targetsStr += " و گرایش‌های دیگر";

                    let examDisplay = '';
                    if (info.examDate && info.examTime) {
                        const examDateDisplay = forWord ? formatDateForWord(info.examDate) : escapeHtml(info.examDate);
                        const examTimeShort = info.examTime.split(" تا ")[0];
                        if (forWord) {
                            examDisplay = `<br><span style="color:#b45309; font-size:0.7rem;">تاریخ امتحان: ${examDateDisplay} ساعت ${escapeHtml(examTimeShort)}</span>`;
                        } else {
                            examDisplay = `<span class="student-count" style="color:#b45309; display:block; margin-top:2px;">📅 امتحان: ${escapeHtml(info.examDate)} ساعت ${escapeHtml(examTimeShort)}</span>`;
                        }
                    }

                    let innerHtml;
                    if (forWord) {
                        innerHtml = `
                            <b>${escapeHtml(info.name)}</b><br>
                            <span style="font-size:0.75rem;">${escapeHtml(targetsStr)}</span><br>
                            <span style="font-size:0.75rem;">کلاس: ${escapeHtml(info.room)}</span>
                            ${examDisplay}
                        `;
                    } else {
                        innerHtml = `<b>${escapeHtml(info.name)}</b>`;
                        innerHtml += `<span class="course-prof">${escapeHtml(targetsStr)}</span>`;
                        innerHtml += `<span class="course-prof" style="border-top:none; padding-top:0;">🏛️ کلاس: ${escapeHtml(info.room)}</span>`;
                        if (examDisplay) innerHtml += examDisplay;
                    }

                    // نسخه‌ی ۴.۳.۱۱: اگر کاربر Viewer است، onclick غیرفعال می‌شود
                    const isViewer = (typeof getCurrentUserRole === 'function' && getCurrentUserRole() === 'viewer');
                    const onclickAttr = isViewer ? '' : `onclick="openQuickEditModalFromProf('${escapeJsString(day)}', '${escapeJsString(time)}', '${escapeJsString(profName)}', '${escapeJsString(info.degree)}', '${escapeJsString(info.group)}', '${escapeJsString(info.id)}')"`;
                    const cursorStyle = isViewer ? 'cursor:default;' : 'cursor:pointer;';

                    cellContent +=
                        `<div class="course-item" style="${cursorStyle}" ${onclickAttr}>
                            ${innerHtml}
                        </div>`;
                });
            }

            if (!cellContent) {
                // نسخه‌ی ۴.۳.۱۱: اگر کاربر Viewer است، onclick غیرفعال می‌شود
                const isViewer = (typeof getCurrentUserRole === 'function' && getCurrentUserRole() === 'viewer');
                const onclickAttr = isViewer ? '' : `onclick="openQuickEditModalFromProf('${escapeJsString(day)}', '${escapeJsString(time)}', '${escapeJsString(profName)}', '', '', '')"`;
                cellContent =
                    `<div class="empty-slot" ${onclickAttr}>➕ زنگ خالی</div>`;
            }
            html += `<td>${cellContent}</td>`;
        });
        html += `</tr>`;
    });

    html += `</tbody></table>`;
    container.innerHTML = html;
}

function renderStudentSchedule(forWord = false) {
    const container = Dom.get('studentScheduleDisplay');
    if (!container) return;

    const daysList = window.daysList || [];
    const timesList = window.timesList || [];

    let group = AppState.currentStudentGroup;
    let degree = AppState.currentStudentDegree;
    let courses = (group && degree && AppState.scheduleData[degree]?.[group]) || [];
    const scheduleData = AppState.scheduleData;

    const validTimes = ["۷:۳۰ تا ۸:۴۵", "۹:۰۰ تا ۱۰:۱۵", "۱۰:۳۰ تا ۱۱:۴۵", "۱۳:۰۰ تا ۱۴:۱۵", "۱۴:۳۰ تا ۱۵:۴۵", "۱۶:۰۰ تا ۱۷:۱۵"];
    const displayTimes = timesList.filter(t => validTimes.includes(t));

    let html =
        `<table class="schedule-table" id="studentScheduleTable"><thead><tr><th>ایام هفته</th>`;

    displayTimes.forEach(time => {
        html += `<th>${time}</th>`;
    });
    html += `</tr></thead><tbody>`;

    daysList.forEach(day => {
        html += `<tr><td style="background:var(--bg-toolbar); font-weight:700;">${day}</td>`;
        displayTimes.forEach(time => {
            let cellContent = "";
            if (courses.length > 0 && group && degree) {
                courses.forEach((c) => {
                    let match1 = (c.day1 === day && c.time1 === time);
                    let match2 = (c.day2 === day && c.time2 === time);
                    if (match1 || match2) {
                        let isConflict = detectProfConflict(c.prof, day, time, c.name);
                        let r = match1 ? (c.class1 || "نامشخص") : (c.class2 || "نامشخص");

                        let sCountStr = '';
                        if (c.studentCount) {
                            if (forWord) {
                                sCountStr = `<br><span style="font-size:0.7rem;">جمعیت: ${toPersianDigits(c.studentCount)}</span>`;
                            } else {
                                sCountStr = `<span class="student-count">👥 جمعیت: ${toPersianDigits(c.studentCount)}</span>`;
                            }
                        }

                        let examDisplay = '';
                        if (c.examDate && c.examTime) {
                            const examDateDisplay = forWord ? formatDateForWord(c.examDate) : escapeHtml(c.examDate);
                            const examTimeShort = c.examTime.split(" تا ")[0];
                            if (forWord) {
                                examDisplay = `<br><span style="color:#b45309; font-size:0.7rem;">تاریخ امتحان: ${examDateDisplay} ساعت ${escapeHtml(examTimeShort)}</span>`;
                            } else {
                                examDisplay = `<span class="student-count" style="color:#b45309; display:block; margin-top:2px;">📅 امتحان: ${escapeHtml(c.examDate)} ساعت ${escapeHtml(examTimeShort)}</span>`;
                            }
                        }

                        const courseId = c.id || '';

                        let innerHtml;
                        if (forWord) {
                            innerHtml = `
                                <b>${escapeHtml(c.name)}</b><br>
                                <span style="font-size:0.75rem;">${escapeHtml(c.prof || "نامشخص")}</span><br>
                                <span style="font-size:0.75rem;">کلاس: ${escapeHtml(r)}</span>
                                ${sCountStr}
                                ${examDisplay}
                            `;
                        } else {
                            innerHtml = `<b>${escapeHtml(c.name)}</b>`;
                            innerHtml += `<span class="course-prof">${escapeHtml(c.prof || "نامشخص")}</span>`;
                            innerHtml += `<span class="course-prof" style="border-top:none; padding-top:0;">🏛️ کلاس: ${escapeHtml(r)}</span>`;
                            if (sCountStr) innerHtml += sCountStr;
                            if (examDisplay) innerHtml += examDisplay;
                        }

                        // نسخه‌ی ۴.۳.۱۱: اگر کاربر Viewer است، onclick غیرفعال می‌شود
                        const isViewer = (typeof getCurrentUserRole === 'function' && getCurrentUserRole() === 'viewer');
                        const onclickAttr = isViewer ? '' : `onclick="openQuickEditModal('${escapeJsString(day)}', '${escapeJsString(time)}', '${escapeJsString(courseId)}', '${escapeJsString(degree)}', '${escapeJsString(group)}')"`;
                        const cursorStyle = isViewer ? 'cursor:default;' : '';

                        cellContent += `<div class="course-item" style="${cursorStyle}" ${onclickAttr}>${innerHtml}</div>`;
                    }
                });
            }
            if (!cellContent) {
                let degreeParam = degree || '';
                let groupParam = group || '';
                // نسخه‌ی ۴.۳.۱۱: اگر کاربر Viewer است، onclick غیرفعال می‌شود
                const isViewer2 = (typeof getCurrentUserRole === 'function' && getCurrentUserRole() === 'viewer');
                const onclickAttr2 = isViewer2 ? '' : `onclick="openQuickEditModal('${escapeJsString(day)}', '${escapeJsString(time)}', '', '${escapeJsString(degreeParam)}', '${escapeJsString(groupParam)}')"`;
                cellContent =
                    `<div class="empty-slot" ${onclickAttr2}>➕ زنگ خالی</div>`;
            }
            html += `<td>${cellContent}</td>`;
        });
        html += `</tr>`;
    });
    html += `</tbody></table>`;
    container.innerHTML = html;
}

function detectProfConflict(profName, day, time, courseName) {
    let c = 0;
    if (!profName) return c;
    const scheduleData = AppState.scheduleData;

    Object.keys(scheduleData).forEach(deg => {
        Object.keys(scheduleData[deg]).forEach(grp => {
            (scheduleData[deg][grp] || []).forEach(crs => {
                if (crs.prof === profName && ((crs.day1 === day && crs.time1 === time) || (crs.day2 === day && crs.time2 === time)))
                    if (crs.name !== courseName) c++;
            });
        });
    });
    return c;
}

function renderDaysReport() {
    const preview = Dom.get('daysReportPreview');
    if (!preview) return;

    const daysList = window.daysList || [];
    const timesList = window.timesList || [];

    let html = "";
    let any = false;
    const scheduleData = AppState.scheduleData;

    daysList.forEach(day => {
        let dayLessonsMap = {};
        Object.keys(scheduleData).forEach(deg => {
            Object.keys(scheduleData[deg]).forEach(grp => {
                (scheduleData[deg][grp] || []).forEach(c => {
                    if (c.day1 === day && c.time1) {
                        const key = `${c.time1}_____${c.name}_____${c.prof || 'نامشخص'}_____${c.class1 || 'نامشخص'}`;
                        if (!dayLessonsMap[key]) dayLessonsMap[key] = {
                            time: c.time1,
                            name: c.name,
                            prof: c.prof || "نامشخص",
                            room: c.class1 || "نامشخص",
                            targets: []
                        };
                        dayLessonsMap[key].targets.push(`${deg} ${grp}`);
                    }
                    if (c.day2 === day && c.time2) {
                        const key = `${c.time2}_____${c.name}_____${c.prof || 'نامشخص'}_____${c.class2 || 'نامشخص'}`;
                        if (!dayLessonsMap[key]) dayLessonsMap[key] = {
                            time: c.time2,
                            name: c.name,
                            prof: c.prof || "نامشخص",
                            room: c.class2 || "نامشخص",
                            targets: []
                        };
                        dayLessonsMap[key].targets.push(`${deg} ${grp}`);
                    }
                });
            });
        });
        let dayCourses = Object.values(dayLessonsMap);
        if (dayCourses.length > 0) {
            any = true;
            dayCourses.sort((a, b) => timesList.indexOf(a.time) - timesList.indexOf(b.time));
            html +=
                `<div class="day-report" style="margin-bottom:20px;"><h4 class="badge badge-day" style="font-size:0.9rem; padding:6px 14px; margin-bottom:8px;">📌 کلاس‌های روز ${day}</h4>`;
            html +=
                `<table class="schedule-table"><thead><tr><th style="width:150px;">زمان برگزاری</th><th>نام درس</th><th>استاد مدرس</th><th>محل تشکیل کلاس</th><th>مقطع</th></tr></thead><tbody>`;
            dayCourses.forEach(dc => {
                let mergedTargets = dc.targets[0];
                if (dc.targets.length > 1) mergedTargets += " و گرایش‌های دیگر";
                html +=
                    `<tr><td style="font-weight:bold;background:var(--bg-toolbar);">${toPersianDigits(dc.time)}</td><td><b>${escapeHtml(dc.name)}</b></td><td>${escapeHtml(dc.prof)}</td><td><span style="color:#16a34a;font-weight:bold;">${escapeHtml(dc.room)}</span></td><td><span style="color:#2563eb;">${escapeHtml(mergedTargets)}</span></td></tr>`;
            });
            html += `</tbody></table></div>`;
        }
    });
    preview.innerHTML = any ? html :
        "<div class='info-msg'>هنوز برنامه‌ای برای روزهای هفته ثبت نشده است.</div>";
}

function syncViewSelectOptions() {
    const pSelect = Dom.get('profSelect');
    if (pSelect) {
        let oldVal = pSelect.value;
        const sortedProfs = [...AppState.profsDatabase].sort((a, b) => a.localeCompare(b, 'fa'));
        pSelect.innerHTML = `<option value="">انتخاب استاد...</option>` + sortedProfs.map(p =>
            `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join('');
        if (AppState.profsDatabase.includes(oldVal)) pSelect.value = oldVal;
    }

    const gSelect = Dom.get('studentGroupSelect');
    if (gSelect) {
        gSelect.innerHTML = `<option value="">انتخاب مقطع و گروه درسی...</option>`;
        const scheduleData = AppState.scheduleData;
        Object.keys(scheduleData).forEach(deg => {
            Object.keys(scheduleData[deg]).forEach(grp => {
                gSelect.innerHTML +=
                    `<option value="${escapeHtml(deg)}|${escapeHtml(grp)}">${escapeHtml(deg)} - ${escapeHtml(grp)}</option>`;
            });
        });
        if (AppState.currentStudentDegree && AppState.currentStudentGroup) {
            gSelect.value = `${AppState.currentStudentDegree}|${AppState.currentStudentGroup}`;
        }
    }
}

function renderViewPanels() {
    window.safeSchedule(syncViewSelectOptions, 'syncView');
    window.safeSchedule(renderProfSchedule, 'profSchedule');
    window.safeSchedule(renderStudentSchedule, 'studentSchedule');
    window.safeSchedule(renderDaysReport, 'daysReport');
    if (typeof window.renderExamSchedule === 'function') {
        window.safeSchedule(window.renderExamSchedule, 'examSchedule');
    }
}

// ============================================================
// توابع پیش‌نمایش و خروجی متمرکز
// ============================================================

function previewProfScheduleModal() {
    const profName = document.getElementById('profSelect').value;
    if (!profName) {
        showMessage('استاد انتخاب نشده', 'خطا', 'error', '⚠️');
        return;
    }

    renderProfSchedule();
    const htmlContent = document.getElementById('profSchedule').innerHTML;

    const exportExcelFn = async function() {
        const p = document.getElementById('profSelect').value;
        if (!p) return;
        const tableEl = document.getElementById('profScheduleTable').cloneNode(true);
        tableEl.querySelectorAll('td').forEach(td => {
            if (td.innerHTML.includes('➕') || td.querySelector('.empty-slot')) td.innerHTML = '';
        });
        const wb = XLSX.utils.table_to_book(tableEl);
        const fileName = getFileNameWithTermAndDate(`برنامه_استاد_${p}`, 'xlsx');
        await saveExcelFile(wb, fileName);
    };

    const exportWordFn = function() {
        const p = document.getElementById('profSelect').value;
        if (!p) return;
        exportSingleProfWord(p);
    };

    openTablePreviewModal(
        `📚 برنامه‌ی هفتگی استاد ${profName}`,
        htmlContent,
        exportExcelFn,
        exportWordFn
    );
}

function previewGroupScheduleModal() {
    const degree = AppState.currentStudentDegree;
    const group = AppState.currentStudentGroup;
    if (!group) {
        showMessage('گروه درسی انتخاب نشده', 'خطا', 'error', '⚠️');
        return;
    }

    renderStudentSchedule();
    const htmlContent = document.getElementById('studentScheduleDisplay').innerHTML;

    const exportExcelFn = async function() {
        const tableEl = document.getElementById('studentScheduleTable').cloneNode(true);
        tableEl.querySelectorAll('td').forEach(td => {
            if (td.innerHTML.includes('➕') || td.querySelector('.empty-slot')) td.innerHTML = '';
        });
        const wb = XLSX.utils.table_to_book(tableEl);
        const fileName = getFileNameWithTermAndDate(`برنامه_هفتگی_${degree}_${group}`, 'xlsx');
        await saveExcelFile(wb, fileName);
    };

    const exportWordFn = function() {
        exportSingleGroupWord(degree, group);
    };

    openTablePreviewModal(
        `📚 برنامه‌ی هفتگی گروه ${degree} - ${group}`,
        htmlContent,
        exportExcelFn,
        exportWordFn
    );
}

function previewDaysReportModal() {
    renderDaysReport();
    const htmlContent = document.getElementById('daysReportPreview').innerHTML;

    const exportExcelFn = async function() {
        if (typeof window.exportDaysReportExcel === 'function') {
            await window.exportDaysReportExcel();
        } else {
            showMessage('تابع خروجی اکسل گزارش روزانه در دسترس نیست.', 'خطا', 'error', '⚠️');
        }
    };

    const exportWordFn = function() {
        exportDaysReportWord();
    };

    openTablePreviewModal(
        '📅 گزارش تجمیعی روزانه کلاس‌ها',
        htmlContent,
        exportExcelFn,
        exportWordFn
    );
}

function previewDailyExamScheduleModal() {
    if (typeof window.renderExamSchedule === 'function') {
        window.renderExamSchedule();
    } else if (typeof renderExamSchedule === 'function') {
        renderExamSchedule();
    } else {
        showMessage('تابع رندر امتحانات در دسترس نیست.', 'خطا', 'error', '⚠️');
        return;
    }

    const examDisplay = document.getElementById('examScheduleDisplay');
    if (!examDisplay) {
        showMessage('❌ المان نمایش امتحانات (examScheduleDisplay) در صفحه یافت نشد.', 'خطا', 'error', '⚠️');
        return;
    }

    const htmlContent = examDisplay.innerHTML;
    if (!htmlContent || htmlContent.trim() === '' || htmlContent.includes('هیچ امتحانی برنامه‌ریزی نشده است')) {
        showMessage('هیچ امتحانی برای نمایش وجود ندارد.', 'اطلاع', 'info', '📢');
        return;
    }

    const exportExcelFn = async function() {
        try {
            let examCourses = [];
            const scheduleData = AppState.scheduleData;
            Object.keys(scheduleData).forEach(deg => {
                Object.keys(scheduleData[deg]).forEach(grp => {
                    (scheduleData[deg][grp] || []).forEach(c => {
                        if (c.examDate && c.examTime) {
                            examCourses.push({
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
                showMessage('هیچ داده‌ای برای خروجی وجود ندارد.', 'اطلاع', 'info', '📢');
                return;
            }
            const wsData = [["تاریخ امتحان", "نام درس", "استاد", "ساعت شروع", "مکان امتحان"]];
            examCourses.forEach(item => {
                const startTime = item.examTime.split(" تا ")[0];
                wsData.push([item.examDate, item.name, item.prof, startTime, item.examLocation]);
            });
            const ws = XLSX.utils.aoa_to_sheet(wsData);
            ws['!cols'] = [{ wch: 15 }, { wch: 25 }, { wch: 20 }, { wch: 15 }, { wch: 20 }];
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "امتحانات");
            const fileName = getFileNameWithTermAndDate("برنامه_امتحانات", 'xlsx');
            await saveExcelFile(wb, fileName);
        } catch(e) {
            showMessage('خطا در خروجی اکسل: ' + e.message, 'خطا', 'error', '⚠️');
        }
    };

    const exportWordFn = function() {
        exportAllExamsWord();
    };

    openTablePreviewModal(
        '📅 برنامه‌ی امتحانات (ثبت‌شده)',
        htmlContent,
        exportExcelFn,
        exportWordFn
    );
}

// ============================================================
// پیش‌نمایش امتحانات گروه‌ها و استادان (ثبت‌شده)
// ============================================================

function previewGroupExamModal() {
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
        showMessage('هیچ گروه درسی با امتحان وجود ندارد.', 'اطلاع', 'info', '📢');
        return;
    }

    let html = `<h4 style="text-align:center;">برنامه امتحانات گروه‌های آموزشی</h4>`;
    groups.sort((a, b) => a.degree.localeCompare(b.degree, 'fa') || a.group.localeCompare(b.group, 'fa'));

    groups.forEach(item => {
        html += `<h5 style="color:var(--sidebar-title); margin:15px 0 5px 0;">${escapeHtml(item.degree)} - ${escapeHtml(item.group)}</h5>`;
        html += `<table class="schedule-table" style="font-size:0.8rem;">
            <thead><tr>
                <th>تاریخ</th>
                <th>نام درس</th>
                <th>استاد</th>
                <th>ساعت</th>
                <th>مکان</th>
            </tr></thead><tbody>`;

        const sortedCourses = [...item.courses].sort((a, b) => {
            const dateA = new persianDate(a.examDate).valueOf();
            const dateB = new persianDate(b.examDate).valueOf();
            return dateA - dateB || window.timesList.indexOf(a.examTime) - window.timesList.indexOf(b.examTime);
        });

        sortedCourses.forEach(c => {
            const startTime = c.examTime ? c.examTime.split(" تا ")[0] : '';
            html += `<tr>
                <td>${escapeHtml(c.examDate)}</td>
                <td><b>${escapeHtml(c.name)}</b></td>
                <td>${escapeHtml(c.prof || 'نامشخص')}</td>
                <td>${escapeHtml(startTime)}</td>
                <td>${escapeHtml(c.examLocation || 'تعیین نشده')}</td>
            </tr>`;
        });
        html += `</tbody></table>`;
    });

    const exportExcelFn = async function() {
        if (typeof window.exportGroupExamExcel === 'function') {
            await window.exportGroupExamExcel();
        } else {
            showMessage('تابع خروجی اکسل امتحانات گروه‌ها در دسترس نیست.', 'خطا', 'error', '⚠️');
        }
    };

    const exportWordFn = function() {
        exportGroupExamWord();
    };

    openTablePreviewModal(
        '📅 امتحانات گروه‌های آموزشی',
        html,
        exportExcelFn,
        exportWordFn
    );
}

function previewProfExamModal() {
    const profExams = {};
    Object.keys(AppState.scheduleData).forEach(deg => {
        Object.keys(AppState.scheduleData[deg]).forEach(grp => {
            (AppState.scheduleData[deg][grp] || []).forEach(c => {
                if (c.examDate && c.examTime && c.prof) {
                    if (!profExams[c.prof]) profExams[c.prof] = [];
                    profExams[c.prof].push({
                        name: c.name,
                        degree: deg,
                        group: grp,
                        examDate: c.examDate,
                        examTime: c.examTime,
                        examLocation: c.examLocation || 'تعیین نشده'
                    });
                }
            });
        });
    });

    const profs = Object.keys(profExams);
    if (profs.length === 0) {
        showMessage('هیچ استادی با امتحان وجود ندارد.', 'اطلاع', 'info', '📢');
        return;
    }

    let html = `<h4 style="text-align:center;">برنامه امتحانات اساتید</h4>`;
    profs.sort((a, b) => a.localeCompare(b, 'fa'));

    profs.forEach(prof => {
        html += `<h5 style="color:var(--sidebar-title); margin:15px 0 5px 0;">👤 استاد: ${escapeHtml(prof)}</h5>`;
        html += `<table class="schedule-table" style="font-size:0.8rem;">
            <thead><tr>
                <th>تاریخ</th>
                <th>نام درس</th>
                <th>مقطع - گروه</th>
                <th>ساعت</th>
                <th>مکان</th>
            </tr></thead><tbody>`;

        const sortedExams = [...profExams[prof]].sort((a, b) => {
            const dateA = new persianDate(a.examDate).valueOf();
            const dateB = new persianDate(b.examDate).valueOf();
            return dateA - dateB || window.timesList.indexOf(a.examTime) - window.timesList.indexOf(b.examTime);
        });

        sortedExams.forEach(c => {
            const startTime = c.examTime ? c.examTime.split(" تا ")[0] : '';
            html += `<tr>
                <td>${escapeHtml(c.examDate)}</td>
                <td><b>${escapeHtml(c.name)}</b></td>
                <td>${escapeHtml(c.degree)} - ${escapeHtml(c.group)}</td>
                <td>${escapeHtml(startTime)}</td>
                <td>${escapeHtml(c.examLocation)}</td>
            </tr>`;
        });
        html += `</tbody></table>`;
    });

    const exportExcelFn = async function() {
        if (typeof window.exportProfExamExcel === 'function') {
            await window.exportProfExamExcel();
        } else {
            showMessage('تابع خروجی اکسل امتحانات استادان در دسترس نیست.', 'خطا', 'error', '⚠️');
        }
    };

    const exportWordFn = function() {
        exportProfExamWord();
    };

    openTablePreviewModal(
        '📅 امتحانات اساتید',
        html,
        exportExcelFn,
        exportWordFn
    );
}

function previewAllProfsModal() {
    if (!AppState.profsDatabase.length) {
        showMessage('هیچ استادی تعریف نشده', 'خطا', 'error', '⚠️');
        return;
    }

    const backup = document.getElementById('profSelect').value;
    const sorted = [...AppState.profsDatabase].sort((a,b) => a.localeCompare(b,'fa'));
    let html = `<h4 style="text-align:center; margin-bottom:10px;">برنامه هفتگی کل اساتید</h4>`;
    let first = true;
    for (const prof of sorted) {
        document.getElementById('profSelect').value = prof;
        renderProfSchedule();
        const cleaned = document.getElementById('profSchedule').innerHTML;
        if (!first) html += `<hr style="margin:20px 0; border:1px dashed var(--border-color);">`;
        html += `<h5 style="color:var(--sidebar-title); margin:10px 0 5px 0;">استاد: ${escapeHtml(prof)}</h5>`;
        html += cleaned;
        first = false;
    }
    document.getElementById('profSelect').value = backup;
    renderProfSchedule();

    const exportExcelFn = function() {
        if (typeof window.exportAllProfsExcel === 'function') {
            window.exportAllProfsExcel();
        } else {
            showMessage('تابع خروجی اکسل همه‌ی اساتید در دسترس نیست.', 'خطا', 'error', '⚠️');
        }
    };

    const exportWordFn = function() {
        exportAllProfsWord();
    };

    openTablePreviewModal(
        '📚 برنامه‌ی هفتگی تمام اساتید',
        html,
        exportExcelFn,
        exportWordFn
    );
}

function previewAllGroupsModal() {
    const allGroups = [];
    const scheduleData = AppState.scheduleData;

    Object.keys(scheduleData).forEach(deg => {
        Object.keys(scheduleData[deg]).forEach(grp => {
            const courses = scheduleData[deg][grp] || [];
            if (courses.length > 0) {
                allGroups.push({ degree: deg, group: grp, courses: courses });
            }
        });
    });

    if (allGroups.length === 0) {
        showMessage('هیچ گروه درسی با درس تعریف نشده است.', 'خطا', 'error', '⚠️');
        return;
    }

    allGroups.sort((a, b) => a.degree.localeCompare(b.degree, 'fa') || a.group.localeCompare(b.group, 'fa'));

    const daysList = window.daysList || [];
    const timesList = window.timesList || [];

    let html = `<h4 style="text-align:center; margin-bottom:10px;">برنامه هفتگی تمام گروه‌های آموزشی</h4>
                <p style="text-align:center; color:var(--text-main); opacity:0.7; font-size:0.85rem; margin-bottom:20px;">
                    دانشکده ${escapeHtml(AppState.facultyName)} - ${escapeHtml(AppState.currentTerm)}
                </p>`;

    allGroups.forEach((item, idx) => {
        if (idx > 0) {
            html += `<hr style="margin:30px 0; border:2px dashed var(--border-color);">`;
        }

        html += `<h5 style="color:var(--sidebar-title); margin:10px 0 10px 0; text-align:center; font-size:1.1rem;">
                    ${escapeHtml(item.degree)} - ${escapeHtml(item.group)}
                </h5>`;

        html += `<table class="schedule-table" style="font-size:0.8rem; width:100%; border-collapse:collapse;">
                    <thead>
                        <tr>
                            <th style="background:var(--table-th-bg); color:var(--table-th-text); padding:8px; text-align:center; border:1px solid var(--border-color);">ایام هفته</th>
                            <th style="background:var(--table-th-bg); color:var(--table-th-text); padding:8px; text-align:center; border:1px solid var(--border-color);">۷:۳۰ تا ۸:۴۵</th>
                            <th style="background:var(--table-th-bg); color:var(--table-th-text); padding:8px; text-align:center; border:1px solid var(--border-color);">۹:۰۰ تا ۱۰:۱۵</th>
                            <th style="background:var(--table-th-bg); color:var(--table-th-text); padding:8px; text-align:center; border:1px solid var(--border-color);">۱۰:۳۰ تا ۱۱:۴۵</th>
                            <th style="background:var(--table-th-bg); color:var(--table-th-text); padding:8px; text-align:center; border:1px solid var(--border-color);">۱۳:۰۰ تا ۱۴:۱۵</th>
                            <th style="background:var(--table-th-bg); color:var(--table-th-text); padding:8px; text-align:center; border:1px solid var(--border-color);">۱۴:۳۰ تا ۱۵:۴۵</th>
                            <th style="background:var(--table-th-bg); color:var(--table-th-text); padding:8px; text-align:center; border:1px solid var(--border-color);">۱۶:۰۰ تا ۱۷:۱۵</th>
                        </tr>
                    </thead>
                    <tbody>`;

        daysList.forEach(day => {
            html += `<tr><td style="background:var(--bg-toolbar); font-weight:700; padding:8px; border:1px solid var(--border-color);">${day}</td>`;
            timesList.forEach(time => {
                let cellContent = "";
                item.courses.forEach(c => {
                    const match1 = (c.day1 === day && c.time1 === time);
                    const match2 = (c.day2 === day && c.time2 === time);
                    if (match1 || match2) {
                        const room = match1 ? (c.class1 || "نامشخص") : (c.class2 || "نامشخص");
                        const examStr = (c.examDate && c.examTime) ?
                            `<span style="display:block; color:#b45309; font-size:0.6rem; margin-top:2px;">📅 امتحان: ${escapeHtml(c.examDate)}</span>` : '';

                        cellContent += `<div style="margin:2px 0; padding:4px 6px; border:1px solid var(--border-color); border-radius:4px; text-align:right; font-size:0.7rem; background:var(--bg-main);">
                            <b>${escapeHtml(c.name)}</b>
                            <span style="display:block; font-size:0.6rem; color:var(--text-main); opacity:0.8;">${escapeHtml(c.prof || "نامشخص")}</span>
                            <span style="display:block; font-size:0.6rem; color:#2563eb;">🏛️ ${escapeHtml(room)}</span>
                            ${examStr}
                        </div>`;
                    }
                });
                if (!cellContent) {
                    cellContent = `<div style="color:#94a3b8; font-size:0.7rem; padding:4px;">—</div>`;
                }
                html += `<td style="padding:6px; border:1px solid var(--border-color); vertical-align:middle; text-align:center;">${cellContent}</td>`;
            });
            html += `</tr>`;
        });
        html += `</tbody></table>`;
    });

    const exportExcelFn = async function() {
        try {
            const wsData = [["مقطع", "گروه", "روز", "زمان", "نام درس", "استاد", "کلاس", "تاریخ امتحان"]];
            allGroups.forEach(item => {
                daysList.forEach(day => {
                    timesList.forEach(time => {
                        item.courses.forEach(c => {
                            const match1 = (c.day1 === day && c.time1 === time);
                            const match2 = (c.day2 === day && c.time2 === time);
                            if (match1 || match2) {
                                const room = match1 ? (c.class1 || "نامشخص") : (c.class2 || "نامشخص");
                                wsData.push([
                                    item.degree, item.group, day, time, c.name, c.prof || "نامشخص", room, c.examDate || ""
                                ]);
                            }
                        });
                    });
                });
            });
            if (wsData.length === 1) {
                showMessage('هیچ داده‌ای برای خروجی وجود ندارد.', 'اطلاع', 'info', '📢');
                return;
            }
            const ws = XLSX.utils.aoa_to_sheet(wsData);
            ws['!cols'] = [{ wch: 15 }, { wch: 20 }, { wch: 12 }, { wch: 18 }, { wch: 25 }, { wch: 20 }, { wch: 15 }, { wch: 15 }];
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "برنامه گروه‌ها");
            const fileName = getFileNameWithTermAndDate("برنامه_تمامی_گروه‌ها", 'xlsx');
            await saveExcelFile(wb, fileName);
        } catch(e) {
            showMessage('خطا در خروجی اکسل: ' + e.message, 'خطا', 'error', '⚠️');
        }
    };

    const exportWordFn = function() {
        if (typeof window.exportAllGroupsWord === 'function') {
            window.exportAllGroupsWord();
        } else {
            showMessage('تابع خروجی ورد در دسترس نیست.', 'خطا', 'error', '⚠️');
        }
    };

    openTablePreviewModal(
        '📚 برنامه‌ی هفتگی تمام گروه‌های آموزشی',
        html,
        exportExcelFn,
        exportWordFn
    );
}

// ============================================================
// گوش دادن به رویدادها
// ============================================================

if (typeof EventBusInstance !== 'undefined') {
    EventBusInstance.on('course:added', () => {
        window.safeSchedule(renderViewPanels, 'viewPanels');
    });
    EventBusInstance.on('course:updated', () => {
        window.safeSchedule(renderViewPanels, 'viewPanels');
    });
    EventBusInstance.on('course:deleted', () => {
        window.safeSchedule(renderViewPanels, 'viewPanels');
    });
    EventBusInstance.on('prof:added', () => {
        window.safeSchedule(syncViewSelectOptions, 'syncView');
        window.safeSchedule(renderViewPanels, 'viewPanels');
    });
    EventBusInstance.on('prof:deleted', () => {
        window.safeSchedule(syncViewSelectOptions, 'syncView');
        window.safeSchedule(renderViewPanels, 'viewPanels');
    });
    EventBusInstance.on('class:added', () => {
        window.safeSchedule(renderViewPanels, 'viewPanels');
    });
    EventBusInstance.on('class:deleted', () => {
        window.safeSchedule(renderViewPanels, 'viewPanels');
    });
    EventBusInstance.on('term:loaded', () => {
        window.safeSchedule(renderViewPanels, 'viewPanels');
        window.safeSchedule(syncViewSelectOptions, 'syncView');
    });
}

// ============================================================
// صادرات به window
// ============================================================

if (typeof window !== 'undefined') {
    window.renderProfSchedule = renderProfSchedule;
    window.renderStudentSchedule = renderStudentSchedule;
    window.detectProfConflict = detectProfConflict;
    window.renderDaysReport = renderDaysReport;
    window.syncViewSelectOptions = syncViewSelectOptions;
    window.renderViewPanels = renderViewPanels;
    window.previewProfScheduleModal = previewProfScheduleModal;
    window.previewGroupScheduleModal = previewGroupScheduleModal;
    window.previewDaysReportModal = previewDaysReportModal;
    window.previewDailyExamScheduleModal = previewDailyExamScheduleModal;
    window.previewGroupExamModal = previewGroupExamModal;
    window.previewProfExamModal = previewProfExamModal;
    window.previewAllProfsModal = previewAllProfsModal;
    window.previewAllGroupsModal = previewAllGroupsModal;
}
