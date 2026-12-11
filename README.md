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
- Public catalog search/filter/sort/pagination and course details; paid enrollment available only with explicitly configured and verified Razorpay checkout (V6 below).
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

- Backend on Render: create a Web Service with root `backend`, build `npm ci`, start `npm start`, health `/api/ready`. Set `NODE_ENV=production`, `MONGODB_URI`, a strong `JWT_SECRET`, and the exact frontend HTTPS origin in `CLIENT_URL`. Optional Cloudinary settings are in `.env.example`. The root `render.yaml` is a starter blueprint; review plan, environment and hostname before deploying.
- Frontend on Vercel: select `frontend` root and Vite; build `npm run build`, output `dist`. Set `VITE_API_URL` and `VITE_SOCKET_URL` to your backend HTTPS origin without `/api/v1`. `vercel.json` provides SPA routing. For Netlify, use the same build/output settings; `_redirects` is included.
- Set the real frontend domain in Open Graph and Twitter image URLs in `frontend/index.html` before public launch; relative local paths are supplied until the owner provides a domain. Verify social preview and deep links on the host.
- Configure MongoDB network access for your actual host, HTTPS, backups, rate-limit strategy, monitoring, dependency audit, data retention and privacy/terms policies. Remove setup credentials after use. Do not enable real payments until the V6 staging tests pass; password recovery, transactional email and OAuth still need implementation and verification.

## Verification and limitations

Backend HTTP and seed-content test suites passed in this environment. All 44 frontend JS/JSX files parsed and alias imports resolved; Tailwind compiled. Vite production build was attempted but missing the Linux Rollup binary; registry DNS was unavailable. Full server startup requires owner-controlled MongoDB and JWT configuration; no live database or existing private credentials were used. Authenticated browser and database workflows, cross-device layout, deployment, dependencies and whole-site accessibility remain unverified. See UPGRADE-CHECKLIST.md. Do not deploy as production-ready until these gates pass.

## V3 — Advanced learning checkpoint

V3 extends the working V2 project without replacing existing collections or changing the environment variable names. Keep a backup of the current project and database. Extract V3 separately, copy your existing backend/frontend `.env` files locally, and install dependencies in both directories (`npm ci`). No new npm packages are needed. Run `npm test` in backend and `npm run build` in frontend before replacing your existing working installation.

### Assessment workflow

1. Start backend and frontend as before. Sign in as the instructor who owns a course.
2. Open **Assessments** in the instructor sidebar, choose the course, then **New quiz** or **New assignment**. Drafts can be edited before publishing. Published assessments are immutable in this checkpoint to protect attempt/grade integrity.
3. For quizzes, choose single choice, multiple select, True/False or short answer, supply answer keys and optional explanations, points, timer, passing score and attempt limit. Options and question order can be shuffled. Multiple-select grading requires the exact set; short answers match accepted answers case-insensitively with normalized whitespace. These are formative assessments, not proctored exams; answers are revealed after a submitted attempt. No automatic submission on timeout: expired attempts consume an attempt and do not receive a score. Resume restores the question snapshot and deadline, not unsent answers.
4. For assignments, choose text, code or project URL, set maximum and passing points, optional deadline and late/resubmission rules. Code is stored as text and never executed. File uploads are not supported by V3's assignment UI; private object storage, authorization, scanning and signed downloads need additional work. An instructor can grade or return a submission if resubmission is enabled. Prior returned submissions and feedback are retained (maximum 20 resubmissions).
5. Sign in separately as a student, enroll in the published course, open **Assessments** from the sidebar or course player. Submit a quiz and an assignment. Review the grade after the instructor grades it. Use separate browser profiles or a private window for testing roles.
6. Existing lesson-based certificate eligibility is unchanged; assessment passing is not yet a certificate requirement. Do not treat these quizzes as high-stakes examinations.

### Optional sample assessments

