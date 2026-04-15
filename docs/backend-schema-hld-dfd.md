# Backend Schema Design + High Level Design + Data Flow

This document is derived from the current backend code under `backend/src/main/java/com/digital/library`.

## 1. Schema Design (Current Code-Aligned)

## 1.1 Core Tables

```sql
-- Membership
CREATE TABLE membership_plans (
  id UUID PRIMARY KEY,
  name VARCHAR(255) NOT NULL UNIQUE,
  price NUMERIC(19,2) NOT NULL,
  duration_days INTEGER NOT NULL,
  features VARCHAR(1000) NOT NULL
);

-- Users
CREATE TABLE app_users (
  id UUID PRIMARY KEY,
  full_name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(64) NOT NULL,
  membership_plan_id UUID NULL REFERENCES membership_plans(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL
);

-- Library
CREATE TABLE books (
  id UUID PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  author VARCHAR(255) NOT NULL,
  category VARCHAR(255) NOT NULL,
  description VARCHAR(2000) NOT NULL,
  inventory_count INTEGER NOT NULL,
  cover_image_url VARCHAR(1000) NULL,
  digital_available BOOLEAN NOT NULL
);

CREATE TABLE borrow_records (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL,
  book_id UUID NOT NULL,
  borrowed_at TIMESTAMP WITH TIME ZONE NOT NULL,
  due_at TIMESTAMP WITH TIME ZONE NOT NULL,
  returned_at TIMESTAMP WITH TIME ZONE NULL,
  status VARCHAR(64) NOT NULL
);

-- Marketplace
CREATE TABLE marketplace_listings (
  id UUID PRIMARY KEY,
  seller_id UUID NOT NULL,
  title VARCHAR(255) NOT NULL,
  description VARCHAR(2000) NOT NULL,
  price NUMERIC(19,2) NOT NULL,
  image_url VARCHAR(1000) NULL,
  average_rating DOUBLE PRECISION NOT NULL DEFAULT 0
);

CREATE TABLE listing_reviews (
  id UUID PRIMARY KEY,
  listing_id UUID NOT NULL,
  reviewer_id UUID NOT NULL,
  rating INTEGER NOT NULL,
  comment VARCHAR(2000) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE marketplace_orders (
  id UUID PRIMARY KEY,
  buyer_id UUID NOT NULL,
  listing_id UUID NOT NULL,
  amount NUMERIC(19,2) NOT NULL,
  status VARCHAR(64) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL
);

-- Events
CREATE TABLE learning_events (
  id UUID PRIMARY KEY,
  organizer_id UUID NOT NULL,
  title VARCHAR(255) NOT NULL,
  description VARCHAR(2000) NOT NULL,
  event_date TIMESTAMP WITH TIME ZONE NOT NULL,
  capacity INTEGER NOT NULL,
  registered_count INTEGER NOT NULL DEFAULT 0,
  ticket_price NUMERIC(19,2) NOT NULL,
  event_type VARCHAR(64) NOT NULL
);

CREATE TABLE event_registrations (
  id UUID PRIMARY KEY,
  event_id UUID NOT NULL,
  user_id UUID NOT NULL,
  registered_at TIMESTAMP WITH TIME ZONE NOT NULL,
  status VARCHAR(64) NOT NULL
);

-- Forum
CREATE TABLE forum_threads (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL,
  title VARCHAR(255) NOT NULL,
  content VARCHAR(5000) NOT NULL,
  status VARCHAR(64) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE forum_replies (
  id UUID PRIMARY KEY,
  thread_id UUID NOT NULL,
  user_id UUID NOT NULL,
  content VARCHAR(5000) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL
);

-- Media
CREATE TABLE media_assets (
  id UUID PRIMARY KEY,
  owner_type VARCHAR(128) NOT NULL,
  owner_id UUID NOT NULL,
  media_type VARCHAR(128) NOT NULL,
  cdn_url VARCHAR(1000) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL
);

-- Notifications
CREATE TABLE notifications (
  id UUID PRIMARY KEY,
  user_id UUID NULL,
  event_type VARCHAR(128) NOT NULL,
  message VARCHAR(2000) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL
);

-- Analytics
CREATE TABLE event_metrics (
  id UUID PRIMARY KEY,
  event_type VARCHAR(128) NOT NULL UNIQUE,
  total_count BIGINT NOT NULL,
  last_updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);
```

## 1.2 Relationship View

```mermaid
erDiagram
    membership_plans ||--o{ app_users : membership_plan_id
    app_users ||--o{ borrow_records : user_id
    books ||--o{ borrow_records : book_id

    app_users ||--o{ marketplace_listings : seller_id
    app_users ||--o{ marketplace_orders : buyer_id
    marketplace_listings ||--o{ marketplace_orders : listing_id

    marketplace_listings ||--o{ listing_reviews : listing_id
    app_users ||--o{ listing_reviews : reviewer_id

    app_users ||--o{ learning_events : organizer_id
    learning_events ||--o{ event_registrations : event_id
    app_users ||--o{ event_registrations : user_id

    app_users ||--o{ forum_threads : user_id
    forum_threads ||--o{ forum_replies : thread_id
    app_users ||--o{ forum_replies : user_id

    app_users ||--o{ notifications : user_id
```

## 1.3 Recommended Indexes

