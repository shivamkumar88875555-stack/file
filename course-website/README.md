# BuildPath — course selling website

A full-stack course platform: static frontend, a Node/Express + MongoDB backend,
Razorpay-based payments, and a small admin panel for managing courses.

```
course-website/
├── frontend/     static site (HTML/CSS/JS) — landing, catalogue, course detail,
│                 auth, checkout, and a learner dashboard
├── backend/      Express API — auth, courses, payment (Razorpay)
└── admin/        single-page admin panel for course management
```

## 1. Backend setup

```
cd backend
npm install
```

Edit `.env`:

```
PORT=5000
MONGO_URI=mongodb://localhost:27017/course-website
JWT_SECRET=replace_this_with_a_long_random_secret
JWT_EXPIRES_IN=7d
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
CLIENT_URL=http://127.0.0.1:5500
```

- `MONGO_URI` — point this at a local MongoDB instance or a MongoDB Atlas cluster.
- `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` — from your Razorpay dashboard
  (test mode keys work fine for development).
- `CLIENT_URL` — the origin the frontend is served from, for CORS. If you open
  the HTML files directly with a "Live Server" extension, this is usually
  `http://127.0.0.1:5500`.

Seed a few sample courses and an admin account:

```
node seed.js
```

This creates an admin login of `admin@buildpath.dev` / `admin123` — change the
password after first login (there's no "change password" screen yet, so do it
directly in the database or add one).

Start the API:

```
npm start          # or: npm run dev  (with nodemon)
```

The API runs on `http://localhost:5000` by default, with routes under `/api`:
`/api/auth`, `/api/courses`, `/api/payment`.

## 2. Frontend setup

The frontend is static HTML/CSS/JS with no build step. Serve the `frontend/`
folder with any static server (VS Code's "Live Server", `npx serve`, etc.) —
opening the files with `file://` will run into CORS issues, so use a real
local server.

If you change the backend port, update `API_BASE` at the top of
`frontend/js/app.js`.

## 3. Admin panel

Open `admin/index.html` through the same static server and log in with an
admin account (role `admin` on the `User` model — the seed script creates
one). From there you can create, edit, and delete courses.

## Notes

- Passwords are hashed with bcrypt; sessions are stateless JWTs stored in
  `localStorage` on the frontend.
- Payments use Razorpay's standard checkout: the backend creates an order,
  the frontend opens Razorpay's checkout modal, and the backend verifies the
  payment signature before creating an `Enrollment`.
- This is a working starting point, not a production-hardened app. Before
  going live, add rate limiting, input validation (e.g. via `zod` or `joi`),
  HTTPS, environment-specific secrets, and Razorpay webhook handling as a
  backup to the client-side verification flow.
