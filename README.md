# Employee Task Management API

NestJS foundation for an employee-focused task and weather service following a modular, clean-architecture friendly layout.

## Features
- Global configuration layer backed by `.env.<environment>` files (`development`, `staging`, `production`).
- JWT authentication with BCrypt password hashing and stubbed in-memory user store.
- Redis-powered middleware that blocks IPs exceeding 10 requests/minute plus caching for external API calls.
- Swagger UI available at `/docs` with grouped tags for auth, tasks, weather, and health endpoints.
- Public weather/geocoding endpoint that proxies the OpenWeatherMap Geocoding API with validated inputs and caching.
- Ready-to-extend domain modules (`auth`, `users`, `tasks`, `weather`) that can be swapped with data adapters later.

## Project Structure
```
src
|-- common/               # Cross-cutting guards & middleware
|-- config/               # registerAs-based configuration slices
|-- infra/redis/          # Redis client wiring
|-- modules/
|   |-- auth/             # Registration, login, JWT strategy
|   |-- tasks/            # CRUD task workflows with ownership checks
|   |-- users/            # In-memory user service (easy to replace)
|   |-- weather/          # Public OpenWeatherMap integration
|-- app.controller.ts     # Health endpoint
|-- app.module.ts         # Root wiring with middleware
|-- main.ts               # Bootstrap (global pipes, Swagger)
```

## Architecture Overview
- **Framework**: NestJS modular structure with dedicated domain modules (auth, users, tasks, weather).
- **Configuration layer**: `@nestjs/config` provides environment-based settings loaded from `.env.<environment>` files.
- **Infrastructure**: Redis connectivity handled via a global `RedisModule` supplying a shared `ioredis` client for rate-limiting and caching.
- **Middle tier**: Common middleware (rate limiter) and guards (JWT) enforce security cross-cutting concerns.
- **API surface**: Feature modules expose REST controllers backed by in-memory services (users/tasks) and HTTP integrations (weather).
- **Documentation & Tooling**: Swagger UI at `/docs`, Prettier/ESLint for formatting, Jest for testing.

## Technology Stack
- **Node.js / NestJS 11** – Application framework and runtime.
- **TypeScript** – Primary language with strict typing.
- **Passport + JWT** – Authentication guard & token handling.
- **BCrypt** – Password hashing.
- **Redis (ioredis)** – Backing store for request throttling counters and cached weather/task listings.
- **Swagger / OpenAPI** – API documentation and interactive UI.
- **Axios / @nestjs/axios** – External HTTP integrations (OpenWeatherMap).
- **Class-validator / class-transformer** – DTO validation and transformation.
- **Prettier + ESLint** – Code formatting & linting.

## API Logic Flow (Sequence Diagram)
```mermaid
sequenceDiagram
    autonumber
    actor User
    participant API as NestJS API
    participant Auth as AuthService
    participant Tasks as TasksService
    participant Redis as Redis

    User->>API: POST /api/auth/login
    API->>Auth: validate credentials
    Auth-->>User: accessToken (JWT)

    User->>API: GET /api/tasks (Bearer token)
    API->>Redis: Rate-limit check
    Redis-->>API: allowed / denied
    API->>Auth: verify JWT payload
    API->>Tasks: listTasks(userId, query)
    Tasks->>Redis: fetch cached list
    Redis-->>Tasks: cached result?
    Tasks-->>API: paginated tasks
    API-->>User: JSON response

    User->>API: POST /api/tasks (payload)
    API->>Auth: verify JWT
    API->>Tasks: createTask(userId, dto)
    Tasks->>Redis: invalidate user cache
    Tasks-->>API: task details
    API-->>User: created task
```

## Getting Started
1. **Install dependencies**
   ```bash
   npm install
   ```
2. **Choose an environment file**
   ```bash
   # Default (development)
   copy .env.development .env
   ```
3. **Ensure Redis is reachable** – configure `REDIS_HOST`, `REDIS_PORT`, and optionally `REDIS_PASSWORD` (or override with `REDIS_URL`) so the middleware and caches can connect.
4. **Provide an OpenWeatherMap API key** – set `OPENWEATHER_API_KEY` inside your chosen `.env.*` file.
5. **Run the API**
   ```bash
   # Development watch mode
   set NODE_ENV=development && npm run start:dev

   # Staging example
   set NODE_ENV=staging && npm run start
   ```
6. **Explore docs** – open [http://localhost:3000/docs](http://localhost:3000/docs) (or replace `3000` with your configured `PORT`) for the Swagger UI.

## Configuration
| Variable | Description |
| --- | --- |
| `NODE_ENV` | `development` \\| `staging` \\| `production` |
| `PORT` | HTTP port the Nest app listens on |
| `JWT_SECRET` / `JWT_EXPIRATION` | Token settings for auth module |
| `BCRYPT_SALT_ROUNDS` | Cost factor for password hashing |
| `REDIS_HOST` / `REDIS_PORT` / `REDIS_PASSWORD` | Host, port, and optional password used to construct the Redis connection URL (`REDIS_URL` can still be supplied to override everything) |
| `RATE_LIMIT_MAX` / `RATE_LIMIT_WINDOW` | Requests per window per IP |
| `OPENWEATHER_API_KEY` | Key for Geocoding API |
| `OPENWEATHER_CACHE_TTL` | Cache TTL (seconds) |

Environment-specific defaults live in:
- `.env.development`
- `.env.staging`
- `.env.production`

## API Overview
- `POST /api/auth/register` – Register user (username/password) and receive JWT.
- `POST /api/auth/login` – Login returning JWT.
- `POST /api/tasks` – Create a task for the authenticated user.
- `GET /api/tasks` – List/search/paginate only the caller's tasks.
- `GET /api/tasks/:taskId` – Retrieve task details (ownership enforced).
- `PATCH /api/tasks/:taskId` – Update task fields (title, description, status, due date).
- `DELETE /api/tasks/:taskId` – Remove a task you own.
- `GET /api/weather/geocode` – Public endpoint proxying OpenWeatherMap (`city`, optional `state`, `countryCode`, `limit`).
- `GET /health` – Basic health probe.

> **Rate limiting:** Every route is guarded by `RateLimitMiddleware` which blocks clients that exceed 10 requests per minute. Redis failures gracefully degrade without blocking traffic.

## Tooling
- **Prettier**: `npm run format`
- **Lint**: `npm run lint`
- **Testing**: `npm run test`

Extend modules or plug in real persistence layers without touching public contracts thanks to the separated module boundaries.
