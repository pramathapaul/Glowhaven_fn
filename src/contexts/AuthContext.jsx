import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api } from '../api/database'
import { clearLegacyAuthStorage } from '../api/http'

const AuthContext = createContext()

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    clearLegacyAuthStorage()

    const handleExpired = () => setUser(null)
    window.addEventListener('glowhaven-auth-expired', handleExpired)

    const loadUser = async () => {
      try {
        const userData = await api.getCurrentUser()
        setUser(userData)
      } catch {
        setUser(null)
      } finally {
        setLoading(false)
      }
    }

    loadUser()
    return () => window.removeEventListener('glowhaven-auth-expired', handleExpired)
  }, [])

  const login = useCallback(async (email, password) => {
    const response = await api.login(email, password)
    if (response.success && response.data) {
      setUser(response.data)
      return response
    }
    throw new Error(response.message || 'Login failed')
  }, [])

  const adminLogin = useCallback(async (email, password) => {
    const response = await api.adminLogin(email, password)
    if (response.success && response.data) {
      setUser(response.data)
      return response
    }
    throw new Error(response.message || 'Admin login failed')
  }, [])

  const register = useCallback(async (userData) => {
    const response = await api.register(userData)
    if (response.success && response.data) {
      setUser(response.data)
      return response
    }
    throw new Error(response.message || 'Registration failed')
  }, [])

  const completeGoogleLogin = useCallback(async (code) => {
    const response = await api.exchangeGoogleCode(code)
    if (response.success && response.data) {
      setUser(response.data)
      return response.data
    }
    throw new Error(response.message || 'Google login failed')
  }, [])

  const logout = useCallback(async () => {
    try {
      await api.logout()
    } catch (error) {
      console.error('Logout request failed:', error)
    } finally {
      clearLegacyAuthStorage()
      setUser(null)
    }
  }, [])

  const updateProfile = useCallback(async (profileData) => {
    const response = await api.updateProfile(profileData)
    if (response.success) {
      setUser(response.data)
      return response
    }
    throw new Error(response.message || 'Failed to update profile')
  }, [])

  const changePassword = useCallback(async (currentPassword, newPassword) => {
    const response = await api.changePassword(currentPassword, newPassword)
    if (response.success) {
      setUser(null)
      return response
    }
    throw new Error(response.message || 'Failed to change password')
  }, [])

  const isAdmin = user && (user.role === 'admin' || user.role === 'manager')

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      login,
      adminLogin,
      register,
      completeGoogleLogin,
      logout,
      updateProfile,
      changePassword,
      isAuthenticated: !!user,
      isAdmin
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
