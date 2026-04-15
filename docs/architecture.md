# Enterprise Architecture Blueprint

## 1. Logical Services

1. API Gateway
2. Authentication Service
3. User Management Service
4. Library Service
5. Marketplace Service
6. Order & Payment Service
7. Event Management Service
8. Community Forum Service
9. Notification Service
10. Analytics Service
11. Media Storage Service

This starter keeps these as modules in one deployable backend to accelerate development, while preserving clear domain boundaries for future extraction.

## 2. Event-Driven Contract

Kafka topic: `platform-events`

Published event types include:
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

Consumers:
- Analytics consumer aggregates event counts
- Notification consumer creates user notifications for key events

## 3. Runtime Topology

```mermaid
flowchart LR
  UI[Angular Web App] --> API[Spring Boot API]
  API --> PG[(PostgreSQL)]
  API --> REDIS[(Redis)]
  API --> KAFKA[(Kafka)]
  KAFKA --> ANALYTICS[Analytics Consumer]
  KAFKA --> NOTIFY[Notification Consumer]
```

## 4. Scalability Pattern (Target 100k+ to 1M users)

1. Split module boundaries into independently deployable services.
2. Use independent schemas/databases per service.
3. Add API gateway for routing, auth, throttling, and multi-tenant policy.
4. Use outbox + CDC (Debezium) for reliable event publishing.
5. Add read models for analytics and heavy reporting.
6. Deploy on Kubernetes with horizontal autoscaling.
7. Add global CDN and object storage for media.

## 5. Suggested Production Add-ons

- OAuth2/OIDC with Keycloak/Auth0
- S3-compatible object storage + signed URLs
- Centralized logs (ELK/OpenSearch)
- Metrics (Prometheus + Grafana)
- Tracing (OpenTelemetry + Jaeger/Tempo)
- Resilience patterns (circuit breaker, retries, DLQ)

