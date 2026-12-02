'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { CheckCircle, Loader2, ArrowLeft, AlertCircle, Clock } from 'lucide-react'
import { verifySubscriptionEsewa } from '@/features/subscription/services/subscription.api'
import { routes } from '@/config/routes'

type VerificationState = 'verifying' | 'verified' | 'pending' | 'failed'

function VerificationFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <Card className="w-full max-w-md">
        <CardContent className="py-12 text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary mb-4" />
          <h2 className="text-xl font-bold mb-2">Verifying subscription payment</h2>
          <p className="text-muted-foreground">Please wait while we confirm the transaction.</p>
        </CardContent>
      </Card>
    </div>
  )
}

function EsewaSuccessContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const queryClient = useQueryClient()
  const encodedData = searchParams.get('data')
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<VerificationState>('verifying')
  const [message, setMessage] = useState('')

  useEffect(() => {
    let current = true
    if (!encodedData) {
      setState('failed')
      setMessage('The payment response is missing.')
      return () => { current = false }
    }

    setState('verifying')
    setMessage('')
    verifySubscriptionEsewa({ data: encodedData }).then(async (result) => {
      if (!current) return
      await queryClient.invalidateQueries({ queryKey: ['subscription', 'payments'] })
      if (result.verified) {
        setState('verified')
        await queryClient.invalidateQueries({ queryKey: ['subscription'] })
      } else {
        setState('pending')
        setMessage('eSewa has not confirmed the payment yet. Your subscription will update after confirmation.')
      }
    }).catch((error: unknown) => {
      if (!current) return
      setState('failed')
      setMessage(error instanceof Error ? error.message : 'We could not verify the payment.')
    })

    return () => { current = false }
  }, [attempt, encodedData, queryClient])

  const isVerified = state === 'verified'
  const isPending = state === 'pending'
  const isVerifying = state === 'verifying'
  const Icon = isVerified ? CheckCircle : isPending ? Clock : isVerifying ? Loader2 : AlertCircle
  const iconClass = isVerified ? 'bg-green-100 text-green-600' : isPending ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-600'

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-12">
      <Card className="w-full max-w-md">
        <CardContent className="py-12 text-center">
          <div className={`mx-auto h-16 w-16 rounded-full flex items-center justify-center mb-6 ${iconClass}`}>
            <Icon className={`h-8 w-8 ${isVerifying ? 'animate-spin' : ''}`} />
          </div>
          <h2 className="text-2xl font-bold mb-2">
            {isVerified ? 'Subscription payment verified' : isPending ? 'Payment confirmation pending' : isVerifying ? 'Verifying payment' : 'Payment verification failed'}
          </h2>
          <p className="text-muted-foreground mb-6">
            {message || (isVerified ? 'Your subscription has been updated.' : 'Checking the transaction with eSewa.')}
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            {isPending && <Button variant="outline" onClick={() => setAttempt((value) => value + 1)}>Check again</Button>}
            {!isVerified && !isPending && <Button variant="outline" onClick={() => setAttempt((value) => value + 1)} disabled={isVerifying}>Retry verification</Button>}
            <Button onClick={() => router.push(routes.ownerSubscription)}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Subscription
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default function EsewaSuccessPage() {
  return (
    <Suspense fallback={<VerificationFallback />}>
      <EsewaSuccessContent />
    </Suspense>
  )
}
