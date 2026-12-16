# CarePoint Hospital Management System

A MERN starter project demonstrating JWT authentication and role-based access control for **doctor**, **receptionist**, and **patient** accounts.

## Features

- React + Vite frontend with role selection and login.
- Express REST API with MongoDB/Mongoose.
- Password hashing with bcrypt (12 salt rounds).
- JWT authentication with expiry and role checks.
- Protected React routes and protected backend dashboard APIs.
- Public signup is disabled. The receptionist creates patient accounts and doctor accounts, which require approval.
- Receptionist-only administration for patient and doctor accounts, including doctor approval.
- Duplicate-email, invalid-credential, pending-account, invalid-token and expired-token handling.
- Postman collection included.

## Requirements

- Node.js 18 or newer
- MongoDB Community Server running locally, or a MongoDB Atlas connection string
- npm

## 1. Configure the backend

```bash
cd backend
npm install
```

Copy `.env.example` to `.env` and edit the values. Use a long random `JWT_SECRET` (at least 32 characters) and a strong, private receptionist password. Set `ADMIN_MOBILE` to a number that can receive MSG91 SMS OTPs.

For SMS login OTP, set `MSG91_AUTH_KEY` and `MSG91_WIDGET_ID` in `backend/.env`. The widget must be active in MSG91 and configured to send a 4-digit OTP. The backend uses MSG91 Widget [Send OTP](https://docs.msg91.com/otp-widget/send-otp-1.openapi.yml) and [Verify OTP](https://docs.msg91.com/otp-widget/verify-otp.openapi.yml) APIs; keep these values server-side and never add them to frontend environment variables.

```bash
npm run seed:receptionist
npm run dev
```

The API starts at `http://localhost:5000`. Check `http://localhost:5000/api/health`.

## 2. Configure the frontend

Open a second terminal:

```bash
cd frontend
npm install
```

Copy `.env.example` to `.env` if you need to change the API URL, then run:

```bash
npm run dev
```

Open the Vite URL, normally `http://localhost:5173`.

## 3. Test the roles

1. Run `npm run seed:receptionist` to create or update the single fixed receptionist account from `ADMIN_EMAIL`, `ADMIN_PASSWORD` and `ADMIN_MOBILE` in `backend/.env`.
2. Sign in through the Receptionist portal. Receptionist access includes staff and hospital administration.
3. From the receptionist dashboard, create doctor accounts and patient accounts; approve or decline pending doctors from the Staff or Directory tab.
4. Doctors and patients use their own role-specific dashboards after the receptionist creates their accounts.

## API reference

| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/health` | Public |
| POST | `/api/auth/register` | Disabled (403) |
| POST | `/api/auth/login` | Public |
| GET | `/api/auth/me` | Any approved logged-in user |
| GET | `/api/dashboard/doctor` | Doctor |
| GET | `/api/dashboard/receptionist` | Receptionist |
| GET | `/api/dashboard/patient` | Patient |
| GET | `/api/admin/pending-users` | Receptionist |
| PATCH | `/api/admin/users/:id/approve` | Receptionist (doctors only) |

Protected API requests must include `Authorization: Bearer <token>`.

## Security notes before production

This is an educational starter, not a production-ready hospital system. Before handling real patient data:

- Use HTTPS and preferably move JWTs from localStorage to secure, HttpOnly, SameSite cookies with CSRF protections.
- Add email verification, password reset, stronger password policy, account lockout, audit logging and token revocation/rotation.
- Restrict CORS to trusted origins and use a managed secrets store.
- Add input schemas, request logging and monitoring.
- Implement least-privilege permissions and audited administrative approval.
- Add privacy, consent, retention, backup and applicable healthcare-data compliance controls.
- Never commit `.env`, admin credentials, real patient information or production secrets to GitHub.

## GitHub

From the project root:

```bash
git init
git add .
git commit -m "Build hospital management system with JWT and RBAC"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/hospital-management-system.git
git push -u origin main
```

Replace the URL with your own GitHub repository URL.

## Screenshots

Run the app and capture:
- Landing page and role selection.
- Patient signup and successful patient dashboard.
- Invalid login error.
- Pending doctor/receptionist approval message.
- A patient token attempting to access the doctor API (expected HTTP 403).
- Expired or invalid token response (expected HTTP 401).

Save screenshots in a `screenshots/` folder before committing if your instructor requires them.
