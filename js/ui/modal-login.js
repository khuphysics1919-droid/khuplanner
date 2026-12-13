// ============================================================
// UI - مودال ورود به فضای ابری (نسخه‌ی ۴.۳.۹)
// ============================================================

function openLoginModal() {
    // اگر کاربر وارد شده، خروج کن
    if (window.getCurrentUserRole && window.getCurrentUserRole()) {
        cloudLogout();
        return;
    }

    const modal = document.getElementById('loginModal');
    if (!modal) return;

    // پنهان کردن overlay قفل برنامه تا مودال ورود قابل کلیک باشد (نسخه‌ی ۴.۳.۱۱)
    const lockOverlay = document.getElementById('appLockOverlay');
    if (lockOverlay) lockOverlay.style.display = 'none';

    // reset state
    document.getElementById('loginFormContainer').style.display = '';
    const resetContainer = document.getElementById('loginResetContainer');
    if (resetContainer) resetContainer.style.display = 'none';
    const resetMsg = document.getElementById('loginResetMsg');
    if (resetMsg) resetMsg.textContent = '';
    document.getElementById('loginLoading').style.display = 'none';
    document.getElementById('loginSuccess').style.display = 'none';
    document.getElementById('loginError').textContent = '';
    document.getElementById('loginEmail').value = '';
    document.getElementById('loginPassword').value = '';

    modal.style.display = 'flex';

    // فوکوس روی فیلد ایمیل
    setTimeout(() => {
        const emailInput = document.getElementById('loginEmail');
        if (emailInput) emailInput.focus();
    }, 100);
}

function closeLoginModal() {
    const modal = document.getElementById('loginModal');
    if (modal) modal.style.display = 'none';

    // نسخه‌ی ۴.۴.۰: اگر کاربر وارد نشده، overlay قفل را نشان بده
    var role = (typeof getCurrentUserRole === 'function') ? getCurrentUserRole() : null;
    if (!role) {
        var lockOverlay = document.getElementById('appLockOverlay');
        if (lockOverlay) {
            lockOverlay.style.display = 'flex';
        }
    }
}

async function doLogin() {
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    const errorEl = document.getElementById('loginError');
    const formContainer = document.getElementById('loginFormContainer');
    const loadingEl = document.getElementById('loginLoading');
    const successEl = document.getElementById('loginSuccess');
    const successText = document.getElementById('loginSuccessText');

    if (!email || !password) {
        errorEl.textContent = 'لطفاً ایمیل و رمز عبور را وارد کنید.';
        return;
    }

    // نمایش حالت در حال پردازش
    formContainer.style.display = 'none';
    loadingEl.style.display = '';

    // فراخوانی تابع ورود
    const result = await cloudLogin(email, password);

    loadingEl.style.display = 'none';

    if (result.success) {
        // ورود موفق
        successEl.style.display = '';
        const roleLabel = result.role === 'admin' ? '👑 ادمین' : '👁️ بیننده';
        successText.textContent = `خوش آمدید!\n${result.user.email}\n(${roleLabel})`;

        // بستن مودال بعد از ۲ ثانیه
        setTimeout(() => {
            closeLoginModal();
        }, 2000);
    } else {
        // خطا
        formContainer.style.display = '';
        errorEl.textContent = result.error;
    }
}

// ============================================================
// بازیابی رمز عبور (نسخه‌ی ۵.۰.۱)
// ============================================================
// اگر کاربر رمز عبورش را فراموش کرده باشد، با وارد کردن ایمیلش،
// Firebase ایمیلی حاوی لینک تعیین رمز عبور جدید برایش ارسال می‌کند.

function showPasswordResetView() {
    const formContainer = document.getElementById('loginFormContainer');
    const resetContainer = document.getElementById('loginResetContainer');
    const resetMsg = document.getElementById('loginResetMsg');
    const emailInput = document.getElementById('loginResetEmail');
    if (!resetContainer || !formContainer) return;

    formContainer.style.display = 'none';
    resetContainer.style.display = '';
    if (resetMsg) resetMsg.textContent = '';

    // ایمیل وارد‌شده در فرم ورود را پیش‌فرض بگذار
    const loginEmail = document.getElementById('loginEmail');
    if (emailInput && loginEmail && loginEmail.value) emailInput.value = loginEmail.value;
    if (emailInput) emailInput.focus();
}

function backToLoginView() {
    const formContainer = document.getElementById('loginFormContainer');
    const resetContainer = document.getElementById('loginResetContainer');
    const errorEl = document.getElementById('loginError');
    if (!resetContainer || !formContainer) return;

    resetContainer.style.display = 'none';
    formContainer.style.display = '';
    if (errorEl) errorEl.textContent = '';
}

async function doPasswordReset() {
    const emailInput = document.getElementById('loginResetEmail');
    const msgEl = document.getElementById('loginResetMsg');
    const btnEl = document.getElementById('btnDoPasswordReset');
    if (!emailInput || !msgEl) return;

    const email = emailInput.value.trim();
    if (!email) {
        msgEl.style.color = '#dc2626';
        msgEl.textContent = 'لطفاً ایمیل خود را وارد کنید.';
        return;
    }

    msgEl.style.color = '#64748b';
    msgEl.textContent = 'در حال ارسال ایمیل بازیابی...';
    if (btnEl) btnEl.disabled = true;

    const result = await cloudSendPasswordReset(email);

    if (btnEl) btnEl.disabled = false;

    if (result.success) {
        msgEl.style.color = '#16a34a';
        msgEl.innerHTML = `✅ ایمیل بازیابی به <b style="direction:ltr; display:inline-block;">${escapeHtml(email)}</b> ارسال شد.<br>لطفاً صندوق پستی (و پوشه‌ی Spam) خود را بررسی کنید.`;
        msgEl.style.direction = 'rtl';
    } else {
        msgEl.style.color = '#dc2626';
        msgEl.textContent = result.error;
    }
}

// ===== صادرات =====
window.openLoginModal = openLoginModal;
window.closeLoginModal = closeLoginModal;
window.doLogin = doLogin;
window.showPasswordResetView = showPasswordResetView;
window.backToLoginView = backToLoginView;
window.doPasswordReset = doPasswordReset;
