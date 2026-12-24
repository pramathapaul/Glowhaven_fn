import React, { useEffect, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

const AuthCallback = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { completeGoogleLogin } = useAuth()
  const startedRef = useRef(false)

  useEffect(() => {
    if (startedRef.current) {
      return
    }
    startedRef.current = true

    const hashParams = new URLSearchParams(location.hash.replace(/^#/, ''))
    const code = hashParams.get('code')

    if (location.hash) {
      window.history.replaceState(window.history.state, '', location.pathname)
    }

    if (!code) {
      navigate('/login?error=google_auth_failed', { replace: true })
      return
    }

    const finishLogin = async () => {
      try {
        const user = await completeGoogleLogin(code)
        if (user.role === 'admin' || user.role === 'manager') {
          navigate('/admin', { replace: true })
        } else {
          navigate('/', { replace: true })
        }
      } catch {
        navigate('/login?error=google_auth_failed', { replace: true })
      }
    }

    finishLogin()
  }, [completeGoogleLogin, location.hash, location.pathname, navigate])

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent mx-auto"></div>
        <p className="mt-4 text-on-surface-variant">Completing login...</p>
      </div>
    </div>
  )
}

export default AuthCallback
