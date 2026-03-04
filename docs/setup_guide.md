# HMS MVP - Local Development Setup & Run Guide

This document outlines how to set up, configure, and run the HMS Minimum Viable Product locally on your machine.

---

## 1. Prerequisites
Ensure you have the following installed on your machine (`macOS` assumed based on the environment):
1. **Node.js** (v18 or higher recommended) - [Download](https://nodejs.org/)
2. **NPM** (Comes bundled with Node.js)
3. **PostgreSQL Database** (You can run this locally via Postgres.app, Homebrew, or Docker, or use a cloud provider like Supabase/Neon for the MVP).

---

## 2. Database Configuration (Backend)

The backend uses Prisma to manage the PostgreSQL database.

1. Navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Create your environment file:
   ```bash
   cp .env.example .env
   # Ensure .env contains your actual Postgres URI:
   # DATABASE_URL="postgresql://johndoe:randompassword@localhost:5432/mydb?schema=public"
   ```
3. Push the schema to your database (this creates the tables):
   ```bash
   npx prisma db push
   ```
4. Generate the Prisma Client (so TypeScript knows your database schema):
   ```bash
   npx prisma generate
   ```

---

## 3. Running the Development Servers

You will need **two terminal instances** open to run the frontend and backend simultaneously.

### Terminal 1: Start the Backend (API & WebSockets)
1. Open a terminal and navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies (if you haven't already):
   ```bash
   npm install
   ```
3. Start the Express server with Nodemon (auto-reloads on file changes):
   ```bash
   npm run dev
   ```
   *Expected Output:*
   > `[Server] running on port 4000`

### Terminal 2: Start the Frontend (UI)
1. Open a new terminal tab and navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Next.js development server:
   ```bash
   npm run dev
   ```
   *Expected Output:*
   > `Ready in Xms`

---

## 4. Verification

1. **Verify Backend Health:** Open your browser and go to `http://localhost:4000/health`. You should see a JSON response: `{"status":"ok", "timestamp":"..."}`.
2. **Verify Frontend UI:** Open your browser and go to `http://localhost:3000`. You should see the default Next.js starter page (we will replace this in Phase 2).

---

## Troubleshooting List

*   **Prisma Engine Errors:** If Prisma complains about the engine, run `npx prisma generate` again in the `backend` folder.
*   **Port in Use (3000 or 4000):** If you see `EADDRINUSE`, kill any hanging node processes using Activity Monitor or `killall node` in the terminal.
