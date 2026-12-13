// ============================================================
// UI - توابع کمکی (نسخه ۳.۱.۰ پاک‌سازی‌شده)
// ============================================================
// تغییرات:
//   • حذف توابع مرده generateYearSelect / generateMonthSelect / generateDaySelect
//     (با updateCourseField(idx) فراخوانی می‌شدند که دیگر وجود ندارد).
//   • حذف صادرات اشتباه window.openSettingsModal و window.closeSettingsModal
//     (این توابع در modal-settings.js تعریف شده‌اند).

function updateHeaderTitles() {
    const sub = Dom.get('mainHeaderSubTitle');
    if (sub) {
        if (AppState.facultyName) {
            sub.innerText = `| دانشکده ${AppState.facultyName}`;
        } else {
            sub.innerText = '';
        }
    }

    const activeDisplay = document.getElementById('activeTermDisplay');
    if (activeDisplay) {
        const termName = AppState.currentTerm || '(هیچ ترمی انتخاب نشده)';
        const isLocked = AppState.isTermLocked(AppState.currentTerm);
        const lockIcon = isLocked ? '🔒' : '🔓';

        const term = AppState.currentTerm ? AppState.allTerms[AppState.currentTerm] : null;
        const startDate = term?.termStartDate || '--------';
        const endDate = term?.termEndDate || '--------';
        const examStart = AppState.examStartDate || '--------';
        const examEnd = AppState.examEndDate || '--------';

        let lockDateHtml = '';
        if (isLocked && term?.lockedAt) {
            const lockDate = new Date(term.lockedAt);
            let dateStr = '--------';
            let timeStr = '';
            try {
                const pDate = new persianDate(lockDate);
                dateStr = `${pDate.year()}/${String(pDate.month()).padStart(2,'0')}/${String(pDate.date()).padStart(2,'0')}`;
                timeStr = `${String(pDate.hour()).padStart(2,'0')}:${String(pDate.minute()).padStart(2,'0')}`;
            } catch(e) {
                dateStr = lockDate.toLocaleDateString('fa-IR');
                timeStr = lockDate.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });
            }
            lockDateHtml = `<span style="color:#dc2626; font-size:0.8rem;"> (قفل شده در ${dateStr} ساعت ${timeStr})</span>`;
        }

        activeDisplay.innerHTML = `
            <span style="font-weight:700;">${termName} ${lockIcon}</span>
            ${lockDateHtml}
            <span style="color:var(--text-main); opacity:0.7; margin:0 4px;">|</span>
            <span style="font-size:0.85rem;">📅 تقویم آموزشی: ${startDate} تا ${endDate}</span>
            <span style="color:var(--text-main); opacity:0.7; margin:0 4px;">|</span>
            <span style="font-size:0.85rem;">📝 بازه‌ی امتحانات: ${examStart} تا ${examEnd}</span>
        `;
    }
}

function updateTermSelector() {
    const selector = document.getElementById('termSelector');
    if (!selector) return;

    const termNames = Object.keys(AppState.allTerms);
    const currentTerm = AppState.currentTerm;

    const currentOptions = [...selector.options].map(o => o.value);
    if (currentOptions.length !== termNames.length ||
        !termNames.every(t => currentOptions.includes(t))) {
        selector.innerHTML = "";
        termNames.forEach(t => {
            const opt = document.createElement("option");
            opt.value = t;
            opt.textContent = t;
            if (t === currentTerm) opt.selected = true;
            selector.appendChild(opt);
        });
    } else {
        selector.value = currentTerm;
    }

    if (selector.value !== currentTerm) {
        selector.value = currentTerm;
    }
}

function initTheme() {
    const themeSelect = document.getElementById('themeSelect');
    if (!themeSelect) return;

    const savedTheme = localStorage.getItem("appTheme") || "default";
    themeSelect.value = savedTheme;
    applyTheme(savedTheme);
    themeSelect.onchange = (e) => {
        localStorage.setItem("appTheme", e.target.value);
        applyTheme(e.target.value);
    };
}

function applyTheme(themeName) {
    if (themeName === "default") {
        document.documentElement.removeAttribute("data-theme");
    } else {
        document.documentElement.setAttribute("data-theme", themeName);
    }
    if (typeof renderDensityChart === 'function') renderDensityChart();
}

