import api from './client'

// ── Auth ──────────────────────────────────────────────────────────────────────
export const authAPI = {
  adminLogin:  (email, password) => api.post('/auth/admin/login', { email, password }),
  userLogin:   (email, password) => api.post('/auth/login', { email, password }),
  refresh:     (refresh_token)   => api.post('/auth/refresh', { refresh_token }),
}

// ── Admin ─────────────────────────────────────────────────────────────────────
export const adminAPI = {
  getMe:           ()     => api.get('/admin/me'),
  updateMe:        (data) => api.put('/admin/me', data),
  changePassword:  (data) => api.post('/admin/me/change-password', data),
  getDashboard:    ()     => api.get('/admin/dashboard'),
}

// ── Admin → Member Management (full CRUD) ─────────────────────────────────────
export const usersAPI = {
  list:          (params) => api.get('/admin/users', { params }),
  getById:       (id)     => api.get(`/admin/users/${id}`),
  create:        (data)   => api.post('/admin/users', data),
  update:        (id, data) => api.put(`/admin/users/${id}`, data),
  delete:        (id)     => api.delete(`/admin/users/${id}`),
  toggleStatus:  (id)     => api.post(`/admin/users/${id}/toggle-status`),
  resetPassword: (id, data) => api.post(`/admin/users/${id}/reset-password`, data),
  // kept for backwards compat (public self-register)
  register:      (data)   => api.post('/users/register', data),
}

// ── Member Portal ─────────────────────────────────────────────────────────────
export const memberAPI = {
  getDashboard:    ()              => api.get('/member/dashboard'),
  getPackages:     (params)        => api.get('/member/packages', { params }),
  getBookings:     (params)        => api.get('/member/bookings', { params }),
  getBooking:      (id)            => api.get(`/member/bookings/${id}`),
  createBooking:   (data)          => api.post('/member/bookings', data),
  getProfile:      ()              => api.get('/member/profile'),
  updateProfile:   (data)          => api.put('/member/profile', data),
  changePassword:  (data)          => api.post('/member/change-password', data),
}

// ── Categories ────────────────────────────────────────────────────────────────
export const categoriesAPI = {
  list:    (params)    => api.get('/categories', { params }),
  getById: (id)        => api.get(`/categories/${id}`),
  create:  (data)      => api.post('/categories', data),
  update:  (id, data)  => api.put(`/categories/${id}`, data),
  delete:  (id)        => api.delete(`/categories/${id}`),
}

// ── Package Types ─────────────────────────────────────────────────────────────
export const packageTypesAPI = {
  list:   (params) => api.get('/package-types', { params }),
  create: (data)   => api.post('/package-types', data),
  delete: (id)     => api.delete(`/package-types/${id}`),
}

// ── Packages ──────────────────────────────────────────────────────────────────
export const packagesAPI = {
  list:    (params)    => api.get('/packages', { params }),
  getById: (id)        => api.get(`/packages/${id}`),
  create:  (data)      => api.post('/packages', data),
  update:  (id, data)  => api.put(`/packages/${id}`, data),
  delete:  (id)        => api.delete(`/packages/${id}`),
}

// ── Bookings (admin) ──────────────────────────────────────────────────────────
export const bookingsAPI = {
  list:          (params)          => api.get('/bookings', { params }),
  getById:       (id)              => api.get(`/bookings/${id}`),
  recordPayment: (bookingId, data) => api.post(`/bookings/${bookingId}/payments`, data),
}

// ── Reports ───────────────────────────────────────────────────────────────────
export const reportsAPI = {
  bookings:      (from_date, to_date) => api.get('/bookings/reports/bookings', { params: { from_date, to_date } }),
  registrations: (from_date, to_date) => api.get('/bookings/reports/registrations', { params: { from_date, to_date } }),
}
