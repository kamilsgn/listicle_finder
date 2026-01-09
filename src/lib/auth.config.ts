import type { NextAuthConfig } from 'next-auth'
import { isHostingerEmail } from './utils'

export const authConfig: NextAuthConfig = {
  pages: {
    signIn: '/login',
    verifyRequest: '/login?verify=true',
    error: '/login',
  },
  callbacks: {
    async signIn({ user }) {
      if (!user.email) {
        return false
      }
      if (!isHostingerEmail(user.email)) {
        return '/login?error=InvalidDomain'
      }
      return true
    },
    async session({ session, user }) {
      if (session.user) {
        session.user.id = user.id
      }
      return session
    },
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user
      const isOnLoginPage = nextUrl.pathname.startsWith('/login')
      const isAuthRoute = nextUrl.pathname.startsWith('/api/auth')

      if (isAuthRoute) {
        return true
      }

      if (isOnLoginPage) {
        if (isLoggedIn) {
          return Response.redirect(new URL('/', nextUrl))
        }
        return true
      }

      if (!isLoggedIn) {
        return false
      }

      if (auth?.user?.email && !isHostingerEmail(auth.user.email)) {
        return Response.redirect(new URL('/login?error=InvalidDomain', nextUrl))
      }

      return true
    },
  },
  providers: [],
  session: {
    strategy: 'database',
  },
}
