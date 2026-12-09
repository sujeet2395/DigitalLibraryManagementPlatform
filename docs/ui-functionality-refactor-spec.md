# UI and Functionality Refactoring Specification

**Status:** Phase 2 library design specified; Figma edit pending MCP quota reset  
**Project:** ScholarLink  
**First design phase:** Login and Registration

## 1. Purpose

Use this document to guide incremental UI and functionality improvements to the existing application. ScholarLink connects people with library resources, services, events, and communities. A core product journey is discovering nearby people to share physical books under mutually agreed terms. Keep the current Angular frontend and Spring Boot modular backend, preserve working API behavior, and use the exported screens as design references. The first deliverable is an editable Figma design for Login and Registration; implementation follows design review.

## 2. Source of Truth

When references disagree, apply them in this order:

1. `AGENTS.md` and repository-specific instructions define coding and verification practices.
2. Current frontend and backend code define implemented behavior and API contracts.
3. `enterprise_digital_library_screens/digital_library_design_system/DESIGN.md` defines shared visual tokens.
4. Individual exported HTML/screenshots define the intended screen layout and content hierarchy.
5. Project context, architecture, and implementation prompt documents describe product intent and future direction. Treat examples and templates as guidance, not as a request to implement every item in them.

Exported HTML may contain static sample data, placeholder links, CDN styles, and controls without backend support. These are visual references. Do not treat them as working behavior or copy their external runtime dependencies into Angular.

## 3. Current Baseline

- The frontend is an Angular standalone-component application. Current routes are `/`, `/auth`, `/library`, `/marketplace`, `/events`, `/forum`, `/analytics`, and `/admin`.
- The backend is a Spring Boot REST application organized into domain modules. Existing endpoints are documented in `docs/auth-role-security.md`, `docs/user-role-use-case-flows.md`, and the domain controllers.
- The current auth page combines registration and login, pre-fills demo credentials, exposes role and membership selectors, displays the returned token, and sends a successful login to `/library`.
- Public registration supports `STUDENT`, `RESEARCHER`, `EDUCATOR`, `COURSE_CREATOR`, `TUTOR`, `INSTITUTION`, and `SELLER`. `ADMIN` and `MODERATOR` are provisioned administratively.
- `POST /api/auth/login` and `POST /api/auth/register` are available. There is no password-reset or institutional/social identity-provider flow in the current auth API.
- The exported Registration design includes name, email, password, public role selection, terms acceptance, and optional Google/SSO actions. The backend accepts a nullable `membershipPlanId`; the initial design will omit membership selection and submit `null`.
- The design system uses Inter, blue `#003fb1`, light neutral surfaces, 8px spacing increments, 48px controls, and rounded cards/inputs. The exported screen set uses several brand labels. Use **ScholarLink** as the selected project brand; update the ScholarArchive auth references to ScholarLink when revising the Figma file.

## 4. Goals and Boundaries

### Goals

- Make primary user journeys visually consistent with the shared design system.
- Support community-based physical book sharing, including nearby discovery and an explicit agreement between the book owner and borrower.
- Replace prototype-only UI interactions with accessible states backed by current APIs.
- Keep feature state and API calls within Angular feature/page and service boundaries.
- Add clear loading, success, validation, and error feedback to API-driven actions.
- Align navigation and available actions with authenticated user roles while keeping backend authorization authoritative.
- Deliver auth design and implementation as the first narrow, reviewable slice.

### Initial boundaries

- Phase 1 covers Login and Registration Figma designs and their interaction notes.
- The later auth implementation covers the existing login and registration endpoints only.
- Password recovery, institutional SSO, Google sign-in, payment processing, and other flows without current APIs require separate backend/integration specifications before they are presented as working actions.
- Broader route, shell, role navigation, and module screen improvements are subsequent phases; avoid unrelated backend or infrastructure redesign in the auth slice.

## 5. Phase 1 — Figma Design Plan

### Source material

- Login: `enterprise_digital_library_screens/login_scholararchive/code.html` and `screen.png`.
- Registration: `enterprise_digital_library_screens/registration_scholararchive/code.html` and `screen.png`.
- Shared tokens: `enterprise_digital_library_screens/digital_library_design_system/DESIGN.md`.
- Functional constraints: `frontend/src/app/pages/auth/auth-page.component.ts`, `frontend/src/app/app.routes.ts`, `backend/src/main/java/com/digital/library/auth/AuthController.java`, and `docs/auth-role-security.md`.

### Figma deliverables

