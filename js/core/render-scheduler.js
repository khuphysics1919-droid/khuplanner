// ============================================================
// RENDER SCHEDULER - مدیریت هوشمند رندرها
// ============================================================

class RenderScheduler {
    constructor() {
        this._queue = [];
        this._isRunning = false;
        this._frameId = null;
        this._debug = false;
    }

    schedule(renderFn, id = null) {
        if (id) {
            const existingIndex = this._queue.findIndex(item => item.id === id);
            if (existingIndex !== -1) {
                this._queue[existingIndex] = { fn: renderFn, id, timestamp: Date.now() };
                this._process();
                return this;
            }
        }

        this._queue.push({
            fn: renderFn,
            id: id || `render_${Date.now()}_${this._queue.length}`,
            timestamp: Date.now()
        });

        this._process();
        return this;
    }

    _process() {
        if (this._isRunning) return;

        if (this._frameId) {
            cancelAnimationFrame(this._frameId);
        }

        this._frameId = requestAnimationFrame(() => {
            this._executeQueue();
        });
    }

    _executeQueue() {
        if (this._isRunning) return;
        this._isRunning = true;

        const uniqueRenders = {};
        this._queue.forEach(item => {
            uniqueRenders[item.id] = item.fn;
        });

        const renderFns = Object.values(uniqueRenders);

        renderFns.forEach(fn => {
            try {
                fn();
            } catch (e) {
                console.error("❌ خطا در رندر:", e);
            }
        });

        this._queue = [];
        this._isRunning = false;
        this._frameId = null;
    }

    clear() {
        this._queue = [];
        if (this._frameId) {
            cancelAnimationFrame(this._frameId);
            this._frameId = null;
        }
        return this;
    }

    setDebug(enabled) {
        this._debug = enabled;
        return this;
    }
}

// ===== ایجاد نمونه سراسری (فقط یک بار) =====
const RenderSchedulerInstance = new RenderScheduler();

// ===== اتصال به window =====
if (typeof window !== 'undefined') {
    window.RenderScheduler = RenderSchedulerInstance;
}
