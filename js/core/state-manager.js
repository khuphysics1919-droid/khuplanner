// ============================================================
// STATE MANAGER - لایه مرکزی مدیریت داده‌ها (نسخه ۳.۰.۱ پاک‌سازی‌شده)
// ============================================================

class StateManager {
    constructor() {
        this._state = {
            scheduleData: {},
            classesDatabase: [],
            labsDatabase: [],
            serviceFacultiesDatabase: [],
            serviceCoursesDatabase: [],
            targetGroupsDatabase: [],
            coursesDatabase: [],
            profsDatabase: [],
            profEmailsDatabase: {},
            studentsDatabase: {},
            allTerms: {},
            currentTerm: "",
            currentDegree: "کارشناسی",
            currentGroup: "",
            currentDegreeForEdit: "کارشناسی",
            currentGroupForEdit: "",
            facultyName: "دانشکده",
            maxDensity: 10,
            currentStudentDegree: "",
            currentStudentGroup: "",
            currentLabForView: "",
            currentServiceFacultyForView: "",
            examStartDate: "",
            examEndDate: "",
            currentStudentModalData: null,
            autoSaveTimer: null,
            coefficients: {
                gradMultiplier: 1.5,
                firstTimeMultiplier: 2,
                labMultiplier: 1.3,
                exerciseBonus: 0.7
            }
        };

        this._listeners = [];
        this._saveTimeout = null;
        this._saveDelay = 2000;
        this._isNotifying = false;
        this._densityChart = null;
        this._pendingChanges = [];
        this._batchTimeout = null;
    }

    // ============================================================
    // GETTERS
    // ============================================================

    get state() { return this._state; }
    get scheduleData() { return this._state.scheduleData; }
    get classesDatabase() { return this._state.classesDatabase; }
    get labsDatabase() { return this._state.labsDatabase; }
    get serviceFacultiesDatabase() { return this._state.serviceFacultiesDatabase; }
    get serviceCoursesDatabase() { return this._state.serviceCoursesDatabase; }
    get targetGroupsDatabase() { return this._state.targetGroupsDatabase; }
    get coursesDatabase() { return this._state.coursesDatabase; }
    get profsDatabase() { return this._state.profsDatabase; }
    get profEmailsDatabase() { return this._state.profEmailsDatabase; }
    get studentsDatabase() { return this._state.studentsDatabase; }
    get allTerms() { return this._state.allTerms; }
    get currentTerm() { return this._state.currentTerm; }
    get currentDegree() { return this._state.currentDegree; }
    get currentGroup() { return this._state.currentGroup; }
    get currentDegreeForEdit() { return this._state.currentDegreeForEdit; }
    get currentGroupForEdit() { return this._state.currentGroupForEdit; }
    get facultyName() { return this._state.facultyName; }
    get maxDensity() { return this._state.maxDensity; }
    get currentStudentDegree() { return this._state.currentStudentDegree; }
    get currentStudentGroup() { return this._state.currentStudentGroup; }
    get currentLabForView() { return this._state.currentLabForView; }
    get currentServiceFacultyForView() { return this._state.currentServiceFacultyForView; }
    get examStartDate() { return this._state.examStartDate; }
    get examEndDate() { return this._state.examEndDate; }
    get densityChart() { return this._densityChart; }
    get currentStudentModalData() { return this._state.currentStudentModalData; }
    get autoSaveTimer() { return this._state.autoSaveTimer; }
    get coefficients() { return this._state.coefficients; }

    // ============================================================
    // SETTERS
    // ============================================================

    setState(updates, silent = false) {
        const oldState = this._listeners.length > 0 ? this._deepClone(this._state) : null;

        const filteredUpdates = { ...updates };
        delete filteredUpdates.densityChart;

        Object.assign(this._state, filteredUpdates);

        if (updates.densityChart !== undefined) {
            this._densityChart = updates.densityChart;
        }

        if (!silent && oldState) {
            this._notifyListeners(oldState, this._state);
            this._scheduleSave();
        }

        return this;
    }

