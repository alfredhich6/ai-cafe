import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError, createApiClient } from './api.js';

function replaceFetch(t, implementation) {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = implementation;
  t.after(() => {
    globalThis.fetch = originalFetch;
  });
}

test('reports an empty base URL as not configured', async () => {
  const client = createApiClient('  ');
  assert.equal(client.isConfigured(), false);
  await assert.rejects(client.request('/v1/menu'), (error) => {
    assert.ok(error instanceof ApiError);
    assert.equal(error.status, 0);
    return true;
  });
});

test('normalizes the base URL and parses a successful JSON response', async (t) => {
  let requestedUrl;
  let requestedInit;
  replaceFetch(t, async (url, init) => {
    requestedUrl = url;
    requestedInit = init;
    return new Response(JSON.stringify({ items: [] }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  });

  const client = createApiClient('https://cafe.example.test///');
  const result = await client.request('/v1/menu', {
    method: 'GET',
    headers: { 'X-Client': 'ai-cafe' },
  });

  assert.equal(requestedUrl, 'https://cafe.example.test/v1/menu');
  assert.equal(requestedInit.headers.get('Accept'), 'application/json');
  assert.equal(requestedInit.headers.get('X-Client'), 'ai-cafe');
  assert.deepEqual(result, { items: [] });
});

test('supports a same-origin API base path', async (t) => {
  let requestedUrl;
  replaceFetch(t, async (url) => {
    requestedUrl = url;
    return new Response('ok', { status: 200 });
  });

  const client = createApiClient('/gateway/api/');
  assert.equal(await client.request('/v1/status'), 'ok');
  assert.equal(requestedUrl, '/gateway/api/v1/status');
});

test('allows root-level Spring Security routes outside the versioned API path', async (t) => {
  let requestedUrl;
  replaceFetch(t, async (url) => {
    requestedUrl = url;
    return new Response(null, { status: 204 });
  });

  const client = createApiClient('https://cafe.example.test/api/v1');
  await client.request('/login', { method: 'POST', baseUrl: 'https://cafe.example.test' });
  assert.equal(requestedUrl, 'https://cafe.example.test/login');
});

test('supports root-level routes with a same-origin API proxy', async (t) => {
  let requestedUrl;
  replaceFetch(t, async (url) => {
    requestedUrl = url;
    return new Response(null, { status: 204 });
  });

  const client = createApiClient('/api/v1');
  await client.request('/login', { method: 'POST', baseUrl: '' });
  assert.equal(requestedUrl, '/login');
});

test('rejects malformed endpoint paths before making a request', async () => {
  const client = createApiClient('https://cafe.example.test');
  await assert.rejects(client.request('v1/menu'), TypeError);
  await assert.rejects(client.request('//other.example.test/menu'), TypeError);
});

test('returns null for an empty successful response', async (t) => {
  replaceFetch(t, async () => new Response(null, { status: 204 }));
  const client = createApiClient('https://cafe.example.test');
  assert.equal(await client.request('/v1/menu'), null);
});

test('parses structured JSON error media types', async (t) => {
  replaceFetch(t, async () => new Response(JSON.stringify({
    title: 'Service Unavailable',
    detail: 'Please retry later.',
  }), {
    status: 503,
    headers: { 'content-type': 'application/problem+json; charset=utf-8' },
  }));

  const client = createApiClient('https://cafe.example.test');
  await assert.rejects(client.request('/v1/menu'), (error) => {
    assert.ok(error instanceof ApiError);
    assert.equal(error.status, 503);
    assert.deepEqual(error.body, {
      title: 'Service Unavailable',
      detail: 'Please retry later.',
    });
    return true;
  });
});

test('preserves non-JSON response bodies as text', async (t) => {
  replaceFetch(t, async () => new Response('temporarily unavailable', {
    status: 502,
    headers: { 'content-type': 'text/plain; charset=utf-8' },
  }));

  const client = createApiClient('https://cafe.example.test');
  await assert.rejects(client.request('/v1/menu'), (error) => {
    assert.ok(error instanceof ApiError);
    assert.equal(error.status, 502);
    assert.equal(error.body, 'temporarily unavailable');
    return true;
  });
});

test('converts network failures into ApiError', async (t) => {
  replaceFetch(t, async () => {
    throw new TypeError('network failure');
  });

  const client = createApiClient('https://cafe.example.test');
  await assert.rejects(client.request('/v1/menu'), (error) => {
    assert.ok(error instanceof ApiError);
    assert.equal(error.status, 0);
    return true;
  });
});

test('preserves abort errors so callers can cancel requests', async (t) => {
  const abortError = new DOMException('Request aborted', 'AbortError');
  replaceFetch(t, async () => {
    throw abortError;
  });

  const client = createApiClient('https://cafe.example.test');
  await assert.rejects(client.request('/v1/menu'), (error) => error === abortError);
});

test('reports response body read failures with the HTTP status', async (t) => {
  replaceFetch(t, async () => ({
    status: 502,
    ok: false,
    headers: new Headers({ 'content-type': 'text/plain' }),
    text: async () => {
      throw new TypeError('stream interrupted');
    },
  }));

  const client = createApiClient('https://cafe.example.test');
  await assert.rejects(client.request('/v1/menu'), (error) => {
    assert.ok(error instanceof ApiError);
    assert.equal(error.status, 502);
    assert.equal(error.body, null);
    assert.match(error.message, /response could not be read/i);
    return true;
  });
});

test('preserves abort errors raised while reading the response body', async (t) => {
  const abortError = new DOMException('Request aborted', 'AbortError');
  replaceFetch(t, async () => ({
    status: 200,
    ok: true,
    headers: new Headers(),
    text: async () => {
      throw abortError;
    },
  }));

  const client = createApiClient('https://cafe.example.test');
  await assert.rejects(client.request('/v1/menu'), (error) => error === abortError);
});
