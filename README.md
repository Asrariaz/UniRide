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

Demo seeding never changes an admin account. Without `DEMO_ACCOUNT_PASSWORD`, existing account passwords and active states are left unchanged, while missing demo accounts cannot be created. When the private variable is configured, the seeder bcrypt-hashes it for missing demo accounts and synchronizes only the seeded student/driver accounts after their role, name, and student/driver ID match the demo fixture. It will not rewrite unrelated accounts. An existing administrator is reused for sample record references rather than creating another admin account.

Chat history and new messages use authenticated HTTP requests; there is no Socket.IO connection or live message push. Bus map markers use predefined sample locations and do not require GPS. On Render, set `DEMO_MODE=true` on the API service to seed the demo database at startup.

## Render configuration

- API Web Service: repository root, build command `npm ci`, start command `npm start`.
- Frontend Static Site: root directory `frontend`, build command `npm ci && npm run build`, publish directory `dist`.
- API environment: `MONGODB_URI`, `JWT_SECRET`, `CLIENT_ORIGIN`, `DEMO_MODE=true`, and private `DEMO_ACCOUNT_PASSWORD` on Render to provision/synchronize the demo student and driver credentials. Render provides `PORT`. The seeder runs during API startup when `DEMO_MODE=true`.
- Frontend build environment: optional `VITE_API_URL`; the production build defaults to the UniRide Render API. Set `VITE_DEMO_ADMIN_EMAIL` to the admin email confirmed by `npm run auth:verify-demo` (default: `admin@iobm.edu.pk`).
- From the Render service Shell, run `npm run seed:demo` to safely seed the configured production database, then `npm run auth:verify-demo`. The verifier reports only account existence, expected role, active state, and whether the configured demo password matches; it never prints password hashes or secret values. If an existing demo admin's password does not match, do not overwrite it; use that admin's already-established credentials or have its owner manage it through the normal account process.
- Add a Static Site rewrite from `/*` to `/index.html` so direct React Router URLs resolve.

Use MongoDB Atlas for the public API. The local Docker volume is not available to Render; migrate it to Atlas if you want to retain its records.
