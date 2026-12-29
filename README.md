# CampusHire AI

A full-stack campus placement workspace with a transparent, candidate-facing AI resume-matching tool. Students discover opportunities, check eligibility and track applications; coordinators post jobs and manage recruitment stages.

**Live demo:** [campus-hire-ai.onrender.com](https://campus-hire-ai.onrender.com) · Choose **Student demo** or **Coordinator demo**. Each visitor has a private temporary workspace with fictional jobs and applicants. Switch roles from the sidebar to try the entire workflow. The free hosting service may take a moment to wake up after inactivity.

## Run locally

Prerequisites: Node.js 22.12+ (24 recommended), npm and Git.

```bash
npm ci
npm run dev
```

Open http://localhost:5173. The API runs on http://localhost:3001. No separate database or API key is required locally: PGlite runs PostgreSQL in-process and stores data in `%LOCALAPPDATA%/CampusHireAI/postgres` on Windows (outside OneDrive) and `.data/postgres` on other platforms. Data survives server restarts.

### Windows database troubleshooting

If the backend fails with `ExitStatus: Program terminated with exit(1)` but `npm test` passes, the embedded database's persistent filesystem may be the cause. First run:

```bash
npm run dev:memory
```

This uses PostgreSQL in memory and seeds demo data on startup. **All changes are discarded when the backend stops.** This is a diagnostic/demo mode, not a persistent database replacement. It does not modify existing database files.

The default Windows location is now outside OneDrive, so no manual setup is needed. For an existing database in a different folder, set `PGLITE_DATA_DIR` to its current path to keep using it; the application never moves or deletes old databases. If the filesystem error continues, use a separate PostgreSQL server via DATABASE_URL instead. Node.js 24 is the tested version.

The frontend reloads when edited; restart the backend manually after server changes. The development script intentionally avoids automatically restarting the database when a dependency file changes.

The development app provides demo login buttons. Both demo accounts use password `CampusDemo123!`:

- Student: `student@campushire.demo`
- Coordinator: `admin@campushire.demo`

All seed companies are fictional. Demo data is not a real college placement record. Do not reuse these passwords elsewhere.

```bash
npm test         # unit, API, development proxy, and persistence tests
npm run build    # bundles the React app
npm start        # serves API plus built web app on port 3001
```

## Features

- Student registration, sign-in and profile with resume text.
- Job search, branch and CGPA eligibility, application submission and status tracking.
- Coordinator-only job creation and application status management.
- Dashboard with live application counts.
- Resume matching: weighted skill coverage and cosine similarity; matched/missing skills, learning advice and practice questions.
- Optional LLM-generated preparation plan and private analysis history.
- Responsive React UI, REST API, relational database, GitHub Actions CI and Dockerfile.

## Architecture

```mermaid
flowchart LR
  A[React SPA] -->|HTTP JSON| B[Express REST API]
  B --> C[JWT authentication and role checks]
  C --> D[PostgreSQL]
  C --> E[Local NLP matching]
  E --> F[Optional LLM advice]
  E --> D
```

Use DevTools Network to observe requests between the browser and API. Express validates requests, authorizes the role, executes parameterized SQL and sends JSON. React renders the response. PGlite is embedded PostgreSQL; setting DATABASE_URL switches to a server via pg.

### Database design

```mermaid
erDiagram
  USERS ||--o{ APPLICATIONS : submits
  JOBS ||--o{ APPLICATIONS : receives
  USERS ||--o{ ANALYSES : owns
  JOBS o|--o{ ANALYSES : targets
```

- **users**: email, bcrypt password hash, role, branch, CGPA, resume.
- **jobs**: title, company, requirements, skills, branches, deadline.
- **applications**: foreign keys to users and jobs; unique user/job pair prevents duplicate applications.
- **analyses**: candidate-owned JSON result and target job.

## API overview

| Method | Route                 | Access                                                                    |
| ------ | --------------------- | ------------------------------------------------------------------------- |
| POST   | /api/register         | Public (student creation only; disabled in portfolio mode)                |
| POST   | /api/guest            | Public (create isolated student or coordinator demo, portfolio mode only) |
| POST   | /api/guest/switch     | Authenticated demo user (switch role in the same workspace)               |
| POST   | /api/login            | Public                                                                    |
| POST   | /api/logout           | Public                                                                    |
| GET    | /api/me               | Authenticated                                                             |
| PUT    | /api/profile          | Student                                                                   |
| GET    | /api/jobs             | Authenticated                                                             |
| POST   | /api/jobs             | Coordinator                                                               |
| POST   | /api/jobs/:id/apply   | Eligible student                                                          |
| GET    | /api/applications     | Student sees own; coordinator sees all                                    |
| PATCH  | /api/applications/:id | Coordinator                                                               |
| POST   | /api/analyze          | Student                                                                   |
| GET    | /api/analyses         | Student, own history only                                                 |
| GET    | /api/stats            | Authenticated                                                             |
| GET    | /api/health           | Public                                                                    |

## AI implementation

The transparent matching component has no API dependency.

1. Check each required skill against the resume, with aliases (e.g. RESTful APIs).
2. Tokenize resume and job text into word-frequency vectors.
3. Compute cosine similarity: dot product divided by the product of vector norms.
4. Compute score = round(100 × (0.8 × fraction of matched skills + 0.2 × cosine similarity)).
5. Show missing skills and practice questions.

Example: 3 of 4 skills are found and cosine similarity is 0.5. Score = 100 × (0.8 × 0.75 + 0.2 × 0.5) = 70%.

This is a heuristic preparation score, not a trained classifier, ATS score, hiring prediction, or ranking system. Word matches do not prove competence; the weights are a design choice, not empirically validated. AI scores are visible only to students, and do not affect eligibility or hiring decisions.

### Optional generative AI

Copy `.env.example` to `.env` and set OPENAI_API_KEY and OPENAI_MODEL to a text-capable model you have access to. Enable the checkbox on Resume match when requesting advice. This uses the Responses API from the server, with an explicit timeout and graceful fallback. Only the job title and matched/missing skills are shared; full resume text and account identity are not sent. Provider charges may apply. Without credentials, all local matching continues to work. No API key belongs in React or Git.

Documentation: https://developers.openai.com/api/docs/quickstart

## Git and GitHub

This project has its own Git history. Open a terminal in the project root.

```bash
git status
git log --oneline
git remote -v
```

Create an empty repository called **campus-hire-ai** in your GitHub account (do not add a README or license during creation). Then use its actual URL:

```bash
git remote add origin https://github.com/YOUR_USERNAME/campus-hire-ai.git
git push -u origin main
```

Authenticate using GitHub CLI or a credential manager; never put a password/token in source code. If using the source ZIP instead, extract it and initialize Git first (`git init -b main`, `git add .`, `git commit -m "feat: initial CampusHire AI platform"`). If using the included Git bundle, clone it to preserve the existing commits.

For changes:

```bash
git status
git diff
git add <changed-files>
git commit -m "feat: describe a specific improvement"
git push
```

## Deploy a public portfolio demo

The included `render.yaml` provisions a free Singapore-region Node web service that serves both the API and compiled React application. It generates a JWT secret, checks `/api/health`, and deploys after GitHub CI passes. Bring a **fresh hosted PostgreSQL database** (for example, a Neon free project); enter its TLS connection string as the secret `DATABASE_URL` in Render. Never commit that string.

1. Create a fresh PostgreSQL database in a nearby region and obtain its connection string. Do not upload local student data.
2. In Render, create a Blueprint from this repository (`main`) and supply the database connection string when asked. Select the free web plan and review the cost before approving.
3. After deployment, visit the service URL and choose **Student demo** or **Coordinator demo**. Apply to a sample job as a student, then switch to the coordinator role to update the application's status. Switch back to see the update. Try posting a demo job and using resume matching.

The hosted portfolio mode creates an isolated workspace containing six fictional job listings, a guest student, a demo coordinator, and four sample applicants. Both roles share only that workspace, so public coordinators can post jobs and update sample or guest applications without seeing other visitors' data or private accounts. Workspaces expire after one day and are removed when a new guest starts. Public registration and shared local demo credentials are disabled. Use fictional information only. The private real coordinator can be provisioned separately using the instructions below.

The free web service can sleep when idle, so its first request may be slow. The database is hosted separately rather than using Render's 30-day free PostgreSQL instance. Free plans have quotas and are suitable for a small portfolio demo, not a real placement office.

## Production configuration

- Build with `npm run build`.
- Set NODE_ENV=production, a random JWT_SECRET (at least 32 characters), and a secure PostgreSQL DATABASE_URL. Use HTTPS. Same-origin hosting simplifies cookie authentication.
- Provision the first coordinator with ADMIN_EMAIL and a strong ADMIN_PASSWORD, then run `npm run seed`. Never commit credentials.
- Shared demo accounts are disabled in production. Set PORTFOLIO_MODE=true only for a fresh public sample database (it requires DATABASE_URL); otherwise do not enable sample seeding or guest access. Never point a public demo at real placement data.
- Make sure persistent storage, database backups, TLS, logging and monitoring are configured by the hosting provider.
- Dockerfile, Render Blueprint and CI are supplied. Test the actual hosted environment before treating it as production-ready.

## Project structure

```
client/src/main.jsx       React views, API calls, application state
client/src/styles.css     Responsive dashboard design
server/index.js          Starts the server and DB
server/app.js            API routes, access checks, input validation
server/db.js             Database connections, schema and demo data
server/matching.js       Explainable NLP and eligibility functions
server/ai.js             Optional external AI advice
server/seed.js           Coordinator provisioning
test/                    Unit and integration tests
.github/workflows/       Continuous integration
```

## Learning and interview roadmap

1. HTML/CSS: inspect the sign-in screen and responsive layout.
2. JavaScript: map/filter arrays in job cards and understand promises/async-await.
3. React: state, props, effects, controlled forms, conditional rendering.
4. HTTP: examine the login and job list requests in the Network tab.
5. Backend: follow one request through middleware, route, SQL query and JSON response.
6. SQL: recreate the four tables and explain primary/foreign keys and uniqueness.
7. Auth: bcrypt hashing vs JWT authentication, HTTP-only cookies vs localStorage.
8. AI: derive cosine similarity by hand, then read the unit tests.
9. Git: make a feature branch, commit, open a pull request, review CI.
10. Production: run build, configure secrets, deploy, and test the hosted app.

Interview questions: Why PostgreSQL rather than a document store? How are duplicate applications prevented under concurrent requests? How does an admin differ from a student? Why is AI advice not used for hiring? What happens if the LLM is down? How would you scale search, add email alerts, validate official CGPA and securely support PDF resumes?

## Scope and limitations

This is a working portfolio MVP, not a real institution's finished hiring system. Resume input is text; PDF upload, email notifications, account verification/password resets, verified academic records, pagination, audit logs, accessibility audit, stronger session revocation, and production load testing are next milestones. The external AI path needs valid credentials and has not been end-to-end tested against a live paid API. The embedded DB and separate database server adapter use the same SQL, but hosted PostgreSQL should be tested before deployment.