    setScheduleData(data) { return this.setState({ scheduleData: data }); }
    setClassesDatabase(data) { return this.setState({ classesDatabase: data }); }
    setLabsDatabase(data) { return this.setState({ labsDatabase: data }); }
    setServiceFacultiesDatabase(data) { return this.setState({ serviceFacultiesDatabase: data }); }
    setServiceCoursesDatabase(data) { return this.setState({ serviceCoursesDatabase: data }); }
    setTargetGroupsDatabase(data) { return this.setState({ targetGroupsDatabase: data }); }
    setCoursesDatabase(data) { return this.setState({ coursesDatabase: data }); }
    setProfsDatabase(data) { return this.setState({ profsDatabase: data }); }
    setProfEmailsDatabase(data) { return this.setState({ profEmailsDatabase: data }); }
    setStudentsDatabase(data) { return this.setState({ studentsDatabase: data }); }
    setAllTerms(data) { return this.setState({ allTerms: data }); }
    setCurrentTerm(term) { return this.setState({ currentTerm: term }); }
    setCurrentDegree(degree) { return this.setState({ currentDegree: degree }); }
    setCurrentGroup(group) { return this.setState({ currentGroup: group }); }
    setCurrentDegreeForEdit(degree) { return this.setState({ currentDegreeForEdit: degree }); }
    setCurrentGroupForEdit(group) { return this.setState({ currentGroupForEdit: group }); }
    setFacultyName(name) { return this.setState({ facultyName: name }); }
    setMaxDensity(value) { return this.setState({ maxDensity: value }); }
    setCurrentStudentDegree(degree) { return this.setState({ currentStudentDegree: degree }); }
    setCurrentStudentGroup(group) { return this.setState({ currentStudentGroup: group }); }
    setCurrentLabForView(lab) { return this.setState({ currentLabForView: lab }); }
    setCurrentServiceFacultyForView(fac) { return this.setState({ currentServiceFacultyForView: fac }); }
    setExamRange(start, end) { return this.setState({ examStartDate: start, examEndDate: end }); }
    setDensityChart(chart) { this._densityChart = chart; return this; }
    setCurrentStudentModalData(data) { return this.setState({ currentStudentModalData: data }); }
    setAutoSaveTimer(timer) { return this.setState({ autoSaveTimer: timer }); }

    setCoefficients(coeffs) {
        return this.setState({
            coefficients: { ...this._state.coefficients, ...coeffs }
        });
    }

    // ============================================================
    // تولید شناسه یکتا (ID)
    // ============================================================

