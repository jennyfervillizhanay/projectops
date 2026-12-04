let csrf: { token: string; header: string } | undefined;
export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}
export async function api<T = void>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const headers: Record<string, string> = {};
  if (method !== 'GET') {
    csrf = await fetch('/api/csrf', { credentials: 'same-origin' }).then((r) => r.json());
    headers[csrf!.header] = csrf!.token;
  }
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch('/api' + path, {
    method,
    headers,
    credentials: 'same-origin',
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    if (response.status === 401) window.dispatchEvent(new Event('projectops-session-expired'));
    let message = 'No se ha podido completar la operación.';
    try {
      message = (await response.json()).message || message;
    } catch {
      /* El servidor puede responder sin JSON. */
    }
    throw new ApiError(
      response.status === 401 ? 'La sesión ha caducado. Inicia sesión de nuevo.' : message,
      response.status,
    );
  }
  return response.status === 204 || response.headers.get('content-length') === '0'
    ? (undefined as T)
    : await response.text().then((text) => (text ? JSON.parse(text) : undefined));
}
export async function uploadPhoto(file: File) {
  const token = await fetch('/api/csrf').then((r) => r.json());
  const body = new FormData();
  body.append('file', file);
  const r = await fetch('/api/profile/photo', {
    method: 'POST',
    headers: { [token.header]: token.token },
    body,
  });
  if (!r.ok) {
    if (r.status === 401) window.dispatchEvent(new Event('projectops-session-expired'));
    const data = await r.json().catch(() => ({}));
    throw new Error(data.message || 'No se ha podido guardar la fotografía.');
  }
}
export async function login(username: string, password: string) {
  const token = await fetch('/api/csrf').then((r) => r.json());
  const r = await fetch('/api/login', {
    method: 'POST',
    headers: { [token.header]: token.token, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ username, password }),
  });
  if (!r.ok) throw new Error('Usuario o contraseña incorrectos.');
}
