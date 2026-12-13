// ============================================================
// UI - مودال تنظیمات (نسخه ۴.۰.۱ - پاک‌سازی‌شده)
// ============================================================
// تغییرات:
//   • حذف addEventListener تکراری برای saveSettingsInfoBtn (همان onclick در main.js کافی است).

function openSettingsModal() {
    const facultyNameInput = document.getElementById('settingFacultyName');
    const maxDensityInput = document.getElementById('settingMaxDensity');

    if (facultyNameInput) facultyNameInput.value = AppState.facultyName || "";
    if (maxDensityInput) maxDensityInput.value = AppState.maxDensity || 10;

    // ===== نمایش ضرایب فعلی =====
    const coeffs = AppState.coefficients || {
        gradMultiplier: 1.5,
        firstTimeMultiplier: 2,
        labMultiplier: 1.3,
        exerciseBonus: 0.7
    };

    const gradInput = document.getElementById('settingGradMultiplier');
    const firstInput = document.getElementById('settingFirstTimeMultiplier');
    const labInput = document.getElementById('settingLabMultiplier');
    const exerciseInput = document.getElementById('settingExerciseBonus');

    if (gradInput) gradInput.value = coeffs.gradMultiplier;
    if (firstInput) firstInput.value = coeffs.firstTimeMultiplier;
    if (labInput) labInput.value = coeffs.labMultiplier;
    if (exerciseInput) exerciseInput.value = coeffs.exerciseBonus;

    populateDateSelects();
    renderSettingsTermList();

    const copySelect = document.getElementById('settingCopyFromTerm');
    if (copySelect) {
        copySelect.innerHTML = `<option value="">(ترم جدید خالی)</option>`;
        Object.keys(AppState.allTerms).forEach(t => {
            if (t !== AppState.currentTerm) {
                copySelect.innerHTML += `<option value="${escapeHtml(t)}">کپی از «${escapeHtml(t)}»</option>`;
            }
        });
    }

    const settingsModal = document.getElementById('settingsModal');
    if (settingsModal) settingsModal.style.display = "flex";

    document.querySelectorAll('.settings-tab').forEach(tab => tab.classList.remove('active'));
    const infoTab = document.querySelector('.settings-tab[data-stab="info"]');
    if (infoTab) infoTab.classList.add('active');

    document.querySelectorAll('.settings-panel').forEach(p => p.classList.remove('active-panel'));
    const stabInfo = document.getElementById('stabInfo');
    if (stabInfo) stabInfo.classList.add('active-panel');
}

function closeSettingsModal() {
    const settingsModal = document.getElementById('settingsModal');
    if (settingsModal) settingsModal.style.display = "none";
}

