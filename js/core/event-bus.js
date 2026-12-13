// ============================================================
// EVENT BUS - ارتباط بین ماژول‌ها بدون وابستگی مستقیم
// ============================================================

class EventBus {
    constructor() {
        this._events = {};
        this._maxListeners = 50;
    }

    // ===== ثبت شنونده =====
    on(event, callback) {
        if (!this._events[event]) {
            this._events[event] = [];
        }

        if (this._events[event].length >= this._maxListeners) {
            console.warn(`⚠️ رویداد "${event}" بیش از ${this._maxListeners} شنونده دارد`);
        }

        this._events[event].push(callback);

        return () => {
            this._events[event] = this._events[event].filter(cb => cb !== callback);
        };
    }

    // ===== ثبت شنونده یک‌بار مصرف =====
    once(event, callback) {
        const wrapper = (...args) => {
            callback(...args);
            this._events[event] = this._events[event].filter(cb => cb !== wrapper);
        };
        return this.on(event, wrapper);
    }

    // ===== انتشار رویداد =====
    emit(event, ...args) {
        if (this._events[event]) {
            const callbacks = [...this._events[event]];
            callbacks.forEach(callback => {
                try {
                    callback(...args);
                } catch (e) {
                    console.error(`❌ خطا در رویداد "${event}":`, e);
                }
            });
        }
        return this;
    }

    // ===== انتشار رویداد با تأخیر =====
    emitLater(event, delay = 50, ...args) {
        setTimeout(() => {
            this.emit(event, ...args);
        }, delay);
        return this;
    }

    // ===== حذف همه شنوندگان یک رویداد =====
    off(event) {
        delete this._events[event];
        return this;
    }

    // ===== حذف همه شنوندگان =====
    clear() {
        this._events = {};
        return this;
    }

    // ===== تعداد شنوندگان =====
    listenerCount(event) {
        return this._events[event]?.length || 0;
    }

    // ===== همه رویدادها =====
    events() {
        return Object.keys(this._events);
    }

    // ===== تنظیم حداکثر شنوندگان =====
    setMaxListeners(count) {
        this._maxListeners = count;
        return this;
    }
}

// ===== ایجاد نمونه سراسری =====
const EventBusInstance = new EventBus();

// ===== اتصال به window =====
if (typeof window !== 'undefined') {
    window.EventBus = EventBusInstance;
}
