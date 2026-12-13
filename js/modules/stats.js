// ============================================================
// STATS - آمار و نمودارها (نسخه ۴.۰.۱ - پاک‌سازی‌شده)
// ============================================================
// این فایل شامل getOccupiedRoomsCount است (تنها نسخه‌ی فعال).
// schedule.js دیگر این تابع را تعریف نمی‌کند.

let examDensityChart = null;
let examDensityData = {};
let _densityChartInstance = null;

// ===== رندر پنل آمار =====
function renderStatsPanel() {
    window.safeSchedule(renderProfStats, 'profStats');
    window.safeSchedule(renderTimeStats, 'timeStats');
    window.safeSchedule(renderDensityChart, 'densityChart');
    window.safeSchedule(renderExamDensityStats, 'examDensityStats');
}

// ===== آمار اساتید با ضرایب پویا =====
function renderProfStats() {
    const pBody = Dom.get('profStatsTableBody');
    if (!pBody) return;
    pBody.innerHTML = "";

    const profs = AppState.profsDatabase;
    const scheduleData = AppState.scheduleData;

    const coeffs = AppState.coefficients || {
        gradMultiplier: 1.5,
        firstTimeMultiplier: 2,
        labMultiplier: 1.3,
        exerciseBonus: 0.7
    };

    if (profs.length === 0) {
        pBody.innerHTML = `<tr><td colspan="5" class="empty-slot">داده‌ای برای تحلیل وجود ندارد.</td></tr>`;
        return;
    }

    profs.forEach(prof => {
        let totalUnits = 0;
        let totalEquivalentHours = 0;
        let activeDays = new Set();
        const uniqueCourses = new Map();

        Object.keys(scheduleData).forEach(deg => {
            Object.keys(scheduleData[deg]).forEach(grp => {
                (scheduleData[deg][grp] || []).forEach(c => {
                    if (c.prof === prof) {
                        const unit = parseFloat(cleanNum(c.unitCount)) || 0;
                        const uniqueKey = `${c.name}_${unit}_${deg}_${c.isLab}_${c.hasExercise}_${c.isFirstTime}`;

                        if (!uniqueCourses.has(uniqueKey)) {
                            uniqueCourses.set(uniqueKey, {
                                unit,
                                degree: deg,
                                hasExercise: c.hasExercise || false,
                                isFirstTime: c.isFirstTime || false,
                                isLab: c.isLab || false
                            });
                            totalUnits += unit;

                            let eqHour = unit;
                            const isLab = c.isLab || false;
                            const hasExercise = c.hasExercise || false;
                            const isFirstTime = c.isFirstTime || false;

                            if (deg === "کارشناسی") {
                                if (isLab) {
                                    eqHour = unit * coeffs.labMultiplier;
                                } else if (hasExercise) {
                                    eqHour = unit + coeffs.exerciseBonus;
                                }
                            } else {
                                if (isFirstTime) {
                                    eqHour = unit * coeffs.firstTimeMultiplier;
                                } else {
                                    eqHour = unit * coeffs.gradMultiplier;
                                }
                                if (hasExercise) {
                                    eqHour += coeffs.exerciseBonus;
                                }
                            }

                            totalEquivalentHours += eqHour;
                        }
                    }
                });
            });
        });

        Object.keys(scheduleData).forEach(deg => {
            Object.keys(scheduleData[deg]).forEach(grp => {
                (scheduleData[deg][grp] || []).forEach(c => {
                    if (c.prof === prof) {
                        if (c.day1) activeDays.add(c.day1);
                        if (c.day2) activeDays.add(c.day2);
                    }
                });
            });
        });

        if (totalUnits > 0 || totalEquivalentHours > 0 || activeDays.size > 0) {
            let tr = document.createElement("tr");
            tr.innerHTML = `<td><b>${escapeHtml(prof)}</b></td>
                      <td><span class="badge badge-unit">${toPersianDigits(totalUnits)}</span></td>
                      <td><span class="badge badge-unit">${toPersianDigits(Math.round(totalEquivalentHours * 10) / 10)}</span></td>
                      <td>${toPersianDigits(uniqueCourses.size)}</td>
                      <td><span class="badge badge-day">${toPersianDigits(activeDays.size)} روز</span></td>`;
            pBody.appendChild(tr);
        }
    });

    if (!pBody.innerHTML) {
        pBody.innerHTML = `<tr><td colspan="5" class="empty-slot">داده‌ای برای تحلیل وجود ندارد.</td></tr>`;
    }
}

