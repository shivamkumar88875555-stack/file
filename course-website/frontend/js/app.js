/* ==========================================================
   app.js — shared helpers: API calls, auth state, course UI
   Loaded on every page. Page-specific blocks check for their
   own DOM hooks before running, so this file is safe to reuse
   everywhere without duplicating boilerplate.
   ========================================================== */

const BP = (() => {
  const API_BASE = 'http://localhost:5000/api';

  const TOKEN_KEY = 'bp_token';
  const USER_KEY = 'bp_user';

  function getToken() {
    return localStorage.getItem(TOKEN_KEY);
  }

  function getUser() {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY) || 'null');
    } catch {
      return null;
    }
  }

  function setSession(token, user) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  async function api(path, { method = 'GET', body, auth = false } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (auth) {
      const token = getToken();
      if (token) headers.Authorization = `Bearer ${token}`;
    }
    const res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || 'Something went wrong');
    }
    return data;
  }

  function formatPrice(n) {
    return `₹${Number(n).toLocaleString('en-IN')}`;
  }

  function escapeHtml(str = '') {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  return { API_BASE, getToken, getUser, setSession, clearSession, api, formatPrice, escapeHtml };
})();

/* ---------- Header auth state ---------- */
function renderNavAuthState() {
  const box = document.getElementById('nav-actions');
  if (!box) return;
  const user = BP.getUser();

  if (user) {
    box.innerHTML = `
      <a href="my-courses.html" class="btn btn-sm">My courses</a>
      <button class="btn btn-sm btn-primary" id="logout-btn">Log out</button>
    `;
    document.getElementById('logout-btn').addEventListener('click', () => {
      BP.clearSession();
      window.location.href = 'index.html';
    });
  } else {
    box.innerHTML = `
      <a href="login.html" class="btn btn-sm">Log in</a>
      <a href="register.html" class="btn btn-sm btn-primary">Sign up</a>
    `;
  }
}
document.addEventListener('DOMContentLoaded', renderNavAuthState);

/* ---------- Course card template ---------- */
function courseCardHtml(course) {
  const hasDiscount = course.discountPrice != null && course.discountPrice < course.price;
  return `
    <a class="course-card" href="course.html?slug=${encodeURIComponent(course.slug)}">
      <div class="course-thumb">${BP.escapeHtml(course.category || 'Course')}</div>
      <div class="course-body">
        <div class="course-tags">
          <span class="tag">${BP.escapeHtml(course.level || 'Beginner')}</span>
          ${course.duration ? `<span class="tag">${BP.escapeHtml(course.duration)}</span>` : ''}
        </div>
        <h3>${BP.escapeHtml(course.title)}</h3>
        <p class="desc">${BP.escapeHtml(course.description || '')}</p>
        <div class="course-meta">
          <span class="price">
            ${hasDiscount ? `<span class="strike">${BP.formatPrice(course.price)}</span>` : ''}
            ${BP.formatPrice(hasDiscount ? course.discountPrice : course.price)}
          </span>
          <span style="color: var(--ink-faint); font-family: var(--font-mono); font-size: 12px;">
            ${BP.escapeHtml(course.instructor || '')}
          </span>
        </div>
      </div>
    </a>
  `;
}

/* ---------- Courses grid loader (index + courses page) ---------- */
async function loadCourseGrid({ gridId, limit, query = {} } = {}) {
  const grid = document.getElementById(gridId);
  if (!grid) return;
  grid.innerHTML = '<div class="loader">Loading courses…</div>';

  try {
    const params = new URLSearchParams(query);
    const { courses } = await BP.api(`/courses?${params.toString()}`);
    let list = courses || [];
    if (limit) list = list.slice(0, limit);

    if (!list.length) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <h3>No courses found</h3>
          <p>Try a different search or check back soon.</p>
        </div>`;
      return;
    }
    grid.innerHTML = list.map(courseCardHtml).join('');
  } catch (err) {
    grid.innerHTML = `<div class="loader">Couldn't load courses: ${BP.escapeHtml(err.message)}</div>`;
  }
}

/* ---------- Index page ---------- */
if (document.getElementById('featured-grid')) {
  loadCourseGrid({ gridId: 'featured-grid', limit: 6 });
}

/* ---------- Courses listing page (with filters) ---------- */
if (document.getElementById('course-grid')) {
  const searchInput = document.getElementById('search-input');
  const levelSelect = document.getElementById('level-select');

  function runSearch() {
    loadCourseGrid({
      gridId: 'course-grid',
      query: {
        ...(searchInput?.value ? { search: searchInput.value } : {}),
        ...(levelSelect?.value ? { level: levelSelect.value } : {}),
      },
    });
  }

  loadCourseGrid({ gridId: 'course-grid' });
  searchInput?.addEventListener('input', () => {
    clearTimeout(window.__searchDebounce);
    window.__searchDebounce = setTimeout(runSearch, 300);
  });
  levelSelect?.addEventListener('change', runSearch);
}

