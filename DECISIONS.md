# Technical Decisions

## 1. Database: MongoDB + Mongoose

**Chosen:** MongoDB with Mongoose ODM

**Why:**
- Meeting transcripts are naturally document-shaped (nested arrays of segments)
- Analysis results (summary, actionItems, decisions) embed cleanly into the Meeting document
- Schema flexibility is useful as analysis output structures evolve
- Mongoose provides schema validation, virtuals, and middleware hooks

**Alternatives considered:**
- PostgreSQL: Strong for relational data, but the nested transcript + analysis structure would require several JOIN tables
- SQLite: Too limited for production; not suitable for concurrent connections

**Trade-offs:**
- No native ACID transactions across collections (not needed here)
- Less suited for complex relational queries (not a concern for this domain)

---

## 2. Authentication: JWT (Bearer Token)

**Chosen:** Stateless JWT authentication via `jsonwebtoken`

**Why:**
- Simple to implement with no session store required
- Works well for REST APIs and mobile clients
- Tokens are self-contained and easy to verify

**Alternatives considered:**
- Session-based auth: Would require a session store (Redis), adds infrastructure complexity
- OAuth2: Overkill for this scope; no social login needed

**Trade-offs:**
- No built-in token revocation (mitigation: short expiry + refresh token pattern can be added later)

---

## 3. AI Provider: Groq (LLaMA3-8B)

**Chosen:** Groq with the `llama3-8b-8192` model

**Why:**
- Groq offers a free tier with generous rate limits (no credit card required)
- Inference is extremely fast (tokens/second is among the best available)
- LLaMA3-8B is capable enough for structured JSON extraction tasks
- `response_format: { type: "json_object" }` enforces JSON output natively

**Alternatives considered:**
- OpenAI GPT-4o: Excellent quality but requires payment
- Gemini: Good free tier but JSON mode is less reliable
- Claude: Excellent but API access requires billing setup

**Trade-offs:**
- LLaMA3-8B may miss subtle context that larger models catch
- Mitigated by low temperature (0.1) and strict grounding prompt

---

## 4. External Integration: Discord Webhook

**Chosen:** Discord Webhook

**Why:**
- Completely free with no API key or approval required
- Create a webhook in 30 seconds from any Discord server
- Supports rich embeds for structured reminder messages
- Used directly in the reminder workflow (not just configured)

**Alternatives considered:**
- Slack Webhook: Also free, but requires workspace admin access
- Telegram Bot API: Free but requires bot registration and more setup steps
- Email (Resend): Requires domain verification

**Trade-offs:**
- Requires the team to have a Discord server (very common)
- No delivery confirmation beyond HTTP 204 status

---

## 5. Hallucination Prevention Strategy

**Approach:**
1. Prompt engineering: The system prompt explicitly forbids inventing attendees, decisions, or action items not present in the transcript
2. Low temperature (0.1): Reduces creative/hallucinated outputs
3. Post-processing validation: After receiving the AI response, all citation timestamps are validated against the actual transcript. Any citation referencing a timestamp not present in the transcript is removed
4. Items with zero valid citations after filtering are discarded entirely

**Why this matters:**
The assignment requires that all AI-generated insights be grounded in the transcript. A two-layer defense (prompt + post-processing) is more reliable than either alone.

---

## 6. Project Structure: Controller-Service-Route Pattern

**Why:**
- Routes handle HTTP parsing and validation
- Controllers handle business logic and HTTP response
- Services handle external integrations (Groq, Discord)
- Clear separation of concerns makes testing and maintenance easier

---

## 7. Scheduler: node-cron

**Chosen:** `node-cron` for the background reminder job

**Why:**
- Lightweight, no external dependencies or infrastructure
- Configurable via environment variable
- Sufficient for the scope of this assignment

**Alternatives considered:**
- Bull/BullMQ: Excellent for production job queues but requires Redis
- Agenda: MongoDB-backed scheduler, adds complexity

**Trade-offs:**
- Runs in-process; if the server restarts, the next run will be at the next scheduled interval
- Fine for the assignment; production systems might use a dedicated job queue