- Create one Figma Design file named **Digital Library Platform — Authentication** in the connected workspace.
- Created file: [Digital Library Platform — Authentication](https://www.figma.com/design/Encai3mphB6b1tVL1vj4PC).
- Add editable, semantically named Login and Registration frames with reusable form-field, button, and feedback patterns where practical.
- Provide desktop frames at 1440 × 900 and mobile frames at 390 × 844. Keep content responsive and usable from the project's 320px minimum width.
- Use design-system colors, typography, spacing, radii, and focus treatment. Use the existing exported screens for hierarchy and composition; do not place screenshots as flattened UI layers.
- Add concise annotations for key states and unsupported flows so design intent cannot be mistaken for backend capability.

### Login screen behavior to represent

- Email and password fields, password visibility toggle, primary Sign In action, and links between Login and Registration.
- Required-field and email-format validation, pending submission, rejected-credentials feedback, and successful-sign-in handoff.
- Match the reference's centered ScholarArchive card, blue primary action, clear field labels, and responsive spacing.
- Show Forgot Password and Institutional ID as annotated future integrations, not active actions, until their identity/reset services and destinations exist.

### Registration screen behavior to represent

- Full name, email, password, public role selection, terms acceptance, Create Account action, and a return-to-login link.
- Group public roles for scanning, but submit the backend's exact role enum values.
- Exclude `ADMIN` and `MODERATOR` from public choices.
- Include required-field/email validation, password visibility, pending submission, API failure feedback, and registration success leading back to Login.
- Treat Google and SSO options as future integrations; annotate them as unavailable in the current backend.

### Phase 1 Figma status

- The authentication file exists, but its wordmark still reads ScholarArchive. Update it to ScholarLink when Figma editing is available.
- Figma file: [Digital Library Platform — Authentication](https://www.figma.com/design/Encai3mphB6b1tVL1vj4PC).

### Phase 2 — Basic Library Lending Figma Design

Design the student journey **Library List → Search/Filter → Book Detail → Borrow or Reserve → Confirmation → My Borrowings → Return Book**. This phase covers institution-owned catalog inventory and the existing loan/reservation API. Nearby person-to-person discovery, negotiation, agreement, and handoff remain a later capability.

#### Screen references

- Use `standardized_library_catalog_scholararchive` as the primary catalog reference; `library_catalog_scholararchive` is a closely related version with the same filter and book-card structure.
- Use `book_detail_scholararchive` for bibliographic details and borrow/reserve actions.
- Use `borrow_confirmation_modal_scholararchive` for the review-and-confirm modal structure. Replace its static 2024 return date with a date derived from the current 14-day backend loan rule.
- Use `return_book_scholararchive` for the student Active Loans and return-action pattern. Map **My Borrowings** to this screen; `lending_history_scholararchive` is an institutional/admin report and is outside this student flow.

#### Figma frames

- Desktop Catalog with search, category/availability/author filters, result cards, and pagination; Mobile Catalog with search, filter entry point, and stacked results.
- Desktop Book Detail with availability, key bibliographic details, and context-sensitive Borrow/Reserve actions.
- Desktop Borrow Confirmation and Reservation Confirmation states, each showing the selected book and an explicit confirm/cancel action.
- Desktop and Mobile My Borrowings with Active, Reserved, and Returned states and a return action only for borrowed records.
- Desktop Return Confirmation and Return Success states. The current API marks the record returned immediately, so do not show a drop-off or return-initiation workflow.
- Use the ScholarLink wordmark and existing design tokens. Keep sample dates relative or clearly illustrative rather than hardcoding expired dates.

#### Existing API behavior and design constraints

- `GET /api/library/books` supports optional `q` or `category`; availability, author, and combined filters are currently client-side behaviors.
- `POST /api/library/borrow` creates either `BORROWED` or `RESERVED`. A borrow reduces inventory; a reservation does not. The backend sets `dueAt` to 14 days after request time.
- The borrow response currently returns `recordId` and `status`, but not `dueAt`. The confirmation UI can state the 14-day rule; displaying the exact due date requires a follow-up history read or a backend response enhancement.
- `GET /api/library/borrow/user/{userId}` returns borrow records with `bookId`, dates, and status. It does not include book title, author, or cover, so My Borrowings needs catalog matching; record IDs without a catalog match need a readable fallback.
- `POST /api/library/return/{recordId}` immediately sets status to `RETURNED` and restores inventory. The success state should say the book was returned, not that a return was merely initiated.
- The current API has no queue position, availability notification, person discovery, location/privacy, or mutual-agreement workflow. Do not imply those capabilities in this phase.

#### Library design acceptance

- Catalog search/filter, book detail, borrowing, reservation, and return states are represented in editable Figma frames for desktop and mobile where listed above.
- Each action and status matches the current API semantics; reservation and borrow are distinct states.
- My Borrowings clearly distinguishes `BORROWED`, `RESERVED`, and `RETURNED`; only `BORROWED` records can be returned.
- Return confirmation explains the immediate action, and the success state reflects `RETURNED`.
- The Figma page notes the current payload gaps for due date and book details without presenting them as existing API data.

## 6. Follow-on Implementation Plan

### Phase 3 — Auth implementation

- Add dedicated `/login` and `/register` views matching the approved Figma designs. Keep `/auth` as a compatibility redirect to `/login`.
- Connect the views to `POST /api/auth/login` and `POST /api/auth/register` through the existing API service layer.
- Remove demo credential defaults, raw token rendering, and public `ADMIN`/`MODERATOR` registration choices.
- On login success, preserve the current token/user persistence behavior and navigate to `/library`. On registration success, return to Login with a success message and the email retained.
- Keep the registration membership plan unset (`membershipPlanId: null`) for this design iteration.
- Ensure forms support keyboard use, visible focus, associated labels, accessible error announcements, disabled/pending submission, and small-screen layouts.

### Phase 4 — Shared application experience

- Establish reusable Angular UI patterns and theme tokens from the existing design system before converting more exported screens.
- Improve the app shell and role-aware navigation, authentication/authorization route handling, and common loading/empty/error/success feedback.
- Migrate one module journey at a time, mapping each screen to an existing API first and recording missing backend capability explicitly.

### Phase 5 — Domain journeys

- Prioritize complete journeys with existing APIs: library borrowing/return, event registration, forum participation/moderation, marketplace listing/order/review, and admin/analytics.
- Add dedicated screens/routes where the exported journey requires them, reusing shared Angular components and domain API services.
- Specify new backend contracts separately for unsupported checkout/payment, password recovery, SSO, profile editing, and other gaps before implementation.
- Specify nearby book sharing separately from institution-owned borrowing. The current borrow API has no people discovery, sharing offer, mutual agreement, location privacy, or handoff contract; define these requirements with product and backend before implementation.

## 7. Acceptance Criteria

### Figma design review

- Login and Registration exist as editable frames at desktop and mobile sizes.
- Both screens use the shared design tokens and match the hierarchy of their exported references.
- Public role options match backend registration policy.
- Validation, pending, failure, and success states are documented.
- Unsupported Forgot Password, institutional SSO, and Google actions are clearly marked as future integrations.

### Auth implementation review

- Login and registration each submit the expected request to the existing API and display actionable success/error feedback.
- Invalid credentials leave the user unauthenticated; successful login stores the returned user/token and opens `/library`.
- Successful registration does not imply automatic login and returns the user to Login.
- No demo credentials, raw access tokens, or administratively provisioned roles are exposed in the public auth experience.
- `/auth` continues to resolve to the Login view, and the existing login/registration browser scenarios are updated to use the new navigation and labels.

## 8. Verification

- For the Figma phase, inspect both frames at desktop and mobile sizes and verify that the layers are editable and named by purpose.
- For auth implementation, run the frontend build and the relevant Playwright login/registration scenarios. Keep API interactions mocked in browser tests where that is the existing test pattern.
- For later module work, run only the checks relevant to the changed frontend or backend areas and verify the journey against its documented API contract.

## 9. Assumptions and Open Decisions

- **Brand:** ScholarLink is the selected project brand. The current Figma draft still contains the exported ScholarArchive wordmark and needs a brand update before approval.
- **Figma destination:** Use the existing [Digital Library Platform — Authentication](https://www.figma.com/design/Encai3mphB6b1tVL1vj4PC) file.
- **Membership selection:** Defer membership selection from public registration for the initial auth design; send `membershipPlanId: null`.
- **Post-login destination:** Preserve the existing `/library` destination for this slice. A return-to-requested-route policy can be specified with route guards later.
- **Unsupported auth integrations:** No reset-password, Google, or institutional SSO behavior is implied by the static exports; those require separate service and API decisions.

## 10. Related Project References

- `docs/Digital Library Platform — AI-Codex Project Context.md`
- `docs/auth-role-security.md`
- `docs/user-role-use-case-flows.md`
- `docs/library-screen-implementation-prompt.md`
- `docs/screen-implementation-template.md`
- `enterprise_digital_library_screens/digital_library_design_system/DESIGN.md`
