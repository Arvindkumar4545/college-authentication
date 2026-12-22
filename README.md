# College Event Management

A React/Vite frontend and Express/MongoDB API for college event discovery, student registration, and role-based event management.

## Requirements

- Node.js 18 or newer
- A MongoDB Atlas cluster

## Configure MongoDB Atlas and the API

Create `backend/.env` with:

```env
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>/<database>
JWT_SECRET=<a-long-random-secret>
PORT=5000
```

In Atlas, allow the backend's network address and create a database user with access to the application database. Keep `.env` private.

Start the backend:

```powershell
cd backend
npm install
npm run dev
```

## Start the frontend

In another terminal:

```powershell
cd frontend
npm install
npm run dev
```

The frontend defaults to `http://localhost:5000/api`. Set `VITE_API_URL` in the frontend environment if the API is hosted elsewhere.

## Accounts and access

Student, organizer, and administrator accounts use separate login forms at `/login/student`, `/login/organizer`, and `/login/admin`. The selected account type must match the user's actual role.

Students can register at `/register/student`. Organizer and administrator registration is restricted to administrators; their account forms are available from the administrator dashboard. Public registration always creates a student account. To bootstrap the first administrator, register a student account and change that user's `role` to `admin` in the Atlas Data Explorer (`users` collection). Afterward, administrators can create privileged accounts and manage roles:

- `GET /api/auth/users`
- `POST /api/auth/users` with `{ "name": "...", "email": "...", "password": "...", "role": "organizer" }` or `"admin"`
- `PATCH /api/auth/users/:id/role` with `{ "role": "organizer" }`, `"student"`, or `"admin"`

Administrators can manage every event and grant organizers access to specific events with `PUT /api/events/:id/organizers` and `{ "organizerIds": ["<organizer-user-id>"] }`. Organizers can manage events they created or have been authorized to manage.

## Main API features

- `POST /api/auth/register` and `POST /api/auth/login` use bcrypt password hashes and JWT authentication.
- `GET /api/events` supports `search`, `category`, `date`, `type=upcoming|past`, and `status` filters.
- Authenticated organizers and administrators can create, update, and cancel events.
- Students can register for events, see their own registrations at `GET /api/registrations/my`, and cancel permitted registrations with `DELETE /api/registrations/:id`.
- Authorized event managers can inspect attendee lists and registration counts at `GET /api/events/:id/registrations`; `search` filters attendee name or email.

Event registrations enforce deadlines, event status, duplicate prevention, and seat capacity. Capacity reservations use MongoDB transactions, supported by MongoDB Atlas replica sets.
