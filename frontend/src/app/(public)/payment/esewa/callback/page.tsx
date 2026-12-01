'use client'

import { Suspense, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'

function ProcessingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent mx-auto mb-4" />
        <p className="text-muted-foreground">Processing payment result...</p>
      </div>
    </div>
  )
}

function EsewaCallbackContent() {
  const router = useRouter()
  const searchParams = useSearchParams()

  useEffect(() => {
    const encoded = searchParams.get('data')
    if (!encoded) {
      router.replace('/payment/esewa/failure?message=Missing%20payment%20response')
      return
    }

    router.replace(`/payment/esewa/success?${new URLSearchParams({ data: encoded }).toString()}`)
  }, [router, searchParams])

  return <ProcessingScreen />
}

export default function EsewaCallbackPage() {
  return (
    <Suspense fallback={<ProcessingScreen />}>
      <EsewaCallbackContent />
    </Suspense>
  )
}
