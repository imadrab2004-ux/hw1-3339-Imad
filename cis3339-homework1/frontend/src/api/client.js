/**
 * Thin wrapper around fetch for the Express REST API.
 * Throws ApiError with the server's message so components can show it directly.
 */
export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

const BASE_URL = '/api';

async function request(method, path, body) {
  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the server. Make sure the backend is running.', 0);
  }

  const isJson = response.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    throw new ApiError(data?.error || `Request failed (${response.status})`, response.status, data?.details);
  }
  return data;
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  delete: (path) => request('DELETE', path),
};

export const studentsApi = {
  list: (search = '') => api.get(`/students${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  create: (student) => api.post('/students', student),
  remove: (id) => api.delete(`/students/${id}`),
};

export const coursesApi = {
  list: () => api.get('/courses'),
  create: (course) => api.post('/courses', course),
  remove: (id) => api.delete(`/courses/${id}`),
};

export const enrollmentsApi = {
  listByCourse: (courseId) => api.get(`/enrollments?courseId=${encodeURIComponent(courseId)}`),
  create: (studentId, courseId) => api.post('/enrollments', { studentId, courseId }),
  remove: (id) => api.delete(`/enrollments/${id}`),
};
