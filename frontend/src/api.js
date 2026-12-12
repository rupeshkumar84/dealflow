import axios from 'axios'

// Token lives in localStorage. Attached to every request automatically.
const api = axios.create({ baseURL: '/api' })

api.interceptors.request.use(cfg => {
  const t = localStorage.getItem('token')
  if (t) cfg.headers.Authorization = `Bearer ${t}`
  return cfg
})

api.interceptors.response.use(r => r, err => {
  // Expired/invalid token on a protected call -> back to login
  if (err.response?.status === 401 && !err.config.url.startsWith('/auth/')) {
    localStorage.removeItem('token')
    window.location.href = '/login'
  }
  return Promise.reject(err)
})

export const errMsg = e => e.response?.data?.error || e.response?.data?.message || 'Something went wrong. Please try again.'

export const CATEGORIES = ['IT_SERVICES','MARKETING','LOGISTICS','MANUFACTURING','FINANCE','LEGAL','FOOD','RETAIL','EDUCATION','OTHER']
export const prettyCat = c => c.split('_').map(w => w.length <= 2 ? w : w[0] + w.slice(1).toLowerCase()).join(' ')

export default api
