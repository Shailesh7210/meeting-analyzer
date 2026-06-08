require('./setup');
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');

let token;
let meetingId;

const sampleMeeting = {
  title: 'Sprint Planning',
  participants: ['alice@example.com', 'bob@example.com'],
  meetingDate: '2026-05-20T10:00:00Z',
  transcript: [
    { timestamp: '00:10', speaker: 'John', text: 'We should launch next Friday.' },
    { timestamp: '00:20', speaker: 'Alice', text: 'I will prepare release notes.' },
    { timestamp: '00:30', speaker: 'Bob', text: 'I agree with the launch date.' },
  ],
};

beforeAll(async () => {
  await mongoose.connect(process.env.MONGODB_URI);

  // Register + login
  const email = `meetingtest_${Date.now()}@example.com`;
  await request(app).post('/api/auth/register').send({ name: 'Meeting Tester', email, password: 'pass1234' });
  const loginRes = await request(app).post('/api/auth/login').send({ email, password: 'pass1234' });
  token = loginRes.body.data.token;
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
});

describe('Meeting Endpoints', () => {
  describe('POST /api/meetings', () => {
    it('should create a meeting', async () => {
      const res = await request(app)
        .post('/api/meetings')
        .set('Authorization', `Bearer ${token}`)
        .send(sampleMeeting);
      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.meeting.title).toBe(sampleMeeting.title);
      expect(res.body.data.meeting.transcript).toHaveLength(3);
      meetingId = res.body.data.meeting._id;
    });

    it('should reject meeting without title', async () => {
      const { title, ...noTitle } = sampleMeeting;
      const res = await request(app)
        .post('/api/meetings')
        .set('Authorization', `Bearer ${token}`)
        .send(noTitle);
      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('should reject invalid participant email', async () => {
      const res = await request(app)
        .post('/api/meetings')
        .set('Authorization', `Bearer ${token}`)
        .send({ ...sampleMeeting, participants: ['not-an-email'] });
      expect(res.status).toBe(422);
    });

    it('should reject empty transcript', async () => {
      const res = await request(app)
        .post('/api/meetings')
        .set('Authorization', `Bearer ${token}`)
        .send({ ...sampleMeeting, transcript: [] });
      expect(res.status).toBe(422);
    });

    it('should reject unauthenticated request', async () => {
      const res = await request(app).post('/api/meetings').send(sampleMeeting);
      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/meetings/:id', () => {
    it('should get meeting by id', async () => {
      const res = await request(app)
        .get(`/api/meetings/${meetingId}`)
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body.data.meeting._id).toBe(meetingId);
    });

    it('should return 404 for non-existent meeting', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const res = await request(app)
        .get(`/api/meetings/${fakeId}`)
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(404);
    });

    it('should return 400 for invalid mongo id', async () => {
      const res = await request(app)
        .get('/api/meetings/invalid-id')
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(422);
    });
  });

  describe('GET /api/meetings', () => {
    it('should list meetings with pagination', async () => {
      const res = await request(app)
        .get('/api/meetings?page=1&limit=5')
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.meetings).toBeDefined();
      expect(res.body.pagination).toBeDefined();
      expect(res.body.pagination.page).toBe(1);
    });

    it('should filter meetings by title', async () => {
      const res = await request(app)
        .get('/api/meetings?title=Sprint')
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body.data.meetings.length).toBeGreaterThan(0);
    });
  });
});
