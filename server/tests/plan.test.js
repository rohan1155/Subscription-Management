const request = require('supertest');
const { createApp, connectDB, clearDB, disconnectDB } = require('./setup');
const User = require('../models/User');
const bcrypt = require('bcryptjs');

let app;

beforeAll(async () => {
  await connectDB();
  app = createApp();
});

afterEach(async () => {
  await clearDB();
});

afterAll(async () => {
  await disconnectDB();
});

/** Helper: create an admin user and return their JWT */
async function getAdminToken() {
  const hash = await bcrypt.hash('adminpass', 10);
  await User.create({ name: 'Admin', email: 'admin@test.com', passwordHash: hash, role: 'admin' });
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email: 'admin@test.com', password: 'adminpass' });
  return res.body.token;
}

/** Helper: create a regular user and return their JWT */
async function getUserToken() {
  const hash = await bcrypt.hash('userpass', 10);
  await User.create({ name: 'User', email: 'user@test.com', passwordHash: hash, role: 'user' });
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email: 'user@test.com', password: 'userpass' });
  return res.body.token;
}

describe('Plan Management Module', () => {
  // UT-05: Plan creation with valid data → 201
  it('UT-05: should create a plan with valid data (admin)', async () => {
    const token = await getAdminToken();

    const res = await request(app)
      .post('/api/plans')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Basic Plan',
        description: 'A basic subscription plan',
        price: 9.99,
        durationDays: 30,
        features: ['Feature A', 'Feature B'],
      });

    expect(res.status).toBe(201);
    expect(res.body.name).toBe('Basic Plan');
    expect(res.body.price).toBe(9.99);
    expect(res.body.durationDays).toBe(30);
    expect(res.body.isActive).toBe(true);
  });

  // IT-03: Admin creates plan → retrievable by users
  it('IT-03: admin-created plan should be retrievable by public GET', async () => {
    const token = await getAdminToken();

    await request(app)
      .post('/api/plans')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Pro Plan', description: 'Professional tier', price: 29.99, durationDays: 30 });

    const res = await request(app).get('/api/plans');
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(1);
    expect(res.body[0].name).toBe('Pro Plan');
  });

  // ST-06: Non-admin attempts admin route → 403
  it('ST-06: should return 403 when non-admin user accesses admin route', async () => {
    const token = await getUserToken();

    const res = await request(app)
      .post('/api/plans')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Hack Plan', description: 'Should fail', price: 1, durationDays: 7 });

    expect(res.status).toBe(403);
  });

  it('should update a plan (admin)', async () => {
    const token = await getAdminToken();

    const createRes = await request(app)
      .post('/api/plans')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Old Name', description: 'Desc', price: 10, durationDays: 30 });

    const res = await request(app)
      .put(`/api/plans/${createRes.body._id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'New Name', price: 15 });

    expect(res.status).toBe(200);
    expect(res.body.name).toBe('New Name');
    expect(res.body.price).toBe(15);
  });

  it('should soft-delete (deactivate) a plan (admin)', async () => {
    const token = await getAdminToken();

    const createRes = await request(app)
      .post('/api/plans')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'To Delete', description: 'Desc', price: 5, durationDays: 7 });

    const res = await request(app)
      .delete(`/api/plans/${createRes.body._id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.plan.isActive).toBe(false);

    // Should no longer appear in public listing
    const listRes = await request(app).get('/api/plans');
    expect(listRes.body.length).toBe(0);
  });
});
