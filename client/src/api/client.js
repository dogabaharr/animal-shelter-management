// One place that talks to the backend.
// Every page calls api.get / api.post instead of using fetch directly.
const BASE_URL = '/api/v1';

async function request(method, path, body) {
  const isFile = body instanceof FormData; // photo uploads are sent as a form, not JSON
  let response;
  try {
    response = await fetch(BASE_URL + path, {
      method,
      headers: body && !isFile ? { 'Content-Type': 'application/json' } : undefined,
      body: body && !isFile ? JSON.stringify(body) : body,
    });
  } catch {
    throw new Error('Sunucuya ulaşılamadı. Backend penceresi (npm run dev) açık mı?');
  }
  // 502/503/504: Vite could not reach the backend (the server window is closed)
  if ([502, 503, 504].includes(response.status)) {
    throw new Error('Sunucuya ulaşılamadı. Backend penceresi (npm run dev) açık mı?');
  }
  const result = await response.json().catch(() => ({}));
  // Login expired (or account closed): tell the app to show the login screen
  if (response.status === 401 && !path.startsWith('/auth/')) {
    window.dispatchEvent(new Event('auth:expired'));
  }
  if (!response.ok || !result.success) {
    // Show the first field error if there is one, otherwise the general message
    const message = result.errors?.[0]?.message || result.message || 'Bir hata oluştu.';
    throw new Error(message);
  }
  return result.data;
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  put: (path, body) => request('PUT', path, body),
  patch: (path, body) => request('PATCH', path, body),
  delete: (path) => request('DELETE', path),
  upload: (path, formData) => request('POST', path, formData),
};
