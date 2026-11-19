# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Frontend for **Vetalia**, a veterinary client portal for pet owners ("Portal de tutores"). React 19 + TypeScript + Vite, routing via `react-router-dom` v7. All UI copy, comments and route paths are in **Spanish** — keep new text consistent with that.

## Commands

Package manager is **pnpm** (`pnpm-lock.yaml`).

- `pnpm install` — install dependencies
- `pnpm dev` — Vite dev server with HMR
- `pnpm build` — type-check (`tsc -b`) then production build to `dist/`
- `pnpm lint` — ESLint (flat config in `eslint.config.js`)
- `pnpm preview` — serve the production build

There is no test runner configured. `pnpm build` is the type-check gate; `tsconfig.app.json` enables `noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax` (use `import type` for type-only imports) and `erasableSyntaxOnly` (no `enum`s or parameter properties).

## Architecture

- `src/main.tsx` imports the global styles (`styles/tokens.css`, then `styles/global.css`) and mounts `App`, which only renders `RouterProvider`.
- **Two areas by role** (`RequireAuth roles=[…]`; wrong role → `homeFor(role)` in `lib/session.ts`): the tutor area (CLIENTE, `AppShell`, routes below) and the **staff area** under `/personal` (VETERINARIO, ADMIN; `components/layout/StaffShell` with the Figma side menu). Login redirects with `homeFor` (staff → `/personal/panel`). Staff screens live in `features/staff`; `/personal/agenda` shows a vet's day (`GET /agendaCita/veterinarian`, 7 calls for the week strip) and changes status (`PATCH /agendaCita/{id}/status`, status ids looked up by text from `/selectors/All`, transitions mirrored in `allowedTransitions`). An ADMIN must pick the vet (`medicoId`). The staff area does not mount `AppDataProvider`. The agenda reads `?fecha=YYYY-MM-DD` and shows a `location.state.notice`.
- **Reception booking** (`/personal/citas/nueva`, `NewAppointmentPage`): search owners with `GET /clients?q=` (staff only, `features/staff/clientsApi.ts`), pick one of their active pets (`listPets` works for staff on any client), vet, service, date/time (reuses the tutor `DateStrip`/`TimeSlots` and booking styles). A vet defaults to their own agenda (matched by name in the vet selector). On success it returns to `/personal/agenda?fecha=…&medico=…`.
- **Owners for staff** (`/personal/tutores`, `/personal/tutores/:id`): search/list (`GET /clients`, toggle inactive), contact details via the shared `features/profile/ClientForm` (`staff` prop for third-person texts; also used by Mi perfil), activate/deactivate (ADMIN only, `PATCH /clients/{id}/status`), and the owner's pets with the shared `PetFormDialog` (takes `clientId` + `onSaved`). "Nueva cita" from the record opens `/personal/citas/nueva?tutor=id` with the owner preselected.
- **Temporary passwords (CIT-06):** staff register owners with "Nuevo tutor" (`POST /clients`, email lowercased as username) and can reset a forgotten password (`POST /clients/{id}/password/reset`). Both return `passwordTemporal` **only once**; `CredentialsDialog` shows it with a copy button. The login returns `cambiarPassword`; while true, `RequireAuth` only allows `/cambiar-contrasena` (`ChangePasswordPage`, `PUT /clients/{id}/password`, any role, also linked from both menus). Requires backend `sql/CIT-06_alta_propietarios.sql` (and CIT-07/08/09 for cancel reasons, schedules and the inbox).
- **Team (vets, ADMIN only)** (`/personal/equipo`, `TeamPage`, `VetFormDialog`, `vetsApi.ts`): list (toggle inactive), create a vet with username + initial password (the admin types it or uses "Generar"; shown once in `CredentialsDialog`), edit contact details (phone is required by the backend even though seed vets have none), activate/deactivate. "Equipo" only appears in the menu for ADMIN and the page redirects anyone else to the agenda.
- **Reports (RF-12)** (`/personal/reportes`, `ReportsPage`, `reportsApi.ts`; VETERINARIO sees only own data, ADMIN can filter by vet): stat tiles + single-series horizontal bars (appointments by status in fixed order, attentions by vet ranked) + attended-pets table, period presets/custom (max 366 days), CSV export (`;` + BOM for Excel). Bars use `--color-chart` (#0b8a72), validated with the dataviz palette script; the brand `--color-primary` fails its chroma floor for chart marks.
- **Staff home panel** (`/personal/panel`, `PanelPage`, from the Figma "Panel principal"): today's tiles by status, quick actions, today's pending appointments, "Ahora en recepción" (next pending) and, for ADMIN, "Tu equipo hoy" (one agenda call per active vet).
- **Clinical record for staff** (`/personal/mascotas/:id`, RF-10): `features/history/PetHistoryView` is shared by the tutor (`variant="tutor"`, `/mis-mascotas/:id`) and staff (`variant="staff"`); pet data comes from the history response itself (`mascota`). Linked from the agenda, panel, owner record, attention page and reports.
- Dev note: after editing `router.tsx`, Vite HMR keeps the old router instance, so client-side links to new routes fall through to `*`; reload the page.
- **Available slots (CIT-08):** `TimeSlots` takes `vetId` + `date` and asks `GET /agendaCita/availability` (free `HH:mm` slots, without taken/past ones, plus `duracionMinutos`, reported via `onDuration` for the summaries). Used by tutor booking/rescheduling and reception booking; changing the vet or day clears the time. No hardcoded clinic hours or closed Sundays remain. `APPOINTMENT_MINUTES` (30) is only the fallback for end times.
- **Schedules (CIT-08)** (`/personal/horarios`, `SchedulesPage`, `schedulesApi.ts`): weekly ranges of the clinic or a vet (`GET/PUT /schedules[?medicoId=]`, `diaSemana` 1 = Monday; a vet's ranges replace the clinic's only on days that have ranges; `[]` returns the vet to the clinic schedule). ADMIN edits (client-side check for start < end and no overlaps) and sets the appointment length (`PUT /parameters/duracion_cita_minutos`, 5–240); vets only view.
- **Cancel reason (CIT-07):** `CancelDialog` sends `motivo` (preset reasons or free text); `motivoCancelacion` is shown on cancelled appointment cards, in the cancellation reminder and in the staff agenda.
- **Clinical attention** (`/personal/atencion/:id?fecha=…`, `features/staff/AttentionPage.tsx` + `clinicalApi.ts`): only the assigned VETERINARIO, for pending appointments dated today or earlier (so vets don't get an "Atendida" button — registering sets it; ADMIN does). Saves the attention once, then each treatment/vaccine with its `atencionId`; if some fail, the attention stays locked and only the pending rows are retried. A confirmation dialog warns that clinical records cannot be edited or deleted. The side panel shows the pet's previous history.
- Dev users: tutors register normally; vets `laura.gomez` / `carlos.perez` (backend `sql/DEV_usuarios_veterinarios.sql`); admin `demo`.
- `src/app/router.tsx` — single `createBrowserRouter` route table. Public: `/acceso` (login), `/registro`. Private client area (wrapped in `RequireAuth` + `AppDataProvider`, rendered inside `components/layout/AppShell`): `/inicio`, `/mis-citas`, `/reservar`, `/mis-citas/:id/modificar`, `/notificaciones`. Add new pages here.
- **Session:** `RequireAuth` mounts `SessionProvider` (`app/SessionContext.tsx`); use `useSession()` for `user`, numeric `clientId`, `tutor` (UI shape) and `logout`. Never read the sample `tutor` from `mock.ts`.
- **Data integration status:** `app/AppDataContext.tsx` holds client-area state, loaded with its `useRemoteList` helper. **Pets** (`features/pets/petsApi.ts`; `pets` = active, `allPets` = incl. inactive; look up with `useAppData().petById`) and **appointments** (`features/appointments/appointmentsApi.ts`: list, book, reschedule, cancel; vets from `/selectors/All`) come from the API. Still sample data in `src/data/mock.ts`: clinic name/phone/hours and the `services` catalog (used only to build the free-text `descripcion` and show an indicative price).
- **Notifications (CIT-09):** `app/InboxContext.tsx` (`InboxProvider`, mounted for both areas in `router.tsx`, around `AppDataProvider` for tutors and `StaffShell` for staff) loads the saved inbox (`GET /notifications` → `{noLeidas, items}`, `features/notifications/inboxApi.ts`), marks read (`PATCH /notifications/{id}/read`, `/read-all`) and opens the SSE channel (`?token=`; events `cita-creada`, `cita-cancelada`, `cita-reprogramada`). On each event it shows the shared `LiveToast`, reloads the inbox and dispatches the window event `APPOINTMENTS_CHANGED` (`useAppointmentsChanged` reloads the tutor's appointments and the staff agenda). The tutor feed (`AppDataContext.notifications`) = saved notices + reminders derived from appointments/vaccines (`notifications.ts`, read state in `localStorage`; a derived cancellation is dropped when the inbox already has it). Per-type preferences (`GET/PUT /notifications/preferences`) are in the shared `NoticePreferences`. Staff see their inbox at `/personal/avisos` (`StaffNoticesPage`, menu badge).
- Appointment statuses are recognised by `estado_cita.descripcion` text (`features/appointments/status.ts`), never by id. Only pending ones (Programada/Confirmada/Reprogramada) dated today or later can be rescheduled or cancelled. Rescheduling can only change date, time and vet; an empty vet means "keep the current one" (no `medicoId` sent).
- `GET /agendaCita/list` includes `mascotaId`, `mascotaNombre`, `medicoId` and `nombreVeterinario` (vet fields `null` when unassigned), so no per-appointment detail request is needed. Use `petById(a.petId, a.petName)` so the appointment's own pet name is the fallback.
- The backend answers "no pets"/"no appointments" with an error (code `6615` + message) instead of an empty list; `listPets`/`listAppointments` map those messages to `[]`.
- Dates: use `todayIso()`/`nowTime()` from `utils/date.ts` (real local date); send `toApiDate`/`toApiTime` (`yyyyMMdd`/`HHmmss`), parse with `fromApiDate`/`fromApiTime`.
- `/mis-mascotas` (pets CRUD) and `/mi-perfil` (profile, `features/profile`) have no Figma design; they reuse the existing components and the generic `components/ui/Dialog`.
- **Clinical history** (`features/history`): `/mis-mascotas/:id` shows a pet's attentions, treatments and vaccines from `GET /clinicalHistory/pets/{id}` — read-only for tutors (only vets record it; Ley 576 de 2000). A 403 (pet of another client) shows a message without retry. Vaccine reminders come from `GET /clinicalHistory/vaccines/upcoming` and feed the notifications ("Cuidados").
- **Profile email is read-only on purpose:** web users log in with their email as `username`, and `PUT /clients/{id}` updates `email` but not `username`, so changing it would break login. The form re-sends the current email. After saving, `useSession().updateUser` refreshes the header and the stored session.
- `src/features/<feature>/` — feature-scoped pages, styles and logic (e.g. `features/auth/` holds `LoginPage`, `RegisterPage`, a shared `AuthForm.module.css`, and `validation.ts`).
- `src/components/ui/` — reusable presentational primitives (`Button`, `TextField`, `Checkbox`, `Logo`, `Icon`), each with a co-located `*.module.css`.
- `src/components/layout/` — page shells. `AuthLayout` provides the hero side panel, the top-right prompt/link, and the footer; auth pages pass their form as children.

### Conventions

- Named exports for components (only `App` is a default export).
- Styling uses **CSS Modules** plus design tokens defined as CSS custom properties in `src/styles/tokens.css` (`--color-*`, `--space-*`, `--radius-*`, `--font-sans`). Use tokens rather than hard-coded values. The current token values are estimates from Figma screenshots and are meant to be replaced with the real Figma variables.
- Icons: `Icon` renders single-path 24×24 stroke SVGs from an inline `paths` map; add a new icon by adding an entry there (the `IconName` type updates automatically). No icon library is used.
- `TextField` extends native input props, wires up `label`/`aria-invalid`/`aria-describedby` via `useId`, and automatically adds a show/hide toggle when `type="password"`.
- Forms are uncontrolled: read values with `FormData` in the submit handler, validate with helpers from the feature's `validation.ts`, and store per-field error messages in state passed to `TextField`'s `error` prop. Forms use `noValidate` so custom validation runs instead of the browser's.
- API calls go through `apiRequest` in `src/lib/api.ts`, which adds the Bearer token and throws `ApiError` (with the backend's user-facing message) whenever `responseCode !== "0000"`. Feature-level calls live next to the feature (e.g. `features/auth/authApi.ts`).
- Session (token, expiry, `InfoUser`) is stored by `src/lib/session.ts` in `localStorage` when "Recordarme" is checked, otherwise `sessionStorage`. Private routes are guarded by `RequireAuth` (`src/app/RequireAuth.tsx`).
- `Button` fits its content by default; pass `block` for full width. `ButtonLink` is the router-link variant.

## Backend is read-only

Never edit the backend repo from here — another session develops it. When the frontend needs a backend change, write it up for the user to pass on.

## Backend

The API is being developed in parallel at `../../BACKEND/proyectoIntegradorBackendd` (Spring Boot, port 8080, has its own `CLAUDE.md` — read it before integrating). Key facts for the frontend:

- All routes are under `/integrador/...`. In dev, `vite.config.ts` proxies `/integrador` to `http://localhost:8080`, so the frontend calls relative paths; for production set `VITE_API_URL`. The backend needs its PostgreSQL database running to start.
- Every response is an envelope `{ responseCode, responseDesc, responseObj }`. Business errors come back with **HTTP 200** — check `responseCode === "0000"` for success, not the HTTP status. Only 401 (code `6618`) and 403 (`6619`) use real status codes.
- `POST /integrador/login` takes `{ username, password }` and returns `token` + `expiresIn` (seconds) at the top level, user info (`InfoUser`, incl. `role`: ADMIN / VETERINARIO / CLIENTE) in `responseObj`. Send `Authorization: Bearer <token>` on every other call (the SSE endpoint `/integrador/notifications/connection` takes `?token=` instead).
- `POST /integrador/register` requires `nombre, apellido, direccion, telefono, email, username, password` (password 8–72 chars).
- Users registered from the web use their **email (lowercased) as `username`**, so the login form's "email" field is sent as `username`. Staff accounts created in the backend may have usernames without `@`; those are sent unchanged. The register form's English field names (`firstName`, `phone`, `address`…) are mapped to the Spanish DTO in `RegisterPage`.
- `/register` returns no token, so the register page logs in right after a successful registration.
