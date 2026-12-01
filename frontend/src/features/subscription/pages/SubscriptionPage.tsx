'use client'

import { useState, Suspense } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { X, AlertCircle, Clock, DollarSign, Loader2, RefreshCw, CreditCard, Mail, Send, CheckCircle, Shield, Plus, Calendar } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'
import { formatCurrency, formatDate } from '@/lib/utils'
import {
  fetchSubscription,
  submitCustomPlanRequest,
  initiateSubscriptionEsewa,
  fetchSubscriptionPayments,
  type SubscriptionDetail,
  type CustomPlanRequestInput,
  type SubscriptionPaymentListResponse,
} from '@/features/subscription/services/subscription.api'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

const subscriptionStatusConfig: Record<SubscriptionDetail['status'], {
  label: string
  icon: React.ReactNode
  cardClass: string
  iconClass: string
  textClass: string
  description: string
}> = {
  trialing: {
    label: 'Trial', icon: <Clock className="h-4 w-4" />,
    cardClass: 'border-blue-500 bg-blue-50/80 dark:border-blue-400 dark:bg-blue-950/40',
    iconClass: 'bg-blue-100 text-blue-700 dark:bg-blue-900/70 dark:text-blue-300',
    textClass: 'text-blue-700 dark:text-blue-300',
    description: 'Full access during trial period',
  },
  active: {
    label: 'Active', icon: <CheckCircle className="h-4 w-4" />,
    cardClass: 'border-green-500 bg-green-50/80 dark:border-green-400 dark:bg-green-950/40',
    iconClass: 'bg-green-100 text-green-700 dark:bg-green-900/70 dark:text-green-300',
    textClass: 'text-green-700 dark:text-green-300',
    description: 'Subscription is active and in good standing',
  },
  grace: {
    label: 'Grace Period', icon: <Clock className="h-4 w-4" />,
    cardClass: 'border-amber-500 bg-amber-50/80 dark:border-amber-400 dark:bg-amber-950/40',
    iconClass: 'bg-amber-100 text-amber-700 dark:bg-amber-900/70 dark:text-amber-300',
    textClass: 'text-amber-700 dark:text-amber-300',
    description: 'Payment overdue - limited to read-only access',
  },
  suspended: {
    label: 'Suspended', icon: <AlertCircle className="h-4 w-4" />,
    cardClass: 'border-red-500 bg-red-50/80 dark:border-red-400 dark:bg-red-950/40',
    iconClass: 'bg-red-100 text-red-700 dark:bg-red-900/70 dark:text-red-300',
    textClass: 'text-red-700 dark:text-red-300',
    description: 'Subscription suspended - access blocked',
  },
  cancelled: {
    label: 'Cancelled', icon: <X className="h-4 w-4" />,
    cardClass: 'border-gray-400 bg-gray-50/80 dark:border-gray-600 dark:bg-gray-900/50',
    iconClass: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
    textClass: 'text-gray-700 dark:text-gray-300',
    description: 'Subscription cancelled - no access',
  },
}

const paymentStatusConfig: Record<string, { label: string; icon: React.ReactNode; color: string; iconClass: string }> = {
  pending: {
    label: 'Pending', icon: <Clock className="h-3 w-3" />,
    color: 'text-amber-700 bg-amber-50 dark:text-amber-300 dark:bg-amber-950/50',
    iconClass: 'bg-amber-100 text-amber-700 dark:bg-amber-900/70 dark:text-amber-300',
  },
  paid: {
    label: 'Paid', icon: <CheckCircle className="h-3 w-3" />,
    color: 'text-green-700 bg-green-50 dark:text-green-300 dark:bg-green-950/50',
    iconClass: 'bg-green-100 text-green-700 dark:bg-green-900/70 dark:text-green-300',
  },
  failed: {
    label: 'Failed', icon: <AlertCircle className="h-3 w-3" />,
    color: 'text-red-700 bg-red-50 dark:text-red-300 dark:bg-red-950/50',
    iconClass: 'bg-red-100 text-red-700 dark:bg-red-900/70 dark:text-red-300',
  },
  cancelled: {
    label: 'Cancelled', icon: <X className="h-3 w-3" />,
    color: 'text-gray-700 bg-gray-50 dark:text-gray-300 dark:bg-gray-900/50',
    iconClass: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
  },
}

