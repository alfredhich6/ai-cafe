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
  let normalizedBaseUrl = String(baseUrl).trim();
  while (normalizedBaseUrl.endsWith('/')) normalizedBaseUrl = normalizedBaseUrl.slice(0, -1);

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

    // Spring Security's /login and /logout are root-level, outside /api/v1.
    let requestBase = requestBaseUrl === undefined ? normalizedBaseUrl : String(requestBaseUrl).trim();
    while (requestBase.endsWith('/')) requestBase = requestBase.slice(0, -1);

    const headers = new Headers(options.headers ?? {});
    if (!headers.has('Accept')) headers.set('Accept', 'application/json');

    let response;
    try {
      response = await fetch(\`\${requestBase}\${path}\`, {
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
    const isJson = /application\/(?:[a-z0-9.+-]+\+)?json(?:\s*;|$)/i.test(contentType);
    if (responseText && isJson) {
      try {
        body = JSON.parse(responseText);
      } catch {
        // Preserve the raw response so error details are not silently lost.
      }
    }

    if (!response.ok) {
      throw new ApiError(\`The café service returned an error (\${response.status}).\`, {
        status: response.status,
        body,
      });
    }

    return body === '' ? null : body;
  }

  return { isConfigured, request };
}

let configuredApiBaseUrl = String(import.meta.env?.VITE_API_BASE_URL ?? '').trim();
while (configuredApiBaseUrl.endsWith('/')) configuredApiBaseUrl = configuredApiBaseUrl.slice(0, -1);
const apiClient = createApiClient(configuredApiBaseUrl);
const apiSuffix = '/api/v1';
const apiRootBaseUrl = configuredApiBaseUrl.toLowerCase().endsWith(apiSuffix)
  ? configuredApiBaseUrl.slice(0, -apiSuffix.length)
  : configuredApiBaseUrl;

export const isApiConfigured = apiClient.isConfigured;
export const apiRequest = apiClient.request;

// Keep this derived from VITE_API_BASE_URL for absolute URLs and same-origin proxies.
export const apiRootRequest = (path, options = {}) => apiClient.request(path, {
  ...options,
  baseUrl: apiRootBaseUrl,
});