// ===== آمار زمانی =====
function renderTimeStats() {
    const tBody = Dom.get('timeStatsTableBody');
    if (!tBody) return;
    tBody.innerHTML = "";

    const daysList = window.daysList || [];
    const timesList = window.timesList || [];

    daysList.forEach(day => {
        let tr = document.createElement("tr");
        tr.innerHTML = `<td style="background:var(--bg-toolbar); font-weight:bold;">${day}</td>`;
        let dayTotal = 0;
        timesList.forEach(time => {
            let count = getOccupiedRoomsCount(day, time);
            dayTotal += count;
            let densityPercent = Math.min(100, Math.round((count / AppState.maxDensity) * 100));
            let color = "#16a34a";
            if (densityPercent > 80) color = "#dc2626";
            else if (densityPercent > 50) color = "#ea580c";
            tr.innerHTML +=
                `<td style="color:${color}; font-weight:bold;">${toPersianDigits(count)} کلاس<br><span style="font-size:0.65rem; font-weight:normal; color:#64748b;">(${toPersianDigits(densityPercent)}٪ تراکم)</span></td>`;
        });
        tr.innerHTML += `<td style="background:var(--bg-main); font-weight:bold; font-size:0.9rem;">${toPersianDigits(dayTotal)}</td>`;
        tBody.appendChild(tr);
    });
}

// ===== getOccupiedRoomsCount (تنها نسخه فعال — در schedule.js حذف شده) =====
function getOccupiedRoomsCount(day, time) {
    let rooms = new Set();
    const scheduleData = AppState.scheduleData;
    Object.keys(scheduleData).forEach(deg => {
        Object.keys(scheduleData[deg]).forEach(grp => {
            (scheduleData[deg][grp] || []).forEach(c => {
                if (c.day1 === day && c.time1 === time && c.class1) rooms.add(c.class1);
                if (c.day2 === day && c.time2 === time && c.class2) rooms.add(c.class2);
            });
        });
    });
    return rooms.size;
}

// ===== رندر نمودار تراکم =====
function renderDensityChart() {
    const canvas = Dom.get('densityChart');
    if (!canvas) return;

    if (_densityChartInstance) {
        try { _densityChartInstance.destroy(); } catch(e) {}
        _densityChartInstance = null;
    }

    if (AppState.densityChart) {
        try { AppState.densityChart.destroy(); } catch(e) {}
        AppState.setDensityChart(null);
    }

    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const daysList = window.daysList || [];
    const timesList = window.timesList || [];

    const data = {};
    daysList.forEach(day => {
        data[day] = {};
        timesList.forEach(time => {
            data[day][time] = getOccupiedRoomsCount(day, time);
        });
    });

    const datasets = timesList.map((time, idx) => {
        const colorPalette = ['#1e3a8a', '#0f766e', '#b45309', '#6b21a5', '#be185d', '#15803d'];
        const bgColor = colorPalette[idx % colorPalette.length];
        return {
            label: time,
            data: daysList.map(day => data[day][time]),
            backgroundColor: bgColor,
            borderColor: bgColor,
            borderWidth: 1,
            borderRadius: 4,
        };
    });

    try {
        _densityChartInstance = new Chart(ctx, {
            type: 'bar',
            data: { labels: daysList, datasets: datasets },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: { position: 'top', rtl: false, labels: { font: { size: 12 } } },
                    tooltip: { callbacks: { label: (ctx) => `${ctx.dataset.label}: ${ctx.raw} کلاس` } }
                },
                scales: {
                    y: { beginAtZero: true, title: { display: true, text: 'تعداد کلاس‌های همزمان', font: { size: 16 } }, ticks: { stepSize: 1 } },
                    x: { title: { display: true, text: 'روزهای هفته', font: { size: 13 } }, ticks: { font: { size: 13 } } }
                }
            }
        });
        AppState.setDensityChart(_densityChartInstance);
    } catch (e) {
        console.error("خطا در ایجاد نمودار:", e);
    }
}

// ============================================================
// آمار امتحانات
// ============================================================

