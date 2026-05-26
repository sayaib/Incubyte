# Salary Management API

NestJS API for employee management, backed by Prisma and SQLite.

## Setup

```bash
npm install
cp apps/api/.env.example apps/api/.env
npm run api:prisma:generate
npm run api:prisma:migrate
npm run api:dev
```

The API runs on `http://localhost:3001` by default and uses the global `/api` prefix.

## Employee Endpoints

```text
POST   /api/employees
GET    /api/employees
GET    /api/employees/:id
PATCH  /api/employees/:id
DELETE /api/employees/:id
```

`GET /api/employees` supports:

```text
search
department
status
role
page
limit
sortBy
sortOrder
```

## Current Scope

- Project structure
- Prisma SQLite setup
- Employee schema
- Global validation
- Employee CRUD API skeleton
- Initial service tests

## Schema Performance Notes

The employee schema is tuned for 10,000+ rows and the expected API access patterns:

- `employeeCode` and `email` are unique, which also creates indexes for exact lookup and duplicate protection.
- Salary is stored as `annualSalaryCents` so SQLite can sort and aggregate with integer arithmetic.
- List endpoints use composite indexes ending in `createdAt, id` for stable paginated ordering.
- Department, role, status, location, and employment type filters have indexes shaped around common filtered lists.
- Salary insight queries can use status-first salary indexes for active payroll totals, top earners, and department/role salary breakdowns.
- Name sorting has a dedicated `lastName, firstName, id` index.

Substring search with `contains` is intentionally not over-indexed because normal SQLite B-tree indexes do not help leading-wildcard searches. If search becomes a hot path, the next step is SQLite FTS or PostgreSQL trigram search.
