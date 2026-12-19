# HostelSplit – Group Expense Management

**Split smarter. Live better, together.**

HostelSplit is a full-stack expense-sharing application that helps roommates, friends, and groups manage shared expenses, track balances, and simplify settlements.

## Features

- **User Authentication:** Secure registration, login, and password reset.
- **Group Management:** Create and manage expense-sharing groups.
- **Expense Splitting:** Divide expenses equally, by exact amounts, or by percentages.
- **Balance Tracking:** Track who owes whom within a group.
- **Settlement Management:** Calculate optimized settlement suggestions.
- **Database Security:** Authentication, authorization, and Row Level Security.
- **Responsive UI:** Clean and modern interface.

## Tech Stack

| Frontend | Backend & Database |
|---|---|
| Next.js | Node.js |
| React | Express.js |
| TypeScript | TypeScript |
| CSS | Supabase |
|  | PostgreSQL |

## Project Structure

```text
HostelSplit/
├── frontend/       # Next.js application
├── backend/        # Express API and business logic
├── files to read/  # Project documentation
├── README.md
└── .gitignore
```

## Getting Started

**1. Clone the repository**

```bash
git clone https://github.com/Aniket-2711/HostelSplit.git
cd HostelSplit
```

**2. Install dependencies**


cd backend
npm install
```


cd frontend
npm install
```

**3. Configure environment variables**

Create `backend/.env` and `frontend/.env.local` using the respective `.env.example` files.

Add your Supabase project configuration and required credentials.

**4. Configure the database**

Create a Supabase project and run the SQL migration files from `backend/supabase/migrations/` in chronological order.

**5. Start the application**

Backend:

```bash
cd backend
npm run dev
```

Frontend (in a separate terminal):

```bash
cd frontend
npm run dev
```

Open **http://localhost:3000** in your browser.

## Screenshots

## Screenshots

### Dashboard
![Dashboard](screenshots/dashboard.png)

### Groups
![Groups](screenshots/groups.png)

### Group Details
![Group Details](screenshots/group details.png)

### Login
![Login](screenshots/login.png)

## Author

**Aniket Bhardwaj**

GitHub: https://github.com/YOUR_USERNAME

---

*Built as a full-stack web development project.*