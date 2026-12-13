// ============================================================
// STUDENT - مدیریت دانشجویان (نسخه ۳.۰.۰ با مودال جدید)
// ============================================================

// ===== تابع برای تولید کلید درس بر اساس ID =====
function getCourseKey(degree, group, courseId) {
    return `${degree}|${group}|${courseId}`;
}

// ===== تابع باز کردن مودال افزودن دانشجو =====
function openAddStudentModal(courseId) {
    AppState.setCurrentStudentModalData({ courseId });
    Dom.get('studentNameInput').value = "";
    Dom.get('studentCodeInput').value = "";
    Dom.get('addStudentModal').style.display = "flex";
}

// ===== تابع بستن مودال افزودن دانشجو =====
function closeAddStudentModal() {
    Dom.get('addStudentModal').style.display = "none";
    AppState.setCurrentStudentModalData(null);
}

// ===== تابع افزودن دانشجو به صورت دستی =====
async function addStudentManually(courseId, name, code) {
    if (!name.trim()) {
        await showMessage("لطفاً نام دانشجو را وارد کنید.", "خطا", "error", "⚠️");
        return false;
    }

    const result = AppState.findCourseById(courseId);
    if (!result) {
        await showMessage("درس مورد نظر یافت نشد.", "خطا", "error", "⚠️");
        return false;
    }

    const { degree, group } = result;
    const cleanCode = (code || "").replace(/[^۰-۹0-9]/g, '');
    const key = getCourseKey(degree, group, courseId);

    const currentStudents = AppState.studentsDatabase;
    const newStudents = { ...currentStudents };

    if (!newStudents[key]) newStudents[key] = [];
    newStudents[key].push({ name: name.trim(), code: cleanCode });

    AppState.setStudentsDatabase(newStudents);
    await persistStudentsData();
    await updateStudentCountFromList(courseId);
    return true;
}

// ===== تابع به‌روزرسانی تعداد دانشجویان از لیست =====
async function updateStudentCountFromList(courseId) {
    const result = AppState.findCourseById(courseId);
    if (!result) return;
    const { degree, group, course } = result;

    const key = getCourseKey(degree, group, courseId);
    const students = AppState.studentsDatabase[key] || [];
    const count = students.length;

    if (course) {
        course.studentCount = count.toString();
        AppState.updateCourse(degree, group, result.index, course);
        await persistAllData();
        await refreshClassSelectorsForCourse(courseId);
        window.safeSchedule(renderEditTable, 'editTable');
        window.safeSchedule(renderViewPanels, 'viewPanels');
    }
}

// ===== تابع خروجی اکسل حضور و غیاب =====
function exportStudentsToAdvancedExcel(courseId) {
    const result = AppState.findCourseById(courseId);
    if (!result) {
        showMessage("درس مورد نظر یافت نشد.", "خطا", "error", "⚠️");
        return;
    }
    const { degree, group, course } = result;
    const key = getCourseKey(degree, group, courseId);
    const students = AppState.studentsDatabase[key] || [];

    if (students.length === 0) {
        showMessage("هیچ دانشجویی برای این درس ثبت نشده است.", "اطلاع", "info", "📢");
        return;
    }

    let headers = ["ردیف", "نام و نام خانوادگی", "شماره دانشجویی"];
    for (let i = 1; i <= 32; i++) headers.push(`${i}`);
    const wsData = [headers];

    students.forEach((s, idx) => {
        let row = [idx + 1, s.name, s.code];
        for (let i = 1; i <= 32; i++) row.push("");
        wsData.push(row);
    });

    const ws = XLSX.utils.aoa_to_sheet(wsData);
    ws['!cols'] = [{ wch: 6 }, { wch: 25 }, { wch: 15 }, ...Array(32).fill({ wch: 8 })];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "دانشجویان");
    const fileName = getFileNameWithTermAndDate(`لیست_حضور_غیاب_${course.name}`, 'xlsx');
    saveExcelFile(wb, fileName);
}

