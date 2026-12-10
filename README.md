# QueueLess — Smart Hospital Queue Management System

**QueueLess** is a full-stack hospital queue management platform built to reduce physical waiting lines by enabling patients to generate virtual tokens, monitor live queue positions, and track dynamically calculated waiting times across independent hospital departments.

---

## Key Features

* **Independent Department Queues:** Five core hospital departments (*General Medicine*, *Dermatology*, *Orthopaedics*, *Paediatrics*, *Dental*)—plus any departments added by the Admin—maintain separate daily token sequences, pause states, and wait-time benchmarks.
* **Online & Walk-In Token Support:** Patients can self-register and book virtual tokens online, while receptionists can register walk-in visitors and issue walk-in tokens in the same department queue.
* **Dynamic Waiting Time Calculation:** Estimated wait times are computed live from `patientsAhead * department.avgConsultationMinutes` and recalculate automatically as consultations progress.
* **Concurrency & Duplicate Protection:** Atomic `DailyCounter` sequence increments (`$inc`) prevent duplicate token numbers under simultaneous requests, and a MongoDB partial unique index prevents a patient from holding more than one active token (`waiting` or `in_consultation`) per department per day.
* **Real-Time Synchronization (Socket.IO):** Authenticated WebSocket connections broadcast sanitized `queue:updated` events to authorized department and admin rooms so all connected dashboards update without manual page refreshes.
* **Role-Based Access Control (RBAC):** JWT authentication + `bcryptjs` password hashing + strict role & department-scope middleware across all REST and Socket.IO endpoints.

---

## User Roles

1. **Patient**
   * Publicly registers and logs in (only the `patient` role can self-register).
   * Views active departments, books virtual tokens, tracks live queue position & estimated wait time, cancels eligible `waiting` tokens, and views token history.
2. **Receptionist**
   * Logs in with administrator-created credentials.
   * Registers walk-in patients (`name`, `phone`, optional `email`), issues walk-in tokens, searches/filters department queues, and cancels waiting tokens within authorized department scope.
3. **Doctor**
   * Logs in with administrator-created credentials and accesses **only** their assigned department.
   * Calls the next waiting patient atomically, completes consultations, skips absent patients, and pauses/resumes their department queue.
4. **Hospital Administrator**
   * Bootstrapped securely via CLI (`npm run bootstrap:admin`).
   * Views hospital-wide statistics, creates/edits/activates/deactivates doctors and receptionists, assigns staff to departments, and creates/edits/pauses/activates departments.

---

## Technology Stack

* **Frontend:** React.js (Vite), React Router, Bootstrap 5, Bootstrap Icons, Axios, Socket.IO Client
* **Backend:** Node.js, Express.js, Socket.IO, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `dotenv`, `cors`
* **Database:** MongoDB + Mongoose ODM

---

## Folder Structure

```text
Queue management system/
├── .gitignore
├── README.md
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js                 # Mongoose connection & retry logic
│   │   │   └── socket.js             # Socket.IO JWT auth, rooms & broadcasts
│   │   ├── controllers/              # Route handlers (auth, department, token, queue, admin)
│   │   ├── middleware/               # JWT protect, roleMiddleware, errorMiddleware
│   │   ├── models/                   # User, Department, DailyCounter, Token
│   │   ├── routes/                   # Express REST routers
│   │   ├── services/                 # queueService (atomic tokens, metrics, snapshots)
│   │   ├── utils/                    # dateHelper (Asia/Kolkata), jwtHelper, seedDepartments, bootstrapAdmin
│   │   └── server.js                 # Express + HTTP + Socket.IO entry point
│   ├── .env.example
│   ├── .gitignore
│   └── package.json
│
└── frontend/
    ├── public/
    │   └── _redirects                # SPA fallback for static hosts (Netlify/Render)
    ├── src/
    │   ├── api/                      # Axios client & API modules (auth, department, token, queue, admin)
    │   ├── components/               # Reusable landing, auth, layout, patient, receptionist, doctor & admin components
    │   ├── context/                  # AuthContext & SocketContext
    │   ├── data/                     # Landing page department & feature metadata
    │   ├── pages/                    # Landing, Login, Register & 4 role dashboards
    │   ├── utils/                    # Role-to-route mapping helper
    │   ├── App.jsx
    │   ├── main.jsx
    │   └── index.css
    ├── .env.example
    ├── .gitignore
    ├── vercel.json                   # SPA rewrite config for Vercel
    └── package.json
```

---

## Local Development Setup

### Prerequisites
* **Node.js** (v18+ recommended; tested on v24.12.0)
* **MongoDB Community Server** running locally on `127.0.0.1:27017`

### 1. Backend Setup

```powershell
cd backend
npm install
```

Create `backend/.env` (if not already present) based on `backend/.env.example`:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGO_URI=mongodb://127.0.0.1:27017/queueless
JWT_SECRET=replace_with_a_strong_random_secret
JWT_EXPIRES_IN=7d
```

Seed the 5 default hospital departments (safe & repeatable):

```powershell
npm run seed:departments
```

Create your initial Hospital Administrator account (interactive prompt with masked password):

```powershell
npm run bootstrap:admin
```

Start the backend development server:

```powershell
npm run dev
```

Verify health endpoint: `GET http://localhost:5000/api/health` → should return `200 OK` with `"database": { "status": "connected" }`.

### 2. Frontend Setup

Open a second terminal:

```powershell
cd frontend
npm install
```

Create `frontend/.env` based on `frontend/.env.example`:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

Start the Vite dev server:

