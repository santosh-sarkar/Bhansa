'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CardFooter, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { routes } from '@/config/routes'
import { api } from '@/lib/apiClient'
import { tokenStore } from '@/lib/tokenStore'
import { Loader2, User, Lock, AlertCircle, CheckCircle, Mail } from 'lucide-react'

const acceptInviteSchema = z.object({
  token: z.string().min(1, 'Invitation token is required'),
  full_name: z.string().min(2, 'Full name must be at least 2 characters').max(100),
  password: z.string().min(8, 'Password must be at least 8 characters'),
})

type AcceptInviteForm = z.infer<typeof acceptInviteSchema>

function AcceptInviteContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isAccepting, setIsAccepting] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [autoAcceptAttempted, setAutoAcceptAttempted] = useState(false)
  const [showManualForm, setShowManualForm] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
  } = useForm<AcceptInviteForm>({
    resolver: zodResolver(acceptInviteSchema),
    defaultValues: { token: '', full_name: '', password: '' },
  })

  const onSubmit = async (data: AcceptInviteForm) => {
    setIsAccepting(true)
    setServerError(null)

    try {
      const result = await api.post<{
        user: { id: string; email: string; full_name: string }
        organization: { id: string; name: string; slug: string }
        assignment: {
          role: { id: number; code: string; name: string }
          outlet: { id: string; name: string } | null
        }
        accessToken: string
      }>('/auth/accept-invite', data)

      if (result.error) {
        setServerError(result.error.message)
        // If auto-accept failed, show manual form for retry
        if (autoAcceptAttempted) {
          setShowManualForm(true)
        }
        return
      }

      // Store access token from response
      if (result.data?.accessToken) {
        tokenStore.setTokens({ accessToken: result.data.accessToken })
      }

      setSuccess(true)
      setTimeout(() => {
        router.push(routes.dashboard)
        router.refresh()
      }, 2000)
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Failed to accept invitation')
      if (autoAcceptAttempted) {
        setShowManualForm(true)
      }
    } finally {
      setIsAccepting(false)
    }
  }

  // Auto-accept from URL token on page load
  useEffect(() => {
    const token = searchParams.get('token')
    if (token && !autoAcceptAttempted) {
      setValue('token', token)
      setAutoAcceptAttempted(true)
      // Note: We don't auto-submit because user needs to provide full_name and password
      // The token is just pre-filled in the form
      setShowManualForm(true)
    } else if (!token) {
      // No token in URL, show manual form
      setShowManualForm(true)
    }
  }, [searchParams, autoAcceptAttempted, setValue])

  if (success) {
    return (
      <div className="space-y-6 text-center">
        <div className="flex justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
            <CheckCircle className="h-8 w-8 text-green-600" aria-hidden="true" />
          </div>
        </div>
        <div>
          <h2 className="text-2xl font-bold text-foreground">Welcome to Bansa!</h2>
          <p className="text-muted-foreground mt-2">
            Your account has been created. You&apos;re now signed in.
          </p>
        </div>
        <p className="text-sm text-muted-foreground">Redirecting to your dashboard...</p>
      </div>
    )
  }

  // Show loading during auto-accept (if we had one)
  if (autoAcceptAttempted && isAccepting && !showManualForm) {
    return (
      <div className="space-y-6 text-center">
        <div className="flex justify-center">
          <Loader2 className="h-12 w-12 animate-spin text-primary" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-foreground">Accepting invitation...</h2>
          <p className="text-muted-foreground mt-2">
            Please wait while we set up your account.
          </p>
        </div>
      </div>
    )
  }

  // Show manual form if: no token in URL, or auto-accept not yet attempted
  if (!showManualForm) {
    return null
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <CardHeader className="text-center space-y-2">
        <CardTitle className="text-2xl">Accept Invitation</CardTitle>
        <CardDescription>
          Complete your account setup to join the team
        </CardDescription>
      </CardHeader>

      {serverError && (
        <Alert variant="destructive" className="gap-2">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <AlertDescription>{serverError}</AlertDescription>
        </Alert>
      )}

      <div className="space-y-4">
        {/* Token field - pre-filled from URL, read-only */}
        <div className="space-y-2">
          <Label htmlFor="token">Invitation Token</Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
            <Input
              id="token"
              type="text"
              placeholder="Token from invitation link"
              className="pl-10 text-center text-sm bg-muted"
              {...register('token')}
              disabled={true}
              readOnly
              aria-describedby="token-help"
            />
          </div>
          <p id="token-help" className="text-xs text-muted-foreground">
            This was filled from your invitation link
          </p>
          {errors.token && (
            <p className="text-sm text-destructive" role="alert">
              {errors.token.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="full_name">Full Name</Label>
          <div className="relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
            <Input
              id="full_name"
              type="text"
              placeholder="John Doe"
              className="pl-10"
              {...register('full_name')}
              disabled={isAccepting}
              autoComplete="name"
              aria-invalid={!!errors.full_name}
              aria-describedby={errors.full_name ? 'fullName-error' : undefined}
            />
          </div>
          {errors.full_name && (
            <p id="fullName-error" className="text-sm text-destructive" role="alert">
              {errors.full_name.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              className="pl-10"
              {...register('password')}
              disabled={isAccepting}
              autoComplete="new-password"
              aria-invalid={!!errors.password}
              aria-describedby={errors.password ? 'password-error' : undefined}
            />
          </div>
          {errors.password && (
            <p id="password-error" className="text-sm text-destructive" role="alert">
              {errors.password.message}
            </p>
          )}
        </div>
      </div>

      <Button type="submit" className="w-full" size="lg" disabled={isAccepting}>
        {isAccepting ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            Creating account...
          </>
        ) : (
          'Accept Invitation'
        )}
      </Button>

      <CardFooter className="flex flex-col space-y-4">
        <p className="text-center text-sm text-muted-foreground">
          <Link href={routes.login} className="text-primary font-medium hover:underline">
            Already have an account? Sign in
          </Link>
        </p>
        <p className="text-center text-xs text-muted-foreground">
          By accepting this invitation, you agree to our{' '}
          <Link href="#" className="underline hover:text-foreground">Terms of Service</Link>{' '}
          and{' '}
          <Link href="#" className="underline hover:text-foreground">Privacy Policy</Link>
        </p>
      </CardFooter>
    </form>
  )
}

export default function AcceptInvitePage() {
  return (
    <Suspense fallback={<div className="flex h-64 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}>
      <AcceptInviteContent />
    </Suspense>
  )
}