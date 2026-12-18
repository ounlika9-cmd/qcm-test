const TOKEN_KEY = 'qcm_admin_token';

export function getAdminToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setAdminToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

let onUnauthorizedCallback = null;
export function setOnUnauthorized(cb) {
  onUnauthorizedCallback = cb;
}

async function request(url, options = {}) {
  const { auth = false, body, headers = {}, ...rest } = options;
  const finalHeaders = { ...headers };

  if (auth) {
    const token = getAdminToken();
    if (token) {
      finalHeaders.Authorization = `Bearer ${token}`;
    }
  }

  let finalBody = body;
  if (body && !(body instanceof FormData)) {
    finalHeaders['Content-Type'] = 'application/json';
    finalBody = JSON.stringify(body);
  }

  const res = await fetch(url, {
    ...rest,
    headers: finalHeaders,
    body: finalBody,
  });

  let data = null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await res.json();
  } else {
    const text = await res.text();
    data = { message: text };
  }

  if (!res.ok) {
    if (res.status === 401 && auth) {
      setAdminToken('');
      if (onUnauthorizedCallback) onUnauthorizedCallback();
    }
    throw new Error(data?.error || data?.message || `HTTP ${res.status}`);
  }

  return data;
}

export const api = {
  // Public
  getVoiceConfig: () => request('/api/voice-config'),
  getMajors: () => request('/api/majors'),
  getMajorExams: (majorId) => request(`/api/majors/${majorId}/exams`),
  getExam: (examId) => request(`/api/exams/${examId}`),
  saveAttempt: (payload) => request('/api/attempts', { method: 'POST', body: payload }),
  getRecentAttempts: () => request('/api/attempts/recent'),

  // Auth
  loginAdmin: (username, password) =>
    request('/api/auth/login', { method: 'POST', body: { username, password } }),
  checkAdminMe: () => request('/api/auth/me', { auth: true }),

  // Admin Overview & Settings
  getAdminOverview: () => request('/api/admin/overview', { auth: true }),
  getAdminSettings: () => request('/api/admin/settings', { auth: true }),
  updateAdminSettings: (payload) =>
    request('/api/admin/settings', { method: 'PUT', auth: true, body: payload }),
  changeAdminPassword: (currentPassword, newPassword) =>
    request('/api/admin/change-password', {
      method: 'POST',
      auth: true,
      body: { currentPassword, newPassword },
    }),

  // Admin Majors
  getAdminMajors: () => request('/api/admin/majors', { auth: true }),
  createMajor: (payload) => request('/api/admin/majors', { method: 'POST', auth: true, body: payload }),
  updateMajor: (id, payload) =>
    request(`/api/admin/majors/${id}`, { method: 'PUT', auth: true, body: payload }),
  deleteMajor: (id) => request(`/api/admin/majors/${id}`, { method: 'DELETE', auth: true }),

  // Admin Exams
  getAdminExams: (majorId) =>
    request(`/api/admin/exams${majorId ? `?majorId=${majorId}` : ''}`, { auth: true }),
  getAdminExam: (id) => request(`/api/admin/exams/${id}`, { auth: true }),
  createExam: (payload) => request('/api/admin/exams', { method: 'POST', auth: true, body: payload }),
  updateExam: (id, payload) =>
    request(`/api/admin/exams/${id}`, { method: 'PUT', auth: true, body: payload }),
  deleteExam: (id) => request(`/api/admin/exams/${id}`, { method: 'DELETE', auth: true }),

  // Admin Scanner
  scanWithAi: (files, hint = '') => {
    const fd = new FormData();
    files.forEach((f) => fd.append('files', f));
    if (hint) fd.append('hint', hint);
    return request('/api/admin/scan/ai', { method: 'POST', auth: true, body: fd });
  },
  parseRawText: (text) =>
    request('/api/admin/scan/parse-text', { method: 'POST', auth: true, body: { text } }),

  // Admin Voice Studio
  updateVoiceSettings: (payload) =>
    request('/api/admin/voice-settings', { method: 'PUT', auth: true, body: payload }),
  uploadCustomVoice: (type, blob, filename) => {
    const fd = new FormData();
    fd.append('audio', blob, filename || `${type}.webm`);
    return request(`/api/admin/voice-upload/${type}`, { method: 'POST', auth: true, body: fd });
  },
  deleteCustomVoice: (type) =>
    request(`/api/admin/voice-upload/${type}`, { method: 'DELETE', auth: true }),
};