Existing V2 data is preserved. Run `npm run seed:assessments` from `backend` with the same `SEED_INSTRUCTOR_EMAIL` used for the V2 course library. This creates three draft quizzes (12 questions total) and three draft assignments for the existing Full-Stack Web Foundations, Python Foundations and Applied Machine Learning Foundations courses. Missing or unowned courses are skipped. Existing matching assessments are preserved on sequential reruns. Review and publish them in the instructor workspace. `npm run seed:assessments -- --publish` creates new records as published; it does not publish previously created drafts. Do not run concurrent seed jobs.

### New API routes

All paths are under `/api/v1`; all require authentication. Learner routes require active enrollment in an approved, published course. Instructor management requires course ownership or administrator permission.

| Method | Path | Purpose |
|---|---|---|
| GET | `/assessments/courses/:courseId` | Assessment list |
| POST | `/assessments/courses/:courseId/quizzes` | Create quiz |
| GET | `/assessments/quizzes/:id/manage` | Instructor-only quiz configuration |
| PATCH | `/assessments/quizzes/:id` | Edit unpublished quiz |
| PATCH | `/assessments/quizzes/:id/publish` | Publish quiz |
| POST | `/assessments/quizzes/:id/start` | Start/resume timed attempt |
| POST | `/assessments/attempts/:id/submit` | Server score |
| GET | `/assessments/quizzes/:id/history` | Own attempts and feedback |
| GET | `/assessments/quizzes/:id/results` | Latest 200 attempts for instructor |
| POST | `/assessments/courses/:courseId/assignments` | Create assignment |
| PATCH | `/assessments/assignments/:id` | Edit unpublished assignment |
| PATCH | `/assessments/assignments/:id/publish` | Publish assignment |
| GET | `/assessments/assignments/:id/my` | Own submission |
| POST | `/assessments/assignments/:id/submit` | Submit or resubmit |
| GET | `/assessments/assignments/:id/submissions?page=1` | Paginated instructor grading queue |
| PATCH | `/assessments/submissions/:id/grade` | Grade/return for revision |
| GET | `/learning-dashboard/student` | Learner insights |
| GET | `/learning-dashboard/instructor` | Instructor insights |
| GET | `/learning-dashboard/admin` | Platform insights |

### Database compatibility and testing

New collections: `quizzes` and `quizattempts` (unique index on quiz/student/attempt number). Existing `assignments` adds `allowResubmission` and `code` type; existing `submissions` adds history and optimistic concurrency. No destructive migration. Ensure database user can create indexes. Existing file and quiz-type assignments are retained, but those legacy submission types aren't supported by the new submission UI. Existing course progress, users and certificates remain intact. Dashboard activity is based on recorded completed lessons, grouped by UTC; it is not measured study time.

`npm test` runs scoring/validation tests, HTTP authentication smoke tests, mocked authenticated authorization checks, and seed validation. An optional MongoDB integration test is skipped by default. To run it use a dedicated test MongoDB instance with permission to create and drop databases. The test creates and drops only a random `lms_v3_test_...` database. Never use your live cluster for this test:

```powershell
$env:LMS_TEST_MONGODB_URI = 'mongodb://127.0.0.1:27017'
npm test
Remove-Item Env:LMS_TEST_MONGODB_URI
```

This checkpoint's execution environment passed 11 tests and skipped 1 live MongoDB test. All 47 frontend JS/JSX files parsed and alias imports resolved; Tailwind compiled. Vite's production build could not run because the uploaded dependencies only contained Windows native Rollup binaries and the Linux binary could not be downloaded (npm registry DNS unavailable). Backend production startup requires your private MongoDB URI and JWT secret, which were intentionally not reused. The live integration test and browser testing still need verification on your local machine. No new external service is needed for V3 text/code/link assessments.

## V4 — Community and learner engagement