function calculateExamDensity() {
    examDensityData = {};
    const timeSlots = window.timesList || ["۷:۳۰ تا ۸:۴۵", "۹:۰۰ تا ۱۰:۱۵", "۱۰:۳۰ تا ۱۱:۴۵", "۱۳:۰۰ تا ۱۴:۱۵", "۱۴:۳۰ تا ۱۵:۴۵", "۱۶:۰۰ تا ۱۷:۱۵"];
    const uniqueCourses = new Map();
    const scheduleData = AppState.scheduleData;

    Object.keys(scheduleData).forEach(degree => {
        Object.keys(scheduleData[degree]).forEach(group => {
            (scheduleData[degree][group] || []).forEach(course => {
                if (course.examDate && course.examTime) {
                    const uniqueKey = `${course.name}|${course.prof || 'نامشخص'}|${course.examDate}|${course.examTime}`;

                    if (!uniqueCourses.has(uniqueKey)) {
                        uniqueCourses.set(uniqueKey, {
                            name: course.name,
                            prof: course.prof || "نامشخص",
                            examDate: course.examDate,
                            examTime: course.examTime,
                            examLocation: course.examLocation || "تعیین نشده",
                            groups: []
                        });
                    }

                    const courseData = uniqueCourses.get(uniqueKey);
                    const groupInfo = `${degree} - ${group}`;
                    if (!courseData.groups.includes(groupInfo)) {
                        courseData.groups.push(groupInfo);
                    }
                }
            });
        });
    });

    uniqueCourses.forEach((courseData) => {
        const dateKey = courseData.examDate;
        const timeKey = courseData.examTime;

        if (!examDensityData[dateKey]) {
            examDensityData[dateKey] = {};
            timeSlots.forEach(t => examDensityData[dateKey][t] = []);
        }
        if (!examDensityData[dateKey][timeKey]) {
            examDensityData[dateKey][timeKey] = [];
        }

        examDensityData[dateKey][timeKey].push({
            name: courseData.name,
            prof: courseData.prof,
            examLocation: courseData.examLocation,
            groups: courseData.groups
        });
    });

    const sortedDates = Object.keys(examDensityData).sort((a, b) => {
        const aParsed = parseExamDate(a);
        const bParsed = parseExamDate(b);
        if (!aParsed || !bParsed) return 0;
        const dateA = new persianDate([aParsed.year, aParsed.month, aParsed.day]);
        const dateB = new persianDate([bParsed.year, bParsed.month, bParsed.day]);
        return dateA.valueOf() - dateB.valueOf();
    });

    const sortedData = {};
    sortedDates.forEach(date => {
        sortedData[date] = examDensityData[date];
    });
    examDensityData = sortedData;

    return examDensityData;
}

