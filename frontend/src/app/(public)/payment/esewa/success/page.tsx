'use client'

import { useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { CheckCircle, Loader2, ArrowLeft, AlertCircle } from 'lucide-react'
import { Suspense } from 'react'

function VerifyingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <Card className="w-full max-w-md">
        <CardContent className="py-12 text-center">
          <div className="mx-auto h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-6">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
          <h2 className="text-xl font-bold mb-2">Processing Payment</h2>
          <p className="text-muted-foreground">Please wait while we process your payment...</p>
        </CardContent>
      </Card>
    </div>
  )
}

function EsewaSuccessContent() {
  const searchParams = useSearchParams()
  const router = useRouter()

  const [status, setStatus] = useState<'verifying' | 'success' | 'failed'>('verifying')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // For Phase 2, we don't verify eSewa here (outlet eSewa removed).
    // In Phase 3, this will be repurposed for subscription eSewa verification.
    // For now, just show success if eSewa redirected here.
    const encoded = searchParams.get('data')
    const callbackStatus = searchParams.get('status')
    
    if (encoded) {
      try {
        const callback = JSON.parse(atob(encoded)) as Record<string, string>
        if (callback.status === 'COMPLETE' || callbackStatus === 'COMPLETE' || callbackStatus === 'SUCCESS') {
          setStatus('success')
        } else {
          setStatus('failed')
          setError('Payment was not successful')
        }
      } catch {
        setStatus('failed')
        setError('Invalid payment callback')
      }
    } else if (callbackStatus === 'COMPLETE' || callbackStatus === 'SUCCESS') {
      setStatus('success')
    } else {
      setStatus('failed')
      setError('Payment verification not available')
    }
  }, [searchParams])

  if (status === 'verifying') {
    return <VerifyingFallback />
  }

  if (status === 'success') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-4 py-12">
        <Card className="w-full max-w-md">
          <CardContent className="py-12 text-center">
            <div className="mx-auto h-16 w-16 rounded-full bg-green-100 flex items-center justify-center mb-6">
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold mb-2">Payment Successful!</h2>
            <p className="text-muted-foreground mb-6">Your payment has been processed successfully.</p>

            <div className="flex flex-col sm:flex-row gap-3">
              <Button className="flex-1" onClick={() => router.push('/')}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Home
              </Button>
              <Button variant="outline" className="flex-1" onClick={() => router.push('/m/')}>
                Continue Ordering
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-12">
      <Card className="w-full max-w-md">
        <CardContent className="py-12 text-center">
          <div className="mx-auto h-16 w-16 rounded-full bg-red-100 flex items-center justify-center mb-6">
            <AlertCircle className="h-8 w-8 text-red-600" />
          </div>
          <h2 className="text-2xl font-bold mb-2">Payment Verification Failed</h2>
          <p className="text-muted-foreground mb-6">
            {error || 'We could not verify your payment. Please try again or contact support.'}
          </p>

          <div className="flex flex-col sm:flex-row gap-3">
            <Button variant="outline" onClick={() => router.refresh()}>
              Try Again
            </Button>
            <Button onClick={() => router.push('/')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Home
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default function EsewaSuccessPage() {
  return (
    <Suspense fallback={<VerifyingFallback />}>
      <EsewaSuccessContent />
    </Suspense>
  )
}