V4 builds on the V3 archive. Back up your working directory and database, extract V4 separately, copy the existing `backend/.env` and `frontend/.env` locally, then install dependencies with `npm ci` in each directory. No new dependencies, credentials, seed commands, or destructive database migrations are required. Existing discussions, if any, remain intact. The existing `forumposts` schema gains `isHidden`, content size validation and a course index; `users` gains `leaderboardOptIn` (defaults to false, including legacy users); `forumreports` is new. Ensure MongoDB can create the new indexes (including unique post/reporter index); enrollment and submission query indexes were also added. Do not run syncIndexes indiscriminately on production.

### Community workflow

- Student: sign in, open **Community**, choose a course you are actively enrolled in, start a question/discussion, search/filter threads, reply, like a post/reply, accept a reply to your own question, or report a thread. Plain text is rendered as text, not HTML. Posts are capped at 200 title and 5,000 content characters; replies are capped at 100 per thread. Lists show 15 threads per page. Existing lesson-specific model fields are preserved but V4 offers course-level discussions only.
- Instructor: open **Community** or the course builder link, select your own course, reply with a staff marker, pin or lock posts, accept answers and publish announcements. An announcement creates durable in-app notifications for active enrolled student accounts and emits to the existing authenticated socket rooms. The existing notification page links directly to the thread. Reply notifications are best effort. Notification fanout runs in batches of 200 in the request; partial failure is reported to the instructor. No durable outbox, retry job, push or email service is implemented. Large classes need a background queue before production use.
- Admin: open **Moderation**, review reported content (including replies), dismiss or hide the entire thread. Hiding is non-destructive and resolves outstanding reports; hidden threads cannot be retrieved through normal community APIs. Moderation records contain the resolver and time. Individual reply reporting/removal, restoration and appeals are not implemented. Duplicate reports by the same user on a thread are rejected.
- Student: **Achievements** shows seven computed badges, XP, level, current streak and privacy setting. The **Course leaderboard** tab shows the top 20 opted-in active classmates with nonzero XP, ranking ties deterministically. Names are displayed only if a learner opts in; this is a global setting across their course leaderboards. The leaderboard refreshes every 30 seconds while open; cached responses can briefly retain an opt-out entry. XP and badge eligibility are computed from durable records, not stored as a separate ledger or client-provided totals. Undoing completions, losing valid certificates or inactive enrollments can reduce XP. UTC days are used for the current streak; streak badges reflect the current streak, not historical awards. There are no monetary rewards or XP for posting/likes. Lesson completion itself uses the V3 learner-controlled completion feature, so rankings are motivational, not verified exam standings.

| Event | XP |
|---|---:|
| Completed lesson in active enrollment | 10 |
| Distinct passed quiz in active enrollment | 30 |
| Assignment with final graded status in active enrollment | 40 |
| Valid certificate in active enrollment | 100 |

Each level requires 100 XP. Repeated quiz attempts, likes and repeated edits do not award additional XP. No fictional users or posts are seeded.

### V4 API reference

Prefix `/api/v1`; JWT required for all endpoints. Course staff = owner or administrator. Students must be actively enrolled in an approved published course. Rewards are student-only.

| Method | Path | Purpose |
|---|---|---|
| GET | `/community/courses/:courseId` | List/search/filter posts (`page`, `type`, `search`) |
| POST | `/community/courses/:courseId` | Create question/discussion or staff announcement |
| GET | `/community/posts/:postId` | View thread and replies |
| POST | `/community/posts/:postId/replies` | Reply to an unlocked visible thread |
| PUT | `/community/posts/:postId/like` | Idempotent liked boolean |
| PUT | `/community/posts/:postId/replies/:replyId/like` | Idempotent reply liked boolean |
| PATCH | `/community/posts/:postId/moderate` | Staff pin/lock |
| PUT | `/community/posts/:postId/answer` | Accept reply (question author/staff) |
| POST | `/community/posts/:postId/report` | Report thread |
| GET | `/community/moderation/reports` | Admin report queue (`status`, `page`) |
| PATCH | `/community/moderation/reports/:reportId` | Admin dismiss/hide |
| GET | `/rewards/me` | Own XP, badges, streak, privacy |
| PATCH | `/rewards/privacy` | Set `optIn` boolean |
| GET | `/rewards/courses/:courseId/leaderboard` | Course-only opt-in top 20 |