function renderExamDensityStats() {
    calculateExamDensity();
    const container = Dom.get('examDensityStats');
    if (!container) return;

    const dates = Object.keys(examDensityData);
    if (dates.length === 0) {
        container.innerHTML = `<div class="info-msg">هیچ امتحانی برنامه‌ریزی نشده است.</div>`;
        const chartContainer = document.getElementById("examDensityChartContainer");
        if (chartContainer) chartContainer.style.display = "none";
        return;
    }

    const timeSlots = window.timesList || ["۷:۳۰ تا ۸:۴۵", "۹:۰۰ تا ۱۰:۱۵", "۱۰:۳۰ تا ۱۱:۴۵", "۱۳:۰۰ تا ۱۴:۱۵", "۱۴:۳۰ تا ۱۵:۴۵", "۱۶:۰۰ تا ۱۷:۱۵"];
    const timeLabels = ["۷:۳۰", "۹:۰۰", "۱۰:۳۰", "۱۳:۰۰", "۱۴:۳۰", "۱۶:۰۰"];

    let totalExams = 0;
    let maxCount = 0;
    let maxDate = "";
    let maxTime = "";
    let minCount = Infinity;
    let minDate = "";
    let minTime = "";
    let totalSlots = 0;

    dates.forEach(date => {
        timeSlots.forEach(time => {
            const count = (examDensityData[date]?.[time] || []).length;
            if (count > 0) totalSlots++;
            totalExams += count;
            if (count > maxCount) {
                maxCount = count;
                maxDate = date;
                maxTime = time;
            }
            if (count > 0 && count < minCount) {
                minCount = count;
                minDate = date;
                minTime = time;
            }
        });
    });

    if (minCount === Infinity) minCount = 0;
    const avgExams = totalSlots > 0 ? (totalExams / totalSlots) : 0;

    function getDateDisplay(dateStr) {
        const parsed = parseExamDate(dateStr);
        if (!parsed) return dateStr;
        const pDate = new persianDate([parsed.year, parsed.month, parsed.day]);
        const dayNames = ["شنبه", "یک‌شنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنج‌شنبه", "جمعه"];
        const dayIndex = (pDate.day() + 6) % 7;
        const dayName = dayNames[dayIndex] || "";
        return `${dayName} ${toPersianDigits(parsed.year)}/${toPersianDigits(String(parsed.month).padStart(2,'0'))}/${toPersianDigits(String(parsed.day).padStart(2,'0'))}`;
    }

    let cardsHtml = `
        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap:10px; margin-bottom:20px;">
            <div class="stat-card" style="background:var(--bg-card); padding:12px; border-radius:8px; text-align:center; border-right:4px solid #2563eb;">
                <div style="font-size:1.5rem; font-weight:bold; color:#2563eb;">${toPersianDigits(totalExams)}</div>
                <div style="font-size:0.8rem; color:var(--text-secondary);">کل امتحانات</div>
            </div>
            <div class="stat-card" style="background:var(--bg-card); padding:12px; border-radius:8px; text-align:center; border-right:4px solid #dc2626;">
                <div style="font-size:1.2rem; font-weight:bold; color:#dc2626;">${toPersianDigits(maxCount)}</div>
                <div style="font-size:0.75rem; color:var(--text-secondary);">بیشترین تراکم</div>
                <div style="font-size:0.65rem; color:#64748b;">${maxDate ? getDateDisplay(maxDate) : '-'} - ${maxTime ? maxTime.split(' تا ')[0] : '-'}</div>
            </div>
            <div class="stat-card" style="background:var(--bg-card); padding:12px; border-radius:8px; text-align:center; border-right:4px solid #16a34a;">
                <div style="font-size:1.2rem; font-weight:bold; color:#16a34a;">${toPersianDigits(minCount)}</div>
                <div style="font-size:0.75rem; color:var(--text-secondary);">کمترین تراکم</div>
                <div style="font-size:0.65rem; color:#64748b;">${minDate ? getDateDisplay(minDate) : '-'} - ${minTime ? minTime.split(' تا ')[0] : '-'}</div>
            </div>
            <div class="stat-card" style="background:var(--bg-card); padding:12px; border-radius:8px; text-align:center; border-right:4px solid #b45309;">
                <div style="font-size:1.2rem; font-weight:bold; color:#b45309;">${toPersianDigits(Math.round(avgExams * 10) / 10)}</div>
                <div style="font-size:0.75rem; color:var(--text-secondary);">میانگین در هر سانس</div>
            </div>
        </div>
    `;

    let tableHtml = `
        <div style="overflow-x:auto; margin-top:10px;">
        <table class="schedule-table" style="font-size:0.8rem;">
            <thead>
                <tr>
                    <th style="min-width:120px;">تاریخ</th>
                    ${timeLabels.map(t => `<th>${t}</th>`).join('')}
                    <th style="background:var(--bg-toolbar);">جمع</th>
                </tr>
            </thead>
            <tbody>
    `;

    let columnTotals = {};
    timeLabels.forEach(t => columnTotals[t] = 0);
    let grandTotal = 0;

    dates.forEach(date => {
        const dateDisplay = getDateDisplay(date);
        let rowTotal = 0;
        let cells = timeLabels.map((label, idx) => {
            const time = timeSlots[idx];
            const count = (examDensityData[date]?.[time] || []).length;
            const color = count > 10 ? '#dc2626' : count > 6 ? '#ea580c' : count > 3 ? '#eab308' : '#16a34a';
            rowTotal += count;
            columnTotals[label] = (columnTotals[label] || 0) + count;
            grandTotal += count;
            return `<td style="text-align:center; color:${color}; font-weight:bold; cursor:pointer;" onclick="showExamDetailsForSlot('${date}', '${time}')">
                ${count > 0 ? toPersianDigits(count) : '-'}
                ${count > 0 ? `<div style="font-size:0.5rem; color:#64748b; font-weight:normal;">${toPersianDigits(Math.round(count / 5 * 20))}%</div>` : ''}
            </td>`;
        });
        tableHtml += `<tr>
            <td style="background:var(--bg-toolbar); font-weight:bold; font-size:0.75rem;">${dateDisplay}</td>
            ${cells.join('')}
            <td style="background:var(--bg-toolbar); font-weight:bold; text-align:center;">${toPersianDigits(rowTotal)}</td>
        </tr>`;
    });

    let totalRow = timeLabels.map(label => {
        const val = columnTotals[label] || 0;
        const color = val > 30 ? '#dc2626' : val > 20 ? '#ea580c' : val > 10 ? '#eab308' : '#16a34a';
        return `<td style="text-align:center; font-weight:bold; color:${color}; background:var(--bg-hover);">${toPersianDigits(val)}</td>`;
    });

    tableHtml += `
        <tr style="border-top:2px solid var(--border-color);">
            <td style="background:var(--bg-toolbar); font-weight:bold; text-align:center;">جمع کل</td>
            ${totalRow.join('')}
            <td style="background:var(--bg-toolbar); font-weight:bold; text-align:center;">${toPersianDigits(grandTotal)}</td>
        </tr>
    `;

    tableHtml += `</tbody></table></div>`;

    let chartHtml = `
        <div id="examDensityChartContainer" style="margin-top:20px; height:300px; position:relative;">
            <canvas id="examDensityChart"></canvas>
        </div>
    `;

    container.innerHTML = cardsHtml + tableHtml + chartHtml;
    renderExamDensityChart();
}