function initTabs() {
    const tabs = document.querySelectorAll(".main-tab");
    tabs.forEach(tab => {
        tab.onclick = () => {
            tabs.forEach(t => t.classList.remove("active"));
            document.querySelectorAll(".content-panel").forEach(p => p.classList.remove("active-panel"));
            tab.classList.add("active");
            const target = tab.getAttribute("data-tab");
            if (target === "combined") {
                const combinedPanel = document.getElementById("combinedPanel");
                if (combinedPanel) combinedPanel.classList.add("active-panel");
                renderViewPanels();
            } else if (target === "stats") {
                const statsPanel = document.getElementById("statsPanel");
                if (statsPanel) statsPanel.classList.add("active-panel");
                renderStatsPanel();
            } else if (target === "labs") {
                const labsPanel = document.getElementById("labsPanel");
                if (labsPanel) labsPanel.classList.add("active-panel");
                if (typeof renderLabSchedulePanel === 'function') renderLabSchedulePanel();
            } else if (target === "service") {
                const servicePanel = document.getElementById("servicePanel");
                if (servicePanel) servicePanel.classList.add("active-panel");
                if (typeof renderServiceSchedulePanel === 'function') renderServiceSchedulePanel();
            } else if (target === "coursesDb") {
                const coursesDbPanel = document.getElementById("coursesDbPanel");
                if (coursesDbPanel) coursesDbPanel.classList.add("active-panel");
                if (typeof renderCoursesDatabasePanel === 'function') renderCoursesDatabasePanel();
            } else if (target === "edit") {
                const editPanel = document.getElementById("editPanel");
                if (editPanel) editPanel.classList.add("active-panel");
                renderEditPanel();
            }
        };
    });
}

// ===== رندر حالت خالی =====
function renderEmptyState() {
    const profSchedule = Dom.get('profSchedule');
    if (profSchedule) {
        profSchedule.innerHTML =
            `<div class="info-msg" style="padding:40px; font-size:1.2rem;">
                <p style="font-size:2rem;">📂</p>
                <p>هنوز هیچ داده‌ای تعریف نشده است.</p>
                <p style="font-size:0.9rem; color:#64748b;">برای شروع، روی دکمه‌ی <strong>⚙️ تنظیمات اولیه</strong> در هدر کلیک کنید و اطلاعات دانشکده را تنظیم کنید، سپس ترم‌ها، کلاس‌ها، گروه‌ها و استادان را اضافه کنید.</p>
                <button onclick="openSettingsModal()" class="success-btn" style="margin-top:15px; padding:10px 30px;">➕ شروع تنظیمات</button>
            </div>`;
    }

    const studentScheduleDisplay = Dom.get('studentScheduleDisplay');
    if (studentScheduleDisplay) studentScheduleDisplay.innerHTML = "";

    const daysReportPreview = Dom.get('daysReportPreview');
    if (daysReportPreview) daysReportPreview.innerHTML = "";

    renderEditPanel();
    syncViewSelectOptions();

    const profStatsBody = Dom.get('profStatsTableBody');
    if (profStatsBody) {
        profStatsBody.innerHTML =
            `<tr><td colspan="7" class="empty-slot">هیچ داده‌ای وجود ندارد.</td></tr>`;
    }
    const timeStatsTableBody = Dom.get('timeStatsTableBody');
    if (timeStatsTableBody) timeStatsTableBody.innerHTML = "";

    updateHeaderTitles();
}

// ============================================================
// مودال نمایش جدول و خروجی
// ============================================================

let _previewExportExcelFn = null;
let _previewExportWordFn = null;

function openTablePreviewModal(title, htmlContent, exportExcelFn, exportWordFn) {
    const modal = document.getElementById('tablePreviewModal');
    const titleEl = document.getElementById('tablePreviewTitle');
    const contentEl = document.getElementById('tablePreviewContent');

    if (!modal || !titleEl || !contentEl) {
        console.error('❌ المان‌های مودال نمایش جدول پیدا نشدند!');
        showMessage('خطا در نمایش مودال', 'خطا', 'error', '⚠️');
        return;
    }

    titleEl.textContent = title;
    contentEl.innerHTML = htmlContent;

    _previewExportExcelFn = exportExcelFn || null;
    _previewExportWordFn = exportWordFn || null;

    const excelBtn = document.getElementById('previewExportExcelBtn');
    const wordBtn = document.getElementById('previewExportWordBtn');

    if (excelBtn) {
        excelBtn.onclick = function() {
            if (typeof _previewExportExcelFn === 'function') {
                _previewExportExcelFn();
            } else {
                showMessage('تابع خروجی اکسل در دسترس نیست.', 'خطا', 'error', '⚠️');
            }
        };
    }

    if (wordBtn) {
        wordBtn.onclick = function() {
            if (typeof _previewExportWordFn === 'function') {
                _previewExportWordFn();
            } else {
                showMessage('تابع خروجی ورد در دسترس نیست.', 'خطا', 'error', '⚠️');
            }
        };
    }

    modal.style.display = 'flex';
    modal.style.alignItems = 'center';
    modal.style.justifyContent = 'center';
}

function closeTablePreviewModal() {
    const modal = document.getElementById('tablePreviewModal');
    if (modal) {
        modal.style.display = 'none';
    }
    _previewExportExcelFn = null;
    _previewExportWordFn = null;
}

// ============================================================
// صادرات به window
// ============================================================

if (typeof window !== 'undefined') {
    window.updateHeaderTitles = updateHeaderTitles;
    window.updateTermSelector = updateTermSelector;
    window.initTheme = initTheme;
    window.applyTheme = applyTheme;
    window.initTabs = initTabs;
    window.renderEmptyState = renderEmptyState;
    window.openTablePreviewModal = openTablePreviewModal;
    window.closeTablePreviewModal = closeTablePreviewModal;
}
