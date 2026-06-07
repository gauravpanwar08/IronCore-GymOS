import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { authAPI, memberAPI } from '@/api/endpoints'

const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,         // full profile object (fetched after login)
      role: null,         // 'admin' | 'user'
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,

      // ── Admin login ───────────────────────────────────────────────────────
      loginAdmin: async (email, password) => {
        const { data } = await authAPI.adminLogin(email, password)
        const { access_token, refresh_token, user_id, full_name } = data.data
        localStorage.setItem('access_token', access_token)
        localStorage.setItem('refresh_token', refresh_token)
        set({
          accessToken: access_token,
          refreshToken: refresh_token,
          role: 'admin',
          isAuthenticated: true,
          user: { id: user_id, name: full_name },
        })
        return data
      },

      // ── Member login ──────────────────────────────────────────────────────
      loginMember: async (email, password) => {
        const { data } = await authAPI.userLogin(email, password)
        const { access_token, refresh_token, user_id, full_name } = data.data
        localStorage.setItem('access_token', access_token)
        localStorage.setItem('refresh_token', refresh_token)
        set({
          accessToken: access_token,
          refreshToken: refresh_token,
          role: 'user',
          isAuthenticated: true,
          user: { id: user_id, name: full_name },
        })
        // Fetch full profile right after login
        try {
          const profileRes = await memberAPI.getProfile()
          set({ user: profileRes.data.data })
        } catch (_) {}
        return data
      },

      // ── Set user after profile fetch ──────────────────────────────────────
      setUser: (user) => set({ user }),

      // ── Logout ────────────────────────────────────────────────────────────
      logout: () => {
        localStorage.removeItem('access_token')
        localStorage.removeItem('refresh_token')
        set({
          user: null,
          role: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
        })
      },
    }),
    {
      name: 'gym-auth',
      partialize: (state) => ({
        role: state.role,
        isAuthenticated: state.isAuthenticated,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        user: state.user,
      }),
    }
  )
)

export default useAuthStore
