// Thin wrapper around fetch for talking to the REST API
const TOKEN_KEY = 'circle_token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export async function api(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;

  let payload;
  if (form) payload = form; // FormData: the browser sets the content-type
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(`/api${path}`, { method, headers, body: payload });
  } catch {
    throw Object.assign(new Error('Network error - please check your connection'), { status: 0 });
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // token expired / user deleted: tell the app so it can log out cleanly
    if (res.status === 401 && token && !path.startsWith('/auth/')) window.dispatchEvent(new Event('session-expired'));
    throw Object.assign(new Error(data.error || 'Something went wrong'), { status: res.status });
  }
  return data;
}