// ===== تابع خروجی ورد حضور و غیاب =====
function exportStudentsToWord(courseId) {
    const result = AppState.findCourseById(courseId);
    if (!result) {
        showMessage("درس مورد نظر یافت نشد.", "خطا", "error", "⚠️");
        return;
    }
    const { degree, group, course } = result;
    const key = getCourseKey(degree, group, courseId);
    const students = AppState.studentsDatabase[key] || [];

    if (students.length === 0) {
        showMessage("هیچ دانشجویی برای این درس ثبت نشده است.", "اطلاع", "info", "📢");
        return;
    }

    let html = `<h2 style="text-align:center;">لیست حضور و غیاب درس ${escapeHtml(course.name)}</h2>
        <p style="text-align:center;">دانشکده ${escapeHtml(AppState.facultyName)}</p>
        <table style="width:100%; border-collapse:collapse; direction:rtl;">
            <thead>
                <tr>
                    <th style="border:1px solid #000; padding:8px;">ردیف</th>
                    <th style="border:1px solid #000; padding:8px;">نام و نام خانوادگی</th>
                    <th style="border:1px solid #000; padding:8px;">شماره دانشجویی</th>`;

    for (let i = 1; i <= 32; i++) {
        html += `<th style="border:1px solid #000; padding:0px; width:18px; font-size:9pt; text-align:center;"><div style="writing-mode: vertical-rl; text-orientation: upright; height:55px;"> ${i}</div></th>`;
    }
    html += `</tr></thead><tbody>`;

    students.forEach((s, idx) => {
        html += `<tr>
                    <td style="border:1px solid #000; padding:8px; text-align:center;">${idx+1}</td>
                    <td style="border:1px solid #000; padding:8px;">${escapeHtml(s.name)}</td>
                    <td style="border:1px solid #000; padding:8px; text-align:center;">${escapeHtml(s.code)}</td>`;
        for (let i = 1; i <= 32; i++) {
            html += `<td style="border:1px solid #000; padding:4px; text-align:center;">    </td>`;
        }
        html += `</tr>`;
    });
    html += `</tbody></table>`;

    const fullHtml = generateWordDocumentBytes(html);
    const fileName = getFileNameWithTermAndDate(`لیست_حضور_غیاب_${course.name}`, 'doc');
    saveWordFile(fullHtml, fileName);
}

// ===== تابع بارگذاری دانشجویان از اکسل =====
async function importStudentsFromExcel(courseId, file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = async function(e) {
            try {
                const data = new Uint8Array(e.target.result);
                const workbook = XLSX.read(data, { type: 'array' });
                const sheet = workbook.Sheets[workbook.SheetNames[0]];
                const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });

                if (!rows || rows.length < 2) {
                    await showMessage("فایل خالی یا نامعتبر است.", "خطا", "error", "⚠️");
                    reject();
                    return;
                }

                let startRow = 0;
                if (rows[0].some(cell => String(cell || "").toLowerCase().includes("نام"))) startRow = 1;

                const students = [];
                for (let i = startRow; i < rows.length; i++) {
                    const row = rows[i];
                    if (!row || row.length === 0) continue;
                    let name = (row[0] || "").toString().trim();
                    if (!name) continue;
                    let code = (row[1] || "").toString().trim();
                    code = code.replace(/[^۰-۹0-9]/g, '');
                    students.push({ name, code });
                }

                if (students.length === 0) {
                    await showMessage("هیچ دانشجویی در فایل یافت نشد.", "خطا", "error", "⚠️");
                    reject();
                    return;
                }

                const result = AppState.findCourseById(courseId);
                if (!result) {
                    await showMessage("درس مورد نظر یافت نشد.", "خطا", "error", "⚠️");
                    reject();
                    return;
                }
                const { degree, group } = result;
                const key = getCourseKey(degree, group, courseId);

                const currentStudents = AppState.studentsDatabase;
                const newStudents = { ...currentStudents };
                newStudents[key] = students;
                AppState.setStudentsDatabase(newStudents);

                await persistStudentsData();
                await updateStudentCountFromList(courseId);
                await showMessage(`${students.length} دانشجو با موفقیت بارگذاری شد.`, "موفقیت", "success", "✅");
                resolve(students.length);
            } catch (err) {
                await showMessage("خطا در خواندن فایل: " + err.message, "خطا", "error", "⚠️");
                reject(err);
            }
        };
        reader.onerror = () => reject();
        reader.readAsArrayBuffer(file);
    });
}

// ===== تابع باز کردن دیالوگ بارگذاری اکسل =====
function openUploadStudentExcel(courseId) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.xlsx, .xls';
    input.onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        await importStudentsFromExcel(courseId, file);
        window.safeSchedule(renderEditTable, 'editTable');
    };
    input.click();
}

// ===== گوش دادن به رویداد حذف درس برای حذف دانشجویان مرتبط =====
if (typeof EventBusInstance !== 'undefined') {
    EventBusInstance.on('course:deleted', (data) => {
        const { degree, group, id } = data;
        if (id) {
            const key = getCourseKey(degree, group, id);
            const studentsDatabase = AppState.studentsDatabase;
            if (studentsDatabase[key]) {
                delete studentsDatabase[key];
                AppState.setStudentsDatabase(studentsDatabase);
                persistStudentsData();
            }
        }
    });
}

// ============================================================
// صادرات به window
// ============================================================

if (typeof window !== 'undefined') {
    window.getCourseKey = getCourseKey;
    window.openAddStudentModal = openAddStudentModal;
    window.closeAddStudentModal = closeAddStudentModal;
    window.addStudentManually = addStudentManually;
    window.updateStudentCountFromList = updateStudentCountFromList;
    window.exportStudentsToAdvancedExcel = exportStudentsToAdvancedExcel;
    window.exportStudentsToWord = exportStudentsToWord;
    window.importStudentsFromExcel = importStudentsFromExcel;
    window.openUploadStudentExcel = openUploadStudentExcel;
}