function ProgressBar({ current, limit, label }: { current: number; limit: number | null; label: string }) {
  if (!limit || limit <= 0) {
    return (
      <div className="space-y-1">
        <div className="flex justify-between text-sm">
          <span>{label}</span>
          <span className="text-muted-foreground">{current} / Unlimited</span>
        </div>
        <div className="h-2 bg-secondary rounded-full overflow-hidden">
          <div className="h-full bg-primary rounded-full" style={{ width: '50%' }} />
        </div>
      </div>
    )
  }

  const percentage = Math.min(100, (current / limit) * 100)
  const isOverLimit = current > limit

  return (
    <div className="space-y-1">
      <div className="flex justify-between text-sm">
        <span>{label}</span>
        <span className={cn(isOverLimit && 'text-destructive')}>{current} / {limit}</span>
      </div>
      <div className="h-2 bg-secondary rounded-full overflow-hidden">
        <div
          className={cn(
            'h-full rounded-full transition-all',
            isOverLimit ? 'bg-destructive' : percentage > 80 ? 'bg-yellow-500' : 'bg-primary'
          )}
          style={{ width: `${percentage}%` }}
        />
      </div>
      {isOverLimit && <p className="text-xs text-destructive">Over limit - upgrade recommended</p>}
    </div>
  )
}

const esewaPaymentSchema = z.object({
  period_months: z.number().int().positive().max(12),
})

type EsewaPaymentForm = z.infer<typeof esewaPaymentSchema>

function EsewaPaymentForm({ plan, onSuccess }: { plan: { price_monthly: string; name: string }; onSuccess: () => void }) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
  } = useForm<EsewaPaymentForm>({
    resolver: zodResolver(esewaPaymentSchema),
    defaultValues: {
      period_months: 1,
    },
  })

  const monthlyPrice = Number(plan.price_monthly)

  const onSubmit = async (data: EsewaPaymentForm) => {
    setIsSubmitting(true)
    setError(null)
    try {
      const result = await initiateSubscriptionEsewa({ period_months: data.period_months })

      // Create a form and submit to eSewa
      const form = document.createElement('form')
      form.method = 'POST'
      form.action = result.form_url
      Object.entries(result.form_fields).forEach(([key, value]) => {
        const input = document.createElement('input')
        input.type = 'hidden'
        input.name = key
        input.value = value
        form.appendChild(input)
      })
      document.body.appendChild(form)
      form.submit()

      onSuccess()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to initiate eSewa payment')
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {error && (
        <Alert variant="destructive" className="gap-2">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="space-y-2">
        <Label htmlFor="period_months">Renewal Period *</Label>
        <Select
          value={watch('period_months') ?? '1'}
          onValueChange={(value) => setValue('period_months', Number(value))}
          disabled={isSubmitting}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select period" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="1">1 month (NPR {formatCurrency(monthlyPrice * 1)})</SelectItem>
            <SelectItem value="3">3 months (NPR {formatCurrency(monthlyPrice * 3)})</SelectItem>
            <SelectItem value="6">6 months (NPR {formatCurrency(monthlyPrice * 6)})</SelectItem>
            <SelectItem value="12">12 months (NPR {formatCurrency(monthlyPrice * 12)})</SelectItem>
          </SelectContent>
        </Select>
        {errors.period_months && <p className="text-sm text-destructive">{errors.period_months.message}</p>}
      </div>

      <div className="p-4 bg-muted rounded-lg">
        <p className="text-sm text-muted-foreground mb-2">You will be redirected to eSewa to complete the payment.</p>
        <p className="text-sm font-medium">Monthly price: {formatCurrency(monthlyPrice)}</p>
        <p className="text-sm font-medium">Total: {formatCurrency(monthlyPrice * (watch('period_months') || 1))}</p>
      </div>

      <Button type="submit" disabled={isSubmitting} className="w-full">
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            Redirecting to eSewa...
          </>
        ) : (
          <>
            <CreditCard className="h-4 w-4 mr-2" />
            Pay with eSewa
          </>
        )}
      </Button>
    </form>
  )
}

