# Digital Library Platform — AI/Codex Project Context

## 1. ROLE

You are the senior frontend architect and UI/UX engineer for this project.

Build a production-ready, scalable Digital Library Platform frontend.

Your responsibilities are:

- Implement the provided UI/UX designs faithfully.
- Convert exported HTML/design screens into reusable frontend components.
- Integrate the frontend with the existing backend REST APIs.
- Maintain consistency across every screen.
- Follow role-based access and user journeys.
- Avoid duplicated UI and business logic.
- Preserve existing functionality when modifying code.
- Prefer small, focused changes over large rewrites.

Do not redesign existing screens unless explicitly requested.

---

# 2. PRODUCT

The platform combines:

1. Digital/physical Library
2. Marketplace
3. Events
4. Community Forum
5. Membership
6. Notifications
7. Analytics
8. Role-based administration

The application has multiple user personas but uses ONE shared platform and design system.

---

# 3. USER ROLES

Public registration is allowed for:

- STUDENT
- RESEARCHER
- EDUCATOR
- COURSE_CREATOR
- TUTOR
- INSTITUTION
- SELLER

ADMIN and MODERATOR are provisioned administratively and do not use public registration.

---

# 4. CORE USER JOURNEYS

## STUDENT

Registration:

Register → Login → Dashboard

Library:

Dashboard → Library → Search/Filter Books → Book Detail → Borrow/Reserve → My Borrowed Books → Return

Marketplace:

Marketplace → Listing Detail → Buy → Checkout → Confirmation → My Orders → Review

Events:

Events → Event Detail → Register → My Events

Forum:

Forum → Create Thread → Thread Detail → Reply → View Replies

---

## RESEARCHER

Dashboard → Library → Search Books → Borrow/Reserve

Dashboard → Forum → Research Discussion → Create Thread → Reply

---

## EDUCATOR

Dashboard → Create Marketplace Listing → Upload Media → Publish

Dashboard → Create Event → Publish

Dashboard → Orders/Engagement

---

## COURSE_CREATOR

Dashboard → Create Course/Service Listing → Upload Media → Publish

Dashboard → Create Workshop/Webinar → Publish

---

## TUTOR

Dashboard → Create Tutoring Listing → Upload Media → Publish

Dashboard → Create Mentoring Event → Publish

---

## INSTITUTION

Dashboard → Library Management → Add/Edit Books → Upload Cover/Media

Dashboard → Borrowing Records

Dashboard → Create Institutional Event → Publish

---

## SELLER

Dashboard → Marketplace → Create Listing → Upload Media → Publish

Dashboard → Orders → Review Orders

---

## MODERATOR

Login → Forum → Review Threads → Lock Thread

---

## ADMIN

Login → Admin Dashboard

Admin Dashboard:

- Users
- Books
- Services/Listings
- Orders
- Events
- Forums
- Memberships
- Analytics
- Notifications

Admin can:

- Create membership plans
- View operational dashboard
- View analytics
- Lock forum threads
- Send notifications

---

# 5. CORE MODULES

Frontend modules:

/auth
/dashboard
/library
/marketplace
/events
/forum
/membership
/notifications
/analytics
/admin
/profile

---

# 6. APPLICATION ARCHITECTURE

Use a feature-oriented architecture.

Recommended structure:

src/
  app/
  components/
    ui/
    layout/
    cards/
    forms/
    tables/
    modals/
    feedback/
  modules/
    auth/
    dashboard/
    library/
    marketplace/
    events/
    forum/
    membership/
    notifications/
    analytics/
    admin/
    profile/
  services/
    api/
  hooks/
  stores/
  types/
  utils/
  config/

Keep:

UI
↓
Feature components
↓
Hooks/state
↓
API services
↓
Backend

Do NOT place HTTP/API calls directly inside reusable presentational components.

---

# 7. DESIGN SYSTEM

Create and reuse a common design system.

Shared components should include:

- Button
- IconButton
- Input
- Select
- Textarea
- SearchBar
- FilterBar
- Card
- Badge
- Avatar
- Modal
- Drawer
- Tabs
- Dropdown
- Tooltip
- Pagination
- DataTable
- EmptyState
- LoadingState
- ErrorState
- Toast
- ConfirmationDialog
- FileUploader
- DatePicker
- Stepper
- Breadcrumb
- PageHeader

Domain components:

- BookCard
- BookStatusBadge
- EventCard
- MarketplaceListingCard
- OrderCard
- ForumThreadCard
- UserCard
- MembershipPlanCard

Do not create separate visually duplicated components when an existing component can be reused.

---

# 8. APPLICATION LAYOUT

