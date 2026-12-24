import { API_URL } from './config.js'

const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])
const NO_REFRESH_PATHS = new Set([
  '/auth/refresh',
  '/auth/logout',
  '/auth/csrf',
  '/auth/google/exchange',
  '/users/login',
  '/users/register',
  '/users/admin-login'
])
const AUTH_EXPIRED_EVENT = 'glowhaven-auth-expired'

let refreshPromise = null

function readCookie(name) {
  if (typeof document === 'undefined') {
    return null
  }
  const prefix = `${name}=`
  const cookie = document.cookie
    .split('; ')
    .find((entry) => entry.startsWith(prefix))
  if (!cookie) {
    return null
  }
  try {
    return decodeURIComponent(cookie.slice(prefix.length))
  } catch {
    return null
  }
}

function notifySessionExpired() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT))
  }
}

async function parseResponse(response) {
  const text = await response.text()
  let data = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = null
    }
  }

  if (!response.ok) {
    const error = new Error(data?.message || `HTTP error! status: ${response.status}`)
    error.status = response.status
    error.data = data
    throw error
  }

  return data
}

export async function ensureCsrfToken() {
  const existing = readCookie('gh_csrf')
  if (existing) {
    return existing
  }

  const response = await fetch(`${API_URL}/auth/csrf`, {
    method: 'GET',
    credentials: 'include',
    headers: {
      Accept: 'application/json'
    }
  })
  const data = await parseResponse(response)
  const cookieToken = readCookie('gh_csrf')
  if (cookieToken) {
    return cookieToken
  }
  if (typeof data?.csrfToken === 'string' && data.csrfToken) {
    return data.csrfToken
  }
  throw new Error('Failed to initialize security token')
}

async function performRefresh() {
  const csrfToken = await ensureCsrfToken()
  const response = await fetch(`${API_URL}/auth/refresh`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      'X-CSRF-Token': csrfToken
    }
  })
  return parseResponse(response)
}

export async function refreshSession() {
  if (!refreshPromise) {
    refreshPromise = performRefresh().finally(() => {
      refreshPromise = null
    })
  }
  try {
    return await refreshPromise
  } catch (error) {
    notifySessionExpired()
    throw error
  }
}

function isRefreshEligible(path) {
  const normalizedPath = path.split('?')[0]
  if (NO_REFRESH_PATHS.has(normalizedPath)) {
    return false
  }
  return !normalizedPath.startsWith('/auth/google/')
}

function isFormData(value) {
  return typeof FormData !== 'undefined' && value instanceof FormData
}

export async function apiRequest(path, options = {}) {
  const {
    method = 'GET',
    body,
    headers: providedHeaders,
    skipAuthRefresh = false,
    ...rest
  } = options
  const upperMethod = method.toUpperCase()
  const refreshEligible = !skipAuthRefresh && isRefreshEligible(path)

  const execute = async (allowRefresh) => {
    const headers = new Headers(providedHeaders || {})
    if (!headers.has('Accept')) {
      headers.set('Accept', 'application/json')
    }

    let requestBody = body
    if (
      body !== undefined &&
      body !== null &&
      !isFormData(body) &&
      typeof body !== 'string' &&
      !(typeof Blob !== 'undefined' && body instanceof Blob) &&
      !(typeof ArrayBuffer !== 'undefined' && body instanceof ArrayBuffer)
    ) {
      headers.set('Content-Type', 'application/json')
      requestBody = JSON.stringify(body)
    }

    if (UNSAFE_METHODS.has(upperMethod)) {
      const csrfToken = await ensureCsrfToken()
      headers.set('X-CSRF-Token', csrfToken)
    }

    const response = await fetch(`${API_URL}${path}`, {
      ...rest,
      method: upperMethod,
      credentials: 'include',
      headers,
      body: requestBody
    })

    if (response.status === 401 && allowRefresh && refreshEligible) {
      try {
        await refreshSession()
      } catch {
        return parseResponse(response)
      }
      try {
        return await execute(false)
      } catch (error) {
        if (error.status === 401) {
          notifySessionExpired()
        }
        throw error
      }
    }

    return parseResponse(response)
  }

  return execute(true)
}

export function clearLegacyAuthStorage() {
  if (typeof localStorage === 'undefined') {
    return
  }
  localStorage.removeItem('glowHavenToken')
  localStorage.removeItem('glowHavenUser')
}
