// ============================================================
// UI - مودال کپی درس (نسخه ۳.۱.۰ - رفع باگ تداخل + پاک‌سازی)
// ============================================================
// تغییرات:
//   • رفع باگ تداخل: استفاده از hasConflictForCourseData(newCourse, null)
//     به‌جای hasConflictForCourse(tempId, tempId) که هیچ‌وقت تداخل تشخیص نمی‌داد.
//   • حذف تابع مرده closeCopyModal (مودال copyCourseModal از HTML حذف شده).
//   • حذف DOMContentLoaded handler (همه bind‌ها در main.js انجام می‌شوند).
//   • مهاجرت به id-based: value از c.id استفاده می‌کند (نه `${deg}|${grp}|${idx}`).

function openCopyFromOtherModal() {
    const sourceSelect = Dom.get('copyFromOtherSourceSelect');
    if (!sourceSelect) return;

    sourceSelect.innerHTML = '<option value="">-- انتخاب درس منبع --</option>';

    const allCourses = [];
    const scheduleData = AppState.scheduleData;
    Object.keys(scheduleData).forEach(deg => {
        Object.keys(scheduleData[deg]).forEach(grp => {
            (scheduleData[deg][grp] || []).forEach((c) => {
                if (c.name && c.name.trim() !== "" && c.name !== "درس جدید" && c.id) {
                    allCourses.push({
                        label: `${deg} - ${grp} : ${c.name} (${c.prof || 'بدون استاد'})`,
                        value: c.id  // از id استفاده می‌کنیم، نه از ایندکس
                    });
                }
            });
        });
    });

    allCourses.sort((a, b) => a.label.localeCompare(b.label, 'fa'));
    allCourses.forEach(item => {
        const opt = document.createElement("option");
        opt.value = item.value;
        opt.textContent = item.label;
        sourceSelect.appendChild(opt);
    });

    const targetSelect = Dom.get('copyFromOtherTargetSelect');
    if (targetSelect) {
        targetSelect.innerHTML = '<option value="">-- انتخاب مقطع و گروه مقصد --</option>';
        Object.keys(scheduleData).forEach(deg => {
            Object.keys(scheduleData[deg]).forEach(grp => {
                targetSelect.innerHTML += `<option value="${escapeHtml(deg)}|${escapeHtml(grp)}">${escapeHtml(deg)} - ${escapeHtml(grp)}</option>`;
            });
        });
    }

    const preview = Dom.get('copyFromOtherPreview');
    if (preview) preview.style.display = "none";
    const content = Dom.get('copyFromOtherPreviewContent');
    if (content) content.innerHTML = "";

    const modal = Dom.get('copyCourseFromOtherModal');
    if (modal) modal.style.display = "flex";
}

function closeCopyFromOtherModal() {
    const modal = Dom.get('copyCourseFromOtherModal');
    if (modal) modal.style.display = "none";
}

function _previewCopyCourse() {
    const val = Dom.get('copyFromOtherSourceSelect')?.value;
    const preview = Dom.get('copyFromOtherPreview');
    const content = Dom.get('copyFromOtherPreviewContent');

    if (!val) {
        if (preview) preview.style.display = "none";
        if (content) content.innerHTML = "";
        return;
    }

    // از findCourseById استفاده می‌کنیم (به‌جای getCourse با ایندکس)
    const result = AppState.findCourseById(val);
    const course = result?.course;

    if (!course) {
        if (preview) preview.style.display = "none";
        if (content) content.innerHTML = "";
        return;
    }

    const html = `<div style="font-size:0.8rem; line-height:1.6;">
        <strong>نام:</strong> ${escapeHtml(course.name)}<br>
        <strong>استاد:</strong> ${escapeHtml(course.prof || 'نامشخص')}<br>
        <strong>واحد:</strong> ${toPersianDigits(course.unitCount)}<br>
        <strong>جلسات:</strong> ${course.day1 ? `${course.day1} ${course.time1}` : '—'}${course.day2 ? ` | ${course.day2} ${course.time2}` : ''}<br>
        <strong>نوع:</strong> ${course.hasExercise ? 'با حل تمرین' : ''} ${course.isLab ? 'آزمایشگاه' : ''} ${course.isFirstTime ? 'اولین بار' : ''}<br>
        <strong>امتحان:</strong> ${course.examDate ? `${course.examDate} ${course.examTime || ''}` : 'تعیین نشده'}
    </div>`;
    if (content) content.innerHTML = html;
    if (preview) preview.style.display = "block";
}

