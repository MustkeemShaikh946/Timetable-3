import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor — attach JWT
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Response interceptor — auto-refresh on 401
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const refreshToken = localStorage.getItem('refreshToken');
        if (!refreshToken) throw new Error('No refresh token');
        const { data } = await axios.post('/api/auth/refresh', { refreshToken });
        localStorage.setItem('accessToken', data.accessToken);
        localStorage.setItem('refreshToken', data.refreshToken);
        original.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(original);
      } catch {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

// ─── Auth ────────────────────────────────────────────────────────
export const authApi = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  logout: () => api.post('/auth/logout'),
  refresh: (refreshToken) => api.post('/auth/refresh', { refreshToken }),
  me: () => api.get('/auth/me'),
};

// ─── Generic CRUD factory ────────────────────────────────────────
function crud(base) {
  return {
    getAll: (params) => api.get(base, { params }),
    getById: (id) => api.get(`${base}/${id}`),
    create: (data) => api.post(base, data),
    update: (id, data) => api.put(`${base}/${id}`, data),
    delete: (id) => api.delete(`${base}/${id}`),
  };
}

export const departmentsApi    = crud('/departments');
export const academicYearsApi  = crud('/academic-years');
export const subjectsApi       = crud('/subjects');
export const teachersApi       = crud('/teachers');
export const roomsApi          = crud('/rooms');
export const timeslotsApi      = crud('/timeslots');
export const divisionsApi      = crud('/divisions');
export const batchesApi        = crud('/batches');
export const usersApi          = crud('/users');

export const teacherSubjectsApi = {
  getAll: () => api.get('/teacher-subjects'),
  create: (data) => api.post('/teacher-subjects', data),
  delete: (id) => api.delete(`/teacher-subjects/${id}`),
};

export const teacherAvailabilityApi = {
  getAll: (params) => api.get('/teacher-availability', { params }),
  toggle: (data) => api.post('/teacher-availability', data),
};

export const timetableApi = {
  getAll: () => api.get('/timetable'),
  getById: (id) => api.get(`/timetable/${id}`),
  getGrid: (id) => api.get(`/timetable/${id}/grid`),
  generate: (data) => api.post('/timetable/generate', data),
  publish: (id) => api.patch(`/timetable/${id}/publish`),
  getViolations: (id) => api.get(`/timetable/${id}/violations`),
  updateEntry: (entryId, data) => api.put(`/timetable/entry/${entryId}`, data),
  getStaffTimetable: (teacherId) => api.get(`/timetable/staff/${teacherId}`),
  delete: (id) => api.delete(`/timetable/${id}`),
};

export default api;
