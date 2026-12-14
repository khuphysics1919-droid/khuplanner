// ============================================================
// MAIN - نقطه ورود برنامه (نسخه ۳.۱.۰ - پاک‌سازی‌شده)
// ============================================================
// تمام اتصال‌های رویدادها فقط در این فایل انجام می‌شود.

// ============================================================
// تابع attachEvents - اتصال رویدادها
// ============================================================

function attachEvents() {
    // ===== کپی درس از گروه دیگر =====
    const copyBtn = document.getElementById("copyFromOtherBtn");
    if (copyBtn) copyBtn.onclick = window.openCopyFromOtherModal;

    // ===== بستن مودال تنظیمات با کلیک روی پس‌زمینه =====
    const settingsModal = document.getElementById("settingsModal");
    if (settingsModal) {
        settingsModal.addEventListener("click", function(e) {
            if (e.target === this) closeSettingsModal();
        });
    }

    // ===== بستن مودال ویرایش درس سرویسی با کلیک روی پس‌زمینه (نسخه‌ی ۴.۳.۴) =====
    const editServiceCourseModal = document.getElementById("editServiceCourseModal");
    if (editServiceCourseModal) {
        editServiceCourseModal.addEventListener("click", function(e) {
            if (e.target === this && typeof closeEditServiceCourseModal === 'function') {
                closeEditServiceCourseModal();
            }
        });
    }

    // ===== تب‌های تنظیمات =====
    document.querySelectorAll('.settings-tab').forEach(tab => {
        tab.onclick = function() {
            document.querySelectorAll('.settings-tab').forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            document.querySelectorAll('.settings-panel').forEach(p => p.classList.remove('active-panel'));
            const target = this.getAttribute('data-stab');
            const panel = document.getElementById(`stab${target.charAt(0).toUpperCase() + target.slice(1)}`);
            if (panel) panel.classList.add('active-panel');

            if (target === 'exam') {
                populateDateSelects();
                const startDate = AppState.examStartDate;
                const endDate = AppState.examEndDate;

                if (startDate) {
                    const parsed = parseExamDate(startDate);
                    if (parsed) {
                        const yearEl = document.getElementById("examStartYear");
                        const monthEl = document.getElementById("examStartMonth");
                        const dayEl = document.getElementById("examStartDay");
                        if (yearEl) yearEl.value = parsed.year;
                        if (monthEl) monthEl.value = parsed.month;
                        updateDaysForMonth("examStartYear", "examStartMonth", "examStartDay");
                        if (dayEl) dayEl.value = parsed.day;
                    }
                }
                if (endDate) {
                    const parsed = parseExamDate(endDate);
                    if (parsed) {
                        const yearEl = document.getElementById("examEndYear");
                        const monthEl = document.getElementById("examEndMonth");
                        const dayEl = document.getElementById("examEndDay");
                        if (yearEl) yearEl.value = parsed.year;
                        if (monthEl) monthEl.value = parsed.month;
                        updateDaysForMonth("examEndYear", "examEndMonth", "examEndDay");
                        if (dayEl) dayEl.value = parsed.day;
                    }
                }
                const statusEl = document.getElementById("examRangeStatus");
                if (statusEl) {
                    statusEl.innerHTML = startDate && endDate ?
                        `✅ بازه فعلی: ${startDate} تا ${endDate}` :
                        "⚠️ هیچ بازه‌ای ذخیره نشده است.";
                }
            }
        };
    });

    // ===== ذخیره اطلاعات دانشکده (تنها handler فعال) =====
    const saveSettingsBtn = document.getElementById("saveSettingsInfoBtn");
    if (saveSettingsBtn) {
        saveSettingsBtn.onclick = async function() {
            const facultyInput = document.getElementById("settingFacultyName");
            const densityInput = document.getElementById("settingMaxDensity");

            const f = facultyInput ? facultyInput.value.trim() : "";
            const d = densityInput ? parseInt(densityInput.value) || 10 : 10;

            if (!f) {
                await showMessage("لطفاً نام دانشکده را وارد کنید.", "خطا", "error", "⚠️");
                return;
            }

            const gradMultiplier = parseFloat(document.getElementById('settingGradMultiplier')?.value) || 1.5;
            const firstTimeMultiplier = parseFloat(document.getElementById('settingFirstTimeMultiplier')?.value) || 2;
            const labMultiplier = parseFloat(document.getElementById('settingLabMultiplier')?.value) || 1.3;
            const exerciseBonus = parseFloat(document.getElementById('settingExerciseBonus')?.value) || 0.7;

            AppState.setFacultyName(f);
            AppState.setMaxDensity(d);
            AppState.setCoefficients({
                gradMultiplier,
                firstTimeMultiplier,
                labMultiplier,
                exerciseBonus
            });

            await localforage.setItem("facultyName", f);
            await localforage.setItem("maxDensity", d);
            await localforage.setItem("coefficients", AppState.coefficients);

            updateHeaderTitles();
            window.safeSchedule(renderStatsPanel, 'statsPanel');
            await showMessage("✅ اطلاعات دانشکده و ضرایب ذخیره شد.", "موفقیت", "success", "✅");
            closeSettingsModal();
        };
    }

    // ===== ایجاد ترم جدید =====
    const createTermBtn = document.getElementById("settingCreateTermBtn");
    if (createTermBtn) {
        createTermBtn.onclick = async function() {
            const nameInput = document.getElementById("settingNewTermName");
            const copySelect = document.getElementById("settingCopyFromTerm");

            const name = nameInput ? nameInput.value.trim() : "";
            const copyFrom = copySelect ? copySelect.value : null;

            if (!name) {
                await showMessage("لطفاً نام ترم را وارد کنید.", "خطا", "error", "⚠️");
                return;
            }
            const success = await createTerm(name, copyFrom || null);
            if (success) {
                if (nameInput) nameInput.value = "";
                renderSettingsTermList();
                updateTermSelector();
            }
        };
    }

    // ===== انتخاب استاد =====
    const profSelect = document.getElementById("profSelect");
    if (profSelect) {
        profSelect.onchange = () => { window.safeSchedule(renderProfSchedule, 'profSchedule'); };
    }

    // ===== انتخاب گروه دانشجویی =====
    const studentGroupSelect = document.getElementById("studentGroupSelect");
    if (studentGroupSelect) {
        studentGroupSelect.onchange = (e) => {
            if (e.target.value) {
                const parts = e.target.value.split("|");
                AppState.setCurrentStudentDegree(parts[0]);
                AppState.setCurrentStudentGroup(parts[1]);
            } else {
                AppState.setCurrentStudentDegree("");
                AppState.setCurrentStudentGroup("");
            }
            window.safeSchedule(renderStudentSchedule, 'studentSchedule');
        };
    }

    // ===== تغییر مقطع در بخش گروه‌ها =====
    const editDegreeSelect = document.getElementById("editDegreeSelect");
    if (editDegreeSelect) {
        editDegreeSelect.onchange = (e) => {
            AppState.setCurrentDegree(e.target.value);
            AppState.setCurrentGroup("");
            window.safeSchedule(renderGroupsChips, 'groupsChips');
            window.safeSchedule(syncEditGroupSelectOptions, 'syncEditGroup');
            window.safeSchedule(renderEditTable, 'editTable');
        };
    }

    // ===== تغییر مقطع در بخش ویرایش درس‌ها =====
    const editCourseDegreeSelect = document.getElementById("editCourseDegreeSelect");
    if (editCourseDegreeSelect) {
        editCourseDegreeSelect.onchange = (e) => {
            AppState.setCurrentDegreeForEdit(e.target.value);
            AppState.setCurrentGroupForEdit("");
            window.safeSchedule(syncEditGroupSelectOptions, 'syncEditGroup');
            window.safeSchedule(renderEditTable, 'editTable');
        };
    }

    // ===== تغییر گروه در بخش ویرایش =====
    const editGroupSelect = document.getElementById("editGroupSelect");
    if (editGroupSelect) {
        editGroupSelect.onchange = (e) => {
            AppState.setCurrentGroupForEdit(e.target.value);
            window.safeSchedule(renderEditTable, 'editTable');
        };
    }

    // ===== افزودن کلاس =====
    const addClassBtn = document.getElementById("addClassBtn");
    if (addClassBtn) {
        addClassBtn.onclick = async () => {
            const nameInput = document.getElementById("newClassNameInput");
            const capInput = document.getElementById("newClassCapacityInput");

            const name = nameInput ? nameInput.value.trim() : "";
            const cap = capInput ? capInput.value.trim() : "";

            if (!name || !cap) {
                await showMessage("لطفا شماره کلاس و ظرفیت را وارد کنید.", "خطا", "error", "⚠️");
                return;
            }
            if (AppState.classesDatabase.some(c => c.name === name)) {
                await showMessage("این کلاس قبلاً تعریف شده است.", "خطا", "error", "⚠️");
                return;
            }

            AppState.addClass(name, cleanNum(cap));
            if (nameInput) nameInput.value = "";
            if (capInput) capInput.value = "";

            window.safeSchedule(renderClassesChips, 'classesChips');
            window.safeSchedule(renderEditTable, 'editTable');
            window.safeSchedule(renderViewPanels, 'viewPanels');
        };
    }

    // ===== افزودن آزمایشگاه (نسخه‌ی ۴.۱.۰) =====
    const addLabBtn = document.getElementById("addLabBtn");
    if (addLabBtn) {
        addLabBtn.onclick = async () => {
            if (typeof window.addLab === 'function') {
                await window.addLab();
            }
        };
    }

    // Enter key روی فیلد نام آزمایشگاه → افزودن
    const newLabInput = document.getElementById("newLabNameInput");
    if (newLabInput) {
        newLabInput.addEventListener('keypress', async (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                if (typeof window.addLab === 'function') {
                    await window.addLab();
                }
            }
        });
    }

    // ===== افزودن دانشکده‌ی مقصد (نسخه‌ی ۴.۲.۰) =====
    const addServiceFacultyBtn = document.getElementById("addServiceFacultyBtn");
    if (addServiceFacultyBtn) {
        addServiceFacultyBtn.onclick = async () => {
            if (typeof window.addServiceFaculty === 'function') {
                await window.addServiceFaculty();
            }
        };
    }

    // Enter key روی فیلد نام دانشکده → افزودن
    const newServiceFacultyInput = document.getElementById("newServiceFacultyInput");
    if (newServiceFacultyInput) {
        newServiceFacultyInput.addEventListener('keypress', async (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                if (typeof window.addServiceFaculty === 'function') {
                    await window.addServiceFaculty();
                }
            }
        });
    }

    // ===== افزودن درس سرویسی به دیتابیس (نسخه‌ی ۴.۳.۳) =====
    const addServiceCourseBtn = document.getElementById("addServiceCourseBtn");
    if (addServiceCourseBtn) {
        addServiceCourseBtn.onclick = async () => {
            if (typeof window.addServiceCourseBtnClick === 'function') {
                await window.addServiceCourseBtnClick();
            }
        };
    }
    const newServiceCourseNameInput = document.getElementById("newServiceCourseNameInput");
    if (newServiceCourseNameInput) {
        newServiceCourseNameInput.addEventListener('keypress', async (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                if (typeof window.addServiceCourseBtnClick === 'function') {
                    await window.addServiceCourseBtnClick();
                }
            }
        });
    }

    // ===== افزودن گروه مقصد (نسخه‌ی ۴.۳.۵) =====
    const addTargetGroupBtn = document.getElementById("addTargetGroupBtn");
    if (addTargetGroupBtn) {
        addTargetGroupBtn.onclick = async () => {
            if (typeof window.addTargetGroupBtnClick === 'function') {
                await window.addTargetGroupBtnClick();
            }
        };
    }
    const newTargetGroupInput = document.getElementById("newTargetGroupInput");
    if (newTargetGroupInput) {
        newTargetGroupInput.addEventListener('keypress', async (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                if (typeof window.addTargetGroupBtnClick === 'function') {
                    await window.addTargetGroupBtnClick();
                }
            }
        });
    }

    // ===== بارگذاری اکسل دیتابیس درس‌ها (نسخه‌ی ۴.۳.۰) =====
    const coursesExcelUpload = document.getElementById("coursesExcelUpload");
    if (coursesExcelUpload) {
        coursesExcelUpload.onchange = function(e) {
            if (typeof window.uploadCoursesExcel === 'function') {
                window.uploadCoursesExcel(e);
            }
        };
    }

    // ===== افزودن گروه درسی =====
    const addGroupBtn = document.getElementById("addGroupBtn");
    if (addGroupBtn) {
        addGroupBtn.onclick = async () => {
            const nameInput = document.getElementById("newGroupNameInput");
            const name = nameInput ? nameInput.value.trim() : "";

            if (!name) {
                await showMessage("لطفا نام گروه درسی را وارد کنید.", "خطا", "error", "⚠️");
                return;
            }

            let scheduleData = AppState.scheduleData;
            const degree = AppState.currentDegree;

            if (!scheduleData[degree]) scheduleData[degree] = {};
            if (scheduleData[degree][name]) {
                await showMessage("این گروه درسی قبلاً ایجاد شده است.", "خطا", "error", "⚠️");
                return;
            }

            scheduleData[degree][name] = [];
            AppState.setScheduleData(scheduleData);
            AppState.setCurrentGroup(name);

            if (nameInput) nameInput.value = "";

            window.safeSchedule(renderGroupsChips, 'groupsChips');
            window.safeSchedule(syncEditGroupSelectOptions, 'syncEditGroup');
            window.safeSchedule(renderEditTable, 'editTable');
            window.safeSchedule(renderViewPanels, 'viewPanels');
        };
    }

    // ===== افزودن استاد =====
    const addProfBtn = document.getElementById("addProfBtn");
    if (addProfBtn) {
        addProfBtn.onclick = async () => {
            const nameInput = document.getElementById("newProfNameInput");
            const emailInput = document.getElementById("newProfEmailInput");
            const name = nameInput ? nameInput.value.trim() : "";
            const email = emailInput ? emailInput.value.trim() : "";

            if (!name) {
                await showMessage("لطفا نام استاد را وارد کنید.", "خطا", "error", "⚠️");
                return;
            }
            if (AppState.profsDatabase.includes(name)) {
                await showMessage("این نام استاد قبلاً ثبت شده است.", "خطا", "error", "⚠️");
                return;
            }

            AppState.addProf(name);
            // ذخیره‌ی ایمیل استاد (نسخه‌ی ۴.۴.۰)
            if (email && typeof AppState.setProfEmail === 'function') {
                AppState.setProfEmail(name, email);
            }
            if (nameInput) nameInput.value = "";
            if (emailInput) emailInput.value = "";

            window.safeSchedule(renderProfsChips, 'profsChips');
            window.safeSchedule(syncViewSelectOptions, 'syncView');
            window.safeSchedule(renderEditTable, 'editTable');
            window.safeSchedule(renderViewPanels, 'viewPanels');
        };
    }

    // Enter key روی فیلد ایمیل استاد → افزودن
    const newProfEmailInput = document.getElementById("newProfEmailInput");
    if (newProfEmailInput) {
        newProfEmailInput.addEventListener('keypress', async (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                if (addProfBtn) addProfBtn.click();
            }
        });
    }

    // ===== افزودن درس جدید =====
    const addCourseBtn = document.getElementById("addCourseFromEdit");
    if (addCourseBtn) {
        addCourseBtn.onclick = async () => {
            const degree = AppState.currentDegreeForEdit;
            const group = AppState.currentGroupForEdit;

            if (!group) {
                await showMessage("لطفاً ابتدا یک گروه درسی آموزشی بسازید یا انتخاب کنید.", "خطا", "error", "⚠️");
                return;
            }

            const newCourse = {
                name: "درس جدید",
                prof: "",
                unitCount: "3",
                studentCount: "",
                day1: "",
                time1: "",
                class1: "",
                day2: "",
                time2: "",
                class2: "",
                hasExercise: false,
                isFirstTime: false,
                isLab: false,
                examDate: "",
                examTime: "",
                examLocation: ""
            };

            AppState.addCourse(degree, group, newCourse);
        };
    }

    // ===== ذخیره نهایی =====
    const saveAllBtn = document.getElementById("saveAllDataBtn");
    if (saveAllBtn) {
        saveAllBtn.onclick = async () => {
            await persistAllData();
            await persistStudentsData();
            await showMessage("تمامی داده‌ها در حافظه مرورگر پشتیبان‌گیری و نهایی شدند.", "موفقیت", "success", "✅");
            window.safeSchedule(renderViewPanels, 'viewPanels');
            window.safeSchedule(renderStatsPanel, 'statsPanel');
            window.safeSchedule(renderEditPanel, 'editPanel');
        };
    }

    // ===== پاکسازی انتخابی ترم =====
    const clearTermBtn = document.getElementById('clearSelectedTermBtn');
    if (clearTermBtn) {
        clearTermBtn.onclick = async function() {
            try {
                const termNames = Object.keys(AppState.allTerms);
                if (termNames.length === 0) {
                    await showMessage('هیچ ترمی برای پاکسازی وجود ندارد.', 'اطلاع', 'info', '📢');
                    return;
                }

                const selectedTerm = await showTermSelect(
                    'لطفاً ترم مورد نظر برای پاکسازی را انتخاب کنید.\nتوجه: فقط داده‌های دروس، کلاس‌ها، استادان و دانشجویان این ترم پاک می‌شود، اما خود ترم باقی می‌ماند.',
                    'انتخاب ترم برای پاکسازی',
                    'warning',
                    '⚠️'
                );

                if (!selectedTerm) return;

                const confirmed = await showConfirm(
                    `آیا از پاکسازی تمام داده‌های ترم "${selectedTerm}" مطمئن هستید؟\n\nاین عمل تمام درس‌ها، کلاس‌ها، استادان و دانشجویان این ترم را حذف می‌کند، اما خود ترم باقی می‌ماند.`,
                    'تأیید پاکسازی',
                    'warning',
                    '⚠️'
                );
                if (!confirmed) return;

                const allTerms = AppState.allTerms;
                allTerms[selectedTerm] = {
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
                AppState.setAllTerms(allTerms);
                await persistAllTerms();

                if (AppState.currentTerm === selectedTerm) {
                    await loadTerm(selectedTerm);
                }

                if (typeof renderViewPanels === 'function') renderViewPanels();
                if (typeof renderEditPanel === 'function') renderEditPanel();
                if (typeof renderStatsPanel === 'function') renderStatsPanel();
                if (typeof updateHeaderTitles === 'function') updateHeaderTitles();
                if (typeof renderSettingsTermList === 'function') renderSettingsTermList();
                if (typeof updateTermSelector === 'function') updateTermSelector();

                await showMessage(`✅ داده‌های ترم "${selectedTerm}" با موفقیت پاکسازی شد.`, 'موفقیت', 'success', '✅');

            } catch (error) {
                console.error('❌ خطا در پاکسازی ترم:', error);
                await showMessage('خطایی در پاکسازی ترم رخ داد: ' + error.message, 'خطا', 'error', '⚠️');
            }
        };
    }

    // ===== بارگذاری اکسل درس‌ها =====
    const importBtn = document.getElementById("importCoursesExcelBtn");
    const importInput = document.getElementById("importCoursesExcelInput");
    if (importBtn && importInput) {
        importBtn.onclick = () => importInput.click();
        importInput.onchange = handleCoursesExcelImport;
    }

    // ===== بارگذاری اکسل کلاس‌ها =====
    const classExcelInput = document.getElementById("classExcelUpload");
    if (classExcelInput) {
        classExcelInput.onchange = function(e) {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = async function(evt) {
                const data = new Uint8Array(evt.target.result);
                const workbook = XLSX.read(data, { type: 'array' });
                const rows = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], { header: 1 });
                let loaded = 0;
                rows.forEach((row, i) => {
                    if (i === 0 || !row[0]) return;
                    const name = row[0].toString().trim();
                    const cap = row[1] ? cleanNum(row[1].toString().trim()) : "30";
                    if (!AppState.classesDatabase.some(c => c.name === name)) {
                        AppState.addClass(name, cap);
                        loaded++;
                    }
                });
                await showMessage(`${loaded} کلاس جدید بارگذاری شد.`, "موفقیت", "success", "✅");
                window.safeSchedule(renderClassesChips, 'classesChips');
                window.safeSchedule(renderEditTable, 'editTable');
                e.target.value = "";
            };
            reader.readAsArrayBuffer(file);
        };
    }

    // ===== بارگذاری اکسل گروه‌ها =====
    const groupExcelInput = document.getElementById("groupExcelUpload");
    if (groupExcelInput) {
        groupExcelInput.onchange = function(e) {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = async function(evt) {
                const data = new Uint8Array(evt.target.result);
                const workbook = XLSX.read(data, { type: 'array' });
                const rows = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], { header: 1 });
                let loaded = 0;
                const degree = AppState.currentDegree;
                let scheduleData = AppState.scheduleData;

                rows.forEach((row, i) => {
                    if (i === 0 || !row[0]) return;
                    const gName = row[0].toString().trim();
                    if (!scheduleData[degree]) scheduleData[degree] = {};
                    if (!scheduleData[degree][gName]) {
                        scheduleData[degree][gName] = [];
                        loaded++;
                    }
                });

                AppState.setScheduleData(scheduleData);
                await showMessage(`${loaded} گروه درسی اضافه شد`, "موفقیت", "success", "✅");
                if (loaded) {
                    const keys = Object.keys(scheduleData[degree]);
                    AppState.setCurrentGroup(keys[keys.length - 1]);
                }
                window.safeSchedule(renderGroupsChips, 'groupsChips');
                window.safeSchedule(syncEditGroupSelectOptions, 'syncEditGroup');
                window.safeSchedule(renderEditTable, 'editTable');
                e.target.value = "";
            };
            reader.readAsArrayBuffer(file);
        };
    }

    // ===== بارگذاری اکسل استادان =====
    const profExcelInput = document.getElementById("profExcelUpload");
    if (profExcelInput) {
        profExcelInput.onchange = function(e) {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = async function(evt) {
                const data = new Uint8Array(evt.target.result);
                const workbook = XLSX.read(data, { type: 'array' });
                const rows = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], { header: 1 });
                let loaded = 0;
                rows.forEach((row, i) => {
                    if (i === 0 || !row[0]) return;
                    const name = row[0].toString().trim();
                    const email = (row[1] ? row[1].toString().trim() : '');
                    if (!AppState.profsDatabase.includes(name)) {
                        AppState.addProf(name);
                        loaded++;
                    }
                    // ذخیره‌ی ایمیل استاد (نسخه‌ی ۴.۴.۱)
                    if (email && typeof AppState.setProfEmail === 'function') {
                        AppState.setProfEmail(name, email);
                    }
                });
                await showMessage(`${loaded} استاد جدید اضافه شد.`, "موفقیت", "success", "✅");
                window.safeSchedule(renderProfsChips, 'profsChips');
                window.safeSchedule(syncViewSelectOptions, 'syncView');
                window.safeSchedule(renderEditTable, 'editTable');
                window.safeSchedule(renderViewPanels, 'viewPanels');
                e.target.value = "";
            };
            reader.readAsArrayBuffer(file);
        };
    }

    // ===== پاک کردن جلسه اول در مودال ویرایش سریع =====
    const clearSession1Btn = document.getElementById("qmClearSession1Btn");
    if (clearSession1Btn) {
        clearSession1Btn.onclick = () => {
            document.getElementById('qmDay1').value = "";
            document.getElementById('qmTime1').value = "";
            document.getElementById('qmClass1').value = "";
        };
    }

    // ===== پاک کردن جلسه دوم در مودال ویرایش سریع =====
    const clearSession2Btn = document.getElementById("qmClearSession2Btn");
    if (clearSession2Btn) {
        clearSession2Btn.onclick = () => {
            document.getElementById('qmDay2').value = "";
            document.getElementById('qmTime2').value = "";
            document.getElementById('qmClass2').value = "";
        };
    }

    // ===== ذخیره درس در مودال ویرایش سریع =====
    const qmSaveBtn = document.getElementById("qmSaveBtn");
    if (qmSaveBtn) qmSaveBtn.onclick = window._saveCourseFromModal;

    // ===== حذف درس در مودال ویرایش سریع =====
    const qmDeleteBtn = document.getElementById("qmDeleteBtn");
    if (qmDeleteBtn) qmDeleteBtn.onclick = window._deleteCourseFromModal;

    // ===== افزودن دانشجو =====
    const confirmAddStudentBtn = document.getElementById("confirmAddStudentBtn");
    if (confirmAddStudentBtn) {
        confirmAddStudentBtn.onclick = async () => {
            const modalData = AppState.currentStudentModalData;
            if (!modalData) return;
            const { courseId } = modalData;
            const nameInput = document.getElementById('studentNameInput');
            const codeInput = document.getElementById('studentCodeInput');

            const name = nameInput ? nameInput.value.trim() : "";
            let code = codeInput ? codeInput.value.trim() : "";
            code = code.replace(/[^۰-۹0-9]/g, '');

            if (!name) {
                await showMessage("لطفاً نام دانشجو را وارد کنید.", "خطا", "error", "⚠️");
                return;
            }
            await addStudentManually(courseId, name, code);
            closeAddStudentModal();
            window.safeSchedule(renderEditTable, 'editTable');
            window.safeSchedule(renderViewPanels, 'viewPanels');
        };
    }

    // ===== رویدادهای مربوط به امتحانات =====
    const saveExamRangeBtn = document.getElementById("saveExamRangeBtn");
    if (saveExamRangeBtn) saveExamRangeBtn.onclick = saveExamRange;

    // ===== رویداد کپی درس از مودال دیگر =====
    const copySourceSelect = document.getElementById("copyFromOtherSourceSelect");
    if (copySourceSelect) copySourceSelect.onchange = window._previewCopyCourse;

    const copyExecuteBtn = document.getElementById("copyFromOtherExecuteBtn");
    if (copyExecuteBtn) copyExecuteBtn.onclick = window._executeCopyCourse;

    // ===== مودال نمایش جدول =====
    const closeTablePreview = document.getElementById('previewExportExcelBtn');
    // (دکمه‌های بستن در خود openTablePreviewModal متصل می‌شوند)

    // ===== انتخاب تم در هدر =====
    const themeSelect = document.getElementById('themeSelect');
    if (themeSelect) {
        const savedTheme = localStorage.getItem("appTheme") || "default";
        themeSelect.value = savedTheme;
        applyTheme(savedTheme);
        themeSelect.onchange = (e) => {
            localStorage.setItem("appTheme", e.target.value);
            applyTheme(e.target.value);
        };
    }

    // ===== دکمه‌ی «🏠 خانه» — نمایش دوباره‌ی صفحه‌ی فرود =====
    const btnShowLanding = document.getElementById('btnShowLanding');
    if (btnShowLanding) {
        btnShowLanding.addEventListener('click', function() {
            sessionStorage.removeItem('khu_planner_landing_dismissed');
            const landing = document.getElementById('landingPage');
            if (landing) {
                landing.classList.remove('landing-hidden');
                landing.style.display = 'flex';
            }
        });
    }
}

