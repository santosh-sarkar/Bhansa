"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Plus,
  Loader2,
  MoreHorizontal,
  Eye,
  Printer,
  CreditCard,
  FileText,
  Receipt,
  DollarSign,
} from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import {
  fetchBills,
  fetchBillInvoice,
  fetchOpenSessions,
  generateBill,
  fetchPayments,
  type BillStatus,
  type PaymentStatus,
  type PaymentMethod,
} from "@/features/billing/services/billing.api";
import { BillDetailDialog } from "@/features/billing/components/BillDetailDialog";
import {
  BillStatusBadge,
  PaymentMethodBadge,
  PaymentStatusBadge,
} from "@/features/billing/components/status-badge";
import {
  generateBillSchema,
  type GenerateBillForm,
} from "@/features/billing/schemas";
import { formatCurrency, formatDate } from "@/lib/utils";

// ===== Bills List Tab =====

function BillsTab({ onViewBill }: { onViewBill: (id: string) => void }) {
  const queryClient = useQueryClient();
  const { hasPermission, getCurrentOutletId } = useAuthStore();
  const outletId = getCurrentOutletId();

  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<"all" | BillStatus>("all");
  const [generateOpen, setGenerateOpen] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState("");
  const [sessionError, setSessionError] = useState("");

  const { data: billsData, isLoading } = useQuery({
    queryKey: ["bills", page, statusFilter],
    queryFn: () =>
      fetchBills({
        page,
        limit: 20,
        status: statusFilter === "all" ? undefined : statusFilter,
      }),
    enabled: !!outletId,
  });

  const bills = billsData?.data ?? [];
  const totalPages = billsData?.pagination?.totalPages ?? 1;

  const { data: sessions = [], isLoading: sessionsLoading } = useQuery({
    queryKey: ["open-sessions"],
    queryFn: fetchOpenSessions,
    enabled: !!outletId && generateOpen,
  });

  const generateForm = useForm<GenerateBillForm>({
    resolver: zodResolver(generateBillSchema),
    defaultValues: { discountAmount: "" },
  });

  const generateMutation = useMutation({
    mutationFn: (data: GenerateBillForm) =>
      generateBill(selectedSessionId, {
        discount_amount: data.discountAmount ? data.discountAmount : undefined,
      }),
    onSuccess: (bill) => {
      queryClient.invalidateQueries({ queryKey: ["bills"] });
      queryClient.invalidateQueries({ queryKey: ["open-sessions"] });
      queryClient.invalidateQueries({ queryKey: ["sessions"] });
      generateForm.reset();
      setSelectedSessionId("");
      setGenerateOpen(false);
      onViewBill(bill.id);
    },
    onError: (err: Error) => alert(err.message),
  });

  const handleGenerateSubmit = (data: GenerateBillForm) => {
    if (!selectedSessionId) {
      setSessionError("Select a session to bill");
      return;
    }
    generateMutation.mutate(data);
  };

  const openGenerateDialog = () => {
    generateForm.reset();
    setSelectedSessionId("");
    setSessionError("");
    setGenerateOpen(true);
  };

  const printInvoice = async (billId: string) => {
    try {
      const html = await fetchBillInvoice(billId);
      const printWindow = window.open("", "_blank");
      if (!printWindow) {
        alert("Allow pop-ups to print the invoice");
        return;
      }
      printWindow.document.write(html);
      printWindow.document.close();
      printWindow.print();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to load invoice");
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <Receipt className="h-5 w-5" />
          Bills
        </h2>
        <div className="flex items-center gap-2">
          <Select
            value={statusFilter}
            onValueChange={(v: string | null) => {
              setStatusFilter((v ?? "all") as "all" | BillStatus);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-40">
              <SelectValue placeholder="All" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="open">Open</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
          {hasPermission("payment.record") && (
            <Button onClick={openGenerateDialog}>
              <Plus className="h-4 w-4 mr-2" />
              New Bill
            </Button>
          )}
        </div>
      </div>

      {/* Table */}
      <Card>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12" />
              ))}
            </div>
          ) : bills.length === 0 ? (
            <div className="text-center py-8">
              <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium text-foreground mb-2">
                No bills found
              </h3>
              <p className="text-muted-foreground">
                Bills will appear here when generated.
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Invoice #</TableHead>
                      <TableHead>Table / Session</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead className="text-center">Status</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead className="w-16 text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {bills.map((bill) => (
                      <TableRow key={bill.id}>
                        <TableCell className="font-medium font-mono">
                          {bill.invoice_number}
                        </TableCell>
                        <TableCell>
                          {bill.table_label ? (
                            <span className="font-medium">
                              {bill.table_label}
                            </span>
                          ) : (
                            <span className="text-sm text-muted-foreground">
                              Walk-in
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-right font-mono font-medium">
                          {formatCurrency(bill.total)}
                        </TableCell>
                        <TableCell className="text-center">
                          <BillStatusBadge status={bill.status} />
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                          {formatDate(bill.created_at)}
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger
                              render={
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8"
                                  aria-label="Open actions menu"
                                />
                              }
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => onViewBill(bill.id)}
                              >
                                <Eye className="h-4 w-4 mr-2" />
                                View Details
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => printInvoice(bill.id)}
                              >
                                <Printer className="h-4 w-4 mr-2" />
                                Print Invoice
                              </DropdownMenuItem>
                              {bill.status === "open" && (
                                <>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    onClick={() => onViewBill(bill.id)}
                                  >
                                    <CreditCard className="h-4 w-4 mr-2" />
                                    Record Payment
                                  </DropdownMenuItem>
                                </>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                  <p className="text-sm text-muted-foreground">
                    Page {page} of {totalPages} (
                    {billsData?.pagination.total ?? 0} total)
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page === 1}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setPage((p) => Math.min(totalPages, p + 1))
                      }
                      disabled={page === totalPages}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Generate Bill Dialog */}
      <Dialog
        open={generateOpen}
        onOpenChange={(open) => {
          setGenerateOpen(open);
          if (!open) {
            generateForm.reset();
            setSelectedSessionId("");
            setSessionError("");
          }
        }}
      >
        <DialogContent>
          <form
            onSubmit={generateForm.handleSubmit(handleGenerateSubmit)}
            className="space-y-4"
          >
            <DialogHeader>
              <DialogTitle>Generate Bill</DialogTitle>
              <DialogDescription>
                Generate a bill for an open session with an optional discount.
              </DialogDescription>
            </DialogHeader>

            <div>
              <Label htmlFor="bill-session">Session *</Label>
              <Select
                value={selectedSessionId}
                onValueChange={(v: string | null) => {
                  setSelectedSessionId(v ?? "");
                  setSessionError("");
                }}
                items={sessions.map((session) => {
                  const total = session.orders.reduce(
                    (sum, order) => sum + Number.parseFloat(order.total || "0"),
                    0,
                  );
                  return {
                    value: session.id,
                    label: `${session.table_label} • ${session.orders.length} order${session.orders.length === 1 ? "" : "s"} • ${formatCurrency(total)}`,
                  };
                })}
              >
                <SelectTrigger id="bill-session" className="w-full">
                  <SelectValue placeholder="Select a table session" />
                </SelectTrigger>
                <SelectContent>
                  {sessionsLoading ? (
                    <SelectItem value="__loading" disabled>
                      Loading sessions...
                    </SelectItem>
                  ) : sessions.length === 0 ? (
                    <SelectItem value="__empty" disabled>
                      No open sessions
                    </SelectItem>
                  ) : (
                    sessions.map((session) => {
                      const total = session.orders.reduce(
                        (sum, order) =>
                          sum + Number.parseFloat(order.total || "0"),
                        0,
                      );
                      return (
                        <SelectItem key={session.id} value={session.id}>
                          {session.table_label} • {session.orders.length} order
                          {session.orders.length === 1 ? "" : "s"} •{" "}
                          {formatCurrency(total)}
                        </SelectItem>
                      );
                    })
                  )}
                </SelectContent>
              </Select>
              {sessionError && (
                <p className="text-sm text-destructive mt-1">{sessionError}</p>
              )}
            </div>

            <div>
              <Label htmlFor="discountAmount">Discount Amount (optional)</Label>
              <Input
                id="discountAmount"
                type="number"
                step="0.01"
                {...generateForm.register("discountAmount")}
                placeholder="0.00"
              />
              {generateForm.formState.errors.discountAmount && (
                <p className="text-sm text-destructive">
                  {generateForm.formState.errors.discountAmount.message}
                </p>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setGenerateOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={generateMutation.isPending}>
                {generateMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <DollarSign className="h-4 w-4 mr-2" />
                )}
                Generate
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ===== Payments Tab =====

function PaymentsTab() {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<"all" | PaymentStatus>(
    "all",
  );
  const [methodFilter, setMethodFilter] = useState<"all" | PaymentMethod>(
    "all",
  );

  const { data: paymentsData, isLoading } = useQuery({
    queryKey: ["payments", page, statusFilter, methodFilter],
    queryFn: () =>
      fetchPayments({
        page,
        limit: 20,
        status: statusFilter === "all" ? undefined : statusFilter,
        method: methodFilter === "all" ? undefined : methodFilter,
      }),
  });

  const payments = paymentsData?.data ?? [];
  const totalPages = paymentsData?.pagination.totalPages ?? 1;

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold flex items-center gap-2">
        <CreditCard className="h-5 w-5" />
        Payments
      </h2>

      {/* Filters */}
      <Card>
        <CardContent className="pt-4">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-45">
              <Label>Status</Label>
              <Select
                value={statusFilter}
                onValueChange={(v: string | null) => {
                  setStatusFilter((v ?? "all") as "all" | PaymentStatus);
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="All" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="succeeded">Succeeded</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                  <SelectItem value="refunded">Refunded</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex-1 min-w-45">
              <Label>Method</Label>
              <Select
                value={methodFilter}
                onValueChange={(v: string | null) => {
                  setMethodFilter((v ?? "all") as "all" | PaymentMethod);
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="All" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All methods</SelectItem>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="card">Card</SelectItem>
                  <SelectItem value="online">Online</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12" />
              ))}
            </div>
          ) : payments.length === 0 ? (
            <div className="text-center py-8">
              <CreditCard className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium text-foreground mb-2">
                No payments found
              </h3>
              <p className="text-muted-foreground">
                Payments will appear here when recorded.
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Invoice #</TableHead>
                      <TableHead>Method</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Recorded</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payments.map((payment) => (
                      <TableRow key={payment.id}>
                        <TableCell className="font-mono">
                          {payment.invoice_number || "-"}
                        </TableCell>
                        <TableCell>
                          <PaymentMethodBadge method={payment.method} />
                        </TableCell>
                        <TableCell className="text-right font-mono">
                          {formatCurrency(payment.amount)}
                        </TableCell>
                        <TableCell>
                          <PaymentStatusBadge status={payment.status} />
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                          {formatDate(payment.recorded_at)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                  <p className="text-sm text-muted-foreground">
                    Page {page} of {totalPages} (
                    {paymentsData?.pagination.total ?? 0} total)
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page === 1}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setPage((p) => Math.min(totalPages, p + 1))
                      }
                      disabled={page === totalPages}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ===== Main Page =====

export default function BillingPage() {
  const { getCurrentOutletId } = useAuthStore();
  const outletId = getCurrentOutletId();

  const [selectedBillId, setSelectedBillId] = useState<string | null>(null);

  if (!outletId) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Billing</h1>
          <p className="text-muted-foreground">
            Select an outlet to view billing.
          </p>
        </div>
        <Alert>
          <AlertDescription>
            No outlet selected. Please select an outlet from the header.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">Billing</h1>
        <p className="text-muted-foreground">
          Manage bills, payments, and eSewa settings.
        </p>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="bills" className="space-y-4 flex flex-col">
        <TabsList className="!flex w-fit max-w-full gap-1 overflow-x-auto rounded-lg border border-border bg-muted/50 p-1">
          <TabsTrigger
            value="bills"
            className="!flex-none h-9 gap-2 px-4 text-sm"
          >
            <Receipt className="h-4 w-4 shrink-0" />
            Bills
          </TabsTrigger>
          <TabsTrigger
            value="payments"
            className="!flex-none h-9 gap-2 px-4 text-sm"
          >
            <CreditCard className="h-4 w-4 shrink-0" />
            Payments
          </TabsTrigger>
        </TabsList>

        <TabsContent value="bills">
          <BillsTab onViewBill={setSelectedBillId} />
        </TabsContent>

        <TabsContent value="payments">
          <PaymentsTab />
        </TabsContent>
      </Tabs>

      {/* Bill Detail Dialog */}
      {selectedBillId && (
        <BillDetailDialog
          billId={selectedBillId}
          onClose={() => setSelectedBillId(null)}
        />
      )}
    </div>
  );
}
