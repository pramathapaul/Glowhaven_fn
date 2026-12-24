import test, { afterEach, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import {
  apiRequest,
  clearLegacyAuthStorage,
  ensureCsrfToken,
  refreshSession
} from '../src/api/http.js'

const CSRF_TOKEN = 'csrf-token-abcdefghijklmnopqrstuvwxyz012345'
const originalFetch = globalThis.fetch
let requests
let storageCalls
let removedStorageKeys
let fetchHandler

function jsonResponse(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...headers
    }
  })
}

function setBrowserCookie(name, value) {
  const parts = globalThis.document.cookie
    ? globalThis.document.cookie.split('; ').filter((entry) => entry && !entry.startsWith(`${name}=`))
    : []
  parts.push(`${name}=${encodeURIComponent(value)}`)
  globalThis.document.cookie = parts.join('; ')
}

beforeEach(() => {
  requests = []
  storageCalls = []
  removedStorageKeys = []
  fetchHandler = () => {
    throw new Error('Unexpected fetch')
  }

  globalThis.document = { cookie: '' }
  globalThis.window = new EventTarget()
  globalThis.localStorage = {
    getItem: (...args) => {
      storageCalls.push(['getItem', ...args])
      return null
    },
    setItem: (...args) => {
      storageCalls.push(['setItem', ...args])
    },
    removeItem: (key) => {
      storageCalls.push(['removeItem', key])
      removedStorageKeys.push(key)
    }
  }
  globalThis.fetch = async (url, options = {}) => {
    requests.push({ url: String(url), options })
    return fetchHandler(String(url), options)
  }
})

afterEach(() => {
  globalThis.fetch = originalFetch
  delete globalThis.document
  delete globalThis.window
  delete globalThis.localStorage
})

test('GET requests use credentials without localStorage, Authorization, or CSRF headers', async () => {
  fetchHandler = async (url, options) => {
    assert.equal(url, '/api/users/me')
    assert.equal(options.method, 'GET')
    assert.equal(options.credentials, 'include')
    assert.equal(options.headers.get('Accept'), 'application/json')
    assert.equal(options.headers.has('Authorization'), false)
    assert.equal(options.headers.has('X-CSRF-Token'), false)
    assert.equal(options.body, undefined)
    return jsonResponse({ success: true, data: { id: 'user-1' } })
  }

  const data = await apiRequest('/users/me')

  assert.deepEqual(data, { success: true, data: { id: 'user-1' } })
  assert.equal(requests.length, 1)
  assert.equal(storageCalls.length, 0)
})

test('unsafe requests fetch the CSRF cookie once and send JSON and CSRF headers', async () => {
  fetchHandler = async (url, options) => {
    if (url === '/api/auth/csrf') {
      assert.equal(options.method, 'GET')
      assert.equal(options.credentials, 'include')
      setBrowserCookie('gh_csrf', CSRF_TOKEN)
      return jsonResponse({ success: true, csrfToken: CSRF_TOKEN })
    }

    if (url === '/api/users/login') {
      assert.equal(options.method, 'POST')
      assert.equal(options.credentials, 'include')
      assert.equal(options.headers.get('X-CSRF-Token'), CSRF_TOKEN)
      assert.equal(options.headers.get('Content-Type'), 'application/json')
      assert.deepEqual(JSON.parse(options.body), { email: 'user@example.com', password: 'secret' })
      return jsonResponse({ success: true, data: { id: 'user-1' } })
    }

    if (url === '/api/users/me') {
      assert.equal(options.method, 'PUT')
      assert.equal(options.headers.get('X-CSRF-Token'), CSRF_TOKEN)
      assert.deepEqual(JSON.parse(options.body), { firstName: 'Updated' })
      return jsonResponse({ success: true, data: { firstName: 'Updated' } })
    }

    throw new Error(`Unexpected request: ${url}`)
  }

  await apiRequest('/users/login', {
    method: 'POST',
    body: { email: 'user@example.com', password: 'secret' }
  })
  await apiRequest('/users/me', {
    method: 'PUT',
    body: { firstName: 'Updated' }
  })

  assert.deepEqual(requests.map((request) => request.url), [
    '/api/auth/csrf',
    '/api/users/login',
    '/api/users/me'
  ])
  assert.equal(storageCalls.length, 0)
})

test('ensureCsrfToken falls back to the response token when the cookie is not readable', async () => {
  fetchHandler = async (url, options) => {
    assert.equal(url, '/api/auth/csrf')
    assert.equal(options.credentials, 'include')
    return jsonResponse({ success: true, csrfToken: CSRF_TOKEN })
  }

  const token = await ensureCsrfToken()
  assert.equal(token, CSRF_TOKEN)
  assert.equal(document.cookie, '')
  assert.equal(storageCalls.length, 0)
})

test('a 401 response refreshes once and retries the original request with the same body', async () => {
  setBrowserCookie('gh_csrf', CSRF_TOKEN)
  let orderAttempts = 0

  fetchHandler = async (url, options) => {
    if (url === '/api/auth/refresh') {
      assert.equal(options.method, 'POST')
      assert.equal(options.credentials, 'include')
      assert.equal(new Headers(options.headers).get('X-CSRF-Token'), CSRF_TOKEN)
      assert.equal(options.body, undefined)
      return jsonResponse({ success: true, data: { id: 'user-1' } })
    }

    if (url === '/api/orders') {
      orderAttempts += 1
      assert.equal(options.method, 'POST')
      assert.equal(options.headers.get('X-CSRF-Token'), CSRF_TOKEN)
      assert.deepEqual(JSON.parse(options.body), { items: [{ product: 'p1', quantity: 2 }] })
      if (orderAttempts === 1) {
        return jsonResponse({ success: false, message: 'Authentication required' }, 401)
      }
      return jsonResponse({ success: true, data: { orderId: 'GH-1' } })
    }

    throw new Error(`Unexpected request: ${url}`)
  }

  const data = await apiRequest('/orders', {
    method: 'POST',
    body: { items: [{ product: 'p1', quantity: 2 }] }
  })

  assert.deepEqual(data, { success: true, data: { orderId: 'GH-1' } })
  assert.deepEqual(requests.map((request) => request.url), [
    '/api/orders',
    '/api/auth/refresh',
    '/api/orders'
  ])
  assert.equal(orderAttempts, 2)
  assert.equal(storageCalls.length, 0)
})

