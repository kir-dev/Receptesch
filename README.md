# Receptesch

Attempting to be the best **recipe book** full-stack web application, built with **Spring Boot + Kotlin** and **React + TypeScript + Vite**.

## Tech Stack

- **Backend:** Kotlin, Spring Boot 4, Gradle (Kotlin DSL), Spring Data JPA, Spring Security (AuthSCH OIDC + Session/CSRF), Flyway, PostgreSQL, springdoc OpenAPI (Swagger)
- **Frontend:** React 19, TypeScript, Vite, pnpm, React Router, Mermaid

## Quick Start

### Prerequisites

- **JDK 25**
- **Docker** (for local PostgreSQL via `compose.yaml`)
- **Node.js 22+** and **pnpm 11+**
- **AuthSCH OAuth client** ([auth.sch.bme.hu console](https://auth.sch.bme.hu/console/)) with redirect URI `http://localhost:8080/login/oauth2/code/authsch`

### 1. Start PostgreSQL (port `5432`)

```bash
docker compose up -d
```

### 2. Configure AuthSCH locally

Create `backend/src/main/resources/config/application-local.properties` (gitignored):

```properties
### SPECIFY AUTHSCH
spring.security.oauth2.client.registration.authsch.client-id=YOUR_CLIENT_ID
spring.security.oauth2.client.registration.authsch.client-secret=YOUR_SECRET_CLIENT_KEY

spring.jpa.show-sql=true
```

To bootstrap initial administrators by AuthSCH `internalId`, edit `backend/src/main/resources/config/admins.properties` (or pass `RECEPTESCH_ADMIN_IDS`).

### 3. Start the Backend (port `8080`)

```bash
cd backend
./gradlew bootRun --args='--spring.profiles.active=local'
```

To also seed **10 sample Hungarian users** and **110+ recipes**, include the `dev` profile:

```bash
cd backend
./gradlew bootRun --args='--spring.profiles.active=local,dev'
```

**AuthSCH Login:** [http://localhost:8080/oauth2/authorization/authsch](http://localhost:8080/oauth2/authorization/authsch)
**Swagger UI:** [http://localhost:8080/swagger-ui.html](http://localhost:8080/swagger-ui.html)

### 4. Start the Frontend (port `5173`)

```bash
cd frontend
pnpm install
pnpm dev
```

Open [http://localhost:5173](http://localhost:5173)

## Tests

```bash
# Backend unit & integration tests (in-memory H2 in PostgreSQL mode, no AuthSCH/Docker required)
cd backend && ./gradlew test

# Backend tests against a running PostgreSQL instance
cd backend && SPRING_PROFILES_ACTIVE=postgres ./gradlew test

# Frontend unit tests & production build
cd frontend && pnpm test && pnpm build
```
