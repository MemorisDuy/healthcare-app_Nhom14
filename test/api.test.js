const request = require('supertest');
const app = require('../server');

describe('Healthcare App API Tests', () => {
  
  // Test health check
  describe('GET /health', () => {
    it('should return health status', async () => {
      const res = await request(app)
        .get('/health')
        .expect(200);
      
      expect(res.body.status).toBe('healthy');
      expect(res.body.timestamp).toBeDefined();
      expect(res.body.uptime).toBeDefined();
    });
  });

  // Test authentication
  describe('POST /api/auth/register', () => {
    it('should register a new user', async () => {
      const userData = {
        username: 'testuser123',
        email: 'test@example.com',
        password: 'password123',
        name: 'Test User',
        age: 25,
        gender: 'male'
      };

      const res = await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(201);
      
      expect(res.body.success).toBe(true);
      expect(res.body.message).toContain('Đăng ký thành công');
    });

    it('should reject invalid email', async () => {
      const userData = {
        username: 'testuser456',
        email: 'invalid-email',
        password: 'password123',
        name: 'Test User 2',
        age: 25,
        gender: 'female'
      };

      const res = await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(400);
      
      expect(res.body.success).toBe(false);
      expect(res.body.error).toContain('Lỗi xác thực dữ liệu');
    });
  });

  describe('POST /api/auth/login', () => {
    it('should login with valid credentials', async () => {
      const loginData = {
        username: 'admin',
        password: 'admin123'
      };

      const res = await request(app)
        .post('/api/auth/login')
        .send(loginData)
        .expect(200);
      
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeDefined();
      expect(res.body.data.user).toBeDefined();
    });

    it('should reject invalid credentials', async () => {
      const loginData = {
        username: 'admin',
        password: 'wrongpassword'
      };

      const res = await request(app)
        .post('/api/auth/login')
        .send(loginData)
        .expect(401);
      
      expect(res.body.success).toBe(false);
      expect(res.body.error).toContain('Tên đăng nhập hoặc mật khẩu không đúng');
    });
  });

  // Test disease prediction
  describe('POST /api/predict/symptoms', () => {
    let authToken;

    beforeAll(async () => {
      // Login to get token
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({
          username: 'admin',
          password: 'admin123'
        });
      
      authToken = loginRes.body.data.token;
    });

    it('should predict disease from symptoms', async () => {
      const symptoms = {
        symptoms: 'headache fever cough'
      };

      const res = await request(app)
        .post('/api/predict/symptoms')
        .set('Authorization', `Bearer ${authToken}`)
        .send(symptoms)
        .expect(200);
      
      expect(res.body.success).toBe(true);
      expect(res.body.data.predictions).toBeDefined();
    });

    it('should reject empty symptoms', async () => {
      const symptoms = {
        symptoms: ''
      };

      const res = await request(app)
        .post('/api/predict/symptoms')
        .set('Authorization', `Bearer ${authToken}`)
        .send(symptoms)
        .expect(400);
      
      expect(res.body.success).toBe(false);
    });
  });

  // Test chat
  describe('POST /api/chat/send', () => {
    let authToken;

    beforeAll(async () => {
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({
          username: 'admin',
          password: 'admin123'
        });
      
      authToken = loginRes.body.data.token;
    });

    it('should send chat message', async () => {
      const chatData = {
        query: 'What are the symptoms of flu?'
      };

      const res = await request(app)
        .post('/api/chat/send')
        .set('Authorization', `Bearer ${authToken}`)
        .send(chatData)
        .expect(200);
      
      expect(res.body.success).toBe(true);
      expect(res.body.data.response).toBeDefined();
    });
  });

  // Test drug search
  describe('GET /api/drugs/search/:drugName', () => {
    it('should search for drug information', async () => {
      const res = await request(app)
        .get('/api/drugs/search/aspirin')
        .expect(200);
      
      expect(res.body.success).toBe(true);
      expect(res.body.data.drugs).toBeDefined();
    });

    it('should handle invalid drug name', async () => {
      const res = await request(app)
        .get('/api/drugs/search/a')
        .expect(400);
      
      expect(res.body.success).toBe(false);
    });
  });

  // Test admin endpoints
  describe('GET /api/admin/dashboard', () => {
    let authToken;

    beforeAll(async () => {
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({
          username: 'admin',
          password: 'admin123'
        });
      
      authToken = loginRes.body.data.token;
    });

    it('should get dashboard stats', async () => {
      const res = await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
      
      expect(res.body.success).toBe(true);
      expect(res.body.data.totalUsers).toBeDefined();
      expect(res.body.data.totalPatients).toBeDefined();
    });
  });

  // Test 404 handler
  describe('GET /nonexistent', () => {
    it('should return 404 for non-existent routes', async () => {
      const res = await request(app)
        .get('/nonexistent')
        .expect(404);
      
      expect(res.body.error).toContain('Trang không tồn tại');
    });
  });
});