async function _executeCopyCourse() {
    const sourceSelect = Dom.get('copyFromOtherSourceSelect');
    const targetSelect = Dom.get('copyFromOtherTargetSelect');

    const sourceVal = sourceSelect?.value || "";
    const targetVal = targetSelect?.value || "";

    if (!sourceVal) {
        await showMessage("لطفاً یک درس منبع را انتخاب کنید.", "خطا", "error", "⚠️");
        return;
    }
    if (!targetVal) {
        await showMessage("لطفاً یک گروه مقصد را انتخاب کنید.", "خطا", "error", "⚠️");
        return;
    }

    // یافتن درس منبع با id
    const sourceResult = AppState.findCourseById(sourceVal);
    if (!sourceResult) {
        await showMessage("درس منبع یافت نشد.", "خطا", "error", "⚠️");
        return;
    }
    const sourceCourse = sourceResult.course;

    const [tgtDeg, tgtGrp] = targetVal.split("|");

    let scheduleData = AppState.scheduleData;
    if (!scheduleData[tgtDeg]) scheduleData[tgtDeg] = {};
    if (!scheduleData[tgtDeg][tgtGrp]) scheduleData[tgtDeg][tgtGrp] = [];

    // ساخت کپی از درس منبع (بدون id — id جدید توسط AppState.addCourse تولید می‌شود)
    const newCourse = {
        name: sourceCourse.name,
        prof: sourceCourse.prof || "",
        unitCount: sourceCourse.unitCount || "3",
        studentCount: "",
        day1: sourceCourse.day1 || "",
        time1: sourceCourse.time1 || "",
        class1: sourceCourse.class1 || "",
        day2: sourceCourse.day2 || "",
        time2: sourceCourse.time2 || "",
        class2: sourceCourse.class2 || "",
        hasExercise: sourceCourse.hasExercise || false,
        isLab: sourceCourse.isLab || false,
        isFirstTime: sourceCourse.isFirstTime || false,
        examDate: sourceCourse.examDate || "",
        examTime: sourceCourse.examTime || "",
        examLocation: sourceCourse.examLocation || ""
    };

    // ===== بررسی تداخل با داده‌ی درس جدید (نه با tempId) =====
    // excludeId = null چون این درس جدید است و هنوز در AppState نیست.
    const conflict = hasConflictForCourseData(newCourse, null);
    if (conflict.has) {
        const conflictMsg = conflict.day === "اتاق" ?
            "اتاق انتخاب شده در این روز و ساعت قبلاً رزرو شده است." :
            `استاد در روز ${conflict.day} ساعت ${conflict.time} کلاس دارد.`;
        await showMessage(
            `🚨 تداخل! ${conflictMsg}`,
            "خطای تداخل", "error", "⚠️"
        );
        return;
    }

    // افزودن درس با استفاده از upsert
    AppState.addCourse(tgtDeg, tgtGrp, newCourse);
    await persistAllData();

    await showMessage(
        `✅ درس "${sourceCourse.name}" با موفقیت به گروه ${tgtDeg} - ${tgtGrp} کپی شد.`,
        "موفقیت", "success", "✅"
    );
    closeCopyFromOtherModal();
    window.safeSchedule(renderViewPanels, 'viewPanels');
    window.safeSchedule(renderEditPanel, 'editPanel');
}

// ============================================================
// صادرات به window
// ============================================================

if (typeof window !== 'undefined') {
    window.openCopyFromOtherModal = openCopyFromOtherModal;
    window.closeCopyFromOtherModal = closeCopyFromOtherModal;
    window._previewCopyCourse = _previewCopyCourse;
    window._executeCopyCourse = _executeCopyCourse;
}