function renderSettingsTermList() {
    const container = document.getElementById('termListContainerSettings');
    if (!container) return;

    container.innerHTML = "";
    const termNames = Object.keys(AppState.allTerms);

    if (termNames.length === 0) {
        container.innerHTML = "<p class='empty-slot'>هیچ ترمی تعریف نشده است.</p>";
        return;
    }

    termNames.forEach(t => {
        const div = document.createElement("div");
        div.className = "term-item-settings";
        const nameSpan = document.createElement("span");
        nameSpan.className = "term-name" + (t === AppState.currentTerm ? " active-term" : "");
        nameSpan.textContent = t;
        if (t === AppState.currentTerm) nameSpan.innerHTML += " ✅";

        const actions = document.createElement("div");
        actions.className = "term-actions";

        const loadBtn = document.createElement("button");
        loadBtn.className = "success-btn";
        loadBtn.textContent = "انتخاب";
        loadBtn.onclick = () => {
            saveCurrentTerm();
            loadTerm(t);
            renderSettingsTermList();
            closeSettingsModal();
            if (typeof updateTermSelector === 'function') updateTermSelector();
        };

        const deleteBtn = document.createElement("button");
        deleteBtn.className = "danger-btn";
        deleteBtn.textContent = "حذف";
        deleteBtn.onclick = () => {
            deleteTerm(t);
            renderSettingsTermList();
        };

        const lockBtn = document.createElement("button");
        const isLocked = AppState.isTermLocked(t);
        if (isLocked) {
            lockBtn.className = "danger-btn";
            lockBtn.textContent = "🔒 قفل شد";
            lockBtn.style.fontSize = "0.65rem";
            lockBtn.style.padding = "2px 8px";
            lockBtn.title = "برای باز کردن قفل کلیک کنید";
        } else {
            lockBtn.className = "success-btn";
            lockBtn.textContent = "🔓 باز است";
            lockBtn.style.fontSize = "0.65rem";
            lockBtn.style.padding = "2px 8px";
            lockBtn.title = "برای قفل کردن کلیک کنید";
        }
        lockBtn.onclick = async () => {
            if (isLocked) {
                const password = await showPrompt(
                    'برای باز کردن قفل ترم، پسورد را وارد کنید:',
                    'باز کردن قفل', 'info', '🔑', ''
                );
                if (password === null) return;
                if (AppState.verifyTermPassword(t, password)) {
                    AppState.unlockTerm(t);
                    await persistAllTerms();
                    renderSettingsTermList();
                    if (typeof updateHeaderTitles === 'function') updateHeaderTitles();
                    await showMessage(`✅ قفل ترم "${t}" باز شد.`, 'موفقیت', 'success', '✅');
                } else {
                    await showMessage('❌ پسورد اشتباه است.', 'خطا', 'error', '⚠️');
                }
            } else {
                const password = await showPrompt(
                    'یک پسورد برای قفل کردن ترم وارد کنید (حداقل ۴ کاراکتر):',
                    'قفل کردن ترم', 'info', '🔒', ''
                );
                if (password === null) return;
                if (password.length < 4) {
                    await showMessage('❌ پسورد باید حداقل ۴ کاراکتر باشد.', 'خطا', 'error', '⚠️');
                    return;
                }
                AppState.lockTerm(t, password);
                await persistAllTerms();
                renderSettingsTermList();
                if (typeof updateHeaderTitles === 'function') updateHeaderTitles();
                await showMessage(`✅ ترم "${t}" با موفقیت قفل شد.`, 'موفقیت', 'success', '✅');
            }
        };

        const dateBtn = document.createElement("button");
        dateBtn.className = "info-btn";
        dateBtn.textContent = "📅 تاریخ";
        dateBtn.style.fontSize = "0.65rem";
        dateBtn.style.padding = "2px 8px";
        dateBtn.onclick = async () => {
            const term = AppState.allTerms[t];
            const startDate = await showPrompt(
                'تاریخ شروع ترم (مثال: ۱۴۰۳/۰۷/۰۱):',
                'تاریخ شروع', 'info', '📅', term.termStartDate || ''
            );
            if (startDate === null) return;

            const endDate = await showPrompt(
                'تاریخ پایان ترم (مثال: ۱۴۰۳/۱۲/۲۹):',
                'تاریخ پایان', 'info', '📅', term.termEndDate || ''
            );
            if (endDate === null) return;

            if (startDate && endDate) {
                term.termStartDate = startDate;
                term.termEndDate = endDate;
                AppState.setAllTerms(AppState.allTerms);
                await persistAllTerms();
                renderSettingsTermList();
                if (AppState.currentTerm === t) {
                    if (typeof updateHeaderTitles === 'function') updateHeaderTitles();
                }
                await showMessage('✅ تاریخ‌های ترم ذخیره شد.', 'موفقیت', 'success', '✅');
            }
        };

        actions.appendChild(loadBtn);
        actions.appendChild(deleteBtn);
        actions.appendChild(lockBtn);
        actions.appendChild(dateBtn);
        div.appendChild(nameSpan);
        div.appendChild(actions);
        container.appendChild(div);
    });
}

async function createTerm(termName, copyFromTerm = null) {
    if (!termName.trim()) {
        await showMessage("لطفاً نام ترم را وارد کنید.", "خطا", "error", "⚠️");
        return false;
    }
    if (AppState.allTerms[termName]) {
        await showMessage(`ترم "${termName}" قبلاً وجود دارد.`, "خطا", "error", "⚠️");
        return false;
    }

    let sourceData;
    if (copyFromTerm && AppState.allTerms[copyFromTerm]) {
        sourceData = AppState.allTerms[copyFromTerm];
    } else {
        sourceData = {
            scheduleData: JSON.parse(JSON.stringify({ "کارشناسی": {}, "کارشناسی ارشد": {}, "دکتری": {} })),
            classesDatabase: [],
            profsDatabase: [],
            studentsDatabase: {},
            examStartDate: "",
            examEndDate: "",
            isLocked: false,
            lockPassword: "",
            lockedAt: null,
            termStartDate: "",
            termEndDate: ""
        };
    }

    AppState.addTerm(termName, sourceData);
    await persistAllTerms();
    loadTerm(termName);
    return true;
}

async function deleteTerm(termName) {
    if (!AppState.allTerms[termName]) return;
    if (Object.keys(AppState.allTerms).length <= 1) {
        await showMessage("نمی‌توان آخرین ترم را حذف کرد.", "خطا", "error", "⚠️");
        return;
    }
    const confirmed = await showConfirm(
        `آیا از حذف ترم "${termName}" و تمام داده‌های آن مطمئن هستید؟`,
        "تأیید حذف", "warning", "⚠️"
    );
    if (!confirmed) return;

    AppState.deleteTerm(termName);
    await persistAllTerms();

    if (AppState.currentTerm === termName) {
        const remaining = Object.keys(AppState.allTerms);
        if (remaining.length > 0) {
            await loadTerm(remaining[0]);
            if (typeof updateTermSelector === 'function') updateTermSelector();
        }
    } else {
        if (typeof updateTermSelector === 'function') updateTermSelector();
    }
    renderSettingsTermList();
}

// ============================================================
// صادرات به window
// ============================================================

if (typeof window !== 'undefined') {
    window.openSettingsModal = openSettingsModal;
    window.closeSettingsModal = closeSettingsModal;
    window.renderSettingsTermList = renderSettingsTermList;
    window.createTerm = createTerm;
    window.deleteTerm = deleteTerm;
}
