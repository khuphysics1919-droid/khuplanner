// ============================================================
// UI - سیستم مودال پیام‌های زیبا (نسخه ۱.۳ - recursion-safe)
// ============================================================
// تغییرات:
//   • ذخیره resolve به modal._resolve (به‌جای متغیر سراسری _modalResolve)
//     تا مودال‌های تو در تو به‌درستی پشتیبانی شوند.

// ===== وضعیت مودال =====
let _modalType = 'info';
let _modalSelectValue = null; // ذخیره مقدار سلکتور

// ===== نمایش مودال اطلاع‌رسانی =====
function showMessage(message, title = 'پیام', type = 'info', icon = '📢') {
    return new Promise((resolve) => {
        _showModal({
            title, message, type, icon,
            showCancel: false, showInput: false, showSelect: false,
            confirmText: 'متوجه شدم', cancelText: 'انصراف',
            resolve
        });
    });
}

// ===== نمایش مودال تأیید =====
function showConfirm(message, title = 'تأیید لازم است', type = 'question', icon = '❓') {
    return new Promise((resolve) => {
        _showModal({
            title, message, type, icon,
            showCancel: true, showInput: false, showSelect: false,
            confirmText: 'بله', cancelText: 'خیر',
            resolve: (result) => resolve(result === true)
        });
    });
}

// ===== نمایش مودال ورودی =====
function showPrompt(message, title = 'ورودی', type = 'info', icon = '✏️', defaultValue = '') {
    return new Promise((resolve) => {
        _showModal({
            title, message, type, icon,
            showCancel: true, showInput: true, showSelect: false,
            inputValue: defaultValue,
            confirmText: 'تأیید', cancelText: 'انصراف',
            resolve: (result) => resolve(result === true ? _getInputValue() : null)
        });
    });
}

// ===== نمایش مودال انتخاب ترم =====
function showTermSelect(message, title = 'انتخاب ترم', type = 'info', icon = '📂') {
    return new Promise((resolve) => {
        _showModal({
            title, message, type, icon,
            showCancel: true, showInput: false, showSelect: true,
            confirmText: 'انتخاب', cancelText: 'انصراف',
            resolve: (result) => resolve(result === true ? _modalSelectValue : null)
        });
    });
}

