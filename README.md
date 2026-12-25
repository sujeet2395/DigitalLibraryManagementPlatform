# Digital Library Marketplace Platform

Enterprise starter implementation for a **Digital Library + Educational Marketplace** built with:
- **Java + Spring Boot 4** (backend API and domain modules)
- **Angular** (web UI)
- **PostgreSQL** (primary database)
- **Kafka** (event-driven communication)
- **Redis** (distributed cache)
- **Docker Compose** (local orchestration)

## Step-by-Step Delivery (Mapped to your prompt)

### Step 1: Architecture
This repository implements a production-ready starter as a modular backend with microservice boundaries:
- Authentication & User Management
- Library Service
- Marketplace Service
- Order/Payment flow
- Event Management
- Community Forum
- Membership
- Notification
- Analytics
- Media metadata
- Admin dashboard endpoints

Reference architecture for microservice split: [architecture.md](/f:/sujeet_main/GitResources/DigitalLibraryManagementPlatform/docs/architecture.md)

### Step 2: Event-Driven Communication
Domain actions publish Kafka events (`platform-events`), including:
- `USER_REGISTERED`
- `BOOK_BORROWED`
- `SERVICE_CREATED`
- `ORDER_PLACED`
- `EVENT_REGISTERED`
- `THREAD_CREATED`

Consumers implemented:
- Analytics event aggregator
- Notification generator

### Step 3: Scalable Infrastructure
Included components:
- PostgreSQL
- Redis cache
- Kafka + Zookeeper
- Dockerized backend and frontend

Run stack:
```bash
cd infra
docker compose up --build
```

### Step 4: Admin Dashboard
Admin APIs:
- `/api/admin/overview`
- `/api/admin/users`
- `/api/admin/books`
- `/api/admin/services`
- `/api/admin/orders`
- `/api/admin/events`
- `/api/admin/forums`
- `/api/admin/memberships`

Angular Admin UI route:
- `http://localhost:4200/admin`

### Book Sharing pilot

On first startup, `BOOK_SHARING_MEMBER_IDS` can seed the comma-separated list of approved
account UUIDs. For Compose, supply it through the invoking shell or a local environment
file. After the policy has been created, administrators manage membership and matching
thresholds from `/admin/book-sharing`. The saved policy is stored in PostgreSQL and takes
effect immediately.

Members start at `/book-sharing` to list physical copies, accept swap terms and
coordinate a public pickup. Both members confirm receipt after the agreed time.
Administrators review unresolved handoffs at `/book-sharing/reports`. In Book Sharing
settings they can enable or disable the pilot, add or remove registered accounts, and
change the value and condition warning thresholds. The matching preview uses the same
comparison rules as exchange proposals.

### Step 5: Monitoring and Analytics
Included:
- Spring Boot Actuator (`/actuator/health`, `/actuator/metrics`)
- Event analytics APIs (`/api/analytics/events`, `/api/analytics/dashboard`)
- Real-time event count consumption from Kafka

## Project Structure

```text
backend/   Spring Boot 4 API and domain modules
frontend/  Angular web app
infra/     Docker Compose for full local stack
docs/      Architecture and data model docs
```

## Local Development

### Backend (Spring Boot 4)
```powershell
cd backend
$env:JAVA_HOME='C:\Program Files\Java\jdk-21'
$env:Path="$env:JAVA_HOME\bin;$env:Path"
mvn -s settings.xml spring-boot:run
```

### Frontend (Angular)
```powershell
cd frontend
npm install
npm start
```

## Key Feature Coverage

### Digital Library Management
- Book catalog and search
- Borrowing and reservation
- Category and inventory
- Cover image URL metadata

### Educational Marketplace
- Service/course listings
- Purchase flow
- Reviews and ratings

### Educational Event Platform
- Webinar/workshop creation
- Registration and capacity controls
- Ticket pricing

### Community Forum
- Thread creation
- Replies
- Thread lock moderation

### Membership and Admin
- Membership plan management
- User role support
- Centralized admin overview APIs

### Analytics
- Library usage
- Marketplace revenue
- Event participation
- Event-type metrics

## Frontend Routes
- `/` Home
- `/auth` Register/Login
- `/library` Books and borrowing
- `/marketplace` Listings, orders, reviews
- `/events` Event creation and registration
- `/forum` Threads and replies
- `/analytics` Metrics dashboard
- `/admin` Admin control panel

## API Documentation
- Swagger UI: `http://localhost:8080/swagger-ui.html`

## ER Diagram
- [er-diagram.md](/f:/sujeet_main/GitResources/DigitalLibraryManagementPlatform/docs/er-diagram.md)

## Notes for Enterprise Scale (100k+ users)
- Split each domain module into independent microservices
- Use database-per-service strategy
- Introduce API Gateway + OAuth2/JWT identity provider
- Enable async outbox pattern for guaranteed event delivery
- Add autoscaling + observability stack (Prometheus/Grafana/ELK + tracing)