// ============================================================
// دکمه‌های خروجی (setupExportButtons)
// ============================================================

function setupExportButtons() {
    const profExcelBtn = document.getElementById('exportProfExcel');
    if (profExcelBtn) {
        profExcelBtn.onclick = function() {
            if (typeof window.previewProfScheduleModal === 'function') window.previewProfScheduleModal();
            else showMessage('تابع پیش‌نمایش برنامه استاد در دسترس نیست.', 'خطا', 'error', '⚠️');
        };
    }

    const groupExcelBtn = document.getElementById('exportGroupExcel');
    if (groupExcelBtn) {
        groupExcelBtn.onclick = function() {
            if (typeof window.previewGroupScheduleModal === 'function') window.previewGroupScheduleModal();
            else showMessage('تابع پیش‌نمایش برنامه گروه در دسترس نیست.', 'خطا', 'error', '⚠️');
        };
    }

    const daysReportBtn = document.getElementById('exportDaysReportWord');
    if (daysReportBtn) {
        daysReportBtn.onclick = function() {
            if (typeof window.previewDaysReportModal === 'function') window.previewDaysReportModal();
            else showMessage('تابع پیش‌نمایش گزارش روزانه در دسترس نیست.', 'خطا', 'error', '⚠️');
        };
    }

    const examWordBtn = document.getElementById('exportExamWordBtn');
    if (examWordBtn) {
        examWordBtn.onclick = function() {
            if (typeof window.previewDailyExamScheduleModal === 'function') window.previewDailyExamScheduleModal();
            else showMessage('تابع پیش‌نمایش امتحانات در دسترس نیست.', 'خطا', 'error', '⚠️');
        };
    }

    const allProfsBtn = document.getElementById('exportAllProfsWord');
    if (allProfsBtn) {
        allProfsBtn.onclick = function() {
            if (typeof window.previewAllProfsModal === 'function') window.previewAllProfsModal();
            else showMessage('تابع پیش‌نمایش همه‌ی اساتید در دسترس نیست.', 'خطا', 'error', '⚠️');
        };
    }

    const allGroupsBtn = document.getElementById('exportAllGroupsWord');
    if (allGroupsBtn) {
        allGroupsBtn.onclick = function() {
            if (typeof window.previewAllGroupsModal === 'function') window.previewAllGroupsModal();
            else showMessage('تابع پیش‌نمایش همه‌ی گروه‌ها در دسترس نیست.', 'خطا', 'error', '⚠️');
        };
    }

    const groupExamBtn = document.getElementById('exportGroupExamWord');
    if (groupExamBtn) {
        groupExamBtn.onclick = function() {
            if (typeof window.previewGroupExamModal === 'function') window.previewGroupExamModal();
            else showMessage('تابع پیش‌نمایش امتحانات گروه‌ها در دسترس نیست.', 'خطا', 'error', '⚠️');
        };
    }

    const profExamBtn = document.getElementById('exportProfExamWord');
    if (profExamBtn) {
        profExamBtn.onclick = function() {
            if (typeof window.previewProfExamModal === 'function') window.previewProfExamModal();
            else showMessage('تابع پیش‌نمایش امتحانات اساتید در دسترس نیست.', 'خطا', 'error', '⚠️');
        };
    }

    // ===== خروجی اکسل آزمایشگاه‌ها (نسخه‌ی ۴.۱.۰) =====
    const labsExcelBtn = document.getElementById('exportLabsExcelBtn');
    if (labsExcelBtn) {
        labsExcelBtn.onclick = function() {
            if (typeof window.exportLabsToExcel === 'function') window.exportLabsToExcel();
            else showMessage('تابع خروجی اکسل آزمایشگاه‌ها در دسترس نیست.', 'خطا', 'error', '⚠️');
        };
    }

    // ===== خروجی Word آزمایشگاه‌ها (نسخه‌ی ۴.۳.۸) =====
    const labsWordBtn = document.getElementById('exportLabsWordBtn');
    if (labsWordBtn) {
        labsWordBtn.onclick = function() {
            if (typeof window.exportLabsToWord === 'function') window.exportLabsToWord();
            else showMessage('تابع خروجی Word آزمایشگاه‌ها در دسترس نیست.', 'خطا', 'error', '⚠️');
        };
    }

    // ===== دکمه‌ی ورود به فضای ابری (نسخه‌ی ۴.۳.۹) =====
    const cloudLoginBtn = document.getElementById('btnCloudLogin');
    if (cloudLoginBtn) {
        cloudLoginBtn.onclick = function() {
            if (typeof openLoginModal === 'function') openLoginModal();
        };
    }

    // ===== دکمه‌ی انتشار در فضای ابری (نسخه‌ی ۴.۳.۹) =====
    const cloudPublishBtn = document.getElementById('btnCloudPublish');
    if (cloudPublishBtn) {
        cloudPublishBtn.onclick = async function() {
            if (typeof publishToCloud === 'function') await publishToCloud();
        };
    }

    // ===== دکمه‌ی «دریافت از ابر» — بارگذاری اجباری داده‌ی منتشرشده (نسخه‌ی ۵.۰.۳) =====
    const cloudPullBtn = document.getElementById('btnCloudPull');
    if (cloudPullBtn) {
        cloudPullBtn.onclick = async function() {
            if (typeof _pullCloudOnce === 'function') _pullCloudOnce(true);
        };
    }

    // ===== دکمه‌ی «🔐 ورود» در مودال (نسخه‌ی ۴.۳.۱۰) =====
    const btnDoLogin = document.getElementById('btnDoLogin');
    if (btnDoLogin) {
        btnDoLogin.onclick = async function() {
            if (typeof doLogin === 'function') await doLogin();
        };
    }

    // Enter key در مودال ورود
    const loginPasswordInput = document.getElementById('loginPassword');
    if (loginPasswordInput) {
        loginPasswordInput.addEventListener('keypress', async (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                if (typeof doLogin === 'function') await doLogin();
            }
        });
    }

    // Enter key روی فیلد ایمیل هم ورود را trigger کند
    const loginEmailInput = document.getElementById('loginEmail');
    if (loginEmailInput) {
        loginEmailInput.addEventListener('keypress', async (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                if (typeof doLogin === 'function') await doLogin();
            }
        });
    }
}

