# EventSphere — Event Ticket Booking System

EventSphere is a full-stack **Event Ticket Booking System** built with **Python (FastAPI)**, **PostgreSQL**, **SQLAlchemy 2.0**, **Alembic**, **React**, **TypeScript**, and **Tailwind CSS**, developed following strict **Test-Driven Development (Red-Green-Refactor)**, SOLID layered architecture, and transparent AI-assisted craftsmanship.

---

## Key Features

### Customer Experience
- **Authentication & Security:** Customer registration and login using `bcrypt` password hashing and `PyJWT` Bearer tokens (`customer` role enforced on registration to prevent privilege escalation).
- **Upcoming Events Discovery:** Browse upcoming live events (`date_time > now(UTC)`) with real-time seat progress bars and dynamic availability indicators.
- **Multi-Criteria Search & Filtering:** Filter by keyword (`q`), `name`, `venue`, `category`, `start_date`–`end_date`, `min_price`–`max_price`, and sorting (`date_asc`, `date_desc`, `price_asc`, `price_desc`, `seats_desc`).
- **Concurrency-Safe Ticket Booking:** Atomic PostgreSQL transactions using `SELECT ... FOR UPDATE` row-level locking prevent overselling under concurrent requests.
- **Digital QR Ticket Pass & My Bookings:** Instant booking reference (`ESP-XXXXXXXX`) + scannable QR code pass, historical unit/total price preservation even if event prices later change, and one-click pre-event cancellation with automatic seat restoration.
- **Strict Business Rule Guards:** Disables booking on sold-out or already-started events, rejects zero/negative/fractional/boolean ticket counts, prevents double cancellations, and restricts cancellations strictly to the booking owner before event start.

### Administrator Console
- **Event Management CRUD:** Create, update, and delete events with case-insensitive unique `event_code` enforcement (including PostgreSQL `IntegrityError` -> `409 Conflict` race protection).
- **Safe Deletion & Inventory Invariant:** Events with active confirmed bookings cannot be deleted (`409 Conflict`); admin seat updates lock the event row (`SELECT ... FOR UPDATE`) and keep `total_seats = confirmed_tickets + seats_available`.
- **Capacity Management:** Add additional seats to existing events (`POST /api/events/:id/add-seats`).
- **Operational Analytics:** Real-time KPIs (`total_events`, `upcoming_events`, `tickets_sold`, `total_revenue`, `total_seats_available`, `cancellation_rate`).

---

## Screenshots

### 1. Authentication (Login & Registration)
![EventSphere Login Page](screenshots/login-page.png)

### 2. Discover Upcoming Events Dashboard
![EventSphere Discover Events](screenshots/discover-events.png)

### 3. My Bookings & Cancellation Management
![EventSphere My Bookings](screenshots/my-bookings.png)

### 4. Scannable QR Digital Ticket Pass
![EventSphere QR Ticket Pass](screenshots/booking-pass-qr.png)

### 5. Admin Console & Analytics
![EventSphere Admin Console](screenshots/admin-console.png)

---

## Tech Stack & Architecture

| Layer | Technology |
| :--- | :--- |
| **Backend API** | Python 3.12, FastAPI, Pydantic v2, Uvicorn |
| **Database & ORM** | PostgreSQL 16, SQLAlchemy 2.0, Alembic, Psycopg 3 |
| **Auth & Security** | PyJWT, bcrypt, Role-Based Access Control (RBAC) |
| **Frontend SPA** | React 18, TypeScript, Vite, Tailwind CSS, Lucide React, QRCode.react |
| **Testing & Quality** | Pytest, HTTPX, pytest-cov, pytest-html, Ruff, Vitest, React Testing Library, ESLint |
| **DevOps** | Docker, Docker Compose, GitHub Actions CI |

Additional technical documentation is available in:
- [`docs/architecture.md`](docs/architecture.md)
- [`docs/api-documentation.md`](docs/api-documentation.md)
- [`docs/database-design.md`](docs/database-design.md)

---

## Local Setup & Running Instructions