### Verification and release gate

Run `npm test` in backend, `npm run build` in frontend and start each with `npm run dev`. Use separate browser profiles for instructor, student, admin and an unenrolled student. Test post/reply, duplicate likes, accepted answers, lock enforcement, announcements (check socket and refresh), reporting, moderation, XP changes on completion/quiz/grade/certificate, leaderboard opt-in/out, nonmember rejection, existing V3 quizzes and assignments, and mobile navigation. The optional `LMS_TEST_MONGODB_URI` integration test now also exercises these V4 flows in a randomly named `lms_v4_test_...` database. Use a disposable test instance as described above.

Container verification: 15 passed, 0 failed, 2 live-database tests skipped; 50 frontend modules parsed and local imports resolved, Tailwind CSS compiled (outdated Browserslist data warning). Native Windows dependencies in the input caused executable permissions failure with `npm run build`; direct invocation confirmed missing `@rollup/rollup-linux-x64-gnu`. A normal Windows `npm ci` should install the matching binaries; confirm production build locally. No database credentials reused, full server startup and live socket/browser integration not verified. No production deployment performed. V4 is a development checkpoint rather than a verified commercial release.

## V5 + V6 — Intelligent learning and commercial release candidate

**Release status: source implementation, not an approved production deployment.** V4 is the base. Existing database collections and seed content are retained. No new npm dependency was introduced. Node 22 is recommended. Copy your existing `backend/.env` and `frontend/.env` into the new folder, retaining a separate backup. Add only the optional variables below. Start with payments and AI disabled. Install fresh dependencies (`npm ci`) in both directories. Do not reseed an already-working database. The server creates new indexes at startup; back up and verify them in staging first, including legacy Payment records. Never use a live database for test payments or integration tests.

### V5: AI Study Studio

Sign in as a student, open **AI Study Studio** in the sidebar or **AI tutor** in the lesson player, select an enrolled course, choose a tool, enter a question or focus topic, consent to the data transfer and generate. Tools: grounded tutor, revision summary, five practice questions, seven-day plan, programming explanation. Recommendations are deterministic category-based suggestions and remain available when AI is disabled. They are not AI-generated. Sources listed are the excerpts supplied to the model, not verified citations for each claim. Responses are plain text, transient in the browser, not grades or chat history. Video transcripts are not extracted; only published lesson descriptions and article text are available. Use the lesson editor's Publish checkbox for new course content. Existing free course flags remain compatible; review and publish eligible legacy free lessons to include them in AI context.

Optional backend `.env`:

```env
AI_ENABLED=true
AI_PROVIDER=groq
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-20b
AI_DAILY_LIMIT=10
```

Groq uses the fixed endpoint `https://api.groq.com/openai/v1/chat/completions` and server-only `GROQ_API_KEY`. See https://console.groq.com/docs/models. For xAI instead, set `AI_PROVIDER=xai`, `XAI_API_KEY`, and `XAI_MODEL` to a model available in your xAI account. Old installations without AI_PROVIDER retain the xAI default. Groq and xAI credentials are not interchangeable. Delete legacy `OPENAI_API_KEY`, `OPENAI_MODEL` and `OPENAI_BASE_URL` settings from your backend environment. Configure billing and provider spending limits; API access is separate from consumer subscriptions. The default quota is 10 requests per account per UTC day, configurable from 1 to 1000; invalid values fall back to 10. Failed provider attempts count toward quota. The timeout is 60 seconds and the visible output budget is 2,000 tokens; reasoning tokens may be billed separately. Review provider data processing and retention terms and obtain consent before deployment. No student account identity is deliberately sent to the provider; prompts may contain personal data. No quiz answer keys, submissions, private notes or database credentials are included in AI context. Verify generated content; do not use it for automated grading or consequential decisions. Run `npm run ai:check` in backend for an optional real synthetic provider request (may incur API charges).

