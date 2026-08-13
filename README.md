# [APP_NAME] — Task Management

Production-oriented monorepo for a secure To-Do / Task Management app.

- **client/** — React Native (Expo) frontend for Android, iOS, and Web
- **server/** — Node.js + Express + TypeScript REST API
- **server/supabase/migrations/** — PostgreSQL schema + Row Level Security

Replace `[APP_NAME]` via `EXPO_PUBLIC_APP_NAME` (and `app.json` if desired). Do not commit secrets.

## Features

- Email/username + password auth (Supabase Auth via backend)
- Session restore, protected navigation, secure logout
- Task CRUD, notes, complete/uncomplete, delete with confirmation
- Dashboard stats, filters, empty/loading/error states
- RLS user isolation, rate limiting, validation, sanitized errors

## Quick start

### 1. Configure Supabase

1. Create a Supabase project.
2. Run `server/supabase/migrations/001_initial_schema.sql` in the SQL Editor.
3. Copy Project URL, anon key, and service role key from Project Settings → API.

### 2. Backend

```bash
cd server
cp .env.example .env
# Edit .env with your Supabase values and a strong JWT_SECRET
npm install
npm run dev
```

API default: `http://localhost:3001`

### 3. Frontend

```bash
cd client
cp .env.example .env
# Set EXPO_PUBLIC_API_URL (use your LAN IP for physical devices)
# Set EXPO_PUBLIC_APP_NAME to your product name
npm install
npx expo start
```

- Press `a` for Android, `i` for iOS simulator, `w` for web.

## Environment variables

### Backend (`server/.env`)

| Variable | Purpose |
|----------|---------|
| `PORT` | API port |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_ANON_KEY` | Public anon key (server-side auth helpers) |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role (server only — never ship to client) |
| `JWT_SECRET` | App secret (≥16 chars) |
| `CORS_ORIGIN` | Allowed origins (`*` or comma-separated) |

### Frontend (`client/.env`)

| Variable | Purpose |
|----------|---------|
| `EXPO_PUBLIC_API_URL` | Backend base URL |
| `EXPO_PUBLIC_APP_NAME` | Display name (defaults to `[APP_NAME]`) |

## Scripts

| Location | Command | Description |
|----------|---------|-------------|
| server | `npm run dev` | Start API with hot reload |
| server | `npm run build` | Compile TypeScript |
| server | `npm start` | Run compiled API |
| server | `npm test` | Run API/unit tests |
| client | `npx expo start` | Start Metro / Expo |
| client | `npm run web` | Web |
| client | `npm test` | Client unit tests |
| client | `npm run lint` | Typecheck |

## Builds

### Android

```bash
cd client
npx expo prebuild --platform android
npx expo run:android
# or EAS: npx eas build -p android
```

### iOS (macOS + Xcode)

```bash
cd client
npx expo prebuild --platform ios
npx expo run:ios
# or EAS: npx eas build -p ios
```

### Web

```bash
cd client
npm run web
# static export:
npm run build:web
```

For Android/iOS devices, set `EXPO_PUBLIC_API_URL` to your machine's LAN IP (not `localhost`).

## API

| Method | Path | Auth |
|--------|------|------|
| POST | `/api/auth/register` | No |
| POST | `/api/auth/login` | No |
| POST | `/api/auth/logout` | Yes |
| GET | `/api/auth/me` | Yes |
| GET/POST | `/api/tasks` | Yes |
| GET/PUT | `/api/tasks/:id` | Yes |
| PATCH | `/api/tasks/:id/complete` | Yes |
| DELETE | `/api/tasks/:id` | Yes |

Identity is taken only from the validated Bearer access token — never from client-supplied user IDs.

## Security notes

- Service role key stays on the server only.
- Passwords never stored in AsyncStorage/SecureStore or the tasks tables.
- Sessions use Expo SecureStore on native and AsyncStorage on web (tokens only).
- RLS policies restrict `profiles` / `tasks` to `auth.uid()`.
- Helmet, CORS, rate limits, Zod validation, centralized error sanitization.
