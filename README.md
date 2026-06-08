# Hintro Meeting Intelligence Service

An AI-powered meeting intelligence backend that helps users manage meetings, extract actionable insights with citations, track action items, detect overdue tasks, and send reminders via Discord.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Runtime | Node.js |
| Framework | Express.js |
| Database | MongoDB + Mongoose |
| AI Provider | Groq (LLaMA3-8B) |
| Reminders | Discord Webhook |
| Scheduler | node-cron |
| Auth | JWT (jsonwebtoken) |
| Docs | Swagger / OpenAPI 3.0 |
| Logging | Winston |
| Testing | Jest + Supertest |

---

## Prerequisites

- Node.js >= 18
- MongoDB (local or Atlas)
- Groq API key (free at https://console.groq.com)
- Discord Webhook URL (free, create in any Discord server)

---

## Local Setup

### 1. Clone the repository

```bash
git clone https://github.com/yourname/hintro-meeting-intelligence.git
cd hintro-meeting-intelligence
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment

```bash
cp .env.example .env
```

Edit `.env` with your values:

```env
PORT=3000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/hintro_meeting_intelligence
JWT_SECRET=your_super_secret_key
JWT_EXPIRES_IN=7d
GROQ_API_KEY=gsk_your_groq_key_here
DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/xxx/yyy
REMINDER_CRON_SCHEDULE=0 * * * *
CANDIDATE_NAME=Your Name
CANDIDATE_EMAIL=you@example.com
REPO_URL=https://github.com/yourname/hintro-meeting-intelligence
DEPLOYED_URL=https://your-app.onrender.com
```

### 4. Create logs directory

```bash
mkdir -p logs
```

### 5. Start the server

```bash
# Development (with auto-reload)
npm run dev

# Production
npm start
```

### 6. Access Swagger docs

```
http://localhost:3000/api/docs
```

---

## Running Tests

```bash
npm test
```

> Tests require a running MongoDB instance. Tests use a separate `hintro_test` database that is dropped after each test suite.

---

## API Usage Examples

### Register

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name": "Alice", "email": "alice@example.com", "password": "secret123"}'
```

### Login

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "alice@example.com", "password": "secret123"}'
```

### Create a Meeting

```bash
curl -X POST http://localhost:3000/api/meetings \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Sprint Planning",
    "participants": ["alice@example.com", "bob@example.com"],
    "meetingDate": "2026-05-20T10:00:00Z",
    "transcript": [
      {"timestamp": "00:10", "speaker": "John", "text": "We should launch next Friday."},
      {"timestamp": "00:20", "speaker": "Alice", "text": "I will prepare release notes."}
    ]
  }'
```

### Analyze a Meeting

```bash
curl -X POST http://localhost:3000/api/meetings/<meeting_id>/analyze \
  -H "Authorization: Bearer <token>"
```

### Get Overdue Action Items

```bash
curl http://localhost:3000/api/action-items/overdue \
  -H "Authorization: Bearer <token>"
```

---

## Deployment (Render)

1. Create a new **Web Service** on [render.com](https://render.com)
2. Connect your GitHub repository
3. Set build command: `npm install`
4. Set start command: `npm start`
5. Add all environment variables from `.env`
6. Use a free [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) cluster for `MONGODB_URI`

---

## Project Structure

```
src/
├── app.js                  # Express app entry point
├── config/
│   ├── database.js         # MongoDB connection
│   └── swagger.js          # OpenAPI spec config
├── controllers/
│   ├── authController.js
│   ├── meetingController.js
│   └── actionItemController.js
├── jobs/
│   └── reminderJob.js      # node-cron scheduler
├── middleware/
│   ├── auth.js             # JWT verification
│   ├── errorHandler.js     # Global error handler
│   ├── requestLogger.js    # HTTP request logging
│   ├── trace.js            # Trace ID injection
│   └── validate.js         # express-validator runner
├── models/
│   ├── User.js
│   ├── Meeting.js
│   └── ActionItem.js
├── routes/
│   ├── authRoutes.js
│   ├── meetingRoutes.js
│   ├── actionItemRoutes.js
│   └── systemRoutes.js
├── services/
│   ├── groqService.js      # AI analysis + grounding
│   └── discordService.js   # Discord webhook integration
└── utils/
    ├── logger.js           # Winston logger
    └── response.js         # Unified response format
tests/
├── setup.js
├── auth.test.js
├── meeting.test.js
└── actionItem.test.js
```
