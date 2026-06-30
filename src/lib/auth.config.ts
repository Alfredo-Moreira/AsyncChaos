import type { NextAuthConfig } from 'next-auth'

export const authConfig = {
  pages: {
    signIn: '/login',
    error: '/login',
  },
  providers: [],
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user
      const { pathname } = nextUrl

      const publicPaths = ['/login', '/register', '/api/auth', '/api/health']
      if (publicPaths.some((p) => pathname.startsWith(p))) return true

      return isLoggedIn
    },
  },
} satisfies NextAuthConfig