const customPlanSchema = z.object({
  contact_name: z.string().min(1, 'Contact name is required').max(100),
  contact_email: z.string().email('Valid email is required').max(254),
  outlet_count: z.number().int().min(1).max(100).optional(),
  message: z.string().max(2000).optional(),
})

type CustomPlanForm = z.infer<typeof customPlanSchema>

function CustomPlanForm({ onSuccess }: { onSuccess: () => void }) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CustomPlanForm>({
    resolver: zodResolver(customPlanSchema),
    defaultValues: {
      contact_name: '',
      contact_email: '',
      outlet_count: undefined,
      message: '',
    },
  })

  const onSubmit = async (data: CustomPlanForm) => {
    setIsSubmitting(true)
    setError(null)
    try {
      await submitCustomPlanRequest(data)
      onSuccess()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit request')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {error && (
        <Alert variant="destructive" className="gap-2">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="space-y-2">
        <Label htmlFor="contact_name">Contact Name *</Label>
        <Input
          id="contact_name"
          {...register('contact_name')}
          disabled={isSubmitting}
          aria-invalid={!!errors.contact_name}
        />
        {errors.contact_name && <p className="text-sm text-destructive">{errors.contact_name.message}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="contact_email">Contact Email *</Label>
        <Input
          id="contact_email"
          type="email"
          {...register('contact_email')}
          disabled={isSubmitting}
          aria-invalid={!!errors.contact_email}
        />
        {errors.contact_email && <p className="text-sm text-destructive">{errors.contact_email.message}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="outlet_count">Number of Outlets (optional)</Label>
        <Input
          id="outlet_count"
          type="number"
          min="1"
          max="100"
          placeholder="e.g., 5"
          {...register('outlet_count', { valueAsNumber: true })}
          disabled={isSubmitting}
          aria-invalid={!!errors.outlet_count}
        />
        {errors.outlet_count && <p className="text-sm text-destructive">{errors.outlet_count.message}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="message">Message (optional)</Label>
        <Textarea
          id="message"
          placeholder="Tell us about your requirements..."
          {...register('message')}
          disabled={isSubmitting}
          rows={4}
        />
      </div>

      <Button type="submit" disabled={isSubmitting} className="w-full">
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            Submitting...
          </>
        ) : (
          <>
            <Send className="h-4 w-4 mr-2" />
            Submit Request
          </>
        )}
      </Button>
    </form>
  )
}

function PaymentsList({ subscriptionId }: { subscriptionId: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ['subscription', 'payments', subscriptionId],
    queryFn: () => fetchSubscriptionPayments({ page: 1, limit: 20 }),
    enabled: !!subscriptionId,
  })

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-14" />)}
      </div>
    )
  }

  const payments = data?.data ?? []

  if (payments.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center py-8">
            <CreditCard className="h-12 w-12 mx-auto text-muted-foreground mb-4 opacity-50" />
            <h3 className="text-lg font-medium text-foreground mb-2">No payments yet</h3>
            <p className="text-muted-foreground mb-4">Your eSewa payments will appear here.</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-3">
      {payments.map((payment) => (
        <Card key={payment.id}>
          <CardContent className="pt-4 pb-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className={cn('rounded-full p-2', paymentStatusConfig[payment.status]?.iconClass)}>
                  {paymentStatusConfig[payment.status]?.icon}
                </div>
                <div>
                  <p className="font-medium">{payment.provider === 'esewa' ? 'eSewa' : payment.provider}</p>
                  <p className="text-sm text-muted-foreground">
                    {payment.period_months} month{payment.period_months > 1 ? 's' : ''} • {formatCurrency(payment.amount)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <Badge className={cn('gap-1.5', paymentStatusConfig[payment.status]?.color)}>
                  {paymentStatusConfig[payment.status]?.icon}
                  {paymentStatusConfig[payment.status]?.label}
                </Badge>
                <p className="text-sm text-muted-foreground whitespace-nowrap">{formatDate(payment.created_at)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
export default function SubscriptionPage() {
  const queryClient = useQueryClient()
  const { hasPermission } = useAuthStore()
  const canManageBilling = hasPermission('billing.manage')

  const { data: subscription, isLoading, error, refetch } = useQuery({
    queryKey: ['subscription'],
    queryFn: fetchSubscription,
    enabled: canManageBilling,
  })

  const [showPaymentForm, setShowPaymentForm] = useState(false)
  const [showCustomPlanForm, setShowCustomPlanForm] = useState(false)
  const [paymentOutlets] = useState<{ id: string; name: string }[]>([])

  if (!canManageBilling) {
    return (
      <Alert variant="destructive">
        <AlertDescription>
          You need the <code>billing.manage</code> permission to view subscription details.
        </AlertDescription>
      </Alert>
    )
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-20 w-full" />
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <Skeleton className="h-40 w-full" />
          </CardContent>
        </Card>
      </div>
    )
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertDescription className="flex flex-col items-start gap-2">
          <span>Failed to load subscription: {error.message}</span>
          <Button variant="outline" size="sm" onClick={() => refetch()}>Retry</Button>
        </AlertDescription>
      </Alert>
    )
  }

  const sub = subscription
  const statusConfig = subscriptionStatusConfig[sub?.status ?? 'cancelled']
  const isInGrace = sub?.status === 'grace'
  const isSuspended = sub?.status === 'suspended'
  const isCancelled = sub?.status === 'cancelled'

  const handlePaymentSuccess = () => {
    setShowPaymentForm(false)
    queryClient.invalidateQueries({ queryKey: ['subscription'] })
    queryClient.invalidateQueries({ queryKey: ['subscription', 'payments'] })
  }

  const handleCustomPlanSuccess = () => {
    setShowCustomPlanForm(false)
    queryClient.invalidateQueries({ queryKey: ['subscription'] })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-3xl font-bold tracking-tight">
            <CreditCard className="h-8 w-8" aria-hidden="true" />
            Subscription
          </h1>
          <p className="text-muted-foreground">Manage your plan, billing, and usage limits.</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()}>
          <RefreshCw className="h-4 w-4 mr-2" aria-hidden="true" />
          Refresh
        </Button>
      </div>

      {/* Status Card */}
      <Card className={cn('border-l-4', statusConfig.cardClass)}>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className={cn('rounded-full p-2', statusConfig.iconClass)}>
                {statusConfig?.icon}
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Status</p>
                <p className={cn('font-heading text-2xl font-bold', statusConfig.textClass)}>
                  {statusConfig?.label}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              {sub?.trial_ends_at && (
                <>
                  <Clock className="h-4 w-4" /> Trial ends {formatDate(sub.trial_ends_at)}
                </>
              )}
              {sub?.grace_ends_at && (
                <>
                  <AlertCircle className="h-4 w-4 text-amber-700 dark:text-amber-300" /> Grace ends {formatDate(sub.grace_ends_at)}
                </>
              )}
              {sub?.current_period_end && !sub?.trial_ends_at && (
                <>
                  <Calendar className="h-4 w-4" /> Period ends {formatDate(sub.current_period_end)}
                </>
              )}
            </div>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">{statusConfig?.description}</p>
        </CardContent>
      </Card>

      {/* Plan Details & Usage */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Plan Info */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Current Plan
            </CardTitle>
            <CardDescription>{sub?.plan?.name} ({sub?.plan?.code})</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Monthly Price</span>
              <span className="font-heading text-xl font-bold">{formatCurrency(sub?.plan?.price_monthly ?? '0')} / month</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Multi-outlet</span>
              <Badge variant={sub?.plan?.multi_outlet_enabled ? 'default' : 'secondary'}>
                {sub?.plan?.multi_outlet_enabled ? 'Enabled' : 'Disabled'}
              </Badge>
            </div>

            <Separator />

            <h4 className="font-medium">Plan Limits</h4>
            <div className="space-y-3">
              <ProgressBar
                current={sub?.usage?.outlets?.current ?? 0}
                limit={sub?.usage?.outlets?.limit ?? 0}
                label="Outlets"
              />
              <ProgressBar
                current={sub?.usage?.staff?.current ?? 0}
                limit={sub?.usage?.staff?.limit ?? null}
                label="Staff"
              />
              <ProgressBar
                current={sub?.usage?.menu_items?.current ?? 0}
                limit={sub?.usage?.menu_items?.limit ?? null}
                label="Menu Items"
              />
            </div>

            {(sub?.max_outlets_override || sub?.max_staff_override || sub?.max_menu_items_override) && (
              <div className="p-3 rounded-lg bg-muted">
                <p className="text-sm font-medium mb-2">Subscription Overrides</p>
                <div className="grid gap-2 text-sm">
                  {sub?.max_outlets_override && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Max Outlets</span>
                      <span>{sub.max_outlets_override}</span>
                    </div>
                  )}
                  {sub?.max_staff_override && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Max Staff</span>
                      <span>{sub.max_staff_override}</span>
                    </div>
                  )}
                  {sub?.max_menu_items_override && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Max Menu Items</span>
                      <span>{sub.max_menu_items_override}</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Actions / Payments / Custom Plan */}
        <Tabs defaultValue="payments" className="h-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="payments">
              <DollarSign className="h-4 w-4 mr-2" />
              Payments
            </TabsTrigger>
            <TabsTrigger value="custom-plan">
              <Mail className="h-4 w-4 mr-2" />
              Custom Plan
            </TabsTrigger>
          </TabsList>

          <TabsContent value="payments" className="mt-4 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-medium">Payment History</h4>
              <Button size="sm" variant="outline" onClick={() => setShowPaymentForm(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Pay with eSewa
              </Button>
            </div>

            <Suspense fallback={<div className="space-y-3">{[...Array(3)].map((_, i) => (<Skeleton key={i} className="h-14" />))}</div>}>
              <PaymentsList subscriptionId={sub?.id ?? ''} />
            </Suspense>
          </TabsContent>

          <TabsContent value="custom-plan" className="mt-4 space-y-4">
            <div className="space-y-4">
              <div>
                <h4 className="font-medium">Request Custom Plan</h4>
                <p className="text-sm text-muted-foreground">Need more outlets, staff, or features? Submit a request and our team will contact you.</p>
              </div>
              <Card>
                <CardContent className="pt-6">
                  <CustomPlanForm onSuccess={handleCustomPlanSuccess} />
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Payment Form Dialog */}
      {showPaymentForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-background w-full max-w-md mx-4 rounded-lg border shadow-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Pay with eSewa</h3>
              <Button variant="ghost" size="icon" onClick={() => setShowPaymentForm(false)}>
                <X className="h-5 w-5" />
              </Button>
            </div>
            <EsewaPaymentForm
              plan={sub?.plan ?? { price_monthly: '0', name: '' }}
              onSuccess={() => {
                setShowPaymentForm(false)
                queryClient.invalidateQueries({ queryKey: ['subscription'] })
              }}
            />
          </div>
        </div>
      )}
    </div>
  )
}
