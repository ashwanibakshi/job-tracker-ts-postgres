# Job Application & Pipeline Tracker API

A backend REST API for tracking target companies, job applications, interview pipeline stages, and compensation analytics—built from scratch using **Node.js (native `http`)**, **strict TypeScript**, and **PostgreSQL (`pg`)** without Express or an ORM.

## Key Features & Architecture

- **Zero-Framework HTTP Server:** Built directly on Node.js's built-in `http` module with async JSON body streaming, `URL` pathname & query parsing, custom CORS preflight handling, centralized error handling, and graceful `SIGINT`/`SIGTERM` pool shutdown.
- **Interactive OpenAPI / Swagger Docs:** Serves live API documentation at `/docs` alongside RESTful endpoints.
- **Strict & Advanced TypeScript Patterns:**
  - **Conditional Types & `infer`:** Extracts function argument types (`FirstArg<T>`, `SecondArg<T>`) and unwraps resolved repository row types (`RepoRowType<T>`) directly from repository method signatures.
  - **Mapped & Utility Types:** Uses `ApplicationFieldMask<T>` to track touched fields on partial updates, `RequirePay<T>` to narrow compensation fields, and `Omit` / `Pick` / `Partial` for DTO derivation.
  - **`keyof` & Lookup Types (`T[K]`):** Powers type-safe dynamic sorting (`?sortBy=id | monthlyPayUsd | appliedAt`) via `getApplicationField<K extends SortableApplicationField>`.
  - **Custom Type Guards:** Validates `unknown` JSON payloads at runtime (`isCreateApplicationDTO`, `isCreateCompanyDTO`, `isPipelineEvent`, `validateApplicationUpdate`) before touching the database.
  - **Discriminated Unions & Exhaustiveness Checking:** Models lifecycle updates (`APPLIED`, `INTERVIEW_SCHEDULED`, `OFFER_RECEIVED`, `REJECTED`) with compile-time `never` checks.
  - **Repository Pattern with Generics:** Separates SQL data access from HTTP routing behind a generic `Repository<T, CreateDTO>` interface.
- **Relational PostgreSQL Queries:**
  - Parameterized queries (`$1`, `$2`, `ANY($1::text[])`, `COALESCE`) to prevent SQL injection.
  - `INNER JOIN`, `LEFT JOIN` + `GROUP BY`, `COUNT(...)::int` casting, and scalar subqueries (`AVG`).
  - Proper handling of PostgreSQL foreign-key constraint errors (`23503`).

## Project Structure

```text
job-tracker-ts-postgres/
├── src/
│   ├── config/
│   │   └── db.ts                       # PostgreSQL connection pool setup
│   ├── repositories/
│   │   ├── base.repository.ts          # Generic Repository<T, CreateDTO> interface
│   │   ├── company.repository.ts       # Company CRUD queries
│   │   └── application.repository.ts   # Application CRUD, partial updates, events & JOIN analytics
│   ├── seeder/
│   │   ├── company.seeder.ts           # Sample company seed data
│   │   ├── application.seeder.ts       # Sample application seed data
│   │   └── index.ts                    # Database seeder runner
│   ├── types/
│   │   ├── domain.ts                   # Core interfaces, DTOs, mapped & conditional types
│   │   └── events.ts                   # Discriminated union for pipeline events
│   ├── utils/
│   │   ├── cors.ts                     # CORS headers and OPTIONS preflight handler
│   │   └── type-guards.ts              # Runtime payload & field mask validators
│   ├── swagger-ui.ts                   # OpenAPI specification & Swagger UI handler
│   └── index.ts                        # HTTP server entry point & graceful shutdown
├── schema.sql                          # PostgreSQL table definitions
├── tsconfig.json
└── package.json
```

## Prerequisites

- **Node.js** v18+
- **PostgreSQL** v14+