function renderExamDensityChart() {
    const canvas = document.getElementById("examDensityChart");
    if (!canvas) return;

    const dates = Object.keys(examDensityData);
    if (dates.length === 0) {
        const chartContainer = document.getElementById("examDensityChartContainer");
        if (chartContainer) chartContainer.style.display = "none";
        return;
    }

    if (examDensityChart) {
        try { examDensityChart.destroy(); } catch(e) {}
        examDensityChart = null;
    }

    const timeSlots = window.timesList || ["۷:۳۰ تا ۸:۴۵", "۹:۰۰ تا ۱۰:۱۵", "۱۰:۳۰ تا ۱۱:۴۵", "۱۳:۰۰ تا ۱۴:۱۵", "۱۴:۳۰ تا ۱۵:۴۵", "۱۶:۰۰ تا ۱۷:۱۵"];
    const timeLabels = ["۷:۳۰", "۹:۰۰", "۱۰:۳۰", "۱۳:۰۰", "۱۴:۳۰", "۱۶:۰۰"];
    const colors = ['#1e3a8a', '#0f766e', '#b45309', '#6b21a5', '#be185d', '#15803d'];

    const datasets = timeSlots.map((time, idx) => {
        const data = dates.map(date => (examDensityData[date]?.[time] || []).length);
        return {
            label: timeLabels[idx],
            data: data,
            backgroundColor: colors[idx % colors.length],
            borderColor: colors[idx % colors.length],
            borderWidth: 1,
            borderRadius: 2,
        };
    });

    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const labels = dates.map(date => {
        const parsed = parseExamDate(date);
        if (!parsed) return date;
        const pDate = new persianDate([parsed.year, parsed.month, parsed.day]);
        const dayNames = ["شنبه", "یک‌شنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنج‌شنبه", "جمعه"];
        const dayIndex = (pDate.day() + 6) % 7;
        const dayName = dayNames[dayIndex] || "";
        return `${dayName}\n${toPersianDigits(parsed.day)}/${toPersianDigits(parsed.month)}`;
    });

    try {
        examDensityChart = new Chart(ctx, {
            type: 'bar',
            data: { labels: labels, datasets: datasets },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'top', rtl: false, labels: { font: { size: 12 }, boxWidth: 12 } },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => `${ctx.dataset.label}: ${ctx.raw} امتحان`,
                            title: (items) => {
                                const date = dates[items[0].dataIndex];
                                const parsed = parseExamDate(date);
                                if (!parsed) return date;
                                const pDate = new persianDate([parsed.year, parsed.month, parsed.day]);
                                const dayNames = ["شنبه", "یک‌شنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنج‌شنبه", "جمعه"];
                                const dayIndex = (pDate.day() + 6) % 7;
                                const dayName = dayNames[dayIndex] || "";
                                return `${dayName} ${toPersianDigits(parsed.year)}/${toPersianDigits(String(parsed.month).padStart(2,'0'))}/${toPersianDigits(String(parsed.day).padStart(2,'0'))}`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        title: { display: true, text: 'تعداد امتحانات', font: { size: 18 } },
                        ticks: { stepSize: 1, font: { size: 15 } }
                    },
                    x: {
                        title: { display: true, text: 'تاریخ امتحان', font: { size: 16 } },
                        ticks: { font: { size: 15 }, maxRotation: 45, minRotation: 45 }
                    }
                }
            }
        });
    } catch (e) {
        console.error("خطا در ایجاد نمودار امتحانات:", e);
    }
}

