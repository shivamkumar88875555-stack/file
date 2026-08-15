/* ==========================================================
   auth.js — login and register form handling
   Relies on BP helper from app.js (loaded first on auth pages)
   ========================================================== */

function showFormMsg(el, message, type = 'error') {
  el.textContent = message;
  el.className = `form-msg ${type}`;
}

function getNextUrl() {
  return new URLSearchParams(window.location.search).get('next') || 'index.html';
}

/* ---------- Login ---------- */
const loginForm = document.getElementById('login-form');
if (loginForm) {
  const msg = document.getElementById('form-msg');
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    if (!email || !password) {
      showFormMsg(msg, 'Enter your email and password.');
      return;
    }

    const submitBtn = loginForm.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Logging in…';

    try {
      const { token, user } = await BP.api('/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      BP.setSession(token, user);
      window.location.href = getNextUrl();
    } catch (err) {
      showFormMsg(msg, err.message || 'Login failed');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Log in';
    }
  });
}

/* ---------- Register ---------- */
const registerForm = document.getElementById('register-form');
if (registerForm) {
  const msg = document.getElementById('form-msg');
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const confirm = document.getElementById('confirm').value;

    if (!name || !email || !password) {
      showFormMsg(msg, 'All fields are required.');
      return;
    }
    if (password.length < 6) {
      showFormMsg(msg, 'Password must be at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      showFormMsg(msg, 'Passwords do not match.');
      return;
    }

    const submitBtn = registerForm.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Creating account…';

    try {
      const { token, user } = await BP.api('/auth/register', {
        method: 'POST',
        body: { name, email, password },
      });
      BP.setSession(token, user);
      window.location.href = getNextUrl();
    } catch (err) {
      showFormMsg(msg, err.message || 'Registration failed');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Create account';
    }
  });
}