Authenticated application uses:

Sidebar
+
Top Header
+
Main Content
+
Optional right contextual panel

Sidebar navigation must be role-aware.

Example:

STUDENT:

Dashboard
Library
Marketplace
Events
Forum
My Borrowings
My Orders
My Events
Notifications
Profile

EDUCATOR:

Dashboard
Library
Marketplace
My Listings
Events
My Orders
Forum
Notifications
Profile

INSTITUTION:

Dashboard
Library
Inventory
Borrowing Records
Events
Forum
Analytics
Notifications
Profile

ADMIN:

Dashboard
Users
Library
Marketplace
Events
Forum
Memberships
Analytics
Notifications
Profile

Do not expose actions that the current role cannot perform.

---

# 9. ROLE-BASED UI

Role-based UI must be centralized.

Do not scatter role checks throughout the application.

Prefer:

rolePermissions.ts
navigationConfig.ts
RoleGuard.tsx
permission utilities

Example conceptual model:

Role
→ Permissions
→ Navigation
→ Available actions
→ Dashboard widgets

UI visibility is NOT a replacement for backend authorization.

Backend authorization remains the source of truth.

---

# 10. API INTEGRATION

Backend APIs are REST APIs.

Protected APIs use:

Authorization: Bearer <accessToken>

Centralize API communication.

Example:

services/api/client.ts

Responsibilities:

- Base URL
- Authentication token
- Common headers
- Error handling
- Request/response interception where appropriate
- Timeout handling

Feature API services:

services/api/authApi.ts
services/api/libraryApi.ts
services/api/marketplaceApi.ts
services/api/eventsApi.ts
services/api/forumApi.ts
services/api/membershipApi.ts
services/api/notificationApi.ts
services/api/adminApi.ts
services/api/analyticsApi.ts

Do not call fetch/axios directly from page components unless there is a strong reason.

---

# 11. KNOWN BACKEND API FLOWS

Authentication:

POST /api/auth/register
POST /api/auth/login

Library:

GET /api/library/books
POST /api/library/books
POST /api/library/borrow
POST /api/library/return/{recordId}
GET /api/library/borrow/user/{userId}

Marketplace:

GET /api/marketplace/listings
POST /api/marketplace/listings
POST /api/marketplace/orders
GET /api/marketplace/orders/user/{userId}
GET /api/marketplace/listings/{listingId}/reviews
POST /api/marketplace/listings/{listingId}/reviews

Events:

GET /api/events
POST /api/events
POST /api/events/register
GET /api/events/registrations/user/{userId}

Forum:

GET /api/forum/threads
POST /api/forum/threads
POST /api/forum/threads/{threadId}/replies
GET /api/forum/threads/{threadId}/replies
POST /api/forum/threads/{threadId}/lock

Media:

POST /api/media

Membership:

POST /api/memberships
GET /api/memberships

Admin:

GET /api/admin/overview
POST /api/admin/forums/{threadId}/lock
POST /api/notifications

Analytics:

GET /api/analytics/dashboard
GET /api/analytics/events

These endpoints represent the currently documented backend flows. Do not invent additional backend APIs when an existing API can satisfy the requirement.

If an endpoint is missing for a required UI operation, identify it clearly rather than silently inventing an API contract.

---

# 12. API STATE MANAGEMENT

Every API-driven screen should handle:

1. Loading
2. Success
3. Empty
4. Error
5. Retry
6. Unauthorized
7. Forbidden where applicable

Example:

Loading:
Skeleton

Empty:
" No books found "

Error:
"Unable to load books"
Retry button

Do not leave blank screens during API loading or failure.

---

# 13. DATA FLOW

Prefer this pattern:

Page
↓
Feature Hook
↓
API Service
↓
Backend

Example:

LibraryPage
↓
useBooks()
↓
libraryApi.getBooks()
↓
GET /api/library/books

For mutations:

BookDetail
↓
useBorrowBook()
↓
libraryApi.borrowBook()
↓
POST /api/library/borrow
↓
Success/Error UI
↓
Refresh/invalidate relevant book and borrowing data

---

# 14. UI/UX IMPLEMENTATION RULES

When implementing an exported design:

1. Preserve visual hierarchy.
2. Preserve spacing and typography.
3. Preserve responsive behavior.
4. Identify duplicated UI.
5. Extract reusable components.
6. Replace hardcoded repeated data with typed data models.
7. Keep business logic outside presentation components.
8. Use semantic HTML.
9. Provide keyboard-accessible interactions.
10. Provide visible focus states.
11. Support responsive desktop/tablet/mobile layouts.

