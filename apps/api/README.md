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