```powershell
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## API Endpoints Reference

### Health & Authentication
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Server & MongoDB connection status |
| `POST` | `/api/auth/register` | Public (`patient` only) | Register a patient account |
| `POST` | `/api/auth/login` | Public (All 4 roles) | Login with email/phone + password |
| `GET` | `/api/auth/me` | Protected | Get authenticated user profile |

### Departments
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/departments` | Public | List active departments |
| `GET` | `/api/departments/all` | Admin | List all departments (active + inactive) |
| `GET` | `/api/departments/:id` | Public | Get department details |
| `POST` | `/api/departments` | Admin | Create department |
| `PUT` | `/api/departments/:id` | Admin | Update department details & avg time |
| `PATCH` | `/api/departments/:id/status` | Admin | Activate / deactivate department |
| `PATCH` | `/api/departments/:id/queue-status` | Admin | Pause / resume department queue |

### Tokens & Queues
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/tokens` | Patient | Generate online virtual token |
| `POST` | `/api/tokens/walk-in` | Receptionist | Register walk-in & issue token |
| `GET` | `/api/tokens/my` | Patient | List patient's tokens + live metrics |
| `GET` | `/api/tokens/:id` | Authenticated (scoped) | View token + live queue position |
| `PATCH` | `/api/tokens/:id/cancel` | Patient / Receptionist | Cancel a `waiting` token |
| `GET` | `/api/queue/my-department` | Doctor | View assigned department queue |
| `GET` | `/api/queue/department/:departmentId` | Doctor / Receptionist / Admin | View department queue snapshot |
| `POST` | `/api/queue/call-next` | Doctor | Atomically call next waiting patient |
| `PATCH` | `/api/queue/tokens/:id/complete` | Doctor | Complete consultation |
| `PATCH` | `/api/queue/tokens/:id/skip` | Doctor | Skip waiting/active token |
| `PATCH` | `/api/queue/pause` | Doctor | Pause assigned department queue |
| `PATCH` | `/api/queue/resume` | Doctor | Resume assigned department queue |

### Admin Management
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/stats` | Admin | User, department & today's token stats |
| `GET` | `/api/admin/users` | Admin | List & search patients, doctors, receptionists |
| `POST` | `/api/admin/staff` | Admin | Create doctor or receptionist account |
| `PUT` | `/api/admin/staff/:id` | Admin | Update staff details & assignment |
| `PATCH` | `/api/admin/staff/:id/department` | Admin | Assign/reassign staff department |
| `PATCH` | `/api/admin/staff/:id/status` | Admin | Activate / deactivate staff account |

### Real-Time Socket.IO Event
* **Event:** `queue:updated`
* **Event Types (`eventType`):** `token:created_online`, `token:created_walk_in`, `token:cancelled`, `token:called`, `token:completed`, `token:skipped`, `queue:paused`, `queue:resumed`
* **Rooms:** `department:<departmentId>`, `admin:monitor`, and `user:<userId>` (JWT-authenticated on handshake; `department:subscribe` validates role & active token ownership).

---

## Manual Deployment Guide

### Local MongoDB vs. Production Cloud Database
* **Local Development:** Uses `MONGO_URI=mongodb://127.0.0.1:27017/queueless` against local MongoDB Community Server.
* **Production Deployment:** Local `127.0.0.1` is not reachable from cloud servers. You must provision a managed cloud database (such as **MongoDB Atlas**), configure a strong database user, allow your backend host's outbound IPs in **Network Access**, and set the `mongodb+srv://...` connection string in your hosting provider's `MONGO_URI` environment variable.

### Step 1: Managed MongoDB Setup
1. Create a MongoDB Atlas cluster and database user with read/write access to the `queueless` database.
2. Add your backend host's outbound IP addresses (or restricted network rule) to Atlas **Network Access**.
3. Copy the `mongodb+srv://` URI (URL-encoding any special characters in the password).

### Step 2: Backend Hosting (Render / Railway / VPS)
1. Deploy the `backend/` folder (`Build Command`: `npm install`, `Start Command`: `npm start`).
2. Do **not** hardcode `PORT`; the server automatically reads `process.env.PORT`.
3. Set environment variables in the host dashboard:
   * `NODE_ENV=production`
   * `MONGO_URI=<your-cloud-mongodb-srv-uri>`
   * `JWT_SECRET=<strong-random-64-char-secret>`
   * `JWT_EXPIRES_IN=7d`
   * `CLIENT_URL=<your-deployed-frontend-url>` (e.g., `https://queueless.vercel.app`)
4. Ensure WebSockets are enabled on your host so Socket.IO works seamlessly alongside REST.

### Step 3: Frontend Hosting (Vercel / Netlify)
1. Deploy the `frontend/` folder (`Build Command`: `npm run build`, `Output Directory`: `dist`).
2. `frontend/vercel.json` and `frontend/public/_redirects` are already included so refreshing deep routes (`/patient`, `/doctor`, `/admin`, `/login`) resolves cleanly to `index.html`.
3. Set the environment variable in the frontend host dashboard:
   * `VITE_API_BASE_URL=https://<your-backend-domain>/api`
4. Rebuild/redeploy the frontend after setting `VITE_API_BASE_URL` (Vite embeds `VITE_*` variables at build time).

### Step 4: Initialize Production Departments & Admin
Run these one-time commands against your production `MONGO_URI` (via your host's one-off shell or locally pointing temporarily to the production `MONGO_URI`):

```powershell
cd backend
npm run seed:departments
npm run bootstrap:admin
```

Once seeded and bootstrapped, open your deployed frontend URL, sign in as Admin, create your doctors/receptionists, and verify `GET https://<your-backend-domain>/api/health` returns `200 OK`.