/* ---------- Single course page ---------- */
if (document.getElementById('course-detail')) {
  (async () => {
    const container = document.getElementById('course-detail');
    const slug = new URLSearchParams(window.location.search).get('slug');
    if (!slug) {
      container.innerHTML = '<div class="empty-state"><h3>Course not found</h3></div>';
      return;
    }
    try {
      const { course } = await BP.api(`/courses/${encodeURIComponent(slug)}`);
      const hasDiscount = course.discountPrice != null && course.discountPrice < course.price;
      const finalPrice = hasDiscount ? course.discountPrice : course.price;

      document.title = `${course.title} — BuildPath`;

      container.innerHTML = `
        <div class="course-detail-grid">
          <div>
            <div class="course-tags" style="margin-bottom: 14px;">
              <span class="tag">${BP.escapeHtml(course.level)}</span>
              <span class="tag">${BP.escapeHtml(course.category)}</span>
            </div>
            <h1 style="margin-bottom: 14px;">${BP.escapeHtml(course.title)}</h1>
            <p style="font-size: 16px; margin-bottom: 30px;">${BP.escapeHtml(course.description)}</p>
            <h3 style="margin-bottom: 14px;">Syllabus</h3>
            <div class="syllabus-list">
              ${(course.syllabus || []).map((item, i) => `
                <div class="syllabus-item">
                  <span class="idx">${String(i + 1).padStart(2, '0')}</span>
                  <span>${BP.escapeHtml(item)}</span>
                </div>
              `).join('') || '<div class="syllabus-item"><span>Syllabus coming soon.</span></div>'}
            </div>
          </div>
          <aside class="buy-box">
            <div class="price-row">
              ${hasDiscount ? `<span class="strike">${BP.formatPrice(course.price)}</span>` : ''}
              <span class="price">${BP.formatPrice(finalPrice)}</span>
            </div>
            ${hasDiscount ? `<div class="save-note">You save ${BP.formatPrice(course.price - course.discountPrice)}</div>` : '<div style="margin-bottom:20px;"></div>'}
            <button class="btn btn-accent btn-block" id="buy-btn">Enroll now</button>
            <div class="meta-row"><span>Instructor</span><span>${BP.escapeHtml(course.instructor)}</span></div>
            <div class="meta-row"><span>Duration</span><span>${BP.escapeHtml(course.duration || '—')}</span></div>
            <div class="meta-row"><span>Level</span><span>${BP.escapeHtml(course.level)}</span></div>
          </aside>
        </div>
      `;

      document.getElementById('buy-btn').addEventListener('click', () => {
        if (!BP.getToken()) {
          window.location.href = `login.html?next=course.html?slug=${encodeURIComponent(slug)}`;
          return;
        }
        window.location.href = `payment.html?courseId=${encodeURIComponent(course._id)}`;
      });
    } catch (err) {
      container.innerHTML = `<div class="empty-state"><h3>Couldn't load this course</h3><p>${BP.escapeHtml(err.message)}</p></div>`;
    }
  })();
}

/* ---------- My courses page ---------- */
if (document.getElementById('my-courses-list')) {
  (async () => {
    const list = document.getElementById('my-courses-list');
    if (!BP.getToken()) {
      window.location.href = 'login.html?next=my-courses.html';
      return;
    }
    try {
      const { enrollments } = await BP.api('/courses/mine', { auth: true });
      if (!enrollments.length) {
        list.innerHTML = `
          <div class="empty-state">
            <h3>No courses yet</h3>
            <p>Once you enroll in a course, it'll show up here with your progress.</p>
            <a href="courses.html" class="btn btn-primary">Browse courses</a>
          </div>`;
        return;
      }
      list.innerHTML = enrollments.map(({ course, progress }) => `
        <div class="enroll-card">
          <div class="enroll-thumb">${BP.escapeHtml(course?.category || 'Course')}</div>
          <div>
            <h3 style="margin-bottom: 6px;">${BP.escapeHtml(course?.title || 'Untitled course')}</h3>
            <p style="font-size: 13px;">${BP.escapeHtml(course?.instructor || '')}</p>
            <div class="progress-track"><div class="progress-fill" style="width: ${progress || 0}%;"></div></div>
          </div>
          <a class="btn btn-sm" href="course.html?slug=${encodeURIComponent(course?.slug || '')}">Continue</a>
        </div>
      `).join('');
    } catch (err) {
      list.innerHTML = `<div class="empty-state"><h3>Couldn't load your courses</h3><p>${BP.escapeHtml(err.message)}</p></div>`;
    }
  })();
}
