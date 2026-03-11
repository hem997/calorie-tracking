import axios from 'axios'

const API_BASE = '/api/v1'

const api = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
})

// Attach token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('nutriai_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Handle 401 globally
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('nutriai_token')
      localStorage.removeItem('nutriai_user')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

// Auth
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
}

// Users
export const usersAPI = {
  getProfile: () => api.get('/users/me'),
  updateProfile: (data) => api.patch('/users/me', data),
}

// Meals
export const mealsAPI = {
  create: (data) => api.post('/meals/', data),
  getDaily: (date) => api.get('/meals/daily', { params: date ? { target_date: date } : {} }),
  delete: (id) => api.delete(`/meals/${id}`),
  analyzeImage: (formData) => api.post('/meals/analyze-image', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 60000,
  }),
}

// Foods
export const foodsAPI = {
  search: (q, limit = 20) => api.get('/foods/search', { params: { q, limit } }),
  getById: (id) => api.get(`/foods/${id}`),
  create: (data) => api.post('/foods/', data),
  getCategories: () => api.get('/foods/categories'),
}

// Mood
export const moodAPI = {
  log: (data) => api.post('/mood/', data),
  getToday: () => api.get('/mood/today'),
  getHistory: (limit = 30) => api.get('/mood/history', { params: { limit } }),
}

// AI Insights
export const insightsAPI = {
  getToday: () => api.get('/insights/today'),
  recalculateTargets: () => api.post('/insights/recalculate-targets'),
}

// Chatbot (streaming)
export const chatAPI = {
  streamMessage: async (request, onChunk, onDone) => {
    const token = localStorage.getItem('nutriai_token')
    const response = await fetch(`${API_BASE}/chat/stream`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(request),
    })

    if (!response.ok) throw new Error('Chat request failed')

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop()

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const data = JSON.parse(line.slice(6))
            if (data.chunk) onChunk(data.chunk)
            if (data.done) onDone()
          } catch {}
        }
      }
    }
  },
  getHistory: (sessionId, limit = 50) => api.get(`/chat/history/${sessionId}`, { params: { limit } }),
}

// Mobile
export const mobileAPI = {
  getStatus: () => api.get('/mobile/status'),
  connectApple: (token) => api.post('/mobile/apple/connect', { healthkit_token: token }),
  connectGoogle: (accessToken, refreshToken) => api.post('/mobile/google/connect', {
    access_token: accessToken,
    refresh_token: refreshToken,
  }),
  exportToHealthKit: (date) => api.get('/mobile/apple/export', { params: date ? { target_date: date } : {} }),
  exportToGoogleFit: (date) => api.get('/mobile/google/export', { params: date ? { target_date: date } : {} }),
}

export default api
