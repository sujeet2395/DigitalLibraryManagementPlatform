# Repository Guidelines

## Project Structure & Modules

The repository contains a Spring Boot API in `backend/`, an Angular single-page app in `frontend/`, Docker Compose configuration in `infra/`, architecture and data-model notes in `docs/`, and UI references in `enterprise_digital_library_screens/`. Backend Java code is organized by domain under `backend/src/main/java/com/digital/library/` (such as `library/`, `auth/`, and `marketplace/`); backend tests belong in `backend/src/test/`. Frontend routes and shared services live under `frontend/src/app/`, with page components in `pages/`, static files in `src/assets/`, and browser tests in `frontend/e2e/`.

## Build, Test, and Run

- `cd frontend; npm install; npm start` installs dependencies and runs Angular at `http://localhost:4200`.
- `cd frontend; npm run build` creates the Angular production build.
- `cd frontend; npm test` runs the configured Karma unit-test target; `npm run test:e2e` runs Playwright tests (the config starts the frontend server).
- `cd backend; mvn test` runs Java tests; `mvn package` builds the backend artifact. Java 21 is required.
- `cd infra; docker compose up --build` starts the containerized stack.

## Coding Style & Naming

Follow existing patterns: two spaces in TypeScript/JSON, four spaces in Java, Angular standalone components named `*-page.component.ts`, and services named `*.service.ts`. Keep Java classes in their domain packages and use PascalCase for types and camelCase for members. There is no configured lint or formatter script; match nearby formatting and keep domain logic with its module.

## Testing Guidelines

Use JUnit/Spring Boot tests under `backend/src/test/java`; name test classes `*Tests.java`. Add frontend unit tests as `*.spec.ts` and browser scenarios as `*.spec.ts` under `frontend/e2e/`. Run the relevant Maven or npm test command above when changing that area. Playwright tests should isolate API behavior with route mocks where appropriate.

## Commits & Pull Requests

Existing Git subjects are brief, descriptive summaries without a consistent prefix. Use a clear action-oriented subject, for example `Add library availability filter`. A pull request should explain the user-visible or API change, list verification commands and results, link related issues when available, and include screenshots for UI changes.

## Configuration & Security

Keep credentials and machine-specific settings out of commits. Review `backend/src/main/resources/application.yml` and environment configuration before changing defaults; use local environment variables for secrets. Do not commit generated build output such as `frontend/dist/` or test artifacts.
