<h1 align="center">Expense Tracker</h1>

<p align="center"><em>A full-stack personal finance application for recording, categorising and analysing expenses.</em></p>

<p align="center">
  <img src="https://img.shields.io/badge/Frontend-Next.js-000000?style=flat-square" alt="Frontend: Next.js" />
  <img src="https://img.shields.io/badge/Language-TypeScript-3178C6?style=flat-square" alt="Language: TypeScript" />
  <img src="https://img.shields.io/badge/Backend-Express.js-444444?style=flat-square" alt="Backend: Express.js" />
  <img src="https://img.shields.io/badge/Database-MongoDB%20Atlas-47A248?style=flat-square" alt="Database: MongoDB Atlas" />
  <img src="https://img.shields.io/badge/UI-shadcn%2Fui-18181B?style=flat-square" alt="UI: shadcn/ui" />
</p>

<p align="center">
  Secure Authentication | Expense Analytics | User Data Isolation | Hardened API
</p>

---

## Overview

Expense Tracker lets users record personal expenses, organise them by category, filter them by amount, and review spending through a dashboard, monthly summaries and charts. The application is split into an Express.js REST API backed by MongoDB Atlas and a Next.js frontend written in TypeScript.

Every record is scoped to the authenticated user. Authentication uses bcrypt password hashing and HttpOnly cookies, and the API is protected by authentication middleware, authorisation checks and rate limiting.

## Features

**Authentication and security**
- User registration, login, logout and protected routes.
- Password hashing with bcrypt and cookie-based sessions using HttpOnly cookies.
- Authentication middleware, authorisation checks, rate limiting and protection against common injection attacks.
- User-level data isolation: users can only access and manage their own financial records.

**Expense management**
- Create, view, update and delete expense records.
- Organise expenses into categories such as Food, Travel, Shopping, Bills and Entertainment.
- Filter by category and by custom minimum and maximum amount ranges.

**Analytics and reporting**
- Dashboard showing total spending, number of transactions and recent expenses.
- Overall summary of total expenditure and record count, computed with MongoDB aggregation.
- Monthly summary of spending and transaction counts.
- Charts for spending patterns and category-wise breakdowns.

**Reliability and interface**
- Input validation on incoming data, with handling for invalid requests, missing records and server errors.
- Clean, minimal and responsive interface built with Next.js, TypeScript and shadcn/ui.

## Tech Stack

| Category | Technologies |
| --- | --- |
| Languages | JavaScript, TypeScript |
| Frontend | Next.js (React), Tailwind CSS |
| UI Components | shadcn/ui, Lucide React |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas |
| ODM | Mongoose |
| Authentication and Security | bcrypt, HttpOnly cookies, authentication middleware |
| Form Validation | React Hook Form, Zod |
| Data Visualisation | Recharts |
| API Testing | Thunder Client |

## Project Structure

```
expense-tracker/
├── frontend/                  Next.js application
├── src/
│   ├── config/
│   │   └── database.js        MongoDB connection
│   ├── middlewares/           Authentication and request middleware
│   ├── models/
│   │   └── expense_model.js   Mongoose schema
│   ├── controllers/
│   │   └── expense_controller.js
│   ├── routes/
│   │   └── expense_routes.js
│   └── app.js                 Express application setup
├── server.js                  Server entry point
├── .env                       Backend configuration (not committed)
├── .gitignore
└── package.json
```

## Getting Started

### Prerequisites

- Node.js and npm
- A MongoDB Atlas account and cluster
- Git

### Backend

1. Clone the repository.

   ```bash
   git clone https://github.com/Rishab993/Expense-tracker.git
   cd Expense-tracker
   ```

2. Install dependencies.

   ```bash
   npm install
   ```

3. Create a `.env` file in the project root.

   ```env
   PORT=4000
   MONGO_URI=<your-mongodb-connection-string>
   ```

   Add any further variables the authentication layer requires, such as a token or cookie secret.

4. Start the development server.

   ```bash
   npm run dev
   ```

   The API runs at `http://localhost:4000`.

### Frontend

1. In a separate terminal, move into the frontend directory.

   ```bash
   cd frontend
   ```

2. Install dependencies.

   ```bash
   npm install
   ```

3. Create a `.env.local` file.

   ```env
   NEXT_PUBLIC_API_URL=http://localhost:4000
   ```

4. Start the frontend.

   ```bash
   npm run dev
   ```

   The application runs at `http://localhost:3000`.

## Configuration

| File | Purpose |
| --- | --- |
| `.env` | Backend configuration: port, database connection string and authentication settings |
| `.env.local` | Frontend configuration: API base URL |
| `.gitignore` | Excludes dependencies and environment files from version control |
| `package.json` | Dependencies and scripts |

Environment files contain credentials and must never be committed to the repository.

## Security Notes

- Passwords are hashed with bcrypt and are never stored in plain text.
- Session tokens are issued in HttpOnly cookies, which are not readable from client-side JavaScript.
- Each request to a protected route passes through authentication middleware, and queries are scoped to the requesting user.
- Rate limiting is applied to the API to reduce abuse and brute-force attempts.

## Author

Rishab
[github.com/Rishab993](https://github.com/Rishab993)
