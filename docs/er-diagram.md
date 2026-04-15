# ER Diagram

```mermaid
erDiagram
    app_users {
      UUID id PK
      string full_name
      string email
      string password_hash
      string role
      UUID membership_plan_id FK
      datetime created_at
    }

    membership_plans {
      UUID id PK
      string name
      decimal price
      int duration_days
      string features
    }

    books {
      UUID id PK
      string title
      string author
      string category
      string description
      int inventory_count
      string cover_image_url
      boolean digital_available
    }

    borrow_records {
      UUID id PK
      UUID user_id FK
      UUID book_id FK
      datetime borrowed_at
      datetime due_at
      datetime returned_at
      string status
    }

    marketplace_listings {
      UUID id PK
      UUID seller_id FK
      string title
      string description
      decimal price
      string image_url
      double average_rating
    }

    listing_reviews {
      UUID id PK
      UUID listing_id FK
      UUID reviewer_id FK
      int rating
      string comment
      datetime created_at
    }

    marketplace_orders {
      UUID id PK
      UUID buyer_id FK
      UUID listing_id FK
      decimal amount
      string status
      datetime created_at
    }

    learning_events {
      UUID id PK
      UUID organizer_id FK
      string title
      string description
      datetime event_date
      int capacity
      int registered_count
      decimal ticket_price
      string event_type
    }

    event_registrations {
      UUID id PK
      UUID event_id FK
      UUID user_id FK
      datetime registered_at
      string status
    }

    forum_threads {
      UUID id PK
      UUID user_id FK
      string title
      string content
      string status
      datetime created_at
    }

    forum_replies {
      UUID id PK
      UUID thread_id FK
      UUID user_id FK
      string content
      datetime created_at
    }

    media_assets {
      UUID id PK
      string owner_type
      UUID owner_id
      string media_type
      string cdn_url
      datetime created_at
    }

    event_metrics {
      UUID id PK
      string event_type
      bigint total_count
      datetime last_updated_at
    }

    notifications {
      UUID id PK
      UUID user_id FK
      string event_type
      string message
      datetime created_at
    }

    membership_plans ||--o{ app_users : has
    app_users ||--o{ borrow_records : borrows
    books ||--o{ borrow_records : referenced_by

    app_users ||--o{ marketplace_listings : creates
    marketplace_listings ||--o{ listing_reviews : receives
    app_users ||--o{ listing_reviews : writes

    app_users ||--o{ marketplace_orders : places
    marketplace_listings ||--o{ marketplace_orders : purchased

    app_users ||--o{ learning_events : organizes
    learning_events ||--o{ event_registrations : has
    app_users ||--o{ event_registrations : registers

    app_users ||--o{ forum_threads : creates
    forum_threads ||--o{ forum_replies : has
    app_users ||--o{ forum_replies : writes
```

