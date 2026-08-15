/* ==========================================================
   admin.js — admin login gate + course management (CRUD)
   Reuses BP helper from ../frontend/js/app.js
   ========================================================== */

function showMsg(el, message, type = 'error') {
  el.textContent = message;
  el.className = `form-msg ${type}`;
}

function isAdmin() {
  const user = BP.getUser();
  return Boolean(BP.getToken() && user && user.role === 'admin');
}

function renderAdminNav() {
  const box = document.getElementById('admin-nav-actions');
  if (!box) return;
  if (isAdmin()) {
    box.innerHTML = '<button class="btn btn-sm" id="admin-logout">Log out</button>';
    document.getElementById('admin-logout').addEventListener('click', () => {
      BP.clearSession();
      window.location.reload();
    });
  } else {
    box.innerHTML = '';
  }
}

function toggleView() {
  const loggedIn = isAdmin();
  document.getElementById('admin-login-view').style.display = loggedIn ? 'none' : 'block';
  document.getElementById('admin-shell').style.display = loggedIn ? 'block' : 'none';
  if (loggedIn) loadCourses();
}

/* ---------- Login ---------- */
document.getElementById('admin-login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const msg = document.getElementById('form-msg');
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;

  try {
    const { token, user } = await BP.api('/auth/login', { method: 'POST', body: { email, password } });
    if (user.role !== 'admin') {
      showMsg(msg, 'This account does not have admin access.');
      return;
    }
    BP.setSession(token, user);
    renderAdminNav();
    toggleView();
  } catch (err) {
    showMsg(msg, err.message || 'Login failed');
  }
});

/* ---------- Course list ---------- */
async function loadCourses() {
  const rows = document.getElementById('admin-course-rows');
  rows.innerHTML = '<tr><td colspan="4">Loading…</td></tr>';
  try {
    const { courses } = await BP.api('/courses');
    if (!courses.length) {
      rows.innerHTML = '<tr><td colspan="4">No courses yet. Add your first one.</td></tr>';
      return;
    }
    rows.innerHTML = courses.map((c) => `
      <tr>
        <td>${BP.escapeHtml(c.title)}</td>
        <td>${BP.formatPrice(c.discountPrice ?? c.price)}</td>
        <td>${BP.escapeHtml(c.level)}</td>
        <td class="row-actions">
          <button class="btn btn-sm" data-edit="${c._id}">Edit</button>
          <button class="btn btn-sm" data-delete="${c._id}">Delete</button>
        </td>
      </tr>
    `).join('');

    rows.querySelectorAll('[data-edit]').forEach((btn) => {
      btn.addEventListener('click', () => editCourse(courses.find((c) => c._id === btn.dataset.edit)));
    });
    rows.querySelectorAll('[data-delete]').forEach((btn) => {
      btn.addEventListener('click', () => deleteCourse(btn.dataset.delete));
    });
  } catch (err) {
    rows.innerHTML = `<tr><td colspan="4">Couldn't load courses: ${BP.escapeHtml(err.message)}</td></tr>`;
  }
}

/* ---------- Create / update ---------- */
const courseForm = document.getElementById('course-form');
const formTitle = document.getElementById('form-title');
const cancelBtn = document.getElementById('cancel-edit');

function resetForm() {
  courseForm.reset();
  document.getElementById('course-id').value = '';
  formTitle.textContent = 'Add a course';
  cancelBtn.style.display = 'none';
}

function editCourse(course) {
  if (!course) return;
  document.getElementById('course-id').value = course._id;
  document.getElementById('title').value = course.title;
  document.getElementById('slug').value = course.slug;
  document.getElementById('description').value = course.description;
  document.getElementById('price').value = course.price;
  document.getElementById('discountPrice').value = course.discountPrice ?? '';
  document.getElementById('category').value = course.category || '';
  document.getElementById('level').value = course.level || 'Beginner';
  document.getElementById('instructor').value = course.instructor || '';
  document.getElementById('duration').value = course.duration || '';
  document.getElementById('syllabus').value = (course.syllabus || []).join('\n');
  formTitle.textContent = `Edit: ${course.title}`;
  cancelBtn.style.display = 'block';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

cancelBtn.addEventListener('click', resetForm);

courseForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const msg = document.getElementById('admin-form-msg');
  const id = document.getElementById('course-id').value;

  const payload = {
    title: document.getElementById('title').value.trim(),
    slug: document.getElementById('slug').value.trim().toLowerCase().replace(/\s+/g, '-'),
    description: document.getElementById('description').value.trim(),
    price: Number(document.getElementById('price').value),
    discountPrice: document.getElementById('discountPrice').value
      ? Number(document.getElementById('discountPrice').value)
      : null,
    category: document.getElementById('category').value.trim() || 'General',
    level: document.getElementById('level').value,
    instructor: document.getElementById('instructor').value.trim() || 'Staff Instructor',
    duration: document.getElementById('duration').value.trim(),
    syllabus: document.getElementById('syllabus').value
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean),
  };

  try {
    if (id) {
      await BP.api(`/courses/${id}`, { method: 'PUT', auth: true, body: payload });
      showMsg(msg, 'Course updated.', 'success');
    } else {
      await BP.api('/courses', { method: 'POST', auth: true, body: payload });
      showMsg(msg, 'Course created.', 'success');
    }
    resetForm();
    loadCourses();
  } catch (err) {
    showMsg(msg, err.message || 'Could not save course');
  }
});

async function deleteCourse(id) {
  if (!confirm('Delete this course? This cannot be undone.')) return;
  try {
    await BP.api(`/courses/${id}`, { method: 'DELETE', auth: true });
    loadCourses();
  } catch (err) {
    alert(`Couldn't delete course: ${err.message}`);
  }
}

renderAdminNav();
toggleView();
