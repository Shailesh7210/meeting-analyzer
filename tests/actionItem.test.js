require('./setup');
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');

let token;
let meetingId;
let actionItemId;

beforeAll(async () => {
  await mongoose.connect(process.env.MONGODB_URI);

  const email = `actiontest_${Date.now()}@example.com`;
  await request(app).post('/api/auth/register').send({ name: 'Action Tester', email, password: 'pass1234' });
  const loginRes = await request(app).post('/api/auth/login').send({ email, password: 'pass1234' });
  token = loginRes.body.data.token;

  // Create a meeting to associate action items with
  const meetingRes = await request(app)
    .post('/api/meetings')
    .set('Authorization', `Bearer ${token}`)
    .send({
      title: 'Test Meeting for Actions',
      participants: ['alice@example.com'],
      meetingDate: '2026-05-20T10:00:00Z',
      transcript: [
        { timestamp: '00:10', speaker: 'Alice', text: 'I will prepare the report.' },
      ],
    });
  meetingId = meetingRes.body.data.meeting._id;
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
});

describe('Action Item Endpoints', () => {
  describe('POST /api/action-items', () => {
    it('should create an action item', async () => {
      const res = await request(app)
        .post('/api/action-items')
        .set('Authorization', `Bearer ${token}`)
        .send({
          task: 'Prepare the report',
          assignee: 'Alice',
          dueDate: '2026-06-01T00:00:00Z',
          meetingId,
          citations: [{ timestamp: '00:10', speaker: 'Alice', text: 'I will prepare the report.' }],
        });
      expect(res.status).toBe(201);
      expect(res.body.data.actionItem.task).toBe('Prepare the report');
      expect(res.body.data.actionItem.status).toBe('PENDING');
      actionItemId = res.body.data.actionItem._id;
    });

    it('should reject missing task', async () => {
      const res = await request(app)
        .post('/api/action-items')
        .set('Authorization', `Bearer ${token}`)
        .send({ assignee: 'Alice', meetingId });
      expect(res.status).toBe(422);
    });

    it('should reject invalid meetingId', async () => {
      const res = await request(app)
        .post('/api/action-items')
        .set('Authorization', `Bearer ${token}`)
        .send({ task: 'Do stuff', assignee: 'Bob', meetingId: 'not-an-id' });
      expect(res.status).toBe(422);
    });

    it('should reject invalid due date', async () => {
      const res = await request(app)
        .post('/api/action-items')
        .set('Authorization', `Bearer ${token}`)
        .send({ task: 'Do stuff', assignee: 'Bob', meetingId, dueDate: 'not-a-date' });
      expect(res.status).toBe(422);
    });
  });

  describe('GET /api/action-items', () => {
    it('should list action items', async () => {
      const res = await request(app)
        .get('/api/action-items')
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body.data.actionItems).toBeDefined();
      expect(res.body.pagination).toBeDefined();
    });

    it('should filter by status', async () => {
      const res = await request(app)
        .get('/api/action-items?status=PENDING')
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      res.body.data.actionItems.forEach((item) => {
        expect(item.status).toBe('PENDING');
      });
    });

    it('should reject invalid status filter', async () => {
      const res = await request(app)
        .get('/api/action-items?status=INVALID')
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(422);
    });
  });

  describe('PATCH /api/action-items/:id/status', () => {
    it('should update status to IN_PROGRESS', async () => {
      const res = await request(app)
        .patch(`/api/action-items/${actionItemId}/status`)
        .set('Authorization', `Bearer ${token}`)
        .send({ status: 'IN_PROGRESS' });
      expect(res.status).toBe(200);
      expect(res.body.data.actionItem.status).toBe('IN_PROGRESS');
    });

    it('should update status to COMPLETED', async () => {
      const res = await request(app)
        .patch(`/api/action-items/${actionItemId}/status`)
        .set('Authorization', `Bearer ${token}`)
        .send({ status: 'COMPLETED' });
      expect(res.status).toBe(200);
      expect(res.body.data.actionItem.status).toBe('COMPLETED');
    });

    it('should reject invalid status', async () => {
      const res = await request(app)
        .patch(`/api/action-items/${actionItemId}/status`)
        .set('Authorization', `Bearer ${token}`)
        .send({ status: 'INVALID_STATUS' });
      expect(res.status).toBe(422);
    });
  });

  describe('GET /api/action-items/overdue', () => {
    it('should return overdue items', async () => {
      // Create an overdue item (past due date, not completed)
      await request(app)
        .post('/api/action-items')
        .set('Authorization', `Bearer ${token}`)
        .send({
          task: 'Overdue task',
          assignee: 'Bob',
          dueDate: '2020-01-01T00:00:00Z', // past date
          meetingId,
        });

      const res = await request(app)
        .get('/api/action-items/overdue')
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body.data.overdue).toBeDefined();
      expect(res.body.data.count).toBeGreaterThan(0);
    });
  });
});
