'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ExternalLink,
  MoreHorizontal,
  Pencil,
  Plus,
  Power,
  RotateCcw,
  Search,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { routes } from '@/config/routes'
import { useAuthStore } from '@/store/authStore'
import { isOwner } from '@/lib/roleUtils'
import {
  deactivateOutlet,
  fetchOutlets,
  reactivateOutlet,
  setActiveOutlet,
  type Outlet,
} from '@/features/outlet/services/outlet.api'
import { OutletFormDialog } from '@/features/outlet/components/outlet-form-dialog'

const PAGE_SIZE = 10

function useDebouncedValue<T>(value: T, delayMs = 300) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(timer)
  }, [value, delayMs])
  return debounced
}

function OutletsTableSkeleton() {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Outlet</TableHead>
          <TableHead>Phone</TableHead>
          <TableHead>Tax %</TableHead>
          <TableHead>Service Charge %</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {[...Array(4)].map((_, i) => (
          <TableRow key={i}>
            <TableCell>
              <Skeleton className="mb-1 h-4 w-32" />
              <Skeleton className="h-3 w-44" />
            </TableCell>
            <TableCell><Skeleton className="h-4 w-28" /></TableCell>
            <TableCell><Skeleton className="h-4 w-12" /></TableCell>
            <TableCell><Skeleton className="h-4 w-12" /></TableCell>
            <TableCell><Skeleton className="h-5 w-16" /></TableCell>
            <TableCell><Skeleton className="ml-auto h-8 w-8" /></TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export default function OutletPage() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { user, getCurrentOutletId } = useAuthStore()
  const currentOutletId = getCurrentOutletId()

  // Outlet management (create, update, deactivate, reactivate) is owner-only.
  const canManageOutlets = isOwner(user)
  const canEditOutlets = canManageOutlets

  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search.trim())

  const [formOpen, setFormOpen] = useState(false)
  const [editingOutlet, setEditingOutlet] = useState<Outlet | null>(null)
  const [outletToDeactivate, setOutletToDeactivate] = useState<Outlet | null>(null)

  const {
    data,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: ['outlets', 'list', page, debouncedSearch],
    queryFn: () =>
      fetchOutlets({ page, limit: PAGE_SIZE, search: debouncedSearch || undefined }),
  })

  const outlets = data?.data ?? []
  const meta = data?.meta

  const activateMutation = useMutation({
    mutationFn: setActiveOutlet,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['auth', 'me'] })
      queryClient.invalidateQueries({ queryKey: ['outlets', 'list'] })
    },
  })

  const deactivateMutation = useMutation({
    mutationFn: (outletId: string) => deactivateOutlet(outletId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['outlets', 'list'] })
      queryClient.invalidateQueries({ queryKey: ['auth', 'me'] })
      setOutletToDeactivate(null)
    },
  })

  const reactivateMutation = useMutation({
    mutationFn: (outletId: string) => reactivateOutlet(outletId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['outlets', 'list'] })
      queryClient.invalidateQueries({ queryKey: ['auth', 'me'] })
    },
  })

  const openCreate = () => {
    setEditingOutlet(null)
    setFormOpen(true)
  }

  const openEdit = (outlet: Outlet) => {
    setEditingOutlet(outlet)
    setFormOpen(true)
  }

  // Opening a dialog synchronously from a menu item lets the menu's focus
  // restoration compete with the dialog. Defer it until the menu has closed.
  const pendingActionRef = useRef<{ kind: 'edit' | 'deactivate'; outlet: Outlet } | null>(null)

  const handleMenuClosed = (open: boolean) => {
    if (open) return
    const action = pendingActionRef.current
    if (!action) return
    pendingActionRef.current = null
    if (action.kind === 'edit') {
      openEdit(action.outlet)
    } else {
      setOutletToDeactivate(action.outlet)
    }
  }

  const actionError =
    activateMutation.error ?? deactivateMutation.error ?? reactivateMutation.error

  const totalPages = meta?.totalPages ?? 1
  const total = meta?.total ?? 0
  const showEmpty = !isLoading && !error && outlets.length === 0

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Outlets</h1>
          <p className="text-muted-foreground">Manage your outlets, tax, and service charges.</p>
        </div>
        {canManageOutlets && (
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add Outlet
          </Button>
        )}
      </div>

      {actionError && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription role="alert">{actionError.message}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader className="flex flex-col gap-3 pb-2 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle>All Outlets</CardTitle>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Search outlets..."
              aria-label="Search outlets"
              className="pl-9"
            />
          </div>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription className="flex items-center justify-between gap-4">
                <span>Could not load outlets: {error.message}</span>
                <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>
                  Retry
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {isLoading ? (
            <OutletsTableSkeleton />
          ) : showEmpty ? (
            <div className="py-12 text-center">
              <Building2 className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
              <h3 className="mb-2 text-lg font-medium text-foreground">
                {debouncedSearch ? 'No outlets match your search' : 'No outlets yet'}
              </h3>
              <p className="mb-4 text-muted-foreground">
                {debouncedSearch
                  ? 'Try a different name.'
                  : 'Create your first outlet to start taking orders.'}
              </p>
              {canManageOutlets && !debouncedSearch && (
                <Button onClick={openCreate}>
                  <Plus className="h-4 w-4" />
                  Add Outlet
                </Button>
              )}
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Outlet</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Tax %</TableHead>
                    <TableHead>Service Charge %</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {outlets.map((outlet) => {
                    const isCurrent = outlet.id === currentOutletId
                    return (
                      <TableRow key={outlet.id}>
                        <TableCell className="whitespace-normal">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium">{outlet.name}</span>
                            {isCurrent && (
                              <Badge variant="outline" className="text-[10px]">
                                Current
                              </Badge>
                            )}
                          </div>
                          {outlet.address && (
                            <p className="text-sm text-muted-foreground">{outlet.address}</p>
                          )}
                        </TableCell>
                        <TableCell>{outlet.phone || '—'}</TableCell>
                        <TableCell>{outlet.taxPercent.toFixed(2)}%</TableCell>
                        <TableCell>{outlet.serviceChargePercent.toFixed(2)}%</TableCell>
                        <TableCell>
                          <Badge variant={outlet.isActive ? 'default' : 'secondary'}>
                            {outlet.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu onOpenChangeComplete={handleMenuClosed}>
                            <DropdownMenuTrigger
                              render={
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label={`Actions for ${outlet.name}`}
                                />
                              }
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <DropdownMenuItem
                                onSelect={() => router.push(routes.ownerOutletDetail(outlet.id))}
                              >
                                <ExternalLink className="h-4 w-4" />
                                View details
                              </DropdownMenuItem>
                              {canEditOutlets && (
                                <DropdownMenuItem
                                  onSelect={() => {
                                    pendingActionRef.current = { kind: 'edit', outlet }
                                  }}
                                >
                                  <Pencil className="h-4 w-4" />
                                  Edit
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuItem
                                onSelect={() => activateMutation.mutate(outlet.id)}
                                disabled={
                                  isCurrent ||
                                  !outlet.isActive ||
                                  activateMutation.isPending ||
                                  deactivateMutation.isPending
                                }
                              >
                                <CheckCircle2 className="h-4 w-4" />
                                Set as active
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              {outlet.isActive ? (
                                <DropdownMenuItem
                                  variant="destructive"
                                  onSelect={() => {
                                    pendingActionRef.current = { kind: 'deactivate', outlet }
                                  }}
                                  disabled={!canManageOutlets}
                                >
                                  <Power className="h-4 w-4" />
                                  Deactivate
                                </DropdownMenuItem>
                              ) : (
                                <DropdownMenuItem
                                  onSelect={() => reactivateMutation.mutate(outlet.id)}
                                  disabled={!canEditOutlets || reactivateMutation.isPending}
                                >
                                  <RotateCcw className="h-4 w-4" />
                                  Reactivate
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>

              <div className="mt-4 flex flex-col gap-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                <span>
                  {total > 0
                    ? `Showing ${(meta?.page ?? 1) === 1 ? 1 : ((meta?.page ?? 1) - 1) * (meta?.limit ?? PAGE_SIZE) + 1}–${Math.min(
                        (meta?.page ?? 1) * (meta?.limit ?? PAGE_SIZE),
                        total,
                      )} of ${total}`
                    : 'No outlets'}
                  {isFetching && !isLoading ? ' · Updating…' : ''}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page <= 1 || isFetching}
                  >
                    Previous
                  </Button>
                  <span className="px-1">
                    Page {meta?.page ?? page} of {totalPages || 1}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => p + 1)}
                    disabled={page >= totalPages || isFetching}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Create / edit */}
      <OutletFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open)
          if (!open) setEditingOutlet(null)
        }}
        outlet={editingOutlet}
        onSuccess={() => queryClient.invalidateQueries({ queryKey: ['outlets', 'list'] })}
      />

      {/* Deactivate confirmation */}
      <AlertDialog
        open={!!outletToDeactivate}
        onOpenChange={(open) => !open && setOutletToDeactivate(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate {outletToDeactivate?.name}?</AlertDialogTitle>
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
              onClick={() => {
                if (outletToDeactivate) deactivateMutation.mutate(outletToDeactivate.id)
              }}
            >
              {deactivateMutation.isPending ? 'Deactivating...' : 'Deactivate'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
