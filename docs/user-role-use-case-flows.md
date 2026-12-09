# User Role Use Case Flows

This document maps the current backend roles to their main use cases, actions, and API sequence.

Use bearer token for protected APIs:

```http
Authorization: Bearer <accessToken>
```

Sample payloads for every flow are available in [demo-api-sample-data.json](f:/sujeet_main/GitResources/DigitalLibraryManagementPlatform/docs/demo-api-sample-data.json).

## Shared Rules

- Public registration is allowed for: `STUDENT`, `RESEARCHER`, `EDUCATOR`, `COURSE_CREATOR`, `TUTOR`, `INSTITUTION`, `SELLER`
- Public registration is not allowed for: `ADMIN`, `MODERATOR`
- `ADMIN` and `MODERATOR` should be provisioned through seed data or administrative onboarding

## STUDENT

### Use Case 1: Register and Login

1. Call `POST /api/auth/register` with role `STUDENT`
2. Call `POST /api/auth/login`
3. Use returned token for protected APIs

### Use Case 2: Borrow or Reserve a Book

1. Call `GET /api/library/books`
2. Choose `bookId`
3. Call `POST /api/library/borrow`
4. Later call `POST /api/library/return/{recordId}`

### Use Case 3: Buy a Marketplace Service

1. Call `GET /api/marketplace/listings`
2. Open a listing and read reviews through `GET /api/marketplace/listings/{listingId}/reviews`
3. Review the listing and confirm checkout through `POST /api/marketplace/orders`
4. Show the returned `orderId` as the confirmation and load order history through `GET /api/marketplace/orders/user/{userId}`
5. After a confirmed order, optionally submit one review through `POST /api/marketplace/listings/{listingId}/reviews`

The current checkout records and confirms an order; it does not collect payment details. Order history and review writes are scoped to the signed-in buyer.

### Use Case 4: Register for an Event

1. Call `GET /api/events`
2. Choose `eventId`
3. Call `POST /api/events/register`
4. View history through `GET /api/events/registrations/user/{userId}`

### Use Case 5: Participate in Forum

1. Call `POST /api/forum/threads`
2. Call `POST /api/forum/threads/{threadId}/replies`
3. Read replies through `GET /api/forum/threads/{threadId}/replies`

## RESEARCHER

### Use Case 1: Register and Login

1. Call `POST /api/auth/register` with role `RESEARCHER`
2. Call `POST /api/auth/login`

### Use Case 2: Use Library and Community

1. Browse books through `GET /api/library/books`
2. Borrow or reserve through `POST /api/library/borrow`
3. Create knowledge-sharing thread through `POST /api/forum/threads`
4. Reply to research discussion through `POST /api/forum/threads/{threadId}/replies`

## EDUCATOR

### Use Case 1: Register and Login

1. Call `POST /api/auth/register` with role `EDUCATOR`
2. Call `POST /api/auth/login`

### Use Case 2: Create Event

1. Call `POST /api/events`
2. Share created `eventId`
3. Students register through `POST /api/events/register`

### Use Case 3: Publish Paid Service

1. Call `POST /api/marketplace/listings`
2. Optionally attach media through `POST /api/media`
3. Track orders via `GET /api/marketplace/orders/user/{userId}`

## COURSE_CREATOR

### Use Case 1: Register and Login

1. Call `POST /api/auth/register` with role `COURSE_CREATOR`
2. Call `POST /api/auth/login`

### Use Case 2: Launch Course-Like Listing and Event

1. Create listing through `POST /api/marketplace/listings`
2. Upload supporting media through `POST /api/media`
3. Create workshop or webinar through `POST /api/events`

## TUTOR

### Use Case 1: Register and Login

1. Call `POST /api/auth/register` with role `TUTOR`
2. Call `POST /api/auth/login`

### Use Case 2: Offer Tutoring Services

1. Create tutoring listing through `POST /api/marketplace/listings`
2. Upload profile or course media through `POST /api/media`
3. Create mentoring sessions through `POST /api/events`

## INSTITUTION

### Use Case 1: Register and Login

1. Call `POST /api/auth/register` with role `INSTITUTION`
2. Call `POST /api/auth/login`

### Use Case 2: Manage Library Inventory

1. Create books through `POST /api/library/books`
2. Upload cover or media metadata through `POST /api/media`
3. Monitor borrowed records through `GET /api/library/borrow/user/{userId}`

### Use Case 3: Host Institutional Events

1. Create event through `POST /api/events`
2. Distribute event link to learners
3. Learners register through `POST /api/events/register`

## SELLER

### Use Case 1: Register and Login

1. Call `POST /api/auth/register` with role `SELLER`
2. Call `POST /api/auth/login`

### Use Case 2: Publish Marketplace Offer

1. Create listing through `POST /api/marketplace/listings`
2. Upload product media through `POST /api/media`
3. Review buyer orders through `GET /api/marketplace/orders/user/{userId}`

## MODERATOR

### Use Case 1: Login

1. Provision moderator user outside public signup
2. Call `POST /api/auth/login`

### Use Case 2: Lock a Forum Thread

1. Review threads through `GET /api/forum/threads`
2. Lock thread through `POST /api/forum/threads/{threadId}/lock`

## ADMIN

### Use Case 1: Login

1. Provision admin user outside public signup
2. Call `POST /api/auth/login`

### Use Case 2: Create Membership Plans

1. Call `POST /api/memberships`
2. Make plans available to public via `GET /api/memberships`

### Use Case 3: Operational Dashboard Access

1. Call `GET /api/admin/overview`
2. Review users, books, services, orders, events, forums, memberships
3. Call `GET /api/analytics/dashboard`
4. Call `GET /api/analytics/events`

### Use Case 4: Moderate and Notify

1. Lock thread through `POST /api/admin/forums/{threadId}/lock`
2. Send manual notification through `POST /api/notifications`

## Suggested Demo Flow

1. Admin creates membership plans
2. Student, educator, seller, and institution users register and login
3. Institution adds books
4. Seller or educator creates marketplace listing
5. Educator creates event
6. Student borrows book, buys listing, registers event, and posts in forum
7. Moderator or admin locks a forum thread
8. Admin reviews analytics and overview
