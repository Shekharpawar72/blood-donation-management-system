# VitalLink — Blood Donation Management System

A full-stack, production-oriented **Blood Donation Management System** built with the **MERN Stack (`MongoDB`, `Express.js`, `React.js`, `Node.js`)**, **Redis (`ioredis`)**, and **Socket.IO**.

VitalLink connects **Donors**, **Patients / Blood Seekers**, **Hospitals / Blood Banks**, and **Administrators** on one centralized clinical coordination platform to make emergency blood discovery, inventory tracking, and donation verification fast, reliable, and privacy-safe.

---

## Table of Contents
1. [Why This Project Exists](#1-why-this-project-exists)
2. [Tech Stack & Why Each Technology Was Used](#2-tech-stack--why-each-technology-was-used)
3. [System Architecture](#3-system-architecture)
4. [Complete Step-by-Step User Flows](#4-complete-step-by-step-user-flows)
   - [Public Portal & Forgot Password OTP Flow](#a-public-portal--otp-password-reset-flow)
   - [Patient / Blood Seeker Flow](#b-patient--blood-seeker-flow)
   - [Donor Flow](#c-donor-flow)
   - [Hospital / Blood Bank Flow](#d-hospital--blood-bank-flow)
   - [Administrator Flow & How Admin Access Works](#e-administrator-flow--how-admin-access-works)
5. [Smart Blood Donor Matching Algorithm](#5-smart-blood-donor-matching-algorithm)
6. [How Redis Is Used (Keys, TTL, Caching & Fallback)](#6-how-redis-is-used-keys-ttl-caching--fallback)
7. [Security & Privacy Features](#7-security--privacy-features)
8. [Project Folder Structure](#8-project-folder-structure)
9. [REST API Reference](#9-rest-api-reference)
10. [Local Setup Guide (VS Code + Windows)](#10-local-setup-guide-vs-code--windows)
11. [Testing & Verification](#11-testing--verification)

---

## 1. Why This Project Exists

During medical emergencies, patients and hospitals often rely on fragmented phone calls, unverified social media posts, or manual spreadsheets to find compatible blood donors or check blood bank stock. This causes critical delays, exposes donor phone numbers publicly, and lacks accountability.

**VitalLink solves this by providing:**
- Automated **RBC blood group compatibility** and **nearby donor matching**.
- **Donor contact privacy** (phone/email are never shown publicly; shared only after explicit donor acceptance and consent).
- **Real-time Socket.IO alerts** backed by persistent MongoDB notification history.
- **Per-hospital blood inventory** with batch expiry alerts, low-stock alerts, and stock audit transactions.
- **Single-use QR-verified appointments** that prevent duplicate donations and automatically issue digital donation certificates.

---

## 2. Tech Stack & Why Each Technology Was Used

| Layer | Technology | Why It Is Used |
| :--- | :--- | :--- |
| **Frontend UI** | React.js (Vite), Tailwind CSS, React Router DOM, Lucide Icons | Fast SPA routing, role-protected dashboards, clean responsive healthcare UI (`#C62828` / `#FFFFFF` / `#F8FAFC`). |
| **HTTP & Realtime Client** | Axios, Socket.IO Client | Automatic JWT header attachment via Axios interceptors and live WebSocket notifications without page polling. |
| **Backend Server** | Node.js, Express.js | Scalable MVC + Service REST API architecture with clean middleware separation. |
| **Primary Database** | MongoDB + Mongoose ODM | Persistent source of truth for all users, medical profiles, requests, inventory, appointments, donations, and `2dsphere` geospatial queries. |
| **In-Memory Cache & Store** | Redis (`ioredis`) | Sub-millisecond OTP TTL storage, read-heavy query caching, rate-limiting counters, and logged-out JWT blacklisting. |
| **Security & Validation** | JWT, `bcryptjs`, `express-validator` | Stateless authentication, salted password hashing, strict RBAC, and request input validation. |
| **Email & QR Utilities** | `nodemailer`, `qrcode` | Free Gmail SMTP delivery for 6-digit password reset OTPs and scannable single-use QR passes for appointments. |

---

## 3. System Architecture

```text
+-------------------------------------------------------------------------+
|                     FRONTEND (React + Vite - Port 5173)                 |
|  Public Portal + 4 Protected Dashboards (Donor, Patient, Hospital, Admin)|
|  Axios (REST + JWT)  <------------------------>  Socket.IO Client       |
+------------------------------------+------------------------------------+
                                     |
                                     v
+------------------------------------+------------------------------------+
|                    BACKEND (Node + Express - Port 5000)                 |
|  - Routes & express-validator                                           |
|  - Auth, RBAC & Redis Rate-Limit Middleware                             |
|  - Controllers -> Services (Matching, Redis, Email, Notifications)      |
|  - Socket.IO Server (Authenticated user:<id> & role:<role> rooms)       |
+-------------------+----------------------------------+------------------+
                    |                                  |
     Mongoose ODM   |                                  |  ioredis Client
                    v                                  v
+-------------------+--------------+   +---------------+------------------+
|     MongoDB (Primary Database)   |   |    Redis (In-Memory Layer)       |
| - User, Donor, Hospital          |   | - otp:* (5-min TTL + cooldown)   |
| - BloodRequest (2dsphere geo)    |   | - cache:* (donors, banks, stats) |
| - Inventory, Appointment         |   | - ratelimit:* (brute-force guard)|
| - Donation, Notification         |   | - jwt_blacklist:* & reset_token:*|
| - DonationCamp, EligibilityConfig|   | - Safe fallback if Redis offline |
+----------------------------------+   +----------------------------------+
```

---

## 4. Complete Step-by-Step User Flows

### A. Public Portal & OTP Password Reset Flow
Anyone visiting the website without logging in can:
1. **Home Page (`/`):** View live platform statistics (`GET /api/admin/public-stats`), inspect live blood group stock, and interactively check RBC compatibility for all 8 blood groups.
2. **Search Blood (`/search-blood`):** Filter available donors by blood group, city, and compatible/exact match mode. Donor names, blood groups, and donation counts are shown; **phone numbers and emails remain hidden**.
3. **Available Blood Banks (`/blood-banks`):** View all admin-verified hospitals/blood banks and their live blood-group-wise stock.
4. **Forgot Password (`/forgot-password`):**
   - **Step 1:** Enter registered email → backend stores a SHA-256 hashed 6-digit OTP in Redis (5-minute TTL) and sends it via Gmail SMTP (`nodemailer`).
   - **Step 2:** Enter the 6-digit OTP → Redis verifies and deletes the OTP, returning a single-use `resetToken`.
   - **Step 3:** Submit new password → `resetToken` is consumed and the password is updated in MongoDB (`bcryptjs`).

---

### B. Patient / Blood Seeker Flow
1. **Register / Login:** Register with role `Patient / Seeker` at `/register` (or log in as demo patient) → redirected to `/dashboard/patient`.
2. **Create Blood Request:**
   - Open **"Create Blood Request"** tab.
   - Fill Patient Name, Blood Group (`A+` to `O-`), Units Required, Urgency (`Critical`, `High`, `Normal`), Hospital Name, Contact Phone, City, Coordinates, and Reason.
   - Submit → Backend runs the **Smart Matching Algorithm**, stores matched donors, and immediately pushes real-time alerts to those donors.
3. **Track Matches & Contact Privacy:**
   - Open **"Active Requests"** → click **"Track Matches"** to view matched donors and distances.
   - While a donor's status is `Pending`, their contact stays masked.
   - Once a donor clicks **Accept**, their phone/email becomes visible to the requester (if donor consent is enabled) and a live Socket.IO alert arrives.
4. **Expand Radius / Close Request:**
   - If more donors are needed, click **"Expand Radius"** (`POST /api/requests/:id/expand`) to double the search radius and notify the next batch of nearby donors.
   - Once blood is arranged, click **"Mark Fulfilled"** or **"Cancel Request"**.

---

### C. Donor Flow
1. **Register / Login:** Register with role `Donor` and provide Blood Group, Age (`18–65`), Weight (`>= 45 kg`), Gender, Hemoglobin, City, and Coordinates → redirected to `/dashboard/donor`.
2. **Manage Availability:** On the **Overview** tab, toggle **"Mark Available to Donate" / "Pause Availability"** anytime (`PUT /api/donors/availability`).
3. **Respond to Blood Requests:**
   - Receive real-time Socket.IO alerts when a compatible nearby request is created.
   - In **Overview** or **Blood Requests**, click **Accept** or **Decline** (`PUT /api/requests/:id/respond`).
4. **Book Appointment & Get QR Pass:**
   - Go to **"Appointments & QR"** (or click **"Book Appointment"** on an accepted request).
   - Pick a verified hospital, date, and time slot → backend prevents duplicate bookings and generates a unique **`appointmentCode`** (`APT-XXXX`), cryptographic **`qrToken`**, and scannable **QR Pass**.
5. **At the Hospital & Post-Donation:**
   - Present the QR Pass at the hospital blood bank counter.
   - After the hospital verifies the QR, the donor automatically receives:
     - A **`DONATION_COMPLETED`** real-time notification.
     - An updated **`totalDonations`** count and **`nextEligibleDate`** (**+90 days** cooldown).
     - A downloadable **Donation Certificate** (`CERT-YYYY-XXXX`) under **"Donations & Certificates"**.
6. **Donation Camps & Profile:** Register for upcoming hospital blood drives and update medical/location profile under **"Profile & Camps"**.

---

### D. Hospital / Blood Bank Flow
1. **Register & Verification Gate:**
   - Register at `/register` as `Hospital / Bank` with Registration Number, License Number, Address, City, and State.
   - Account starts with `verificationStatus: 'pending'`. **Hospitals cannot log in until an Admin approves them.**
2. **Manage Blood Inventory (`/dashboard/hospital` → Blood Inventory):**
   - Add blood stock batches with Blood Group, Component Type (`Whole Blood`, `Packed RBC`, `Platelets`, `Plasma`), Batch Number, Units, and Expiry Date.
   - Use `+1` / `-1` quick adjustments (`PUT /api/inventory/:id`). Negative stock is strictly blocked.
   - Inspect **History** on any batch to view every `ADD`, `ISSUE`, `DONATION`, or `ADJUSTMENT` audit log.
   - View **Low-Stock Alerts** (`<= 5 units`) and **7-Day Expiry Alerts** on the Overview tab.
3. **Scan / Verify Donor QR Code (`QR Verification` tab):**
   - When a donor arrives for an appointment, paste the scanned QR JSON payload (or enter `Appointment Code` + `QR Token`) and click **"Verify QR & Complete Donation"** (`POST /api/appointments/verify-qr`).
   - Backend atomically verifies `sha256(qrToken)` and sets `qrTokenUsed: true` so the QR can never be reused.
   - Automatically records the `Donation`, updates the donor's 90-day cooldown, issues the certificate, increments linked request fulfillment, and adds a new 35-day blood batch to the hospital's inventory.
4. **Urgent Requests & Donation Camps (`Requests & Camps` tab):**
   - Broadcast urgent ward/hospital blood requests to trigger smart donor matching.
   - Schedule public Blood Donation Camps for donors to register.

---

### E. Administrator Flow & How Admin Access Works
1. **Why Admin Cannot Register Publicly:**
   - For security, `/api/auth/register` strictly blocks `admin` registration (`validators/index.js`).
   - Admins are created via the backend seed script (`npm run seed`) or directly in MongoDB (`users` collection → set `role: "admin"`).
2. **Admin Dashboard (`/dashboard/admin`):**
   - **Overview & Verification:** View platform totals (users, donors, patients, verified hospitals, requests, donations, stock) and **Approve / Reject** pending hospital registrations (`PUT /api/admin/hospitals/:id/verify`).
   - **User Management:** Filter users by role or search by name/email/city, and **Block / Unblock** suspicious accounts (`PUT /api/admin/users/:id/block`).
   - **Analytics & Requests:** View monthly donation aggregations, requests by blood group, and recent blood requests.
   - **Eligibility Rules:** Live-configure minimum/maximum donor age, minimum weight, gender-specific hemoglobin minimums, cooldown days, and search radius limits (`PUT /api/admin/eligibility`) — immediately invalidating Redis config cache.

---

## 5. Smart Blood Donor Matching Algorithm

Implemented in `backend/services/matchingService.js` and `backend/utils/bloodCompatibility.js`:

1. **Blood Group Compatibility (All 8 RBC Groups):**
   - `O-` → receives from `O-` *(universal RBC donor)*
   - `O+` → receives from `O+`, `O-`
   - `A-` → receives from `A-`, `O-`
   - `A+` → receives from `A+`, `A-`, `O+`, `O-`
   - `B-` → receives from `B-`, `O-`
   - `B+` → receives from `B+`, `B-`, `O+`, `O-`
   - `AB-` → receives from `A-`, `B-`, `AB-`, `O-`
   - `AB+` → receives from all 8 groups *(universal RBC recipient)*
2. **Eligibility Filtering:** Checks `isAvailable: true`, active/unblocked user status, age (`18–65`), weight (`>= 50 kg`), hemoglobin threshold, and `nextEligibleDate <= now`.
3. **Geospatial + Haversine Sorting:** Queries donors within radius via MongoDB `2dsphere` (`$centerSphere`), calculates exact great-circle distance in km using the **Haversine formula**, and sorts nearest-first.
4. **Progressive Radius Expansion:** Automatically expands radius (`25 km → 50 km → 100 km`) if initial matches are insufficient.

> **Clinical Disclaimer:** Automated matching identifies potential donors only. Final donor screening and transfusion cross-matching must always be confirmed by qualified medical professionals.

---

## 6. How Redis Is Used (Keys, TTL, Caching & Fallback)

MongoDB remains the primary persistent database; Redis (`bdms:` prefix) handles fast temporary/cached state in `backend/services/redisService.js`:

| Feature | Redis Key Pattern | Purpose & TTL |
| :--- | :--- | :--- |
| **OTP Storage** | `bdms:otp:<purpose>:<email>` | Stores SHA-256 hashed 6-digit OTP (`300s` TTL) + attempt counter (max 5 attempts). Deleted after verification. |
| **OTP Resend Cooldown** | `bdms:otp:cooldown:<purpose>:<email>` | Prevents OTP email spam (`60s` TTL). |
| **Reset Session Token** | `bdms:reset_token:<sha256>` | Single-use password reset token after OTP verification (`600s` TTL). |
| **Read Caching** | `bdms:cache:donors:*`, `bdms:cache:hospitals:*`, `bdms:cache:stats:*`, `bdms:cache:config:eligibility` | Caches donor search, public blood banks, stats, and eligibility config (`60s–300s` TTL). Invalidated automatically on writes via `SCAN` + `DEL`. |
| **Rate Limiting** | `bdms:ratelimit:<endpoint>:<ip/email>` | Atomic `INCR` + `EXPIRE` counters protecting login, register, OTP, and request creation. |
| **JWT Logout Blacklist** | `bdms:jwt_blacklist:<sha256>` | Invalidates logged-out JWT tokens until their natural expiration time. |
| **Socket Presence** | `bdms:presence:user:<userId>` | Temporary active Socket ID tracking (`3600s` TTL). |

**Resilience:** If Redis becomes temporarily unavailable, `backend/config/redis.js` uses exponential reconnect backoff and `redisService.js` switches to safe fallbacks so the application remains stable without crashing.

---

## 7. Security & Privacy Features

- **Password Hashing:** `bcryptjs` (12 salt rounds by default).
- **JWT + Logout Invalidation:** Signed Bearer tokens checked against Redis blacklist on every authenticated request.
- **Role-Based Access Control (RBAC):** Route-level role checks (`donor`, `patient`, `hospital`, `admin`) + verified-hospital guard.
- **Socket.IO Authorization:** WebSocket connections require a valid, non-blacklisted JWT before joining rooms.
- **Donor Contact Privacy:** Public searches never expose phone numbers/emails; contact info is only shared after a donor accepts a specific request with consent.
- **Zero Secret Leakage:** OTPs, password hashes, JWT secrets, and Redis credentials are never returned in API responses or console logs.
- **Single-Use QR Tokens:** Atomic `findOneAndUpdate` on `{ qrTokenHash, qrTokenUsed: false }` prevents duplicate donation completion.

---

## 8. Project Folder Structure

```text
blood-donation-management-system/
├── .gitignore
├── docker-compose.yml
├── README.md
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── server.js
│   ├── config/
│   │   ├── db.js
│   │   └── redis.js
│   ├── controllers/
│   │   ├── adminController.js
│   │   ├── appointmentController.js
│   │   ├── authController.js
│   │   ├── donorController.js
│   │   ├── hospitalController.js
│   │   ├── inventoryController.js
│   │   ├── notificationController.js
│   │   └── requestController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── errorMiddleware.js
│   │   └── rateLimitMiddleware.js
│   ├── models/
│   │   ├── Appointment.js
│   │   ├── BloodRequest.js
│   │   ├── Donation.js
│   │   ├── DonationCamp.js
│   │   ├── Donor.js
│   │   ├── EligibilityConfig.js
│   │   ├── Hospital.js
│   │   ├── Inventory.js
│   │   ├── Notification.js
│   │   └── User.js
│   ├── routes/
│   ├── services/
│   │   ├── emailService.js
│   │   ├── matchingService.js
│   │   ├── notificationService.js
│   │   └── redisService.js
│   ├── sockets/
│   │   └── socketHandler.js
│   ├── tests/
│   │   ├── core.test.js
│   │   ├── redis.integration.js
│   │   └── routes.test.js
│   ├── utils/
│   │   ├── apiResponse.js
│   │   ├── bloodCompatibility.js
│   │   └── seed.js
│   └── validators/
│       └── index.js
└── frontend/
    ├── index.html
    ├── package.json
    ├── tailwind.config.js
    ├── postcss.config.js
    ├── vite.config.js
    ├── public/images/
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── index.css
        ├── components/
        │   ├── common/
        │   └── dashboard/
        ├── context/
        ├── hooks/
        ├── layouts/
        ├── pages/
        │   ├── admin/
        │   ├── donor/
        │   ├── hospital/
        │   ├── patient/
        │   └── public/
        ├── routes/
        ├── services/
        └── utils/
```

---

## 9. REST API Reference

| Module | Method & Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| **Health** | `GET /api/health` | Public | Server, MongoDB, and Redis health status |
| **Auth** | `POST /api/auth/register` | Public | Register Donor, Patient, or Hospital |
| | `POST /api/auth/login` | Public | Authenticate & receive JWT |
| | `GET /api/auth/me` | Authenticated | Current user & linked profile |
| | `POST /api/auth/logout` | Authenticated | Blacklist JWT in Redis |
| | `POST /api/auth/forgot-password` | Public | Generate OTP in Redis & send via Gmail SMTP |
| | `POST /api/auth/verify-otp` | Public | Verify OTP & issue resetToken |
| | `POST /api/auth/reset-password` | Public | Consume resetToken & update password |
| **Donors** | `GET /api/donors` | Public/Auth | Search compatible donors (cached, contact masked) |
| | `GET /api/donors/me/dashboard` | Donor | Donor stats, alerts, appointments, history |
| | `PUT /api/donors/profile` | Donor | Update medical/location profile |
| | `PUT /api/donors/availability` | Donor | Toggle availability status |
| | `GET /api/donors/:id` | Public/Auth | Donor details (contact only when authorized) |
| **Requests** | `POST /api/requests` | Patient, Verified Hospital | Create blood request + smart matching + alerts |
| | `GET /api/requests` | Authenticated | Role-filtered blood requests |
| | `GET /api/requests/:id` | Authenticated | Detailed request & matched donor statuses |
| | `PUT /api/requests/:id/respond` | Donor | Accept or Reject blood request |
| | `PUT /api/requests/:id/status` | Requester, Admin | Update request status (`Fulfilled`, `Cancelled`, etc.) |
| | `POST /api/requests/:id/expand` | Requester, Admin | Expand search radius & notify next donors |
| | `GET /api/requests/nearby-donors` | Authenticated | Preview compatible nearby donors |
| **Hospitals** | `POST /api/hospitals/register` | Public | Register hospital (awaits admin verification) |
| | `GET /api/hospitals` | Public | Verified blood banks with stock summary (cached) |
| | `GET /api/hospitals/dashboard` | Verified Hospital | Stock, alerts, requests, appointments, donations |
| | `PUT /api/hospitals/profile` | Verified Hospital | Update hospital details |
| | `GET /api/hospitals/camps` | Public | Upcoming blood donation camps |
| | `POST /api/hospitals/camps` | Verified Hospital | Create a donation camp |
| | `POST /api/hospitals/camps/:id/register` | Donor | Register for a donation camp |
| **Inventory** | `POST /api/inventory` | Verified Hospital | Add blood stock batch |
| | `GET /api/inventory` | Verified Hospital, Admin | View inventory, low-stock & expiry alerts |
| | `PUT /api/inventory/:id` | Verified Hospital, Admin | Adjust stock with negative-stock guard |
| | `DELETE /api/inventory/:id` | Verified Hospital, Admin | Remove inventory batch |
| **Appointments** | `POST /api/appointments` | Donor | Book slot & generate single-use QR pass |
| | `GET /api/appointments` | Donor, Hospital, Admin | List appointments |
| | `PUT /api/appointments/:id/status` | Donor, Hospital, Admin | Cancel / update non-completed appointment |
| | `POST /api/appointments/verify-qr` | Verified Hospital | Verify QR once, complete donation, update stock |
| | `GET /api/appointments/donations/history` | Donor, Hospital | Donation history records |
| | `GET /api/appointments/donations/:id/certificate` | Donor, Hospital, Admin | Donation certificate payload |
| **Notifications** | `GET /api/notifications` | Authenticated | User's notifications + unread count |
| | `PUT /api/notifications/:id/read` | Authenticated | Mark single notification read |
| | `PUT /api/notifications/read-all` | Authenticated | Mark all notifications read |
| **Admin** | `GET /api/admin/public-stats` | Public | Live homepage counts & group stock (cached) |
| | `GET /api/admin/dashboard` | Admin | Platform metrics & pending hospital queue |
| | `GET /api/admin/users` | Admin | Search & filter all users |
| | `PUT /api/admin/users/:id/block` | Admin | Block or unblock a user |
| | `PUT /api/admin/hospitals/:id/verify` | Admin | Approve or reject a hospital |
| | `GET /api/admin/analytics` | Admin | Monthly donations & blood group aggregations |
| | `GET /api/admin/eligibility` | Admin | Fetch current eligibility rules |
| | `PUT /api/admin/eligibility` | Admin | Update eligibility & matching rules |

---

## 10. Local Setup Guide (VS Code + Windows)

### Prerequisites
- **Node.js** (v18+ / v24 LTS)
- **Docker Desktop** *(for local MongoDB & Redis)* — OR free **MongoDB Atlas** + **Redis Cloud** accounts.

### Step 1: Configure Environment Files
In the project root (`blood-donation-management-system`):
```powershell
copy backend\.env.example backend\.env
```
*(Optional for deployment)* Create `frontend\.env`:
```env
VITE_API_BASE_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
VITE_APP_NAME=VitalLink Blood Donation System
```

#### Optional: Enable Real Gmail OTP Emails (`backend/.env`)
To receive real 6-digit Forgot-Password OTP emails on Gmail:
1. Enable **2-Step Verification** in your Google Account → create a free **App Password**.
2. Set these in `backend/.env`:
   ```env
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=your_gmail@gmail.com
   SMTP_PASS=your_16_char_app_password
   SMTP_FROM=VitalLink Blood Network <your_gmail@gmail.com>
   ```

### Step 2: Start MongoDB & Redis
Open **Docker Desktop**, then run in the project root:
```powershell
docker compose up -d
```

### Step 3: Install, Seed & Start Backend (Terminal 1)
```powershell
cd backend
npm install
npm run seed
npm run dev
```

### Step 4: Install & Start Frontend (Terminal 2)
```powershell
cd frontend
npm install
npm run dev
```
Open **`http://localhost:5173`** in your browser.

### Seeded Demo Credentials (`Password123!`)
| Role | Email | Notes |
| :--- | :--- | :--- |
| **Admin** | `admin@vitallink.org` | Approves pending hospitals & configures rules |
| **Hospital (Verified)** | `hospital@vitallink.org` | Metro Central Blood Bank with preloaded stock |
| **Donor** | `donor@vitallink.org` | `O-` donor with matched alert & donation history |
| **Patient** | `patient@vitallink.org` | Has an active `A+` blood request |

---

## 11. Testing & Verification

### Backend Unit & API Tests
```powershell
cd backend
npm test
```
Tests blood group compatibility, Haversine distance, donor medical eligibility, Redis fallback OTP/rate-limiting/JWT blacklist, email service checks, and Express auth/validation guards.

### Live Redis Integration Test *(requires running Redis)*
```powershell
cd backend
npm run test:redis
```

### Frontend Production Build Check
```powershell
cd frontend
npm run build
```