function showExamDetailsForSlot(date, time) {
    const exams = examDensityData[date]?.[time] || [];
    if (exams.length === 0) {
        showMessage("هیچ امتحانی در این ساعت و تاریخ ثبت نشده است.", "اطلاع", "info", "📢");
        return;
    }

    const parsed = parseExamDate(date);
    let dateDisplay = date;
    if (parsed) {
        const pDate = new persianDate([parsed.year, parsed.month, parsed.day]);
        const dayNames = ["شنبه", "یک‌شنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنج‌شنبه", "جمعه"];
        const dayIndex = (pDate.day() + 6) % 7;
        const dayName = dayNames[dayIndex] || "";
        dateDisplay = `${dayName} ${toPersianDigits(parsed.year)}/${toPersianDigits(String(parsed.month).padStart(2,'0'))}/${toPersianDigits(String(parsed.day).padStart(2,'0'))}`;
    }

    const timeDisplay = time.split(" تا ")[0] + " تا " + time.split(" تا ")[1];

    let html = `
        <div style="direction:rtl;">
            <h3 style="margin:0 0 10px 0; color:#b45309;">📅 ${dateDisplay}</h3>
            <h4 style="margin:0 0 15px 0; color:#2563eb;">⏰ ساعت: ${timeDisplay}</h4>
            <p style="margin:0 0 10px 0; color:var(--text-secondary);">تعداد امتحانات: ${toPersianDigits(exams.length)}</p>
            <table style="width:100%; border-collapse:collapse; font-size:0.85rem;">
                <thead>
                    <tr>
                        <th style="border:1px solid var(--border-color); padding:6px; text-align:center;">نام درس</th>
                        <th style="border:1px solid var(--border-color); padding:6px; text-align:center;">استاد</th>
                        <th style="border:1px solid var(--border-color); padding:6px; text-align:center;">گروه‌ها</th>
                        <th style="border:1px solid var(--border-color); padding:6px; text-align:center;">مکان</th>
                    </tr>
                </thead>
                <tbody>
    `;

    exams.forEach(exam => {
        const groupsStr = exam.groups ? exam.groups.join('، ') : '-';
        html += `
            <tr>
                <td style="border:1px solid var(--border-color); padding:6px; text-align:center;"><b>${escapeHtml(exam.name)}</b></td>
                <td style="border:1px solid var(--border-color); padding:6px; text-align:center;">${escapeHtml(exam.prof)}</td>
                <td style="border:1px solid var(--border-color); padding:6px; text-align:center; font-size:0.75rem;">${escapeHtml(groupsStr)}</td>
                <td style="border:1px solid var(--border-color); padding:6px; text-align:center;">${escapeHtml(exam.examLocation)}</td>
            </tr>
        `;
    });

    html += `</tbody></table></div>`;

    const modal = document.createElement('div');
    modal.style.cssText = `
        position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.5);
        display:flex; justify-content:center; align-items:center; z-index:9999;
    `;
    modal.onclick = (e) => { if (e.target === modal) modal.remove(); };

    const content = document.createElement('div');
    content.style.cssText = `
        background:var(--bg-main); padding:20px; border-radius:12px; max-width:650px;
        width:90%; max-height:80vh; overflow-y:auto; box-shadow:0 10px 40px rgba(0,0,0,0.3);
    `;
    content.innerHTML = html + `
        <div style="text-align:center; margin-top:15px;">
            <button onclick="this.closest('div[style]').parentElement.remove()"
                    style="padding:8px 24px; background:#2563eb; color:#fff; border:none; border-radius:6px; cursor:pointer;">
                بستن
            </button>
        </div>
    `;
    modal.appendChild(content);
    document.body.appendChild(modal);
}

// ============================================================
// صادرات به window
// ============================================================

if (typeof window !== 'undefined') {
    window.renderStatsPanel = renderStatsPanel;
    window.renderProfStats = renderProfStats;
    window.renderTimeStats = renderTimeStats;
    window.renderDensityChart = renderDensityChart;
    window.renderExamDensityStats = renderExamDensityStats;
    window.renderExamDensityChart = renderExamDensityChart;
    window.calculateExamDensity = calculateExamDensity;
    window.getOccupiedRoomsCount = getOccupiedRoomsCount;
    window.showExamDetailsForSlot = showExamDetailsForSlot;
}