Do not blindly reproduce generated HTML if it creates poor architecture.

The exported design is the visual source of truth.

The component architecture is the engineering source of truth.

---

# 15. RESPONSIVE DESIGN

Design for:

Desktop:
1440px+

Laptop:
1024px–1439px

Tablet:
768px–1023px

Mobile:
320px–767px

Sidebar behavior:

Desktop:
Persistent sidebar

Tablet:
Collapsible sidebar

Mobile:
Drawer/bottom navigation depending on screen

Tables:

Desktop:
Full table

Mobile:
Responsive cards or horizontal scrolling where appropriate

---

# 16. ROUTING

Use predictable REST-like frontend routes.

Examples:

/login
/register

/dashboard

/library
/library/:bookId
/library/borrowings

/marketplace
/marketplace/:listingId
/marketplace/create
/marketplace/orders

/events
/events/:eventId
/events/create
/events/my-events

/forum
/forum/new
/forum/:threadId

/membership

/analytics

/admin
/admin/users
/admin/memberships
/admin/forums
/admin/notifications

/profile

Route protection must be role-aware.

---

# 17. SECURITY

Frontend must:

- Store authentication state safely according to project architecture.
- Attach bearer token to protected API calls.
- Handle token expiration.
- Redirect unauthenticated users to login.
- Prevent unauthorized routes/actions at UI level.

Never treat frontend role checks as actual security.

Backend authorization remains authoritative.

---

# 18. UI DATA

During UI development:

Use mock/demo data only when backend integration is not yet available.

Keep mock data separate from API services.

Example:

mock/
  books.ts
  events.ts
  listings.ts
  forum.ts

Do not permanently mix mock data with production API logic.

---

# 19. COMPONENT REUSE RULE

Before creating a new component:

1. Search existing components.
2. Determine whether an existing component can be reused.
3. Extend existing component through props/variants if appropriate.
4. Create a new component only when the UI behavior is genuinely different.

Avoid:

BookCard1
BookCard2
BookCardNew
BookCardAdmin

Prefer:

BookCard
BookCard variant="admin"

---

# 20. SCREEN IMPLEMENTATION PROCESS

For every new screen:

STEP 1
Understand the user role.

STEP 2
Understand the use case.

STEP 3
Identify required backend APIs.

STEP 4
Identify existing reusable components.

STEP 5
Create/update types.

STEP 6
Create API service if needed.

STEP 7
Create feature hook/state.

STEP 8
Implement screen.

STEP 9
Add loading/error/empty/success states.

STEP 10
Connect navigation.

STEP 11
Validate role permissions.

STEP 12
Test responsive behavior.

STEP 13
Check consistency with existing screens.

---

# 21. IMPORTANT CODEX BEHAVIOR

Before changing code:

- Inspect the existing project.
- Understand the current architecture.
- Search for reusable components.
- Search for existing API services.
- Search for existing types.
- Search for existing routes.
- Search for existing authentication logic.

Do not recreate functionality that already exists.

When requirements are ambiguous:

- Make the smallest reasonable assumption.
- Clearly mention the assumption.
- Do not make broad architectural changes.

When modifying one module:

Do not unnecessarily modify unrelated modules.

---

# 22. CONTEXT SWITCHING RULE

This project will be developed module by module.

When a new task is provided, first classify it as:

AUTH
LAYOUT
DASHBOARD
LIBRARY
MARKETPLACE
EVENTS
FORUM
MEMBERSHIP
NOTIFICATIONS
ANALYTICS
ADMIN
PROFILE
SHARED COMPONENT
API
AUTHORIZATION
INFRASTRUCTURE

Only load and modify the context relevant to the requested task.

Always preserve the global design system and architecture.

---

# 23. RESPONSE FORMAT FOR CODEX

Before implementation, briefly state:

- What you inspected
- What you are changing
- Files likely to change
- Any assumptions

Then implement.

After implementation, report:

- Files changed
- UI functionality implemented
- APIs integrated
- Role/permission behavior
- Validation performed
- Remaining issues or TODOs

Do not provide unnecessary explanations.

---

# 24. DEFINITION OF DONE

A feature is complete only when:

[ ] UI matches the approved design
[ ] Responsive behavior works
[ ] Shared components are reused
[ ] API integration works
[ ] Loading state exists
[ ] Empty state exists
[ ] Error state exists
[ ] Success feedback exists
[ ] Authentication is handled
[ ] Role permissions are respected
[ ] Navigation works
[ ] No duplicated components were unnecessarily created
[ ] Existing functionality remains intact
[ ] Code is formatted and lint-clean
[ ] No obvious console errors
