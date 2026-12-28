/** Shared HTTP client. Endpoint paths and response contracts must come from the backend API. */
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, { status = 0, body = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

export function isApiConfigured() {
  return API_BASE_URL.length > 0;
}

export async function apiRequest(path, { signal, ...options } = {}) {
  if (!isApiConfigured()) throw new ApiError('The café API base URL has not been configured.');
  if (typeof path !== 'string' || !path.startsWith('/')) {
    throw new TypeError('API paths must begin with "/".');
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      signal,
      headers: { Accept: 'application/json', ...options.headers },
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError('The café service could not be reached.');
  }

  const contentType = response.headers.get('content-type') ?? '';
  const body = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : await response.text().catch(() => '');

  if (!response.ok) {
    throw new ApiError(`The café service returned an error (${response.status}).`, {
      status: response.status,
      body,
    });
  }
  return body;
}