### V6: paid courses (Razorpay INR, test mode first)

The checkout charges `Course.price` in INR, using integer paise; `discountPrice` is only a crossed-out comparison price when greater than `price`, preserving the existing data model semantics. Commission defaults to zero and is snapshotted when the order is made. The instructor ledger records calculated earnings, not an automated payout or settlement. Existing paid courses must have at least one published lesson; edit the lesson and tick Publish, then review/approve the course as appropriate. Published paid course curriculum excludes draft lessons. Existing free course behavior remains compatible. Do not change a paid course's curriculum or pricing while checkout is active without testing the effect on current enrollments; versioning and ongoing progress migration are pending. Public Cloudinary delivery URLs are not signed/private; **do not sell private video content until signed media delivery and authorization have been implemented**.

1. Use a separate staging database and test Razorpay account keys. MongoDB Atlas or a replica set is mandatory for paid enrollment/refunds (transactions). Do not enable test mode against production user data.
2. Add to backend `.env`:

```env
PAYMENTS_ENABLED=true
RAZORPAY_KEY_ID=rzp_test_your_test_key_id
RAZORPAY_KEY_SECRET=your_test_key_secret
RAZORPAY_WEBHOOK_SECRET=your_distinct_webhook_secret
PAYMENTS_ALLOW_LIVE=false
PAYMENTS_ALLOW_TEST_DEPLOYMENT=false
PLATFORM_COMMISSION_PERCENT=10
```

The 10 percent shown is an example; choose your actual business policy. Set `PAYMENTS_ALLOW_TEST_DEPLOYMENT=true` only on an isolated HTTPS staging deployment with `NODE_ENV=production`. Test keys are disabled by default on production-mode deployments. Never commit the key secret or webhook secret. Only the public key ID is returned to the checkout client.

3. Enable automatic payment capture in Razorpay test mode. Configure an HTTPS webhook URL `https://YOUR_BACKEND_HOST/api/v1/payments/webhook` with events `payment.captured` and `refund.processed`, using the exact `RAZORPAY_WEBHOOK_SECRET`. Use https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/ and https://razorpay.com/docs/webhooks/ for provider setup and current contracts. For local-only development, use the checkout verification/reconcile flow; webhook testing requires a publicly reachable staging endpoint.
4. Sign in as student and open an approved paid course. Click Buy course securely. Razorpay hosts the payment UI; card details are not handled by LMSPro. The backend creates an order for the server-calculated price, validates checkout HMAC using its stored order ID, fetches the provider payment, checks amount/currency/order/capture, and commits payment/enrollment/counter changes together in a MongoDB transaction. The browser callback alone never grants course access. Webhooks use raw-body HMAC validation and provider fetch before settlement. Replay is designed to be idempotent, with unique indexes and transactions; verify against your staging database.
5. Open **Purchases** to inspect order status and reconcile a pending order after capture or a completed order after refund. Instructors and admins can open **Payments** for a scoped ledger; admins can reconcile. If an order cannot be confirmed, do not pay again. Existing pending order is reused; its original amount is locked. If provider creation timed out before the local gateway order ID was saved, an operator must reconcile the Razorpay receipt (local payment ID) in the provider dashboard. Automatic repair of orphan order IDs is not implemented; a failed initial provider call can leave a pending record requiring manual support. Re-purchase after refunds/suspension is blocked pending owner policy. Refunds are initiated manually in the Razorpay dashboard. Full refunds can revoke matching enrollment and certificate and reverse course counters through a signed webhook/reconcile; partial refunds, chargebacks/disputes and conflicts require manual support. Do not use live checkout until the recovery, partial refund, and dispute processes are completed and exercised. Revenue values reflect recorded order amounts/commission, not provider fees, taxes, bank payouts or final settlement.
6. After all release gates pass, use separate live keys, webhook and production DB and explicitly set `PAYMENTS_ALLOW_LIVE=true`. **Do not enable live keys yet based solely on the source tests in this archive.** Configure business KYC, taxes, invoices, refund policy and legal/privacy notices. Coupons, subscription billing, recurring payment webhooks, automatic refund initiation and payouts are not implemented.