    _generateId() {
        if (window.crypto && typeof window.crypto.randomUUID === 'function') {
            return window.crypto.randomUUID();
        }
        return 'id_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    // ============================================================
    // CRUD روی دروس با قابلیت Upsert
    // ============================================================

    addCourse(degree, group, course) {
        if (!this._state.scheduleData[degree]) {
            this._state.scheduleData[degree] = {};
        }
        if (!this._state.scheduleData[degree][group]) {
            this._state.scheduleData[degree][group] = [];
        }

        if (!course.id) {
            course.id = this._generateId();
        }

        const courses = this._state.scheduleData[degree][group];
        const existingIndex = courses.findIndex(c => c.id === course.id);

        if (existingIndex !== -1) {
            courses[existingIndex] = { ...courses[existingIndex], ...course };
            if (typeof EventBusInstance !== 'undefined') {
                EventBusInstance.emit('course:updated', {
                    degree,
                    group,
                    id: course.id,
                    course: courses[existingIndex],
                    oldIndex: existingIndex
                });
            }
        } else {
            courses.push(course);
            if (typeof EventBusInstance !== 'undefined') {
                EventBusInstance.emit('course:added', {
                    degree,
                    group,
                    id: course.id,
                    course: course,
                    index: courses.length - 1
                });
            }
        }

        this._batchNotify();
        this._scheduleSave();
        return existingIndex !== -1 ? existingIndex : courses.length - 1;
    }

    updateCourseById(degree, group, id, updates) {
        const courses = this._state.scheduleData[degree]?.[group];
        if (!courses) return false;

        const index = courses.findIndex(c => c.id === id);
        if (index === -1) return false;

        courses[index] = { ...courses[index], ...updates };

        if (typeof EventBusInstance !== 'undefined') {
            EventBusInstance.emit('course:updated', {
                degree,
                group,
                id: id,
                course: courses[index],
                index: index
            });
        }

        this._batchNotify();
        this._scheduleSave();
        return true;
    }

    deleteCourseById(degree, group, id) {
        const courses = this._state.scheduleData[degree]?.[group];
        if (!courses) return false;

        const index = courses.findIndex(c => c.id === id);
        if (index === -1) return false;

        courses.splice(index, 1);

        if (typeof EventBusInstance !== 'undefined') {
            EventBusInstance.emit('course:deleted', {
                degree,
                group,
                id: id,
                index: index
            });
        }

        this._batchNotify();
        this._scheduleSave();
        return true;
    }

    findCourseById(id) {
        const { scheduleData } = this._state;
        for (const deg of Object.keys(scheduleData)) {
            for (const grp of Object.keys(scheduleData[deg] || {})) {
                const courses = scheduleData[deg][grp] || [];
                const idx = courses.findIndex(c => c.id === id);
                if (idx !== -1) {
                    return { degree: deg, group: grp, index: idx, course: courses[idx] };
                }
            }
        }
        return null;
    }

    getCourse(degree, group, index) {
        const courses = this._state.scheduleData[degree]?.[group];
        if (!courses || index < 0 || index >= courses.length) return null;
        return courses[index];
    }

    updateCourse(degree, group, index, updates) {
        const courses = this._state.scheduleData[degree]?.[group];
        if (!courses || index < 0 || index >= courses.length) return false;

        const course = courses[index];
        Object.assign(course, updates);

        if (course.id && typeof EventBusInstance !== 'undefined') {
            EventBusInstance.emit('course:updated', {
                degree,
                group,
                id: course.id,
                course: course,
                index: index
            });
        }

        this._batchNotify();
        this._scheduleSave();
        return true;
    }

    deleteCourse(degree, group, index) {
        const courses = this._state.scheduleData[degree]?.[group];
        if (!courses || index < 0 || index >= courses.length) return false;

        const course = courses[index];
        const id = course?.id;

        courses.splice(index, 1);

        if (id && typeof EventBusInstance !== 'undefined') {
            EventBusInstance.emit('course:deleted', {
                degree,
                group,
                id: id,
                index: index
            });
        }

        this._batchNotify();
        this._scheduleSave();
        return true;
    }

    // ============================================================
    // CRUD روی کلاس‌ها
    // ============================================================

    addClass(className, capacity) {
        if (this._state.classesDatabase.some(c => c.name === className)) return false;

        this._state.classesDatabase.push({ name: className, capacity: String(capacity) });

        if (typeof EventBusInstance !== 'undefined') {
            EventBusInstance.emit('class:added', { name: className, capacity });
        }

        this._batchNotify();
        this._scheduleSave();
        return true;
    }

    deleteClass(className) {
        const index = this._state.classesDatabase.findIndex(c => c.name === className);
        if (index === -1) return false;

        this._state.classesDatabase.splice(index, 1);

        if (typeof EventBusInstance !== 'undefined') {
            EventBusInstance.emit('class:deleted', { name: className });
        }

        this._batchNotify();
        this._scheduleSave();
        return true;
    }

    // ============================================================
    // CRUD روی آزمایشگاه‌ها (نسخه‌ی ۴.۱.۰)
    // ============================================================

    addLab(labName) {
        if (this._state.labsDatabase.includes(labName)) return false;

        this._state.labsDatabase.push(labName);

        if (typeof EventBusInstance !== 'undefined') {
            EventBusInstance.emit('lab:added', { name: labName });
        }

        this._batchNotify();
        this._scheduleSave();
        return true;
    }

    deleteLab(labName) {
        const index = this._state.labsDatabase.indexOf(labName);
        if (index === -1) return false;

        this._state.labsDatabase.splice(index, 1);

        if (typeof EventBusInstance !== 'undefined') {
            EventBusInstance.emit('lab:deleted', { name: labName });
        }

        this._batchNotify();
        this._scheduleSave();
        return true;
    }

    getAllLabs() { return [...this._state.labsDatabase]; }

    // ============================================================
    // CRUD روی دانشکده‌های مقصد دروس سرویسی (نسخه‌ی ۴.۲.۰)
    // ============================================================

    addServiceFaculty(facultyName) {
        if (this._state.serviceFacultiesDatabase.includes(facultyName)) return false;
        this._state.serviceFacultiesDatabase.push(facultyName);
        if (typeof EventBusInstance !== 'undefined') {
            EventBusInstance.emit('serviceFaculty:added', { name: facultyName });
        }
        this._batchNotify();
        this._scheduleSave();
        return true;
    }

    deleteServiceFaculty(facultyName) {
        const index = this._state.serviceFacultiesDatabase.indexOf(facultyName);
        if (index === -1) return false;
        this._state.serviceFacultiesDatabase.splice(index, 1);
        if (typeof EventBusInstance !== 'undefined') {
            EventBusInstance.emit('serviceFaculty:deleted', { name: facultyName });
        }
        this._batchNotify();
        this._scheduleSave();
        return true;
    }

    getAllServiceFaculties() { return [...this._state.serviceFacultiesDatabase]; }

    // ============================================================
    // CRUD روی دیتابیس دروس سرویسی (نسخه‌ی ۴.۳.۳)
    // هر درس سرویسی: { id, name, defaultUnitCount }
    // ============================================================

    addServiceCourse(courseData) {
        if (!courseData || !courseData.name) return false;
        if (!courseData.id) {
            courseData.id = this._generateId();
        }
        if (this._state.serviceCoursesDatabase.some(c => c.name === courseData.name)) return false;
        this._state.serviceCoursesDatabase.push(courseData);
        if (typeof EventBusInstance !== 'undefined') {
            EventBusInstance.emit('serviceCourse:added', { course: courseData });
        }
        this._batchNotify();
        this._scheduleSave();
        return true;
    }

    updateServiceCourse(id, updates) {
        const idx = this._state.serviceCoursesDatabase.findIndex(c => c.id === id);
        if (idx === -1) return false;
        this._state.serviceCoursesDatabase[idx] = { ...this._state.serviceCoursesDatabase[idx], ...updates };
        if (typeof EventBusInstance !== 'undefined') {
            EventBusInstance.emit('serviceCourse:updated', { course: this._state.serviceCoursesDatabase[idx] });
        }
        this._batchNotify();
        this._scheduleSave();
        return true;
    }

    deleteServiceCourse(id) {
        const idx = this._state.serviceCoursesDatabase.findIndex(c => c.id === id);
        if (idx === -1) return false;
        const deleted = this._state.serviceCoursesDatabase.splice(idx, 1)[0];
        if (typeof EventBusInstance !== 'undefined') {
            EventBusInstance.emit('serviceCourse:deleted', { course: deleted });
        }
        this._batchNotify();
        this._scheduleSave();
        return true;
    }

    getAllServiceCourses() { return [...this._state.serviceCoursesDatabase]; }

    // ============================================================
    // CRUD روی دیتابیس گروه‌های مقصد (نسخه‌ی ۴.۳.۵ + ۴.۳.۶)
    // گروه‌های مقصد: گروه‌های دانشکده‌های مقصد که دروس سرویسی به آن‌ها ارائه می‌شود.
    // هر گروه: { id, name, faculty }
    // مثلاً: { id: '1', name: 'برق', faculty: 'فنی و مهندسی' }
    // ============================================================

    addTargetGroup(groupData) {
        // پشتیبانی از فرمت قدیمی (رشته) و فرمت جدید (شیء)
        if (typeof groupData === 'string') {
            groupData = { name: groupData, faculty: '' };
        }
        if (!groupData || !groupData.name) return false;
        if (!groupData.id) {
            groupData.id = this._generateId();
        }
        // جلوگیری از تکرار: همان نام + همان دانشکده
        if (this._state.targetGroupsDatabase.some(g => g.name === groupData.name && g.faculty === groupData.faculty)) return false;
        this._state.targetGroupsDatabase.push(groupData);
        if (typeof EventBusInstance !== 'undefined') {
            EventBusInstance.emit('targetGroup:added', { group: groupData });
        }
        this._batchNotify();
        this._scheduleSave();
        return true;
    }

    deleteTargetGroup(id) {
        // پشتیبانی از فرمت قدیمی: اگر id رشته باشد، آن را به‌عنوان نام در نظر بگیر
        const idx = (typeof id === 'string' && !this._state.targetGroupsDatabase.find(g => g.id === id))
            ? this._state.targetGroupsDatabase.findIndex(g => g.name === id)
            : this._state.targetGroupsDatabase.findIndex(g => g.id === id);
        if (idx === -1) return false;
        const deleted = this._state.targetGroupsDatabase.splice(idx, 1)[0];
        if (typeof EventBusInstance !== 'undefined') {
            EventBusInstance.emit('targetGroup:deleted', { group: deleted });
        }
        this._batchNotify();
        this._scheduleSave();
        return true;
    }

    getAllTargetGroups() { return [...this._state.targetGroupsDatabase]; }

    getTargetGroupsByFaculty(facultyName) {
        return this._state.targetGroupsDatabase.filter(g => g.faculty === facultyName);
    }

    // ============================================================
    // CRUD روی دیتابیس درس‌ها (نسخه‌ی ۴.۳.۰)
    // هر درس در دیتابیس: { id, name, courseType (نام نوع فارسی), unitCount, prerequisites, corequisites, description, syllabus, resources, assessment }
    // ============================================================

    addCourseToDatabase(courseData) {
        if (!courseData || !courseData.name) return false;
        if (!courseData.id) {
            courseData.id = this._generateId();
        }
        // جلوگیری از تکرار با نام یکسان
        if (this._state.coursesDatabase.some(c => c.name === courseData.name)) return false;
        this._state.coursesDatabase.push(courseData);
        if (typeof EventBusInstance !== 'undefined') {
            EventBusInstance.emit('courseInDb:added', { course: courseData });
        }
        this._batchNotify();
        this._scheduleSave();
        return true;
    }

    updateCourseInDatabase(id, updates) {
        const idx = this._state.coursesDatabase.findIndex(c => c.id === id);
        if (idx === -1) return false;
        this._state.coursesDatabase[idx] = { ...this._state.coursesDatabase[idx], ...updates };
        if (typeof EventBusInstance !== 'undefined') {
            EventBusInstance.emit('courseInDb:updated', { course: this._state.coursesDatabase[idx] });
        }
        this._batchNotify();
        this._scheduleSave();
        return true;
    }

    deleteCourseFromDatabase(id) {
        const idx = this._state.coursesDatabase.findIndex(c => c.id === id);
        if (idx === -1) return false;
        const deleted = this._state.coursesDatabase.splice(idx, 1)[0];
        if (typeof EventBusInstance !== 'undefined') {
            EventBusInstance.emit('courseInDb:deleted', { course: deleted });
        }
        this._batchNotify();
        this._scheduleSave();
        return true;
    }

    getAllCoursesInDatabase() { return [...this._state.coursesDatabase]; }

    findCourseInDatabaseByName(name) {
        return this._state.coursesDatabase.find(c => c.name === name) || null;
    }

    // ============================================================
    // CRUD روی استادان
    // ============================================================

    addProf(profName) {
        if (this._state.profsDatabase.includes(profName)) return false;

        this._state.profsDatabase.push(profName);

        if (typeof EventBusInstance !== 'undefined') {
            EventBusInstance.emit('prof:added', { name: profName });
        }

        this._batchNotify();
        this._scheduleSave();
        return true;
    }

    // ============================================================
    // CRUD روی ایمیل استادان (نسخه‌ی ۴.۴.۰)
    // profEmailsDatabase: { "دکتر احمدی": "ahmadi@khu.ac.ir", ... }
    // ============================================================

    setProfEmail(profName, email) {
        this._state.profEmailsDatabase[profName] = email;
        if (typeof EventBusInstance !== 'undefined') {
            EventBusInstance.emit('profEmail:updated', { profName, email });
        }
        this._batchNotify();
        this._scheduleSave();
    }

    getProfEmail(profName) {
        return this._state.profEmailsDatabase[profName] || '';
    }

    getProfNameByEmail(email) {
        if (!email) return null;
        const emails = this._state.profEmailsDatabase;
        for (const profName in emails) {
            if (emails[profName] && emails[profName].toLowerCase() === email.toLowerCase()) {
                return profName;
            }
        }
        return null;
    }

    deleteProfEmail(profName) {
        delete this._state.profEmailsDatabase[profName];
        if (typeof EventBusInstance !== 'undefined') {
            EventBusInstance.emit('profEmail:deleted', { profName });
        }
        this._batchNotify();
        this._scheduleSave();
    }

    deleteProf(profName) {
        const index = this._state.profsDatabase.indexOf(profName);
        if (index === -1) return false;

        this._state.profsDatabase.splice(index, 1);

        if (typeof EventBusInstance !== 'undefined') {
            EventBusInstance.emit('prof:deleted', { name: profName });
        }

        this._batchNotify();
        this._scheduleSave();
        return true;
    }

    // ============================================================
    // CRUD روی ترم‌ها
    // ============================================================

    addTerm(termName, data = null) {
        if (this._state.allTerms[termName]) return false;

        const defaultData = {
            scheduleData: JSON.parse(JSON.stringify({ "کارشناسی": {}, "کارشناسی ارشد": {}, "دکتری": {} })),
            classesDatabase: [],
            labsDatabase: [],
            serviceFacultiesDatabase: [],
            serviceCoursesDatabase: [],
            targetGroupsDatabase: [],
            coursesDatabase: [],
            profsDatabase: [],
            profEmailsDatabase: {},
            studentsDatabase: {},
            examStartDate: "",
            examEndDate: "",
            isLocked: false,
            lockPassword: "",
            lockedAt: null,
            termStartDate: "",
            termEndDate: ""
        };

        this._state.allTerms[termName] = data || defaultData;

        if (typeof EventBusInstance !== 'undefined') {
            EventBusInstance.emit('term:added', { name: termName });
        }

        this._batchNotify();
        this._scheduleSave();
        return true;
    }

    deleteTerm(termName) {
        if (Object.keys(this._state.allTerms).length <= 1) return false;
        if (!this._state.allTerms[termName]) return false;

        delete this._state.allTerms[termName];

        if (typeof EventBusInstance !== 'undefined') {
            EventBusInstance.emit('term:deleted', { name: termName });
        }

        this._batchNotify();
        this._scheduleSave();
        return true;
    }

    loadTerm(termName) {
        if (!this._state.allTerms[termName]) return false;

        const data = this._state.allTerms[termName];
        this.setState({
            scheduleData: data.scheduleData || {},
            classesDatabase: data.classesDatabase || [],
            labsDatabase: data.labsDatabase || [...(window.DEFAULT_LABS || [])],
            serviceFacultiesDatabase: data.serviceFacultiesDatabase || [...(window.DEFAULT_SERVICE_FACULTIES || [])],
            serviceCoursesDatabase: data.serviceCoursesDatabase || (window.DEFAULT_SERVICE_COURSES || []).map((name, i) => ({ id: 'default_' + i, name, defaultUnitCount: '3' })),
            targetGroupsDatabase: data.targetGroupsDatabase || [...(window.DEFAULT_TARGET_GROUPS || [])],
            coursesDatabase: data.coursesDatabase || [],
            profsDatabase: data.profsDatabase || [],
            profEmailsDatabase: data.profEmailsDatabase || {},
            studentsDatabase: data.studentsDatabase || {},
            examStartDate: data.examStartDate || "",
            examEndDate: data.examEndDate || "",
            currentTerm: termName
        }, true);

        if (typeof EventBusInstance !== 'undefined') {
            EventBusInstance.emit('term:loaded', { name: termName, data: this._state });
        }

        this._batchNotify();
        return true;
    }

    // ============================================================
    // متدهای مدیریت قفل ترم
    // ============================================================

    lockTerm(termName, password) {
        if (!this._state.allTerms[termName]) return false;
        this._state.allTerms[termName].isLocked = true;
        this._state.allTerms[termName].lockPassword = password;
        this._state.allTerms[termName].lockedAt = new Date().toISOString();
        this._batchNotify();
        this._scheduleSave();
        return true;
    }

    unlockTerm(termName) {
        if (!this._state.allTerms[termName]) return false;
        this._state.allTerms[termName].isLocked = false;
        this._state.allTerms[termName].lockPassword = "";
        this._state.allTerms[termName].lockedAt = null;
        this._batchNotify();
        this._scheduleSave();
        return true;
    }

    isTermLocked(termName) {
        return this._state.allTerms[termName]?.isLocked || false;
    }

    verifyTermPassword(termName, password) {
        const term = this._state.allTerms[termName];
        if (!term || !term.isLocked) return true;
        return term.lockPassword === password;
    }

    // ============================================================
    // توابع پیمایش
    // ============================================================

    forEachCourse(callback) {
        const { scheduleData } = this._state;
        const results = [];

        Object.keys(scheduleData).forEach(deg => {
            Object.keys(scheduleData[deg] || {}).forEach(grp => {
                (scheduleData[deg][grp] || []).forEach((course, idx) => {
                    const result = callback(course, idx, deg, grp);
                    if (result !== undefined) results.push(result);
                });
            });
        });

        return results;
    }

    findCourses(predicate) {
        return this.forEachCourse((course, idx, deg, grp) => {
            if (predicate(course, idx, deg, grp)) {
                return { course, index: idx, degree: deg, group: grp };
            }
        }).filter(Boolean);
    }

    findCourseByName(name) {
        const results = this.findCourses(c => c.course.name === name);
        return results.length > 0 ? results[0] : null;
    }

    findCoursesByProf(profName) {
        return this.findCourses(c => c.course.prof === profName);
    }

    getCoursesForGroup(degree, group) {
        return this._state.scheduleData[degree]?.[group] || [];
    }

    getAllGroups() {
        const groups = [];
        const { scheduleData } = this._state;
        Object.keys(scheduleData).forEach(deg => {
            Object.keys(scheduleData[deg] || {}).forEach(grp => {
                groups.push({ degree: deg, group: grp });
            });
        });
        return groups;
    }

    getAllProfs() { return [...this._state.profsDatabase]; }
    getAllClasses() { return [...this._state.classesDatabase]; }
    getAllCourses() {
        return this.forEachCourse((course, idx, deg, grp) => ({ course, idx, deg, grp }));
    }

    // ============================================================
    // سیستم شنوندگان (با Batch)
    // ============================================================

    subscribe(listener) {
        this._listeners.push(listener);
        return () => {
            this._listeners = this._listeners.filter(l => l !== listener);
        };
    }

    subscribeOnce(listener) {
        const wrapper = (oldState, newState) => {
            listener(oldState, newState);
            this._listeners = this._listeners.filter(l => l !== wrapper);
        };
        this._listeners.push(wrapper);
        return wrapper;
    }

    _batchNotify() {
        if (this._batchTimeout) {
            clearTimeout(this._batchTimeout);
        }
        this._batchTimeout = setTimeout(() => {
            this._pendingChanges.push({ timestamp: Date.now() });
            this._executeNotify();
            this._batchTimeout = null;
        }, 10);
    }

    _executeNotify() {
        if (this._isNotifying) return;
        this._isNotifying = true;

        const oldState = this._deepClone(this._state);

        setTimeout(() => {
            this._listeners.forEach(listener => {
                try {
                    listener(oldState, this._state);
                } catch (e) {
                    console.error("خطا در شنونده:", e);
                }
            });
            this._pendingChanges = [];
            this._isNotifying = false;
        }, 0);
    }

    _notifyListeners(oldState, newState) {
        if (this._isNotifying) return;
        this._isNotifying = true;

        setTimeout(() => {
            this._listeners.forEach(listener => {
                try {
                    listener(oldState, newState);
                } catch (e) {
                    console.error("خطا در شنونده:", e);
                }
            });
            this._isNotifying = false;
        }, 0);
    }

    // ============================================================
    // ذخیره‌سازی با Debounce
    // ============================================================

    _scheduleSave() {
        clearTimeout(this._saveTimeout);
        this._saveTimeout = setTimeout(() => {
            this._persist();
        }, this._saveDelay);
    }

    async _persist() {
        try {
            if (typeof persistAllTerms === 'function') {
                await persistAllTerms();
            }
        } catch (e) {
            console.error("خطا در ذخیره‌سازی:", e);
        }
    }

    // ============================================================
    // ابزارهای کمکی
    // ============================================================

    _deepClone(obj) {
        try {
            return JSON.parse(JSON.stringify(obj));
        } catch (e) {
            return this._simpleClone(obj);
        }
    }

    _simpleClone(obj) {
        if (obj === null || typeof obj !== 'object') return obj;
        if (Array.isArray(obj)) {
            return obj.map(item => this._simpleClone(item));
        }
        const result = {};
        for (const key in obj) {
            if (obj.hasOwnProperty(key)) {
                if (key === 'densityChart' || key === 'chart' || key === '$context') {
                    continue;
                }
                result[key] = this._simpleClone(obj[key]);
            }
        }
        return result;
    }

    toJSON() {
        return {
            ...this._state,
            _listenersCount: this._listeners.length,
            _hasDensityChart: this._densityChart !== null,
            _pendingChangesCount: this._pendingChanges.length
        };
    }

    log() {
        console.log('📊 AppState:', this.toJSON());
        return this;
    }
}

// ===== ایجاد نمونه سراسری =====
const AppState = new StateManager();

if (typeof window !== 'undefined') {
    window.AppState = AppState;
}