### Option A: Docker Compose (Recommended)
```bash
cp .env.example .env
docker compose up --build
```
- **Frontend SPA:** http://localhost:5173
- **Backend API & Swagger Docs:** http://localhost:8000/docs
- **PostgreSQL:** `localhost:5432`

### Option B: Manual Local Setup

#### 1. PostgreSQL Setup
Create databases `eventsphere` and `eventsphere_test` owned by user `eventsphere` (password `eventsphere_secret`), or configure `DATABASE_URL` and `TEST_DATABASE_URL` in `.env` (see `.env.example`).

#### 2. Backend Setup (`backend/`)
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate  |  macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt

# Apply migrations & seed demo users/events
alembic upgrade head
python -m app.seed

# Start FastAPI server
uvicorn app.main:app --reload --port 8000
```

#### 3. Frontend Setup (`frontend/`)
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173 in your browser.

### Demo Credentials (Development & Test Only)
Demo accounts are created by `python -m app.seed`, which is restricted to `development`/`test` environments (`Settings` also enforces strong non-default `JWT_SECRET_KEY` and admin credentials in production):
- **Customer:** `alex@eventsphere.io` / `Customer@123`
- **Administrator:** `admin@eventsphere.io` / `Admin@12345`

---

## Running Tests & Reports

### Backend (Pytest + PostgreSQL + Coverage + HTML Report)
```bash
cd backend
pytest --cov=app --html=../reports/test-report.html --self-contained-html
ruff check app tests alembic
```
- **Observed Backend Result:** **64 passed** (unit, integration, security/config, and multi-threaded PostgreSQL concurrency tests) with **97% statement coverage**.
- **HTML Test Report:** [`reports/test-report.html`](reports/test-report.html)

### Frontend (Vitest + ESLint + TypeScript Build)
```bash
cd frontend
npm test
npm run lint
npm run build
```
- **Observed Frontend Result:** **10 passed** across 7 Vitest test suites, **0 ESLint errors**, clean Vite production build.

---

## My AI Usage

### AI Tools Used
- **ChatGPT:** Used during the initial architecture & specification planning phase (and final submission review) to structure the layered folder layout, review REST endpoint coverage against the kata brief, and define the visual color palette (`#0F172A`, `#6366F1`, `#8B5CF6`, `#10B981`, `#F8FAFC`).
- **Antigravity (Gemini):** Used inside the IDE as a pair-programming assistant throughout implementation, TDD test authoring, Alembic setup, frontend component creation, browser verification, and refactoring.

### How AI Was Used
1. **TDD Workflow Acceleration:** Generated initial unit, integration, concurrency, and React Testing Library test skeletons first (verified failing in RED before writing implementation code), then implemented matching modular repositories/services/components to achieve GREEN.
2. **Boilerplate & Schema Scaffolding:** Assisted with SQLAlchemy 2.0 models, Alembic migration script structure, Tailwind component styling, Dockerfiles, and GitHub Actions CI YAML.
3. **Edge-Case & Visual Verification:** Identified subtle pitfalls (such as `StrictInt` rejecting booleans/floats, FastAPI route ordering for `/api/events/search` before `/{event_id}`, PostgreSQL `SELECT ... FOR UPDATE` row locking under multi-threaded tests, and responsive navbar/table wrapping verified in a live browser).

### Manual Verification & Impact Reflection
- Every generated endpoint, business rule, migration, and UI interaction was verified by running real `pytest` tests against PostgreSQL 16, `vitest` component tests, `ruff`/`eslint` linters, and live end-to-end browser walkthroughs.
- AI significantly compressed boilerplate and test-setup time while keeping quality high, because strict Red-Green-Refactor discipline ensured every behavior was proven by automated tests rather than assumed.
- Raw, unedited AI session transcripts are preserved in [`prompts/`](prompts/):
  - [`prompts/chatgpt-review.txt`](prompts/chatgpt-review.txt) — Complete ChatGPT planning and review conversation
  - [`prompts/antigravity-session.jsonl`](prompts/antigravity-session.jsonl) — Complete Antigravity (Gemini) development session log
