const TOKEN_KEY = 'memlab_token';

let onExpired = () => {};

export const getToken = () => localStorage.getItem(TOKEN_KEY);

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export function onSessionExpired(callback) {
  onExpired = callback;
}

export async function api(method, path, body) {
  const token = getToken();
  let response;

  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` })
      },
      body: body && JSON.stringify(body)
    });
  } catch {
    throw new Error('Could not reach the server. Check your connection and try again.');
  }

  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({}));
  if (response.ok) return data;

  if (response.status === 401 && token) onExpired();
  throw new Error(data.error || 'Something went wrong. Please try again.');
}
