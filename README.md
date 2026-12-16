# UniRide

## Run locally with MongoDB

Prerequisites: Node.js/npm and Docker Desktop installed and running. From the project root, run:

```powershell
npm install
npm run local
```

The local launcher starts MongoDB in Docker with a persistent data volume, generates private JWT and first-admin settings in `backend/.env.local`, then starts both the API and Vite frontend. It prints the initial admin email and generated password in the terminal; save them. Open `http://localhost:5173`.

The initial admin is created only when the MongoDB database does not already contain an admin. Public student applications remain pending until approved. Drivers and additional admins are provisioned by an administrator.

To stop the API and frontend, press `Ctrl+C`. MongoDB remains running and keeps its data. Stop it with `docker compose stop mongodb`; restart the application with `npm run local`. Do not remove the Compose volume unless you intend to erase the local database.

The local database listens only on `127.0.0.1`. For a hosted MongoDB deployment, configure `MONGODB_URI`, `JWT_SECRET`, `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_PASSWORD`, `BOOTSTRAP_ADMIN_NAME`, and `CLIENT_ORIGIN` in a private environment file instead.

## Presentation demo

`npm run local` enables demo mode and seeds fictional sample accounts, transport records, seat plans, notifications, payment review records, journeys, and saved chat conversations. Seeding is repeatable and only inserts records that are not already present. To seed a configured database manually, run `npm run seed:demo`.

The demo sign-in panel can fill the sample email (enter the account's password separately):

| Role | Email |
| --- | --- |
| Student | `demo.ayesha@iobm.edu.pk` |
| Driver | `demo.usman@iobm.edu.pk` |
| Admin | `admin@iobm.edu.pk` (or configure `VITE_DEMO_ADMIN_EMAIL`) |

Existing demo account passwords are never reset by seeding. To create missing fictional student or driver accounts, configure `DEMO_ACCOUNT_PASSWORD` privately in the backend environment; it is bcrypt-hashed before storage. If an administrator already exists, demo seeding reuses that administrator for sample record references rather than creating another admin account. Never use a real user's password as the demo account password.

Chat history and new messages use authenticated HTTP requests; there is no Socket.IO connection or live message push. Bus map markers use predefined sample locations and do not require GPS. On Render, set `DEMO_MODE=true` on the API service to seed the demo database at startup.

## Render configuration

- API Web Service: repository root, build command `npm ci`, start command `npm start`.
- Frontend Static Site: root directory `frontend`, build command `npm ci && npm run build`, publish directory `dist`.
- API environment: `MONGODB_URI`, `JWT_SECRET`, `CLIENT_ORIGIN`, and optionally `DEMO_MODE=true` plus private `DEMO_ACCOUNT_PASSWORD` to create missing sample accounts. Render provides `PORT`.
- Frontend build environment: optional `VITE_API_URL`; the production build defaults to the UniRide Render API. Set `VITE_DEMO_ADMIN_EMAIL` if the intended demo administrator email differs from `admin@iobm.edu.pk`.
- Add a Static Site rewrite from `/*` to `/index.html` so direct React Router URLs resolve.

Use MongoDB Atlas for the public API. The local Docker volume is not available to Render; migrate it to Atlas if you want to retain its records.