### New APIs (under `/api/v1`)

| Method | Path | Access |
|---|---|---|
| GET | `/ai/status` | Student |
| GET | `/ai/recommendations` | Student |
| POST | `/ai/generate` | Enrolled student; body `courseId,mode,question,minutes,consent` |
| GET | `/payments/status` | Public; enabled/mode only |
| POST | `/payments/orders/:courseId` | Student; server-owned price |
| POST | `/payments/verify` | Order-owning student; `id,razorpay_payment_id,razorpay_order_id,razorpay_signature` |
| POST | `/payments/:id/reconcile` | Order-owning student or admin |
| GET | `/payments/my` | Student's own purchases (latest 100) |
| GET | `/payments/ledger?page=1` | Instructor's own sales or admin |
| POST | `/payments/webhook` | Provider HMAC, raw JSON body |
| GET | `/admin/audit?page=1` | Admin |

`GET /api/ready` returns 503 if MongoDB is not connected. `GET /api/health` remains a liveness endpoint. New collections: `aiusages` (unique user/day, TTL), `auditevents` (admin activity metadata). Existing `payments` gains mode, unique purchase key and provider identifiers, minor-unit price/fee snapshots and refund fields. Existing `users` gains tokenVersion (legacy tokens use version 0 until password change). Password change revokes old JWTs and disconnects existing sockets on the local backend instance. Browser logout remains local; refresh rotation, httpOnly cookie migration, multi-instance revocation and MFA are not implemented. Admin audit log is best-effort for successful admin user/category/course mutations, not an immutable or comprehensive regulatory audit trail. No new dependency, schema deletion, or live database migration was performed here.

### Deployment and verification

- Use `npm ci`, `npm test` in backend; `npm ci`, `npm run build` in frontend. CI workflow `.github/workflows/verify.yml` runs backend tests, dependency audits and frontend build on fresh Linux dependencies when pushed to GitHub. CI has not been run here. Do not bypass audit failures.
- Run isolated database tests from PowerShell: `$env:LMS_TEST_MONGODB_URI="your_disposable_replica_set_uri"; npm test; Remove-Item Env:LMS_TEST_MONGODB_URI`. The three opt-in suites each create/drop their own random test database; payment suite uses synthetic captured objects, not real provider charges. Use a replica set for all tests and never a production cluster.
- Backend: Render, root `backend`, build `npm ci`, start `npm start`, health `/api/ready`. Set `NODE_ENV=production`, `CLIENT_URL` to exact Vercel HTTPS origin, `MONGODB_URI`, `JWT_SECRET` (32+ characters), `JWT_EXPIRES_IN=1d`, Cloudinary if needed. Set `TRUST_PROXY=1` only after confirming exactly one trusted proxy hop. The blueprint defaults it to 1 for the intended Render setup; verify host topology. Avoid exposing the backend directly when trusting proxy headers. Use one backend instance until shared rate limiting and Socket.io adapter are configured.
- Frontend: Vercel, root `frontend`, build `npm run build`, output `dist`, set `VITE_API_URL` and `VITE_SOCKET_URL` to the backend HTTPS origin (no `/api` suffix). Rebuild after changing frontend environment values. Existing SPA routing config is retained. Update actual site domain/social metadata. Ensure CORS, TLS, privacy/legal pages, monitoring, alerting, backup restore, admin access and provider callbacks work on staging. See `RELEASE-GATES.md` for exact release checks.
- This container: 23 passed, 0 failed, 3 skipped (isolated DB tests). 54 frontend modules parsed/imports checked; new icon exports verified; CSS compiled. Vite build attempted, failed due to missing Linux Rollup native package in uploaded Windows dependencies; npm audit attempted, registry DNS unavailable. Full backend startup requires configured MongoDB and JWT; no credentials reused. No provider calls, database migration, live payments, deployment, real browser rendering or complete accessibility/security verification performed. The bundle is a release candidate, not certified production-ready.


