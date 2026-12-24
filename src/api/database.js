// src/api/database.js
import { apiRequest } from './http'

// Normalize product to always have an id field
const normalizeProduct = (product) => {
  if (!product) return null
  return {
    ...product,
    id: product._id || product.id || `temp-${Math.random()}`
  }
}

const normalizeProducts = (products) => {
  if (!Array.isArray(products)) return []
  return products.map(p => normalizeProduct(p)).filter(p => p !== null)
}

const withPagination = (items, payload) => {
  const pagination = payload?.pagination && typeof payload.pagination === 'object'
    ? payload.pagination
    : null
  items.pagination = pagination
  return items
}

const listFromResponse = (data) => {
  if (Array.isArray(data)) return data
  if (data && Array.isArray(data.data)) return data.data
  return []
}

export const api = {
  getProducts: async (params = {}) => {
    const query = new URLSearchParams(params).toString()
    const data = await apiRequest(`/products${query ? `?${query}` : ''}`)
    return withPagination(normalizeProducts(listFromResponse(data)), data)
  },

  getProduct: async (id) => {
    const data = await apiRequest(`/products/${id}`)
    return normalizeProduct(data?.data || data)
  },

  getProductsByCategory: async (category, params = {}) => {
    const query = new URLSearchParams(params).toString()
    const data = await apiRequest(`/products/category/${encodeURIComponent(category)}${query ? `?${query}` : ''}`)
    return withPagination(normalizeProducts(listFromResponse(data)), data)
  },

  searchProducts: async (query, params = {}) => {
    const data = await api.getProducts({ ...params, search: query })
    return data
  },

  getFeaturedProducts: async (params = {}) => {
    const query = new URLSearchParams(params).toString()
    const data = await apiRequest(`/products/featured${query ? `?${query}` : ''}`)
    return normalizeProducts(listFromResponse(data))
  },

  getCategories: async (params = {}) => {
    const query = new URLSearchParams(params).toString()
    const data = await apiRequest(`/products/categories${query ? `?${query}` : ''}`)
    return data?.data || data
  },

  createProduct: async (productData) => {
    const data = await apiRequest('/products', {
      method: 'POST',
      body: productData
    })
    return normalizeProduct(data?.data || data)
  },

  updateProduct: async (id, productData) => {
    const data = await apiRequest(`/products/${id}`, {
      method: 'PUT',
      body: productData
    })
    return normalizeProduct(data?.data || data)
  },

  deleteProduct: async (id) => {
    return apiRequest(`/products/${id}`, { method: 'DELETE' })
  },

  createOrder: async (orderData) => {
    return apiRequest('/orders', {
      method: 'POST',
      body: orderData
    })
  },

  getUserOrders: async (params = {}) => {
    const query = new URLSearchParams(params).toString()
    const data = await apiRequest(`/orders/my-orders${query ? `?${query}` : ''}`)
    return withPagination(Array.isArray(data?.data) ? data.data : [], data)
  },

  getOrder: async (orderId) => {
    const data = await apiRequest(`/orders/${orderId}`)
    return data?.data || data
  },

  login: async (email, password) => {
    return apiRequest('/users/login', {
      method: 'POST',
      body: { email, password }
    })
  },

  adminLogin: async (email, password) => {
    return apiRequest('/users/admin-login', {
      method: 'POST',
      body: { email, password }
    })
  },

  register: async (userData) => {
    return apiRequest('/users/register', {
      method: 'POST',
      body: userData
    })
  },

  exchangeGoogleCode: async (code) => {
    return apiRequest('/auth/google/exchange', {
      method: 'POST',
      body: { code },
      skipAuthRefresh: true
    })
  },

  getCurrentUser: async () => {
    const data = await apiRequest('/users/me')
    return data?.data || data
  },

  updateProfile: async (profileData) => {
    return apiRequest('/users/me', {
      method: 'PUT',
      body: profileData
    })
  },

  changePassword: async (currentPassword, newPassword) => {
    return apiRequest('/users/change-password', {
      method: 'PUT',
      body: { currentPassword, newPassword }
    })
  },

  logout: async () => {
    return apiRequest('/auth/logout', {
      method: 'POST',
      skipAuthRefresh: true
    })
  },

  getAllOrders: async (params = {}) => {
    const query = new URLSearchParams(params).toString()
    const data = await apiRequest(`/orders${query ? `?${query}` : ''}`)
    return data?.data || data
  },

  updateOrderStatus: async (orderId, status) => {
    return apiRequest(`/orders/${orderId}/status`, {
      method: 'PUT',
      body: { status }
    })
  },

  getAllUsers: async (params = {}) => {
    const query = new URLSearchParams(params).toString()
    const data = await apiRequest(`/users${query ? `?${query}` : ''}`)
    return withPagination(Array.isArray(data?.data) ? data.data : [], data)
  }
}

export default api
