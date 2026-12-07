# LMSPro — Learn with purpose

An upgraded React 18 / Vite / Express / MongoDB LMS. This source checkpoint extends the existing application rather than replacing it. It is **not yet a verified production release**: see UPGRADE-CHECKLIST.md for test results and outstanding work.

## Local setup (Windows PowerShell)

Use Node.js 22 and an accessible MongoDB database. Back up your existing database before seeding, and use a separate test database for initial validation. The archive intentionally excludes private `.env` files and installed dependencies. Do not overwrite your working database or credentials.

From the project root:

```powershell
cd backend
npm ci
Copy-Item .env.example .env
```

Edit `backend/.env`. Set `MONGODB_URI` to your existing connection string or a test database, `JWT_SECRET` to a fresh random secret (minimum 32 characters), `CLIENT_URL=http://localhost:5173`, and `PORT=5001`. Generate a secret locally with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`. Keep it private. If copying your own previous `.env`, retain your existing credentials and JWT secret for compatibility. Configure Cloudinary only if you need uploads. Never commit credentials.

```powershell
npm test
npm run dev
```

In a second terminal from the root:

```powershell
cd frontend
npm ci
Copy-Item .env.example .env
npm run dev
```

Open http://localhost:5173. Vite proxies local API requests to port 5001. If that port changes, update `vite.config.js` and the socket URL.

## Resolve the empty catalog and instructor seed error

The old seed command required an existing instructor and inserted courses as drafts. The new script supports both an existing active instructor and an explicitly configured first-time instructor. Do not run on production until you review the JSON course content and verify database backups.

Option A: Register as **Instructor** at `/register`, then put the exact email in `SEED_INSTRUCTOR_EMAIL` in `backend/.env`. Use the same database for the server and seed process.

Option B: Create a new instructor via the script. Set `SEED_INSTRUCTOR_EMAIL`, `SEED_INSTRUCTOR_NAME` and `SEED_INSTRUCTOR_PASSWORD` (a unique 12–72 byte password) in `backend/.env`. Do not enter a student or administrator email. The script refuses to promote or reset existing accounts. Remove the password from `.env` after successful setup.

```powershell
cd backend
npm run seed
```

This prepares drafts; it does not publish them. Review the content in `backend/src/seed/courses.json` and the instructor workspace. Then either submit each draft and approve it using an admin account, or explicitly publish the library's draft courses from your trusted terminal:

```powershell
npm run seed:publish
```

The latter is an operator approval action, not an instructor API permission. It publishes matching library drafts owned by the configured instructor; review those drafts before running. Existing published courses and accounts are skipped, and the seeder uses stable slugs. It does not delete data. New fields have defaults; previously seeded drafts are not overwritten. Do not run multiple seed processes concurrently. Refresh the homepage and course catalog after it finishes. There are 40 category definitions and 11 short introductory courses (72 article/practice lessons). These are introductory educational materials rather than comprehensive video courses. Actual instructor identity comes from the configured account, not fabricated names. Real student counts and ratings remain zero until actual activity occurs.

## Create an administrator (optional, one time)

In `backend/.env`, set `ADMIN_SETUP_EMAIL`, `ADMIN_SETUP_NAME`, and `ADMIN_SETUP_PASSWORD` (12–72 bytes) to a new account. Run `npm run admin:create` in backend. Existing accounts are not modified. Remove all three setup variables afterwards. Sign in using that account to approve submitted courses and manage users/categories.

## What is implemented in source

- Shared teal/ink/gold visual tokens, updated homepage, CSS depth illustration, original favicon/social artwork, category cards, course artwork, reduced-motion handling and persistent light/dark theme.
- Public catalog search/filter/sort/pagination and course details; paid enrollment disabled until a provider is integrated.
- Free enrollment, lesson access, saved progress/resume position, notes, course ratings and wishlist toggling; browser sharing/copy.
- Student dashboard, instructor course builder/dashboard, admin approval/user/category/analytics screens retained; profile settings, notification center and certificate routes added.
- Certificate claiming checks an active completed enrollment and all current lesson IDs, with a unique verification record. Claiming makes the name, course and completion date visible to anyone with the verification link. Use browser Print / Save as PDF, not a server-generated PDF. Owner privacy review required.
- Password hashing, JWT checks, basic role authorization, rate limiting, request sanitization and secure headers are present. Further security and data-integrity testing is required.

## Structure

```
backend/src/{config,controllers,middleware,models,routes,seed,sockets,utils}
backend/src/seed.js           # seed drafts or explicitly publish
backend/src/createAdmin.js    # trusted CLI account setup
backend/test/                # HTTP smoke tests and seed data validation
frontend/src/{api,components,hooks,layouts,lib,pages,store,utils}
frontend/public/             # original brand assets, static host redirect
frontend/vercel.json         # SPA routing
render.yaml                  # backend hosting blueprint
```

## API additions and changes

API base: `/api/v1`; authenticated requests use a bearer JWT. Existing auth, courses, lessons, enrollments, reviews, admin, upload, notifications and discovery endpoints are retained. Added certificate endpoints:

- `GET /certificates/my` — authenticated user's valid certificates.
- `POST /certificates/:courseId` — claim a certificate for an eligible completed course.
- `GET /certificates/verify/:id` — public verification (limited fields).

Profile `GET /auth/me`, `PATCH /auth/me` and `PATCH /auth/change-password`, notification `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`, and wishlist `PATCH /users/wishlist/:courseId` are wired to UI. No new database collection is required; `Course.estimatedMinutes` is additive.

## Build and deployment

Run `npm ci` on the **target operating system** (do not copy `node_modules` between Windows and Linux). Run `npm test` in backend and `npm run build` in frontend. The production frontend is `frontend/dist` when the build succeeds. Run `npm run preview` to inspect it locally.

- Backend on Render: create a Web Service with root `backend`, build `npm ci`, start `npm start`, health `/api/health`. Set `NODE_ENV=production`, `MONGODB_URI`, a strong `JWT_SECRET`, and the exact frontend HTTPS origin in `CLIENT_URL`. Optional Cloudinary settings are in `.env.example`. The root `render.yaml` is a starter blueprint; review plan, environment and hostname before deploying.
- Frontend on Vercel: select `frontend` root and Vite; build `npm run build`, output `dist`. Set `VITE_API_URL` and `VITE_SOCKET_URL` to your backend HTTPS origin without `/api/v1`. `vercel.json` provides SPA routing. For Netlify, use the same build/output settings; `_redirects` is included.
- Set the real frontend domain in Open Graph and Twitter image URLs in `frontend/index.html` before public launch; relative local paths are supplied until the owner provides a domain. Verify social preview and deep links on the host.
- Configure MongoDB network access for your actual host, HTTPS, backups, rate-limit strategy, monitoring, dependency audit, data retention and privacy/terms policies. Remove setup credentials after use. Do not enable payments, password recovery, email or OAuth until their integrations have been implemented and tested.

## Verification and limitations

Backend HTTP and seed-content test suites passed in this environment. All 44 frontend JS/JSX files parsed and alias imports resolved; Tailwind compiled. Vite production build was attempted but missing the Linux Rollup binary; registry DNS was unavailable. Full server startup requires owner-controlled MongoDB and JWT configuration; no live database or existing private credentials were used. Authenticated browser and database workflows, cross-device layout, deployment, dependencies and whole-site accessibility remain unverified. See UPGRADE-CHECKLIST.md. Do not deploy as production-ready until these gates pass.