## Getting Started

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/<your-username>/job-tracker-ts-postgres.git
cd job-tracker-ts-postgres
npm install
```

### 2. Configure Environment Variables

Create a `.env` file in the root directory (or export these variables in your shell):

```env
PORT=3001
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_password
DB_NAME=dev_job
```

### 3. Initialize the Database Schema

Create the `dev_job` database and run the schema:

```bash
createdb -U postgres dev_job
psql -U postgres -d dev_job -f schema.sql
```

```sql
CREATE TABLE companies (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    website VARCHAR(255),
    is_global BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE applications (
    id SERIAL PRIMARY KEY,
    company_id INT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    role_title VARCHAR(120) NOT NULL,
    monthly_pay_usd INT,
    status VARCHAR(20) NOT NULL CHECK (status IN ('applied', 'screening', 'interview', 'offer', 'rejected')),
    applied_at DATE NOT NULL DEFAULT CURRENT_DATE
);
```

### 4. Seed Sample Data

```bash
npx tsx src/seeder/index.ts
```

### 5. Start the Server

```bash
npx tsx src/index.ts
```

- **API Base URL:** `http://localhost:3001`
- **Swagger Docs:** `http://localhost:3001/docs`

## API Endpoints

### Companies

| Method | Endpoint         | Description                 |
| :----- | :--------------- | :-------------------------- |
| `POST` | `/companies`     | Create a new target company |
| `GET`  | `/companies/:id` | Get a company by ID         |

**Example — Create a Company:**

```bash
curl -X POST http://localhost:3001/companies \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Stripe",
    "website": "https://stripe.com",
    "isGlobal": true
  }'
```

### Applications & Pipeline Events

| Method   | Endpoint                   | Description                                                                      |
| :------- | :------------------------- | :------------------------------------------------------------------------------- |
| `GET`    | `/applications`            | List all applications (supports optional `?sortBy=id\|monthlyPayUsd\|appliedAt`) |
| `POST`   | `/applications`            | Create a new job application                                                     |
| `GET`    | `/applications/:id`        | Get an application by ID                                                         |
| `PATCH`  | `/applications/:id`        | Partially update `status` and/or `monthlyPayUsd`                                 |
| `PATCH`  | `/applications/:id/events` | Update application state via a discriminated pipeline event                      |
| `DELETE` | `/applications/:id`        | Delete an application by ID                                                      |

**Example — Create an Application:**

```bash
curl -X POST http://localhost:3001/applications \
  -H "Content-Type: application/json" \
  -d '{
    "companyId": 1,
    "roleTitle": "Backend TypeScript Engineer",
    "monthlyPayUsd": 7500,
    "status": "screening"
  }'
```

**Example — List & Sort Applications:**

```bash
curl "http://localhost:3001/applications?sortBy=monthlyPayUsd"
```

**Example — Partial Update (`PATCH /applications/:id`):**

```bash
# Update status only
curl -X PATCH http://localhost:3001/applications/1 \
  -H "Content-Type: application/json" \
  -d '{ "status": "interview" }'

# Update both status and compensation
curl -X PATCH http://localhost:3001/applications/1 \
  -H "Content-Type: application/json" \
  -d '{ "status": "offer", "monthlyPayUsd": 8500 }'
```

**Example — Dispatch a Pipeline Event (`PATCH /applications/:id/events`):**

```bash
# Schedule an interview
curl -X PATCH http://localhost:3001/applications/1/events \
  -H "Content-Type: application/json" \
  -d '{
    "type": "INTERVIEW_SCHEDULED",
    "round": 2,
    "interviewer": "Engineering Manager"
  }'

# Record an offer
curl -X PATCH http://localhost:3001/applications/1/events \
  -H "Content-Type: application/json" \
  -d '{
    "type": "OFFER_RECEIVED",
    "monthlyPayUsd": 8500
  }'
```

### SQL Analytics & Reports

| Method | Endpoint                       | SQL Pattern Used                                                                         |
| :----- | :----------------------------- | :--------------------------------------------------------------------------------------- |
| `GET`  | `/activepipeline`              | `INNER JOIN` + `ANY($1::text[])` for active stages (`screening`, `interview`, `offer`)   |
| `GET`  | `/companyapplicationcounts`    | `LEFT JOIN` + `GROUP BY` + `COUNT(a.id)::int` (includes companies with `0` applications) |
| `GET`  | `/aboveaveragepayapplications` | `INNER JOIN` + scalar subquery filtering pay above `AVG(monthly_pay_usd)`                |

**Example — Fetch Company Application Counts:**

```bash
curl http://localhost:3001/companyapplicationcounts
```

```json
{
  "data": [
    { "id": 1, "name": "Acme Corp", "applicationCount": 3 },
    { "id": 2, "name": "Globex Corporation", "applicationCount": 1 },
    { "id": 3, "name": "Initech", "applicationCount": 1 },
    { "id": 4, "name": "Stripe", "applicationCount": 0 }
  ]
}
```
