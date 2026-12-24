const env = import.meta.env || {}

export const API_URL = env.VITE_API_URL || '/api'

export const OAUTH_START_URL = env.VITE_OAUTH_START_URL || 'http://localhost:5000/api/auth/google'

export default API_URL
