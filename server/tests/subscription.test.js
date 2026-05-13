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

/** Helper: create an admin, login, and return token */
async function getAdminToken() {
  const hash = await bcrypt.hash('adminpass', 10);
  await User.create({ name: 'Admin', email: 'admin@test.com', passwordHash: hash, role: 'admin' });
  const res = await request(app).post('/api/auth/login').send({ email: 'admin@test.com', password: 'adminpass' });
  return res.body.token;
}

/** Helper: create a user, login, and return token */
async function getUserToken() {
  const hash = await bcrypt.hash('userpass', 10);
  await User.create({ name: 'User', email: 'user@test.com', passwordHash: hash, role: 'user' });
  const res = await request(app).post('/api/auth/login').send({ email: 'user@test.com', password: 'userpass' });
  return res.body.token;
}

/** Helper: admin creates a plan and returns plan object */
async function createPlan(adminToken, overrides = {}) {
  const data = {
    name: 'Test Plan',
    description: 'A test plan',
    price: 19.99,
    durationDays: 30,
    features: ['Feature 1'],
    ...overrides,
  };
  const res = await request(app).post('/api/plans').set('Authorization', `Bearer ${adminToken}`).send(data);
  return res.body;
}

describe('Subscription Module', () => {
  // IT-02: Login, GET plans, POST subscription → correct dates
  it('IT-02: should subscribe to a plan with correct dates', async () => {
    const adminToken = await getAdminToken();
    const plan = await createPlan(adminToken, { durationDays: 30 });
    const userToken = await getUserToken();

    const before = new Date();

    const res = await request(app)
      .post('/api/subscriptions')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ planId: plan._id });

    expect(res.status).toBe(201);
    expect(res.body.status).toBe('active');
    expect(res.body.paymentStatus).toBe('paid');

    // UT-06: end date = start + durationDays
    const start = new Date(res.body.startDate);
    const end = new Date(res.body.endDate);
    const diffDays = Math.round((end - start) / (1000 * 60 * 60 * 24));
    expect(diffDays).toBe(30);
  });

  it('should prevent subscribing when already active', async () => {
    const adminToken = await getAdminToken();
    const plan = await createPlan(adminToken);
    const userToken = await getUserToken();

    await request(app)
      .post('/api/subscriptions')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ planId: plan._id });

    const res = await request(app)
      .post('/api/subscriptions')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ planId: plan._id });

    expect(res.status).toBe(400);
    expect(res.body.msg).toMatch(/already/i);
  });

  it('should list user subscriptions', async () => {
    const adminToken = await getAdminToken();
    const plan = await createPlan(adminToken);
    const userToken = await getUserToken();

    await request(app)
      .post('/api/subscriptions')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ planId: plan._id });

    const res = await request(app)
      .get('/api/subscriptions/my')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.length).toBe(1);
    expect(res.body[0].status).toBe('active');
  });

  // IT-04: Subscribe then cancel → status = cancelled
  it('IT-04: should cancel an active subscription', async () => {
    const adminToken = await getAdminToken();
    const plan = await createPlan(adminToken);
    const userToken = await getUserToken();

    const subRes = await request(app)
      .post('/api/subscriptions')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ planId: plan._id });

    const cancelRes = await request(app)
      .put(`/api/subscriptions/${subRes.body._id}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.subscription.status).toBe('cancelled');
  });

  // FR-12: Plan upgrade/downgrade
  it('FR-12: should change from one plan to another', async () => {
    const adminToken = await getAdminToken();
    const plan1 = await createPlan(adminToken, { name: 'Basic', price: 9.99, durationDays: 30 });
    const plan2 = await createPlan(adminToken, { name: 'Pro', price: 29.99, durationDays: 30 });
    const userToken = await getUserToken();

    // Subscribe to plan1
    await request(app)
      .post('/api/subscriptions')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ planId: plan1._id });

    // Change to plan2
    const changeRes = await request(app)
      .put('/api/subscriptions/change-plan')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ planId: plan2._id });

    expect(changeRes.status).toBe(200);
    expect(changeRes.body.subscription.planId.name).toBe('Pro');
    expect(changeRes.body.subscription.status).toBe('active');

    // Verify old subscription is cancelled, new is active
    const allRes = await request(app)
      .get('/api/subscriptions/my')
      .set('Authorization', `Bearer ${userToken}`);

    const active = allRes.body.filter((s) => s.status === 'active');
    const cancelled = allRes.body.filter((s) => s.status === 'cancelled');
    expect(active.length).toBe(1);
    expect(cancelled.length).toBe(1);
  });

  it('FR-12: should reject change to same plan', async () => {
    const adminToken = await getAdminToken();
    const plan = await createPlan(adminToken);
    const userToken = await getUserToken();

    await request(app)
      .post('/api/subscriptions')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ planId: plan._id });

    const res = await request(app)
      .put('/api/subscriptions/change-plan')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ planId: plan._id });

    expect(res.status).toBe(400);
    expect(res.body.msg).toMatch(/already subscribed/i);
  });

  // IT-06: Admin analytics
  it('IT-06: admin analytics should return correct counts', async () => {
    const adminToken = await getAdminToken();
    const plan = await createPlan(adminToken);
    const userToken = await getUserToken();

    await request(app)
      .post('/api/subscriptions')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ planId: plan._id });

    const res = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.totalUsers).toBe(1); // only the user, not admin
    expect(res.body.activeSubscriptions).toBe(1);
    expect(typeof res.body.monthlyRevenue).toBe('number');
  });
});
