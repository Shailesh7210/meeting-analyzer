# Testing

## Test Framework

- **Jest** — test runner
- **Supertest** — HTTP integration testing

## Running Tests

```bash
npm test                # Run all tests
npm run test:coverage   # Run with coverage report
```

## Test Suites

### `tests/auth.test.js`
| Scenario | Expected |
|----------|----------|
| Register new user | 201, token returned, password not exposed |
| Register duplicate email | 409 DUPLICATE_ERROR |
| Register invalid email | 422 VALIDATION_ERROR |
| Register short password | 422 VALIDATION_ERROR |
| Register missing name | 422 VALIDATION_ERROR |
| Login correct credentials | 200, token returned |
| Login wrong password | 401 INVALID_CREDENTIALS |
| Login non-existent user | 401 INVALID_CREDENTIALS |
| Get /me with valid token | 200, user returned |
| Get /me without token | 401 UNAUTHORIZED |
| Get /me with invalid token | 401 INVALID_TOKEN |

### `tests/meeting.test.js`
| Scenario | Expected |
|----------|----------|
| Create meeting (valid) | 201, meeting returned |
| Create meeting without title | 422 VALIDATION_ERROR |
| Create meeting invalid participant email | 422 VALIDATION_ERROR |
| Create meeting empty transcript | 422 VALIDATION_ERROR |
| Create meeting unauthenticated | 401 UNAUTHORIZED |
| Get meeting by ID | 200, meeting returned |
| Get non-existent meeting | 404 NOT_FOUND |
| Get meeting invalid mongo ID | 422 VALIDATION_ERROR |
| List meetings with pagination | 200, pagination metadata |
| List meetings filter by title | 200, filtered results |

### `tests/actionItem.test.js`
| Scenario | Expected |
|----------|----------|
| Create action item (valid) | 201, PENDING status |
| Create action item missing task | 422 VALIDATION_ERROR |
| Create action item invalid meetingId | 422 VALIDATION_ERROR |
| Create action item invalid dueDate | 422 VALIDATION_ERROR |
| List action items | 200, paginated |
| Filter action items by status | 200, only matching status |
| Filter action items invalid status | 422 VALIDATION_ERROR |
| Update status to IN_PROGRESS | 200, status updated |
| Update status to COMPLETED | 200, status updated |
| Update with invalid status | 422 VALIDATION_ERROR |
| Get overdue items | 200, items with past dueDate |

## Edge Cases Considered

- Empty transcripts rejected before AI analysis runs
- Invalid ObjectIds handled gracefully (400, not 500)
- Unauthenticated requests to protected routes return 401 (not 500)
- Overdue query uses `$lt: now` and excludes COMPLETED items
- Reminder history is recorded even on Discord send failure

## Limitations

- AI analysis endpoint is not unit-tested (requires live Groq API key)
- Discord webhook integration is not tested in CI (requires live webhook)
- Tests run against a local MongoDB instance; ensure MongoDB is running before `npm test`
- The `hintro_test` database is dropped after each test suite (safe to re-run)