// ============================================================
// پشتیبانی از دبل‌کلیک در ویندوز (Tauri)
// ============================================================

async function checkArgsAndLoadFile() {
    try {
        if (!window.__TAURI__ || !window.__TAURI__.cli) return;
        const matches = await window.__TAURI__.cli.getMatches();
        if (matches.args && matches.args.file && matches.args.file.value) {
            let filePath = matches.args.file.value.replace(/\\/g, '/');
            const fileContent = await window.__TAURI__.fs.readTextFile(filePath);
            const parsedData = JSON.parse(fileContent);
            // برای پشتیبانی از فایل‌های قدیمی، هر دو type قبول می‌شوند
            if ((parsedData.type !== "khu_planner_schedule" && parsedData.type !== "khu_schedule") || !parsedData.allTerms) {
                await showMessage("خطا: فایل انتخاب شده معتبر نیست.", "خطا", "error", "⚠️");
                return;
            }
            AppState.setAllTerms(parsedData.allTerms);
            AppState.setFacultyName(parsedData.facultyName || "دانشکده");
            AppState.setMaxDensity(parsedData.maxDensity || 10);

            const targetTerm = parsedData.currentTerm;
            if (targetTerm && AppState.allTerms[targetTerm]) {
                AppState.setCurrentTerm(targetTerm);
            } else {
                const availableTerms = Object.keys(AppState.allTerms);
                AppState.setCurrentTerm(availableTerms.length > 0 ? availableTerms[0] : "");
            }

            if (AppState.currentTerm) {
                loadTerm(AppState.currentTerm);
                const termSelector = document.getElementById("termSelector");
                if (termSelector) termSelector.value = AppState.currentTerm;
                await showMessage(
                    `برنامه ترم "${AppState.currentTerm}" با موفقیت از طریق دبل‌کلیک بازخوانی شد.`,
                    "موفقیت", "success", "✅"
                );
            }
        }
    } catch (error) {
        console.error("خطا در بازخوانی فایل:", error);
    }
}

