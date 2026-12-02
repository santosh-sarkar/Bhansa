'use client'

import Link from 'next/link'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Globe,
  Loader2,
  MapPin,
  Percent,
  Phone,
  Power,
  Save,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { routes } from '@/config/routes'
import { useAuthStore } from '@/store/authStore'
import {
  deactivateOutlet,
  fetchOutlet,
  reactivateOutlet,
  updateOutlet,
  type Outlet,
} from '@/features/outlet/services/outlet.api'
import {
  outletSchema,
  type OutletFormValues,
} from '@/features/outlet/components/outlet-form-dialog'

function toFormValues(outlet: Outlet): OutletFormValues {
  return {
    name: outlet.name,
    address: outlet.address,
    phone: outlet.phone,
    timezone: outlet.timezone,
    taxPercent: outlet.taxPercent,
    serviceChargePercent: outlet.serviceChargePercent,
  }
}

function OutletSettingsForm({ outlet }: { outlet: Outlet }) {
  const queryClient = useQueryClient()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<OutletFormValues>({
    resolver: zodResolver(outletSchema),
    defaultValues: toFormValues(outlet),
  })

  const mutation = useMutation({
    mutationFn: (data: OutletFormValues) => updateOutlet(outlet.id, data),
    onSuccess: (saved) => {
      reset(toFormValues(saved))
      queryClient.setQueryData(['outlet', outlet.id], saved)
      queryClient.invalidateQueries({ queryKey: ['outlets', 'list'] })
    },
  })

  const fieldError = (field: keyof OutletFormValues) => {
    const message = errors[field]?.message
    if (!message) return null
    return (
      <p id={`detail-${field}-error`} role="alert" className="text-sm text-destructive">
        {message}
      </p>
    )
  }

  return (
    <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-6" noValidate>
      {mutation.isError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription role="alert">{mutation.error.message}</AlertDescription>
        </Alert>
      )}
      {mutation.isSuccess && !isDirty && (
        <Alert>
          <AlertDescription>Outlet settings saved.</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="detail-name">Outlet Name</Label>
          <div className="relative">
            <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="detail-name"
              {...register('name')}
              disabled={mutation.isPending}
              className="pl-9"
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? 'detail-name-error' : undefined}
            />
          </div>
          {fieldError('name')}
        </div>

        <div className="space-y-2">
          <Label htmlFor="detail-address">Address</Label>
          <div className="relative">
            <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="detail-address"
              {...register('address')}
              disabled={mutation.isPending}
              className="pl-9"
              aria-invalid={!!errors.address}
              aria-describedby={errors.address ? 'detail-address-error' : undefined}
            />
          </div>
          {fieldError('address')}
        </div>

        <div className="space-y-2">
          <Label htmlFor="detail-phone">Phone</Label>
          <div className="relative">
            <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="detail-phone"
              type="tel"
              {...register('phone')}
              disabled={mutation.isPending}
              className="pl-9"
              aria-invalid={!!errors.phone}
              aria-describedby={errors.phone ? 'detail-phone-error' : undefined}
            />
          </div>
          {fieldError('phone')}
        </div>

        <div className="space-y-2">
          <Label htmlFor="detail-timezone">Timezone</Label>
          <div className="relative">
            <Globe className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="detail-timezone"
              {...register('timezone')}
              disabled={mutation.isPending}
              className="pl-9"
              aria-invalid={!!errors.timezone}
              aria-describedby={errors.timezone ? 'detail-timezone-error' : undefined}
            />
          </div>
          {fieldError('timezone')}
        </div>

        <div className="space-y-2">
          <Label htmlFor="detail-tax">Tax % (VAT)</Label>
          <div className="relative">
            <Percent className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="detail-tax"
              type="number"
              step="0.01"
              min="0"
              max="100"
              inputMode="decimal"
              {...register('taxPercent', { valueAsNumber: true })}
              disabled={mutation.isPending}
              className="pl-9"
              aria-invalid={!!errors.taxPercent}
              aria-describedby={errors.taxPercent ? 'detail-taxPercent-error' : undefined}
            />
          </div>
          {fieldError('taxPercent')}
        </div>

        <div className="space-y-2">
          <Label htmlFor="detail-service-charge">Service Charge %</Label>
          <div className="relative">
            <Percent className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="detail-service-charge"
              type="number"
              step="0.01"
              min="0"
              max="100"
              inputMode="decimal"
              {...register('serviceChargePercent', { valueAsNumber: true })}
              disabled={mutation.isPending}
              className="pl-9"
              aria-invalid={!!errors.serviceChargePercent}
              aria-describedby={
                errors.serviceChargePercent ? 'detail-serviceChargePercent-error' : undefined
              }
            />
          </div>
          {fieldError('serviceChargePercent')}
        </div>
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              Save Changes
            </>
          )}
        </Button>
      </div>
    </form>
  )
}