test('concurrent 401 responses share one refresh request', async () => {
  setBrowserCookie('gh_csrf', CSRF_TOKEN)
  const seen = new Map()
  let refreshCount = 0

  fetchHandler = async (url) => {
    if (url === '/api/auth/refresh') {
      refreshCount += 1
      await new Promise((resolve) => setTimeout(resolve, 10))
      return jsonResponse({ success: true, data: { id: 'user-1' } })
    }

    const attempt = (seen.get(url) || 0) + 1
    seen.set(url, attempt)
    if (attempt === 1) {
      return jsonResponse({ success: false, message: 'Authentication required' }, 401)
    }
    return jsonResponse({ success: true, data: { url } })
  }

  const results = await Promise.all([
    apiRequest('/orders/a'),
    apiRequest('/orders/b')
  ])

  assert.deepEqual(results, [
    { success: true, data: { url: '/api/orders/a' } },
    { success: true, data: { url: '/api/orders/b' } }
  ])
  assert.equal(refreshCount, 1)
  assert.equal(requests.filter((request) => request.url === '/api/auth/refresh').length, 1)
  assert.equal(requests.length, 5)
})

test('login failures do not attempt a refresh or dispatch an expiry event', async () => {
  setBrowserCookie('gh_csrf', CSRF_TOKEN)
  let expiredEvents = 0
  window.addEventListener('glowhaven-auth-expired', () => {
    expiredEvents += 1
  })

  fetchHandler = async (url) => {
    assert.equal(url, '/api/users/login')
    return jsonResponse({ success: false, message: 'Invalid email or password' }, 401)
  }

  await assert.rejects(
    apiRequest('/users/login', {
      method: 'POST',
      body: { email: 'user@example.com', password: 'wrong' }
    }),
    (error) => error.status === 401 && error.message === 'Invalid email or password'
  )

  assert.equal(requests.length, 1)
  assert.equal(expiredEvents, 0)
})

test('refresh failures dispatch one expiry event and preserve the original 401 error', async () => {
  setBrowserCookie('gh_csrf', CSRF_TOKEN)
  let expiredEvents = 0
  window.addEventListener('glowhaven-auth-expired', () => {
    expiredEvents += 1
  })

  fetchHandler = async (url) => {
    if (url === '/api/users/me') {
      return jsonResponse({ success: false, message: 'Authentication required' }, 401)
    }
    if (url === '/api/auth/refresh') {
      return jsonResponse({ success: false, message: 'Session expired' }, 401)
    }
    throw new Error(`Unexpected request: ${url}`)
  }

  await assert.rejects(
    apiRequest('/users/me'),
    (error) => error.status === 401 && error.message === 'Authentication required'
  )

  assert.deepEqual(requests.map((request) => request.url), [
    '/api/users/me',
    '/api/auth/refresh'
  ])
  assert.equal(expiredEvents, 1)
})

test('refresh and auth entry points never trigger recursive refresh attempts', async () => {
  setBrowserCookie('gh_csrf', CSRF_TOKEN)

  fetchHandler = async (url) => {
    assert.equal(url, '/api/auth/refresh')
    return jsonResponse({ success: false, message: 'Session expired' }, 401)
  }

  await assert.rejects(refreshSession(), /Session expired/)
  assert.equal(requests.length, 1)

  requests.length = 0
  fetchHandler = async (url) => {
    assert.equal(url, '/api/auth/google/exchange')
    return jsonResponse({ success: false, message: 'Invalid or expired sign-in code' }, 401)
  }

  await assert.rejects(
    apiRequest('/auth/google/exchange', { method: 'POST', body: { code: 'one-time-code' } }),
    /Invalid or expired sign-in code/
  )
  assert.equal(requests.length, 1)
})

test('FormData uploads keep multipart encoding, include CSRF, and use credentials', async () => {
  setBrowserCookie('gh_csrf', CSRF_TOKEN)
  const form = new FormData()
  form.append('notes', 'invoice note')
  form.append('invoiceFile', new Blob(['invoice'], { type: 'application/pdf' }), 'invoice.pdf')

  fetchHandler = async (url, options) => {
    assert.equal(url, '/api/orders/order-1/invoice')
    assert.equal(options.method, 'POST')
    assert.equal(options.credentials, 'include')
    assert.equal(options.headers.get('X-CSRF-Token'), CSRF_TOKEN)
    assert.equal(options.headers.has('Content-Type'), false)
    assert.equal(options.body, form)
    return jsonResponse({ success: true, data: { fileName: 'invoice.pdf' } })
  }

  const data = await apiRequest('/orders/order-1/invoice', {
    method: 'POST',
    body: form
  })

  assert.deepEqual(data, { success: true, data: { fileName: 'invoice.pdf' } })
})

test('legacy storage cleanup removes only previous auth keys', () => {
  clearLegacyAuthStorage()

  assert.deepEqual(removedStorageKeys.sort(), ['glowHavenToken', 'glowHavenUser'])
  assert.equal(storageCalls.length, 2)
})
