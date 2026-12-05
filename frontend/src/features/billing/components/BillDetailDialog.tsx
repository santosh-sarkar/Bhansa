'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Skeleton } from '@/components/ui/skeleton'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import {
  Printer,
  X,
  Receipt,
  Package,
  CreditCard,
  Coins,
  Loader2,
} from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { formatCurrency, formatDate } from '@/lib/utils'
import {
  fetchBill,
  fetchBillInvoice,
  recordPayment,
} from '@/features/billing/services/billing.api'
import { recordPaymentSchema, type RecordPaymentForm } from '@/features/billing/schemas'
import { BillStatusBadge } from '@/features/billing/components/status-badge'

interface BillDetailDialogProps {
  billId: string
  onClose: () => void
}

export function BillDetailDialog({ billId, onClose }: BillDetailDialogProps) {
  const queryClient = useQueryClient()
  const { hasPermission } = useAuthStore()

  const [paymentOpen, setPaymentOpen] = useState(false)

  const { data: bill, isLoading } = useQuery({
    queryKey: ['bill', billId],
    queryFn: () => fetchBill(billId),
    enabled: !!billId,
  })

  const paymentForm = useForm<RecordPaymentForm>({
    resolver: zodResolver(recordPaymentSchema),
    defaultValues: { method: 'cash', reference: '', note: '', idempotencyKey: '' },
  })

  const paymentMutation = useMutation({
    mutationFn: (data: RecordPaymentForm) =>
      recordPayment(billId, {
        method: data.method,
        reference: data.reference || undefined,
        note: data.note || undefined,
        idempotency_key: data.idempotencyKey || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bill', billId] })
      queryClient.invalidateQueries({ queryKey: ['bills'] })
      queryClient.invalidateQueries({ queryKey: ['payments'] })
      paymentForm.reset({ method: 'cash', reference: '', note: '', idempotencyKey: '' })
      setPaymentOpen(false)
    },
    onError: (err: Error) => alert(err.message),
  })

  const openPaymentDialog = () => {
    paymentForm.reset({ method: 'cash', reference: '', note: '', idempotencyKey: '' })
    setPaymentOpen(true)
  }

  const printInvoice = async () => {
    try {
      const html = await fetchBillInvoice(billId)
      const printWindow = window.open('', '_blank')
      if (printWindow) {
        printWindow.document.write(html)
        printWindow.document.close()
        printWindow.print()
      }
    } catch {
      alert('Failed to load invoice for printing')
    }
  }

  if (isLoading) {
    return (
      <Dialog open onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        </DialogContent>
      </Dialog>
    )
  }

  if (!bill) {
    return (
      <Dialog open onOpenChange={(open) => !open && onClose()}>
        <DialogContent>
          <Alert>
            <AlertDescription>Bill not found</AlertDescription>
          </Alert>
          <DialogFooter>
            <Button onClick={onClose}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <>
      <Dialog open onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader className="flex flex-row items-start justify-between gap-4">
            <div className="flex-1">
              <DialogTitle className="flex items-center gap-2">
                <Receipt className="h-6 w-6" />
                Invoice {bill.invoice_number}
              </DialogTitle>
              <DialogDescription>
                {`${bill.organization_name || bill.outlet_name}${bill.organization_name && bill.organization_name !== bill.outlet_name ? ` · ${bill.outlet_name}` : ''} · ${bill.table_label ? `Table: ${bill.table_label}` : 'Walk-in'}`} • {formatDate(bill.created_at)}
              </DialogDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={printInvoice}>
                <Printer className="h-4 w-4 mr-2" />
                Print
              </Button>
              <Button variant="outline" size="sm" onClick={onClose}>
                <X className="h-4 w-4 mr-2" />
                Close
              </Button>
            </div>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Status & Info */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <Label>Status</Label>
                <div>
                  <BillStatusBadge status={bill.status} />
                </div>
              </div>
              <div>
                <Label>Restaurant</Label>
                <p className="font-medium">{bill.organization_name || bill.outlet_name}</p>
              </div>
              <div>
                <Label>Outlet</Label>
                <p className="font-medium">{bill.outlet_name}</p>
              </div>
              {bill.paid_at && (
                <div>
                  <Label>Paid At</Label>
                  <p className="font-mono text-sm">{formatDate(bill.paid_at)}</p>
                </div>
              )}
            </div>

            {/* Orders */}
            {bill.orders.length > 0 && (
              <div className="space-y-4">
                <h4 className="font-medium flex items-center gap-2">
                  <Package className="h-4 w-4" />
                  Orders ({bill.orders.length})
                </h4>
                {bill.orders.map((order) => (
                  <Card key={order.id} className="border-border">
                    <CardHeader className="pb-2">
                      <CardTitle className="flex items-center justify-between">
                        <span className="flex items-center gap-2">
                          Order #{order.order_number}
                          <BillStatusBadge status={order.status} />
                        </span>
                        <span className="font-mono text-sm">{formatCurrency(order.total)}</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {order.items.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between py-2 border-b border-border/50 last:border-0"
                          >
                            <div className="flex-1 min-w-0">
                              <p className="font-medium truncate">{item.item_name}</p>
                              {item.notes && (
                                <p className="text-xs text-muted-foreground italic truncate">{item.notes}</p>
                              )}
                            </div>
                            <div className="flex items-center gap-4 text-sm text-muted-foreground">
                              <span>Qty: {item.quantity}</span>
                              <span className="font-mono">{formatCurrency(item.unit_price)}</span>
                              <span className="font-mono font-medium">{formatCurrency(item.line_total)}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="flex justify-end gap-4 mt-2 text-sm">
                        <span>Subtotal: {formatCurrency(order.subtotal)}</span>
                        <span>Tax: {formatCurrency(order.tax_amount)}</span>
                        {Number.parseFloat(order.discount_amount) > 0 && (
                          <span className="text-destructive">
                            Discount: -{formatCurrency(order.discount_amount)}
                          </span>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {/* Totals */}
            <div className="border-t pt-4">
              <div className="flex flex-wrap justify-end gap-8">
                <div className="text-right">
                  <p className="text-sm text-muted-foreground">Subtotal</p>
                  <p className="font-mono text-lg">{formatCurrency(bill.subtotal)}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-muted-foreground">Tax (VAT)</p>
                  <p className="font-mono text-lg">{formatCurrency(bill.tax_amount)}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-muted-foreground">Service Charge</p>
                  <p className="font-mono text-lg">{formatCurrency(bill.service_charge)}</p>
                </div>
                {Number.parseFloat(bill.discount_amount) > 0 && (
                  <div className="text-right text-destructive">
                    <p className="text-sm text-muted-foreground">Discount</p>
                    <p className="font-mono text-lg">-{formatCurrency(bill.discount_amount)}</p>
                  </div>
                )}
              </div>
              <div className="flex justify-end mt-4 pt-4 border-t">
                <div className="text-right">
                  <p className="text-sm text-muted-foreground">Total</p>
                  <p className="font-bold text-xl">{formatCurrency(bill.total)}</p>
                </div>
              </div>
            </div>

            {/* Payments */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-medium flex items-center gap-2">
                  <CreditCard className="h-4 w-4" />
                  Payments
                </h4>
                {bill.status === 'open' && hasPermission('payment.record') && (
                  <Button onClick={openPaymentDialog}>
                    <Coins className="h-4 w-4 mr-2" />
                    Record Payment
                  </Button>
                )}
              </div>
              {bill.status === 'paid' && (
                <p className="text-sm text-muted-foreground">This bill has been paid.</p>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Record Payment Dialog */}
      <Dialog open={paymentOpen} onOpenChange={setPaymentOpen}>
        <DialogContent className="sm:max-w-md">
          <form
            onSubmit={paymentForm.handleSubmit((data) => paymentMutation.mutate(data))}
            className="space-y-4"
          >
            <DialogHeader>
              <DialogTitle>Record Payment</DialogTitle>
              <DialogDescription>
                Record payment for this bill. Bill total: {formatCurrency(bill.total)}
              </DialogDescription>
            </DialogHeader>

            <div>
              <Label htmlFor="payment-method">Payment Method *</Label>
              <Select
                value={paymentForm.watch('method')}
                onValueChange={(value) => paymentForm.setValue('method', value as RecordPaymentForm['method'])}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select payment method" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="card">Card</SelectItem>
                  <SelectItem value="khalti">Khalti</SelectItem>
                  <SelectItem value="fonepay">Fonepay</SelectItem>
                  <SelectItem value="bank">Bank Transfer</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
              {paymentForm.formState.errors.method && (
                <p className="text-sm text-destructive mt-1">
                  {paymentForm.formState.errors.method.message}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="payment-reference">Reference (optional)</Label>
              <Input
                id="payment-reference"
                {...paymentForm.register('reference')}
                placeholder="Transaction ID, reference number, etc."
              />
              {paymentForm.formState.errors.reference && (
                <p className="text-sm text-destructive mt-1">
                  {paymentForm.formState.errors.reference.message}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="payment-note">Note (optional)</Label>
              <Input
                id="payment-note"
                {...paymentForm.register('note')}
                placeholder="Additional notes about this payment"
              />
              {paymentForm.formState.errors.note && (
                <p className="text-sm text-destructive mt-1">
                  {paymentForm.formState.errors.note.message}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="payment-idempotency-key">Idempotency Key (optional)</Label>
              <Input
                id="payment-idempotency-key"
                {...paymentForm.register('idempotencyKey')}
                placeholder="Unique key to prevent duplicate payments"
              />
              {paymentForm.formState.errors.idempotencyKey && (
                <p className="text-sm text-destructive mt-1">
                  {paymentForm.formState.errors.idempotencyKey.message}
                </p>
              )}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setPaymentOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={paymentMutation.isPending}>
                {paymentMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Coins className="h-4 w-4 mr-2" />
                )}
                Record Payment
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
