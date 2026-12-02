'use client'

import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { Building2, Loader2, Percent, Phone, Save } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  createOutlet,
  updateOutlet,
  type Outlet,
} from '@/features/outlet/services/outlet.api'

export const outletSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name must be 100 characters or less'),
  address: z.string().min(1, 'Address is required').max(200, 'Address must be 200 characters or less'),
  phone: z.string().min(1, 'Phone is required').max(20, 'Phone must be 20 characters or less'),
  timezone: z.string().min(1, 'Timezone is required'),
  taxPercent: z.number({ error: 'Enter a valid tax percentage' }).min(0, 'Tax must be 0 or more').max(100, 'Tax cannot exceed 100%'),
  serviceChargePercent: z.number({ error: 'Enter a valid service charge percentage' }).min(0, 'Service charge must be 0 or more').max(100, 'Service charge cannot exceed 100%'),
})

export type OutletFormValues = z.infer<typeof outletSchema>

const commonTimezones = [
  'Asia/Kathmandu',
  'Asia/Kolkata',
  'Asia/Dubai',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
  'Europe/London',
  'Europe/Paris',
  'America/New_York',
  'America/Los_Angeles',
  'America/Chicago',
  'America/Denver',
  'UTC',
]

const createDefaults: OutletFormValues = {
  name: '',
  address: '',
  phone: '',
  timezone: 'Asia/Kathmandu',
  taxPercent: 13,
  serviceChargePercent: 10,
}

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

interface OutletFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** When provided the dialog edits this outlet; otherwise it creates one. */
  outlet?: Outlet | null
  onSuccess?: (outlet: Outlet) => void
}

export function OutletFormDialog({ open, onOpenChange, outlet, onSuccess }: OutletFormDialogProps) {
  const queryClient = useQueryClient()
  const isEdit = !!outlet
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<OutletFormValues>({
    resolver: zodResolver(outletSchema),
    defaultValues: createDefaults,
  })

  const timezone = watch('timezone')

  // Reset the form whenever the dialog opens or the target outlet changes so
  // stale values/errors from a previous open never leak into the next one.
  useEffect(() => {
    if (!open) return
    reset(outlet ? toFormValues(outlet) : createDefaults)
    setServerError(null)
  }, [open, outlet, reset])

  const mutation = useMutation({
    mutationFn: (data: OutletFormValues) =>
      outlet
        ? updateOutlet(outlet.id, data)
        : createOutlet(data),
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ['outlets', 'list'] })
      if (outlet) {
        queryClient.invalidateQueries({ queryKey: ['outlet', outlet.id] })
      }
      onSuccess?.(saved)
      onOpenChange(false)
    },
    onError: (error: Error) => {
      setServerError(error.message)
    },
  })

  const handleOpenChange = (next: boolean) => {
    if (!next && mutation.isPending) return
    if (!next) setServerError(null)
    onOpenChange(next)
  }

  const onSubmit = (data: OutletFormValues) => {
    setServerError(null)
    mutation.mutate(data)
  }

  const pending = mutation.isPending

  const fieldError = (field: keyof OutletFormValues) => {
    const message = errors[field]?.message
    if (!message) return null
    return (
      <p id={`${field}-error`} role="alert" className="text-sm text-destructive">
        {message}
      </p>
    )
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Outlet' : 'Create New Outlet'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? 'Update this outlet’s details, tax, and service charge.'
              : 'Enter the details for the new outlet. Only organization owners can create outlets.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {serverError && (
            <Alert variant="destructive">
              <AlertDescription role="alert">{serverError}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label htmlFor="outlet-name">Outlet Name *</Label>
            <div className="relative">
              <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="outlet-name"
                {...register('name')}
                disabled={pending}
                className="pl-9"
                placeholder="e.g., Main Branch, Thamel"
                aria-invalid={!!errors.name}
                aria-describedby={errors.name ? 'name-error' : undefined}
              />
            </div>
            {fieldError('name')}
          </div>

          <div className="space-y-2">
            <Label htmlFor="outlet-address">Address *</Label>
            <Input
              id="outlet-address"
              {...register('address')}
              disabled={pending}
              placeholder="Street, City, Province"
              aria-invalid={!!errors.address}
              aria-describedby={errors.address ? 'address-error' : undefined}
            />
            {fieldError('address')}
          </div>

          <div className="space-y-2">
            <Label htmlFor="outlet-phone">Phone *</Label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="outlet-phone"
                type="tel"
                {...register('phone')}
                disabled={pending}
                className="pl-9"
                placeholder="+977-1-XXXXXXX"
                aria-invalid={!!errors.phone}
                aria-describedby={errors.phone ? 'phone-error' : undefined}
              />
            </div>
            {fieldError('phone')}
          </div>

          <div className="space-y-2">
            <Label htmlFor="outlet-timezone">Timezone *</Label>
            <Select
              value={timezone}
              onValueChange={(value) =>
                setValue('timezone', value ?? '', { shouldValidate: true, shouldDirty: true })
              }
              disabled={pending}
            >
              <SelectTrigger id="outlet-timezone" className="w-full" aria-invalid={!!errors.timezone}>
                <SelectValue placeholder="Select timezone" />
              </SelectTrigger>
              <SelectContent>
                {commonTimezones.map((tz) => (
                  <SelectItem key={tz} value={tz}>
                    {tz}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {fieldError('timezone')}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="outlet-tax">Tax % (VAT) *</Label>
              <div className="relative">
                <Percent className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="outlet-tax"
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  inputMode="decimal"
                  {...register('taxPercent', { valueAsNumber: true })}
                  disabled={pending}
                  className="pl-9"
                  aria-invalid={!!errors.taxPercent}
                  aria-describedby={errors.taxPercent ? 'taxPercent-error' : undefined}
                />
              </div>
              {fieldError('taxPercent')}
            </div>

            <div className="space-y-2">
              <Label htmlFor="outlet-service-charge">Service Charge % *</Label>
              <div className="relative">
                <Percent className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="outlet-service-charge"
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  inputMode="decimal"
                  {...register('serviceChargePercent', { valueAsNumber: true })}
                  disabled={pending}
                  className="pl-9"
                  aria-invalid={!!errors.serviceChargePercent}
                  aria-describedby={errors.serviceChargePercent ? 'serviceChargePercent-error' : undefined}
                />
              </div>
              {fieldError('serviceChargePercent')}
            </div>
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)} disabled={pending}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {isEdit ? 'Saving...' : 'Creating...'}
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  {isEdit ? 'Save Changes' : 'Create Outlet'}
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