function OutletStatusCard({ outlet }: { outlet: Outlet }) {
  const queryClient = useQueryClient()

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['outlet', outlet.id] })
    queryClient.invalidateQueries({ queryKey: ['outlets', 'list'] })
    queryClient.invalidateQueries({ queryKey: ['auth', 'me'] })
  }

  const deactivateMutation = useMutation({
    mutationFn: () => deactivateOutlet(outlet.id),
    onSuccess: invalidate,
  })

  const reactivateMutation = useMutation({
    mutationFn: () => reactivateOutlet(outlet.id),
    onSuccess: invalidate,
  })

  const pending = deactivateMutation.isPending || reactivateMutation.isPending
  const error = deactivateMutation.error ?? reactivateMutation.error

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">Status</span>
        <Badge variant={outlet.isActive ? 'default' : 'secondary'}>
          {outlet.isActive ? 'Active' : 'Inactive'}
        </Badge>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription role="alert">{error.message}</AlertDescription>
        </Alert>
      )}

      {outlet.isActive ? (
        <Alert variant="destructive" className="border-destructive/20 bg-destructive/5">
          <AlertDescription className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span>Deactivating will block new orders but keep all history.</span>
            <AlertDialog>
              <AlertDialogTrigger render={<Button variant="outline" disabled={pending} />}>
                <Power className="h-4 w-4" />
                Deactivate Outlet
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Deactivate {outlet.name}?</AlertDialogTitle>
                  <AlertDialogDescription>
                    New orders will be blocked for this outlet. Historical data is kept and you can
                    reactivate it later.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel disabled={deactivateMutation.isPending}>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    variant="destructive"
                    disabled={deactivateMutation.isPending}
                    onClick={() => deactivateMutation.mutate()}
                  >
                    {deactivateMutation.isPending ? 'Deactivating...' : 'Deactivate'}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </AlertDescription>
        </Alert>
      ) : (
        <Alert className="border-destructive/20 bg-destructive/5">
          <AlertDescription className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span>This outlet is deactivated. No new orders can be placed.</span>
            <Button
              variant="outline"
              onClick={() => reactivateMutation.mutate()}
              disabled={pending}
            >
              {reactivateMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Reactivating...
                </>
              ) : (
                'Reactivate'
              )}
            </Button>
          </AlertDescription>
        </Alert>
      )}
    </div>
  )
}

function DetailSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-9 w-56" />
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-40" />
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 md:grid-cols-2">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-9 w-full" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default function OutletDetailPage({ outletId }: { outletId: string }) {
  const { getCurrentOutletId } = useAuthStore()
  const currentOutletId = getCurrentOutletId()

  const { data: outlet, isLoading, error } = useQuery({
    queryKey: ['outlet', outletId],
    queryFn: () => fetchOutlet(outletId),
    enabled: !!outletId,
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            render={<Link href={routes.ownerOutlets} aria-label="Back to outlets" />}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {outlet?.name ?? 'Outlet details'}
            </h1>
            <p className="text-muted-foreground">Manage outlet settings, tax, and service charges.</p>
          </div>
        </div>
        {outlet && outlet.id === currentOutletId && <Badge variant="outline">Current outlet</Badge>}
      </div>

      {isLoading && <DetailSkeleton />}

      {error && (
        <Alert variant="destructive">
          <AlertDescription>Failed to load outlet settings: {error.message}</AlertDescription>
        </Alert>
      )}

      {outlet && (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
            </CardHeader>
            <CardContent>
              <OutletSettingsForm key={outlet.id} outlet={outlet} />
            </CardContent>
          </Card>

          <Separator />

          <Card>
            <CardHeader>
              <CardTitle>Outlet Status</CardTitle>
            </CardHeader>
            <CardContent>
              <OutletStatusCard outlet={outlet} />
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
