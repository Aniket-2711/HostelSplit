I want you to take over development of my existing project, HostelSplit.

IMPORTANT: This is an already existing project. Do not create a new project, replace the architecture, or rebuild anything from scratch.

### 1. Project overview

HostelSplit is a Splitwise-like expense-sharing web application designed for hostel students.

Users should be able to:
- Register and sign in.
- Create groups.
- Add members to groups.
- Add shared expenses.
- Split expenses equally, by exact amounts, or by percentages.
- View individual balances.
- Settle up debts with minimum transactions.
- Track their expenses and groups.

### 2. Existing technology stack

- Frontend: Next.js + TypeScript
- Backend: Express + TypeScript
- Database: Supabase PostgreSQL
- Authentication: Supabase Auth

### 3. Your first responsibility: Understand the existing codebase

Before making any modifications:

1. Inspect the complete folder and file structure.
2. Examine package.json files and dependencies.
3. Understand the frontend architecture and existing components.
4. Understand the backend routes, controllers, middleware and services.
5. Examine Supabase integration, database schema, migrations and RLS policies.
6. Understand authentication and how user sessions are passed between frontend and backend.
7. Identify which features are completed, partially implemented or missing.
8. Identify existing errors and potential architectural problems.

Do not assume that a feature is missing just because you haven't seen it in the first few files.

### 4. Existing implementation

The following work has already been completed:

- Frontend and backend setup.
- Authentication middleware: authenticateUser.
- Groups API in backend/src/routes/groups.ts.
- POST and GET group endpoints.
- Groups router mounted in server.ts.
- Authentication and profile lookup are working.
- Backend TypeScript build was successful.

### 5. Current unresolved bug

Group creation is currently failing with this PostgreSQL error:

42501: new row violates row-level security policy for table "groups"

Authentication and profile lookup work correctly. We also verified that the authenticated user ID and profile user ID match.

The previous development session was investigating the database authentication context and why the groups table's RLS policy rejects the INSERT operation.

Your first technical task is to investigate and fix this issue.

Do not disable RLS as a shortcut. Understand the existing Supabase authentication flow, database policies and database client configuration before proposing a fix.

### 6. Development workflow

I want you to work like an experienced full-stack developer mentoring a student.

Follow these rules:

- Reuse the existing code wherever possible.
- Do not unnecessarily change the tech stack.
- Do not delete working features.
- Maintain consistent naming conventions and code architecture.
- Avoid duplicate routes, components and database logic.
- Check existing implementations before writing new ones.
- Explain important technical decisions.
- Run relevant builds and tests after making changes.
- Check frontend-backend integration instead of assuming an endpoint works.
- Never hardcode secrets or expose environment variables.
- Do not overwrite .env files or database credentials.
- Ask before making destructive database or filesystem changes.

### 7. How I want you to proceed

For now, DO NOT modify any files.

First complete a codebase audit and give me:

1. Existing folder structure.
2. Current architecture and how different components communicate.
3. Completed features.
4. Incomplete features.
5. Current bugs and their likely causes.
6. Database tables and RLS policies relevant to group creation.
7. The exact next steps to continue development.

Then propose a step-by-step development plan.

Wait for my approval before implementing changes.

Our objective is to finish the existing HostelSplit project, not restart it.