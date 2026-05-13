import axios from 'axios';

const API = axios.create({
  baseURL: 'http://localhost:5000/api',
});

// Request interceptor — attach JWT token
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor — handle 401
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (name, email, password) => API.post('/auth/register', { name, email, password }),
  login: (email, password) => API.post('/auth/login', { email, password }),
  getMe: (token) => API.get('/auth/me', { headers: { Authorization: `Bearer ${token}` } }),
};

// Plan API
export const planAPI = {
  getPlans: () => API.get('/plans'),
  getAllPlans: () => API.get('/plans/all'),
  createPlan: (data) => API.post('/plans', data),
  updatePlan: (id, data) => API.put(`/plans/${id}`, data),
  deletePlan: (id) => API.delete(`/plans/${id}`),
};

// Subscription API
export const subscriptionAPI = {
  subscribe: (planId) => API.post('/subscriptions', { planId }),
  getMy: () => API.get('/subscriptions/my'),
  cancel: (id) => API.put(`/subscriptions/${id}/cancel`),
  changePlan: (planId) => API.put('/subscriptions/change-plan', { planId }),
};

// Admin API
export const adminAPI = {
  getSubscriptions: (params) => API.get('/admin/subscriptions', { params }),
  getAnalytics: () => API.get('/admin/analytics'),
  getUsers: () => API.get('/admin/users'),
};

// Notification API
export const notificationAPI = {
  getMy: () => API.get('/notifications/my'),
  markRead: (id) => API.put(`/notifications/${id}/read`),
};

export default API;
