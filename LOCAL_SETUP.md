# Local Development Setup Guide

This guide explains how to run this academic research platform on your local machine without any Replit dependencies.

## Prerequisites

- Node.js 18+ installed
- PostgreSQL database (optional - can use in-memory storage)
- npm or yarn package manager

---

## Step 1: Download and Install Dependencies

```bash
# Clone or download the repository
cd serverless-database-research-platform

# Install all dependencies
npm install
```

---

## Step 2: Modify vite.config.ts

The `vite.config.ts` file contains Replit-specific imports that need to be removed for local development.

### Open `vite.config.ts` and make these changes:

**REMOVE Line 4:**
```typescript
import runtimeErrorOverlay from "@replit/vite-plugin-runtime-error-modal";
```

**REMOVE Line 9:**
```typescript
runtimeErrorOverlay(),
```

**REMOVE Lines 10-20 (the entire conditional block):**
```typescript
...(process.env.NODE_ENV !== "production" &&
process.env.REPL_ID !== undefined
  ? [
      await import("@replit/vite-plugin-cartographer").then((m) =>
        m.cartographer(),
      ),
      await import("@replit/vite-plugin-dev-banner").then((m) =>
        m.devBanner(),
      ),
    ]
  : []),
```

### After modifications, your plugins array should look like this:

```typescript
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [
    react(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets"),
    },
  },
  root: path.resolve(import.meta.dirname, "client"),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true,
  },
  server: {
    fs: {
      strict: true,
      deny: ["**/.*"],
    },
  },
});
```

---

## Step 3: Configure Environment Variables (Optional)

If you want to use a PostgreSQL database instead of in-memory storage:

Create a `.env` file in the project root:

```bash
DATABASE_URL=postgresql://user:password@localhost:5432/research_db
SESSION_SECRET=your-secret-key-here
```

**Note:** The application uses in-memory storage by default, so this step is optional.

---

## Step 4: Run the Application

```bash
# Development mode
npm run dev

# The application will start on http://localhost:5000
```

---

## Step 5: Build for Production

```bash
# Build the application
npm run build

# Start production server
npm start
```

---

## Troubleshooting

### Error: Cannot find module '@replit/...'

**Solution:** Make sure you completed Step 2 and removed all Replit imports from `vite.config.ts`.

### Port 5000 already in use

**Solution:** Change the port in `server/index.ts` or stop the process using port 5000.

### Database connection errors

**Solution:** Either set up PostgreSQL with the correct DATABASE_URL, or use the default in-memory storage (no configuration needed).

---

## Project Structure

```
├── client/                 # Frontend React application
│   ├── src/
│   │   ├── pages/         # Dashboard, Experiments, Analysis, Thesis, etc.
│   │   └── components/    # Reusable UI components
├── server/                # Backend Express server
│   ├── routes.ts          # API endpoints
│   ├── storage.ts         # Data storage interface
│   └── simulators/        # Database simulators
├── shared/                # Shared types and schemas
│   └── schema.ts          # Drizzle ORM schemas
└── package.json           # Project dependencies
```

---

## Features

Once running, you'll have access to:

1. **Dashboard** - Real-time statistics and metrics overview
2. **Experiments** - Create and manage benchmark experiments
3. **Benchmarking** - Real-time performance testing with live metrics
4. **Analysis** - Statistical analysis and comparisons
5. **Thesis Generation** - Automated academic document creation
6. **Configuration** - System settings and preferences

---

## Database Migration (PostgreSQL only)

If using PostgreSQL:

```bash
# Push schema changes to database
npm run db:push

# If you encounter data-loss warnings
npm run db:push -- --force
```

---

## Notes

- This platform simulates serverless database performance (no actual cloud infrastructure)
- All experimental data is synthetic but statistically realistic
- In-memory storage resets on server restart (use PostgreSQL for persistence)
- The application is completely independent of Replit when run locally

---

## Support

For issues or questions about the research platform, refer to the academic documentation in `replit.md`.

**Academic Research Topic:** Enhancing Scalability of Serverless Databases for High-Concurrency Applications