// ============================================================
// راه‌اندازی اولیه
// ============================================================

document.addEventListener("DOMContentLoaded", async function() {
    initTheme();
    await loadAllTerms();

    // مدیریت دکمه‌ی «ورود» در صفحه‌ی لندینگ (نسخه‌ی ۴.۳.۱۱)
    // اگر کاربر وارد نشده، مودال ورود باز می‌شود
    // اگر کاربر وارد شده، لندینگ پنهان می‌شود و برنامه نمایش داده می‌شود
    window._handleLandingStart = function() {
        const landing = document.getElementById('landingPage');
        if (window.getCurrentUserRole && window.getCurrentUserRole()) {
            // کاربر وارد شده — لندینگ را پنهان کن و برنامه را نشان بده
            sessionStorage.setItem('khu_planner_landing_dismissed', 'true');
            if (landing) {
                landing.classList.add('landing-hidden');
                setTimeout(function() { landing.style.display = 'none'; }, 500);
            }
        } else {
            // کاربر وارد نشده — مودال ورود را باز کن
            if (typeof openLoginModal === 'function') {
                openLoginModal();
            } else {
                // fallback
                sessionStorage.setItem('khu_planner_landing_dismissed', 'true');
                if (landing) {
                    landing.classList.add('landing-hidden');
                    setTimeout(function() { landing.style.display = 'none'; }, 500);
                }
            }
        }
    };

    const degrees = Object.keys(AppState.scheduleData);
    if (degrees.length > 0) {
        AppState.setCurrentDegreeForEdit(degrees[0]);
        const groups = Object.keys(AppState.scheduleData[degrees[0]] || {});
        if (groups.length > 0) {
            AppState.setCurrentGroupForEdit(groups[0]);
        }
    }

    updateHeaderTitles();
    initTabs();

    window.safeSchedule(syncEditGroupSelectOptions, 'syncEditGroup');
    window.safeSchedule(renderViewPanels, 'viewPanels');
    window.safeSchedule(renderEditPanel, 'editPanel');
    window.safeSchedule(renderStatsPanel, 'statsPanel');
    window.safeSchedule(renderLabSchedulePanel, 'labSchedulePanel');
    window.safeSchedule(renderServiceSchedulePanel, 'serviceSchedulePanel');
    window.safeSchedule(renderCoursesDatabasePanel, 'coursesDbPanel');

    attachEvents();
    setupExportButtons();
    startAutoSave();

    // راه‌اندازی Firebase (نسخه‌ی ۴.۳.۹)
    if (typeof initFirebase === 'function') {
        initFirebase();
    }

    const termSelector = document.getElementById("termSelector");
    if (termSelector) {
        termSelector.onchange = function() {
            const selected = this.value;
            if (selected && AppState.allTerms[selected]) {
                saveCurrentTerm();
                loadTerm(selected);
                if (typeof updateTermSelector === 'function') {
                    updateTermSelector();
                }
            }
        };
    }

    const versionBadge = document.getElementById("versionBadge");
    if (versionBadge) versionBadge.textContent = `نسخه‌ی ${window.VERSION || 'نامشخص'}`;

    const footerVersion = document.getElementById("footerVersion");
    if (footerVersion) footerVersion.textContent = `نسخه‌ی ${window.VERSION || 'نامشخص'}`;

    document.title = `سامانه‌ی هوشمند برنامه‌ریزی درسی | نسخه ${window.VERSION || 'نامشخص'}`;

    setTimeout(checkArgsAndLoadFile, 1500);
});

