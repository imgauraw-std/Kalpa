# Kalpa

### A Version Control and Rollback System for Structured Data

Kalpa is a full-stack web application that allows users to create, manage, track, compare, and restore previous versions of structured records.

Instead of permanently overwriting data, Kalpa maintains version snapshots and provides a rollback mechanism that restores historical data while preserving the existing version history.

## Features

- **User Authentication:** Secure registration and login using JWT and bcrypt password hashing.
- **Record Management:** Create, view, update, and soft-delete records.
- **Version Control:** Automatically create snapshots when records are created or updated.
- **Version History:** View previous versions of individual records.
- **Version Comparison:** Identify added, removed, and modified fields between two versions.
- **Rollback:** Restore an older snapshot while creating a new version.
- **Audit Logs:** Track important activities, including CREATE, UPDATE, DELETE, and ROLLBACK.
- **Pagination:** Retrieve records and audit logs in manageable pages.
- **Optimistic Concurrency Control:** Prevent updates based on outdated record versions.

## Technology Stack

| Layer             | Technologies           |
| ----------------- | ---------------------- |
| Frontend          | React 18, React Router |
| Styling           | Tailwind CSS 4         |
| Build Tool        | Vite 6                 |
| Backend           | Node.js, Express 5     |
| Database          | MongoDB, Mongoose      |
| Authentication    | JWT, bcryptjs          |
| API Communication | Fetch API              |

## How Rollback Works

Suppose a record contains the following information:

| Version |  Salary |
| ------- | ------: |
| v1      | ₹20,000 |
| v2      | ₹30,000 |
| v3      | ₹40,000 |

If a user rolls back to v1, Kalpa creates a new version rather than deleting existing versions.

The resulting history becomes:

| Version |  Salary | Description      |
| ------- | ------: | ---------------- |
| v1      | ₹20,000 | Original         |
| v2      | ₹30,000 | Updated          |
| v3      | ₹40,000 | Updated          |
| v4      | ₹20,000 | Restored from v1 |

This approach preserves the complete history of changes.

## Project Structure

```text
Kalpa/
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middlewares/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── validators/
│   │   ├── app.js
│   │   └── server.js
│   └── package.json
│
└── README.md
```

## Getting Started

### Prerequisites

- Node.js
- npm
- MongoDB connection string

### 1. Clone the repository

```bash
git clone <YOUR_REPOSITORY_URL>
cd Kalpa
```

### 2. Configure the backend

```bash
cd server
npm install
```

Create your backend environment file:

```bash
cp .env.example .env
```

Open `server/.env` and configure:

- `MONGODB_URI`: Your MongoDB connection string.
- `JWT_SECRET`: A strong, randomly generated secret.
- `CLIENT_URL`: Your frontend origin (default: `http://localhost:5173`).

### 3. Start the backend

```bash
npm run dev
```

The backend will run on:

`http://localhost:8000`

Health check:

`http://localhost:8000/api/health`

### 4. Configure the frontend

Open another terminal:

```bash
cd client
npm install
```

Create your frontend environment file:

```bash
cp .env.example .env
```

### 5. Start the frontend

```bash
npm run dev
```

Open the local URL provided by Vite in your browser.

## API Endpoints

All record and audit endpoints require JWT authentication.

### Authentication

| Method | Endpoint             | Description         |
| ------ | -------------------- | ------------------- |
| POST   | `/api/auth/register` | Register a user     |
| POST   | `/api/auth/login`    | Authenticate a user |
| GET    | `/api/auth/me`       | Get current user    |

### Records

| Method | Endpoint                               | Description              |
| ------ | -------------------------------------- | ------------------------ |
| POST   | `/api/records`                         | Create a record          |
| GET    | `/api/records`                         | Get all records          |
| GET    | `/api/records/:id`                     | Get a specific record    |
| PATCH  | `/api/records/:id`                     | Update a record          |
| DELETE | `/api/records/:id`                     | Soft-delete a record     |
| GET    | `/api/records/:id/versions`            | Get version history      |
| GET    | `/api/records/:id/versions/:versionId` | Get a specific version   |
| GET    | `/api/records/:id/compare`             | Compare versions         |
| POST   | `/api/records/:id/rollback/:versionId` | Restore an older version |

### Audit Logs

| Method | Endpoint          | Description    |
| ------ | ----------------- | -------------- |
| GET    | `/api/audit-logs` | Get audit logs |

Pagination can be requested using query parameters such as `page` and `limit` on supported endpoints.

## Security and Data Integrity

- Passwords are hashed using bcryptjs.
- Environment variables and credentials must remain private and must never be committed to Git.
- Protected routes use JWT authentication.
- Records and audit logs are scoped to the authenticated user.
- Updates use expected version numbers to detect stale changes.
- Deletion is implemented as a soft delete.
- Historical snapshots are preserved during rollback.
- Database transactions are used for important multi-document operations.

## Future Improvements

- File versioning and rollback.
- More advanced version-history visualization.
- Automated backend and frontend testing.
- Improved collaboration and user permissions.

## Author

Developed as a full-stack JavaScript project to explore version control concepts, database snapshots, rollback mechanisms, and audit logging.

---

**Kalpa — Track changes. Compare versions. Roll back with confidence.**
