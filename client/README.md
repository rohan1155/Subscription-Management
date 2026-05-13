# Full-Stack Subscription Management System

A complete MERN-stack web application for managing subscription plans, user enrollments, renewal tracking, and payment status monitoring.

## Tech Stack

- **Frontend:** React 19, React Router, Axios, Recharts, React Hot Toast
- **Backend:** Node.js, Express.js, Mongoose ODM
- **Database:** MongoDB
- **Authentication:** JWT (JSON Web Tokens) + bcryptjs
- **Notifications:** Nodemailer + node-cron scheduler
- **Build Tool:** Vite

## Features

- **User Authentication** — Register, login, JWT-based sessions with role-based access control (admin/user)
- **Plan Management** — Admins can create, update, and soft-delete subscription plans
- **Subscription Lifecycle** — Users can subscribe, cancel, and upgrade/downgrade plans
- **Automated Notifications** — Scheduled cron job checks for expiring subscriptions and creates renewal/expiry alerts
- **Admin Analytics Dashboard** — Real-time stats cards, enrollment trend charts, and subscription data table
- **Notification Panel** — In-app notification feed with mark-as-read support

## Prerequisites

- [Node.js](https://nodejs.org/) v18+ and npm v9+
- [MongoDB](https://www.mongodb.com/) v6+ running locally, or a MongoDB Atlas URI
- [Git](https://git-scm.com/)

## Installation

### 1. Clone the repository

```bash
git clone https://github.com/rohanchaudhry/subscription-management.git
cd subscription-management
```

### 2. Set up the backend

```bash
cd server
npm install
```

Create a `.env` file from the template:

```bash
cp .env.example .env
```

Edit `.env` and fill in your values:

| Variable | Description |
|---|---|
| `PORT` | Server port (default: `5000`) |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret key for JWT signing — **change this in production** |
| `EMAIL_USER` | Email address for Nodemailer (e.g. Ethereal test email) |
| `EMAIL_PASS` | Email password for Nodemailer |

### 3. Seed the database (optional)

```bash
npm run seed
```

This creates sample plans and a test admin account (`admin@test.com` / `admin123`).

### 4. Set up the frontend

```bash
cd ../client
npm install
```

## Running Locally

Open two terminals:

**Terminal 1 — Backend** (runs on port 5000):
```bash
cd server
npm run dev
```

**Terminal 2 — Frontend** (runs on port 5173):
```bash
cd client
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

## Running Tests

The backend includes an automated test suite using Jest + Supertest + mongodb-memory-server:

```bash
cd server
npm test
```

Test coverage includes:
- **Unit tests:** Registration, login, JWT validation, plan creation, subscription date calculation
- **Integration tests:** Register → login flow, create plan → subscribe, cancel subscription, plan change (upgrade/downgrade), admin analytics
- **System tests:** Unauthorized access (401), forbidden access (403)

## Project Structure

```
subscription-management/
├── client/                            # React frontend (Vite)
│   ├── src/
│   │   ├── components/                # Reusable UI components
│   │   │   ├── LoadingSpinner.jsx
│   │   │   ├── Modal.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── NotificationPanel.jsx
│   │   │   ├── PlanCard.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   ├── StatsCard.jsx
│   │   │   └── SubscriptionCard.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx        # React Context for auth state
│   │   ├── pages/
│   │   │   ├── AdminDashboard.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── PlanListingPage.jsx
│   │   │   ├── PlanManagement.jsx
│   │   │   └── UserDashboard.jsx
│   │   ├── services/
│   │   │   └── api.js                 # Axios API service layer
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
│
├── server/                            # Node.js/Express backend
│   ├── controllers/
│   │   ├── analyticsController.js
│   │   ├── authController.js
│   │   ├── notificationController.js
│   │   ├── planController.js
│   │   └── subscriptionController.js
│   ├── middleware/
│   │   ├── adminMiddleware.js
│   │   └── authMiddleware.js
│   ├── models/
│   │   ├── Notification.js
│   │   ├── Plan.js
│   │   ├── Subscription.js
│   │   └── User.js
│   ├── routes/
│   │   ├── adminRoutes.js
│   │   ├── authRoutes.js
│   │   ├── notificationRoutes.js
│   │   ├── planRoutes.js
│   │   └── subscriptionRoutes.js
│   ├── tests/
│   │   ├── auth.test.js
│   │   ├── plan.test.js
│   │   ├── setup.js
│   │   └── subscription.test.js
│   ├── utils/
│   │   ├── notifier.js
│   │   └── seed.js
│   ├── .env.example
│   ├── server.js
│   └── package.json
│
└── BCA_Rewritten.md                   # Project report
```

## API Endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a new user |
| `POST` | `/api/auth/login` | Public | Login and receive JWT |
| `GET` | `/api/auth/me` | User | Get current user profile |
| `GET` | `/api/plans` | Public | Get all active subscription plans |
| `GET` | `/api/plans/all` | Admin | Get all plans including inactive |
| `POST` | `/api/plans` | Admin | Create a new subscription plan |
| `PUT` | `/api/plans/:id` | Admin | Update an existing plan |
| `DELETE` | `/api/plans/:id` | Admin | Soft-delete (deactivate) a plan |
| `GET` | `/api/subscriptions/my` | User | Get logged-in user's subscriptions |
| `POST` | `/api/subscriptions` | User | Subscribe to a plan |
| `PUT` | `/api/subscriptions/change-plan` | User | Change plan (upgrade/downgrade) |
| `PUT` | `/api/subscriptions/:id/cancel` | User | Cancel a subscription |
| `GET` | `/api/admin/subscriptions` | Admin | Get all subscriptions |
| `GET` | `/api/admin/analytics` | Admin | Get subscription analytics data |
| `GET` | `/api/admin/users` | Admin | Get all users |
| `GET` | `/api/notifications/my` | User | Get user's notifications |
| `PUT` | `/api/notifications/:id/read` | User | Mark notification as read |

## Deployment

The application is structured for deployment to:

- **Backend:** [Render](https://render.com/) or any Node.js hosting
- **Frontend:** [Vercel](https://vercel.com/) or [Netlify](https://netlify.com/)
- **Database:** [MongoDB Atlas](https://www.mongodb.com/atlas)

### Steps:
1. Push the repository to GitHub
2. Create a MongoDB Atlas cluster and get the connection URI
3. Deploy the backend to Render with environment variables from `.env.example`
4. Build the frontend (`npm run build`) and deploy the `dist/` folder to Vercel
5. Update the frontend API base URL to point to the deployed backend

## License

This project was developed as part of a BCA project report at Chandigarh University.