// ============================================================
// صادرات توابع به window
// ============================================================

window.openQuickEditModal = openQuickEditModal;
window.openQuickEditModalFromProf = openQuickEditModalFromProf;
window.closeQuickEditModal = closeQuickEditModal;
window.openAddStudentModal = openAddStudentModal;
window.closeAddStudentModal = closeAddStudentModal;
window.openUploadStudentExcel = openUploadStudentExcel;
window.openHelpModal = openHelpModal;
window.closeHelpModal = closeHelpModal;
window.openSettingsModal = openSettingsModal;
window.closeSettingsModal = closeSettingsModal;
window.exportToKHUFile = exportToKHUFile;
window.importFromKHUFile = importFromKHUFile;
window.deleteClass = deleteClass;
window.deleteGroup = deleteGroup;
window.deleteProf = deleteProf;
window.updateCourseFieldById = updateCourseFieldById;
window.updateCourseStudentCount = updateCourseStudentCount;
window.deleteCourseById = deleteCourseById;
window.openCopyFromOtherModal = openCopyFromOtherModal;
window.closeCopyFromOtherModal = closeCopyFromOtherModal;
window.exportStudentsToAdvancedExcel = exportStudentsToAdvancedExcel;
window.exportStudentsToWord = exportStudentsToWord;
window.parseExamDate = parseExamDate;
window.showExamDetailsForSlot = showExamDetailsForSlot;
window.renderExamDensityStats = renderExamDensityStats;
window.calculateExamDensity = calculateExamDensity;
window.renderStatsPanel = renderStatsPanel;
window.renderEditPanel = renderEditPanel;
window.renderViewPanels = renderViewPanels;
window.renderLabSchedulePanel = renderLabSchedulePanel;
window.renderServiceSchedulePanel = renderServiceSchedulePanel;
window.renderCoursesDatabasePanel = renderCoursesDatabasePanel;

// ===== برای سازگاری با کدهای قدیمی =====
window.updateCourseField = updateCourseFieldById;
window.deleteCourseRow = deleteCourseById;
