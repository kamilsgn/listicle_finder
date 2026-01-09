'use client'

import { Suspense, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { signIn } from 'next-auth/react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { isHostingerEmail, isValidEmail } from '@/lib/utils'

function LoginForm() {
  const searchParams = useSearchParams()
  const error = searchParams.get('error')
  const verify = searchParams.get('verify')

  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [clientError, setClientError] = useState<string | null>(null)
  const [emailSent, setEmailSent] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setClientError(null)

    if (!isValidEmail(email)) {
      setClientError('Please enter a valid email address')
      return
    }

    if (!isHostingerEmail(email)) {
      setClientError('Hostinger accounts only')
      return
    }

    setIsLoading(true)

    try {
      const result = await signIn('resend', {
        email,
        redirect: false,
        callbackUrl: '/',
      })

      if (result?.error) {
        setClientError('Failed to send magic link. Please try again.')
      } else {
        setEmailSent(true)
      }
    } catch {
      setClientError('An unexpected error occurred. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const getErrorMessage = () => {
    if (error === 'InvalidDomain') {
      return 'Hostinger accounts only'
    }
    if (error === 'Configuration') {
      return 'Authentication configuration error. Please contact support.'
    }
    if (error) {
      return 'Authentication failed. Please try again.'
    }
    return null
  }

  const errorMessage = clientError || getErrorMessage()

  if (emailSent || verify) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">Check your email</CardTitle>
            <CardDescription>
              We sent a magic link to <strong>{email || 'your email'}</strong>
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center text-sm text-muted-foreground">
            <p>Click the link in the email to sign in to your account.</p>
            <p className="mt-2">The link expires in 24 hours.</p>
            <Button
              variant="ghost"
              className="mt-4"
              onClick={() => {
                setEmailSent(false)
                setEmail('')
              }}
            >
              Use a different email
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Listicle Finder</CardTitle>
          <CardDescription>Sign in with your Hostinger email</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@hostinger.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
                required
              />
            </div>

            {errorMessage && (
              <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md p-3">
                {errorMessage}
              </div>
            )}

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? 'Sending...' : 'Send Magic Link'}
            </Button>
          </form>

          <p className="mt-4 text-center text-xs text-muted-foreground">
            Only @hostinger.com email addresses are allowed
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
          <Card className="w-full max-w-md">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl">Listicle Finder</CardTitle>
              <CardDescription>Loading...</CardDescription>
            </CardHeader>
          </Card>
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  )
}
