/** Shared HTTP client. Endpoint paths and response contracts must come from the backend API. */

export class ApiError extends Error {
  constructor(message, { status = 0, body = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

/**
 * Create a small, testable API client. The base URL may be an absolute URL or
 * a same-origin path such as "/api" when the host provides a reverse proxy.
 */
export function createApiClient(baseUrl = '') {
  const normalizedBaseUrl = String(baseUrl).trim().replace(/\\/+$/, '');

  function isConfigured() {
    return normalizedBaseUrl.length > 0;
  }

  async function request(path, { signal, baseUrl: requestBaseUrl, ...options } = {}) {
    if (!isConfigured()) {
      throw new ApiError('The café API base URL has not been configured.');
    }
    if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')) {
      throw new TypeError('API paths must start with one slash.');
    }

    // A caller may override the base for endpoints outside the versioned API
    // namespace (Spring Security's /login and /logout are root-level routes).
    const requestBase = requestBaseUrl === undefined
      ? normalizedBaseUrl
      : String(requestBaseUrl).trim().replace(/\\/+$/, '');

    const headers = new Headers(options.headers ?? {});
    if (!headers.has('Accept')) headers.set('Accept', 'application/json');

    let response;
    try {
      response = await fetch(`${requestBase}${path}`, {
        ...options,
        signal,
        headers,
      });
    } catch (error) {
      if (error?.name === 'AbortError') throw error;
      throw new ApiError('The café service could not be reached.');
    }

    let responseText = '';
    try {
      if (response.status !== 204 && response.status !== 205) {
        responseText = await response.text();
      }
    } catch (error) {
      if (error?.name === 'AbortError') throw error;
      throw new ApiError('The café service response could not be read.', {
        status: response.status,
      });
    }

    const contentType = response.headers.get('content-type') ?? '';
    let body = responseText;

    // Include vendor/problem JSON media types (for example application/problem+json).
    const isJson = /application\\/(?:[a-z0-9.+-]+\\+)?json(?:\\s*;|$)/i.test(contentType);
    if (responseText && isJson) {
      try {
        body = JSON.parse(responseText);
      } catch {
        // Preserve the raw response so error details are not silently lost.
      }
    }

    if (!response.ok) {
      throw new ApiError(`The café service returned an error (${response.status}).`, {
        status: response.status,
        body,
      });
    }

    return body === '' ? null : body;
  }

  return { isConfigured, request };
}

const configuredApiBaseUrl = String(import.meta.env?.VITE_API_BASE_URL ?? '').trim().replace(/\\/+$/, '');
const apiClient = createApiClient(configuredApiBaseUrl);
const apiRootBaseUrl = configuredApiBaseUrl.replace(/\\/api\\/v1$/i, '');

export const isApiConfigured = apiClient.isConfigured;
export const apiRequest = apiClient.request;

// Spring Security form login/logout live at the server root, not under /api/v1.
// Keeping this derived from VITE_API_BASE_URL supports both absolute and proxy paths.
export const apiRootRequest = (path, options = {}) => apiClient.request(path, {
  ...options,
  baseUrl: apiRootBaseUrl,
});
