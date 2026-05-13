const request = require('supertest');
const { createApp, connectDB, clearDB, disconnectDB } = require('./setup');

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

describe('Authentication Module', () => {
  // UT-01: User registration with valid data → 201 Created
  it('UT-01: should register a new user with valid data', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test User', email: 'test@example.com', password: 'password123' });

    expect(res.status).toBe(201);
    expect(res.body.msg).toMatch(/registered/i);
    expect(res.body.user).toBeDefined();
    expect(res.body.user.email).toBe('test@example.com');
  });

  // UT-02: Registration with duplicate email → 400
  it('UT-02: should reject registration with duplicate email', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'User A', email: 'dup@example.com', password: 'password123' });

    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'User B', email: 'dup@example.com', password: 'password456' });

    expect(res.status).toBe(400);
    expect(res.body.msg).toMatch(/exists/i);
  });

  // UT-03: Login with valid credentials → 200 + JWT
  it('UT-03: should login and return JWT with valid credentials', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test', email: 'login@example.com', password: 'password123' });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'login@example.com', password: 'password123' });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
    expect(typeof res.body.token).toBe('string');
    expect(res.body.user.email).toBe('login@example.com');
  });

  // UT-04: Login with wrong password → 401
  it('UT-04: should reject login with wrong password', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test', email: 'wrong@example.com', password: 'password123' });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'wrong@example.com', password: 'wrongpassword' });

    expect(res.status).toBe(401);
    expect(res.body.msg).toMatch(/invalid/i);
  });

  // ST-07: Access protected route without JWT → 401
  it('ST-07: should return 401 when accessing protected route without token', async () => {
    const res = await request(app).get('/api/subscriptions/my');
    expect(res.status).toBe(401);
  });

  // IT-01: Register and Login Flow → JWT issued
  it('IT-01: should complete register → login flow successfully', async () => {
    const regRes = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Flow User', email: 'flow@example.com', password: 'securepass' });
    expect(regRes.status).toBe(201);

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'flow@example.com', password: 'securepass' });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.token).toBeDefined();
  });
});