```sql
CREATE INDEX idx_borrow_records_user_id ON borrow_records(user_id);
CREATE INDEX idx_borrow_records_book_id ON borrow_records(book_id);
CREATE INDEX idx_books_category ON books(category);
CREATE INDEX idx_marketplace_orders_buyer_id ON marketplace_orders(buyer_id);
CREATE INDEX idx_marketplace_orders_listing_id ON marketplace_orders(listing_id);
CREATE INDEX idx_listing_reviews_listing_id ON listing_reviews(listing_id);
CREATE INDEX idx_event_registrations_user_id ON event_registrations(user_id);
CREATE INDEX idx_event_registrations_event_id ON event_registrations(event_id);
CREATE INDEX idx_forum_replies_thread_id ON forum_replies(thread_id);
CREATE INDEX idx_notifications_user_id_created_at ON notifications(user_id, created_at DESC);
CREATE INDEX idx_media_assets_owner ON media_assets(owner_type, owner_id);
```

## 2. High Level Design (HLD)

## 2.1 Architecture Summary

- Style: Modular monolith with clear microservice boundaries.
- API: Spring Boot REST controllers (`/api/*`).
- Persistence: PostgreSQL with Spring Data JPA.
- Caching: Redis (`@Cacheable`, `@CacheEvict`) for catalog/listing reads.
- Event Bus: Kafka topic `platform-events` via `PlatformEventPublisher`.
- Async Consumers: Analytics and Notification consumers subscribe to events.

## 2.2 Component Diagram

```mermaid
flowchart LR
    U[Users: Student / Educator / Seller / Admin / Moderator] --> FE[Angular Frontend]
    FE --> API[Spring Boot Backend]

    API --> AUTH[Auth + User Module]
    API --> LIB[Library Module]
    API --> MKT[Marketplace Module]
    API --> EVT[Event Module]
    API --> FRM[Forum Module]
    API --> MEM[Membership Module]
    API --> MED[Media Module]
    API --> ADM[Admin Module]
    API --> NOTI[Notification API]
    API --> ANL[Analytics API]

    AUTH --> DB[(PostgreSQL)]
    LIB --> DB
    MKT --> DB
    EVT --> DB
    FRM --> DB
    MEM --> DB
    MED --> DB
    ADM --> DB
    NOTI --> DB
    ANL --> DB

    LIB --> REDIS[(Redis Cache)]
    MKT --> REDIS

    AUTH --> K[(Kafka: platform-events)]
    LIB --> K
    MKT --> K
    EVT --> K
    FRM --> K
    MEM --> K
    MED --> K

    K --> AC[AnalyticsEventConsumer]
    K --> NC[NotificationEventConsumer]
    AC --> DB
    NC --> DB
```

## 2.3 Event Contract (Current)

Published event types from business actions:
- `USER_REGISTERED`
- `MEMBERSHIP_PLAN_CREATED`
- `BOOK_CREATED`
- `BOOK_BORROWED`
- `BOOK_RETURNED`
- `SERVICE_CREATED`
- `ORDER_PLACED`
- `LISTING_REVIEWED`
- `EVENT_CREATED`
- `EVENT_REGISTERED`
- `THREAD_CREATED`
- `THREAD_REPLIED`
- `THREAD_LOCKED`
- `MEDIA_UPLOADED`

## 3. Data Flow Diagram (Basic: User -> Use Case -> Action)

## 3.1 Context-Level DFD

```mermaid
flowchart LR
    User[Basic User] --> UC[Use Cases]
    UC --> A1[Action: Call REST API]
    A1 --> A2[Action: Validate + Business Logic]
    A2 --> A3[Action: Persist to PostgreSQL]
    A2 --> A4[Action: Publish Kafka Event]
    A4 --> A5[Action: Async Consumers Update Metrics/Notifications]
    A3 --> A6[Action: Response to User]
```

## 3.2 Use Case Flow (by user type)

```mermaid
flowchart TD
    U1[Student / Researcher]
    U2[Educator / Seller]
    U3[Admin / Moderator]

    U1 --> UC1[Register/Login]
    U1 --> UC2[Browse and Borrow Books]
    U1 --> UC3[Buy Service]
    U1 --> UC4[Register Event]
    U1 --> UC5[Create Thread / Reply]

    U2 --> UC6[Create Marketplace Listing]
    U2 --> UC7[Create Event]

    U3 --> UC8[View Admin Overview]
    U3 --> UC9[Lock Forum Thread]

    UC1 --> A1[Persist user + publish USER_REGISTERED]
    UC2 --> A2[Update inventory + create borrow record + publish BOOK_BORROWED]
    UC3 --> A3[Create order + publish ORDER_PLACED]
    UC4 --> A4[Create registration + increment capacity + publish EVENT_REGISTERED]
    UC5 --> A5[Persist forum data + publish THREAD_*]
    UC6 --> A6[Persist listing + publish SERVICE_CREATED]
    UC7 --> A7[Persist event + publish EVENT_CREATED]
    UC8 --> A8[Aggregate counts from repositories]
    UC9 --> A9[Update thread status LOCKED + publish THREAD_LOCKED]
```

## 3.3 Detailed Action Sequence Example (Borrow Book)

```mermaid
sequenceDiagram
    actor User
    participant API as LibraryController
    participant DB as PostgreSQL
    participant K as Kafka
    participant AC as Analytics Consumer
    participant NC as Notification Consumer

    User->>API: POST /api/library/borrow
    API->>DB: Read Book by bookId
    API->>DB: Update inventory_count (if BORROW)
    API->>DB: Insert borrow_records
    API->>K: Publish BOOK_BORROWED
    API-->>User: 201 Created + recordId
    K->>AC: Consume event
    AC->>DB: Upsert event_metrics
    K->>NC: Consume event
    NC->>DB: Insert notifications
```

## 4. Optional Hardening Notes for Enterprise

- Add explicit foreign keys on UUID reference columns that are currently logical links only.
- Add optimistic locking/version fields on inventory and event capacity rows.
- Replace ad-hoc token in `AuthController` with JWT/OAuth2.
- Move Kafka producer bootstrap from hardcoded `AppConfig` to environment-based configuration.
- Add outbox pattern for guaranteed event delivery.