// ===== تابع داخلی برای نمایش مودال =====
function _showModal(config) {
    const modal = document.getElementById('systemMessageModal');
    const overlay = modal.querySelector('.system-modal-overlay');
    const icon = document.getElementById('systemModalIcon');
    const title = document.getElementById('systemModalTitle');
    const message = document.getElementById('systemModalMessage');
    const actions = document.getElementById('systemModalActions');
    const confirmBtn = document.getElementById('systemModalConfirmBtn');
    const cancelBtn = document.getElementById('systemModalCancelBtn');
    const inputContainer = document.getElementById('systemModalInputContainer');
    const input = document.getElementById('systemModalInput');

    // تنظیم نوع مودال
    modal.className = `system-modal ${config.type}`;

    // تنظیم محتوا
    icon.textContent = config.icon || '📢';
    title.textContent = config.title || 'پیام';
    message.textContent = config.message || '';

    // تنظیم دکمه‌ها
    confirmBtn.textContent = config.confirmText || 'تأیید';
    confirmBtn.style.display = 'inline-flex';

    if (config.showCancel) {
        cancelBtn.textContent = config.cancelText || 'انصراف';
        cancelBtn.style.display = 'inline-flex';
    } else {
        cancelBtn.style.display = 'none';
    }

    // پاک کردن محتوای قبلی inputContainer
    inputContainer.innerHTML = '';

    // تنظیم ورودی یا سلکتور
    if (config.showInput) {
        inputContainer.style.display = 'block';
        input.type = 'text';
        input.value = config.inputValue || '';
        inputContainer.appendChild(input);
        input.focus();
        input.select();
    } else if (config.showSelect) {
        inputContainer.style.display = 'block';
        const select = document.createElement('select');
        select.id = 'systemModalSelect';
        select.className = 'editable-input';
        select.style.width = '100%';
        select.style.padding = '10px';
        select.style.borderRadius = '8px';
        select.style.border = '1px solid var(--border-color)';
        select.style.background = 'var(--bg-container)';
        select.style.color = 'var(--text-main)';

        const termNames = Object.keys(AppState.allTerms);
        if (termNames.length === 0) {
            const opt = document.createElement('option');
            opt.value = '';
            opt.textContent = 'هیچ ترمی وجود ندارد';
            select.appendChild(opt);
        } else {
            termNames.forEach(t => {
                const opt = document.createElement('option');
                opt.value = t;
                opt.textContent = t;
                if (t === AppState.currentTerm) opt.selected = true;
                select.appendChild(opt);
            });
        }

        inputContainer.appendChild(select);
        _modalSelectValue = select.value || '';
        select.onchange = function() {
            _modalSelectValue = this.value;
        };
        input.type = 'hidden';
        input.value = '';
        inputContainer.appendChild(input);
    } else {
        inputContainer.style.display = 'none';
        input.type = 'text';
        input.value = '';
        inputContainer.appendChild(input);
    }

    // ذخیره resolve در modal (به‌جای متغیر سراسری) برای پشتیبانی از مودال‌های تو در تو
    modal._resolve = config.resolve;
    _modalType = config.type;

    // نمایش مودال
    modal.style.display = 'flex';

    // کلیک روی overlay (بستن با کلیک خارج)
    overlay.onclick = () => {
        if (config.showCancel) {
            _closeModal(false);
        }
    };

    // رویداد دکمه‌ها
    confirmBtn.onclick = () => {
        if (config.showInput) {
            const val = input.value.trim();
            if (!val) {
                input.style.borderColor = '#dc2626';
                input.focus();
                return;
            }
            input.style.borderColor = '';
            _closeModal(true);
        } else if (config.showSelect) {
            const select = document.getElementById('systemModalSelect');
            if (select) {
                const val = select.value;
                if (!val) {
                    select.style.borderColor = '#dc2626';
                    select.focus();
                    return;
                }
                select.style.borderColor = '';
                _modalSelectValue = val;
                _closeModal(true);
            } else {
                _closeModal(false);
            }
        } else {
            _closeModal(true);
        }
    };

    cancelBtn.onclick = () => {
        _closeModal(false);
    };

    // کلید Enter برای تأیید
    const onKeyDown = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            if (config.showInput) {
                const val = input.value.trim();
                if (!val) {
                    input.style.borderColor = '#dc2626';
                    input.focus();
                    return;
                }
                input.style.borderColor = '';
                _closeModal(true);
            } else if (config.showSelect) {
                const select = document.getElementById('systemModalSelect');
                if (select && select.value) {
                    _modalSelectValue = select.value;
                    _closeModal(true);
                }
            } else {
                _closeModal(true);
            }
        } else if (e.key === 'Escape') {
            if (config.showCancel) {
                _closeModal(false);
            }
        }
    };

    document.addEventListener('keydown', onKeyDown);

    // ذخیره برای پاک کردن بعداً
    modal._onKeyDown = onKeyDown;
}

// ===== تابع بستن مودال =====
function _closeModal(result) {
    const modal = document.getElementById('systemMessageModal');
    const input = document.getElementById('systemModalInput');

    if (modal._onKeyDown) {
        document.removeEventListener('keydown', modal._onKeyDown);
        delete modal._onKeyDown;
    }

    modal.style.display = 'none';

    // صدا زدن resolve با result
    if (modal._resolve) {
        modal._resolve(result);
        modal._resolve = null;
    }

    input.value = '';
    const select = document.getElementById('systemModalSelect');
    if (select) select.remove();
    _modalSelectValue = null;
}

// ===== دریافت مقدار ورودی =====
function _getInputValue() {
    const input = document.getElementById('systemModalInput');
    return input.value.trim();
}

// ============================================================
// صادرات به window
// ============================================================

if (typeof window !== 'undefined') {
    window.showMessage = showMessage;
    window.showConfirm = showConfirm;
    window.showPrompt = showPrompt;
    window.showTermSelect = showTermSelect;
}
