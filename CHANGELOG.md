# Changelog

## [1.0.0] — Initial Release

### Added

#### Core Infrastructure
- Express.js app with CORS, JSON parsing, and unified middleware stack
- MongoDB connection with Mongoose ODM
- Winston structured logger with timestamp and trace ID
- Global error handler (handles Mongoose errors, JWT errors, unknown errors)
- Unified API response format `{ traceId, success, data/error }`
- Trace ID middleware (generates UUID per request, propagates in response headers)

#### Authentication
- `POST /api/auth/register` — User registration with bcrypt password hashing
- `POST /api/auth/login` — JWT token issuance
- `GET /api/auth/me` — Current user info
- JWT middleware for protected routes

#### Meeting Management
- `POST /api/meetings` — Create meeting with transcript
- `GET /api/meetings` — List meetings with pagination and filters
- `GET /api/meetings/:id` — Get meeting by ID

#### AI Meeting Analysis
- `POST /api/meetings/:id/analyze` — Groq LLaMA3 analysis
- Grounded prompt with explicit anti-hallucination rules
- Citation extraction with timestamp references
- Post-processing validation to remove invalid citations
- Auto-creation of action items from AI analysis

#### Action Item Management
- `POST /api/action-items` — Manual action item creation
- `GET /api/action-items` — List with status/assignee/meetingId filters and pagination
- `PATCH /api/action-items/:id/status` — Status update (PENDING → IN_PROGRESS → COMPLETED)
- `GET /api/action-items/overdue` — Detect overdue items

#### Reminders & External Integration
- Discord Webhook integration with rich embeds
- Batch summary Discord notification
- node-cron scheduler (configurable via `REMINDER_CRON_SCHEDULE`)
- Reminder history recorded per action item

#### System Endpoints
- `GET /health` — Health check
- `GET /api/evaluation` — Candidate evaluation info

#### Documentation
- Swagger/OpenAPI 3.0 at `/api/docs`
- Raw spec at `/api/docs.json`
- README.md with setup, env vars, and usage examples
- DECISIONS.md with rationale for all key choices
- AI_APPROACH.md with prompt design and grounding strategy
- TESTING.md with scenario coverage

#### Testing
- Jest + Supertest unit tests for auth, meetings, and action items
- 30+ test cases covering happy paths, validation errors, and edge cases