## V6.1 — MongoDB and Grok hotfix

The uploaded configuration was pointing at Groq rather than xAI. This release uses Grok only; it does not require OpenAI or Groq credentials. Existing database content and feature modules are retained. No reseeding is required.

### Windows startup and network troubleshooting

1. Back up your working project and private environment files. Extract this source ZIP to a new directory. Copy the original `.env` files locally; do not commit them. Remove the legacy AI variables and one-time seed/admin passwords if no longer required. Rotate secrets contained in shared archives.
2. In `backend/.env`, retain the Atlas URI and JWT configuration. Use `PORT=5001`, `CLIENT_URL=http://localhost:5173`, `NODE_ENV=development`, `MONGODB_IP_FAMILY=4`, `AI_ENABLED=false` and `PAYMENTS_ENABLED=false` initially.
3. Run `npm ci`, `npm run db:check`, then `npm run dev` inside backend. The diagnostic uses a read-only MongoDB ping with no seed or model/index creation. It exits nonzero when unreachable.
4. If MongoDB fails: log in to Atlas, verify the cluster is running, add your current public IP to the project Network Access list, verify the database user/password and use Atlas Connect > Drivers to copy the current URI with the database name. Percent-encode special characters in the password. Confirm outbound TCP port 27017 is allowed and DNS SRV lookup succeeds. In PowerShell, use `Resolve-DnsName -Type SRV _mongodb._tcp.<cluster-host>` then `Test-NetConnection <returned-shard-host> -Port 27017` with the actual hostnames from your Atlas URI/DNS. If IPv4 is unavailable on your network try `MONGODB_IP_FAMILY=auto` or `6`, or use a working network. Do not disable TLS certificate checks or use a permanent all-IP access list. See https://www.mongodb.com/docs/atlas/troubleshoot-connection/ .
5. After the backend logs `MongoDB connected` and `Server running on port 5001`, open `http://localhost:5001/api/health` and `http://localhost:5001/api/ready`. Both should return HTTP 200. The backend intentionally does not accept API traffic until initial DB setup succeeds.
6. In frontend `.env` use `VITE_API_URL=` and `VITE_SOCKET_URL=` for local development, plus `VITE_DEV_API_TARGET=http://127.0.0.1:5001`. Run `npm ci`, `npm run dev`. The Vite proxy handles both API and socket traffic. Match the backend port if customized. Stop any other Vite process using 5173. In production, set both API and socket URLs to the actual HTTPS backend origin.
7. To use Grok, set `AI_ENABLED=true`, `XAI_API_KEY` to your xAI key, `XAI_MODEL` to an available Grok model, and `AI_DAILY_LIMIT=10`. Run `npm run ai:check` (one billable synthetic request) and restart backend. Sign in as an enrolled student and open AI Study Studio.
8. Run `npm test` in backend and `npm run build` in frontend before deployment. Do not copy Windows node_modules to Linux hosts.

Grok/Atlas access cannot be repaired entirely in application code if credentials, cluster network policy or ISP routing are the cause. The IPv4 default is an explicit troubleshooting choice, not a guaranteed fix. No private service credentials were used in testing.

## V6.2 — Groq and xAI provider selection

V6.2 supersedes the xAI-only restriction in V6.1. Set `AI_PROVIDER=groq` and use `GROQ_API_KEY` and `GROQ_MODEL` as shown above. Remove old `OPENAI_BASE_URL` and misnamed XAI variables if using Groq. Run `npm run ai:check` and restart the backend and frontend. No new dependencies, database migrations or seeding required. Endpoints are fixed by provider; credentials are never exposed to the frontend.
