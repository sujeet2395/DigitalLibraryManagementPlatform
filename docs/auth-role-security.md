# Auth Token and Role Security

The backend now uses a signed bearer token and role-based endpoint authorization.

## Login Flow

1. Call `POST /api/auth/login`
2. Receive `accessToken` in the response
3. Send it on protected requests:

```http
Authorization: Bearer <accessToken>
```

## Public Endpoints

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/memberships`
- `GET /api/library/books`
- `GET /api/marketplace/listings`
- `GET /api/events`
- `GET /api/forum/threads`
- `GET /api/forum/threads/{threadId}/replies`

## Role Access Rules

- `ADMIN`
  - Full access to `/api/admin/**`
  - Full access to `/api/analytics/**`
  - Can create memberships
  - Can create library books
  - Can create marketplace listings
  - Can create events
  - Can upload media
  - Can lock forum threads

- `MODERATOR`
  - Can lock forum threads

- `SELLER`
  - Can create marketplace listings
  - Can upload media

- `EDUCATOR`, `COURSE_CREATOR`, `TUTOR`
  - Can create marketplace listings
  - Can create events
  - Can upload media

- `INSTITUTION`
  - Can create library books
  - Can create events
  - Can upload media

- Any authenticated user
  - Can view user profile
  - Can borrow and return books
  - Can place marketplace orders
  - Can register for events
  - Can create forum threads and replies
  - Can access notifications
  - Can access media metadata

## Registration Restriction

Public registration is intentionally blocked for:

- `ADMIN`
- `MODERATOR`

Those roles should be provisioned separately by an administrator or seed process.
