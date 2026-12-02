'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import { Building2, ChevronRight, Check } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { fetchOutlets, setActiveOutlet } from '@/features/outlet/services/outlet.api'
import { cn } from '@/lib/utils'

function OutletSwitcher() {
  const queryClient = useQueryClient()
  const { user, hasPermission, getCurrentOutletId } = useAuthStore()
  const currentOutletId = getCurrentOutletId()
  const isOwner = user?.assignments.some(a => a.role === 'owner' && a.isActive)
  const canManageOutlets = hasPermission('outlets.manage')

  const [menuOpen, setMenuOpen] = useState(false)

  const { data: outlets, isLoading, refetch } = useQuery({
    queryKey: ['outlets', 'list'],
    queryFn: () => fetchOutlets({ limit: 100 }),
    enabled: isOwner || canManageOutlets,
  })

  const switchMutation = useMutation({
    mutationFn: setActiveOutlet,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['auth', 'me'] })
      refetch()
    },
  })

  const currentOutlet = outlets?.data?.find(o => o.id === currentOutletId)

  const handleSwitch = (outletId: string) => {
    switchMutation.mutate(outletId)
  }

  if (isLoading) {
    return (
      <Button variant="outline" size="sm" className="gap-2 hidden sm:flex" disabled>
        <Building2 className="h-4 w-4 animate-pulse" />
        <span className="w-24 h-4 bg-muted animate-pulse rounded" />
        <ChevronRight className="h-4 w-4" />
      </Button>
    )
  }

  if (!outlets?.data?.length) {
    return null
  }

  if (!canManageOutlets) {
    return (
      currentOutletId && (
        <Button variant="outline" size="sm" className="gap-2 hidden sm:flex" disabled>
          <Building2 className="h-4 w-4" />
          <span>{currentOutlet?.name ?? `Outlet ${currentOutletId.slice(0, 8)}`}</span>
          <ChevronRight className="h-4 w-4" />
        </Button>
      )
    )
  }

  return (
    <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
      <DropdownMenuTrigger render={<Button variant="outline" size="sm" className="gap-2 hidden sm:flex" />}>
        <Building2 className="h-4 w-4" />
        <span>{currentOutlet?.name ?? `Outlet ${currentOutletId?.slice(0, 8)}`}</span>
        <ChevronRight className="h-4 w-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64 max-h-96 overflow-auto">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Switch Outlet</DropdownMenuLabel>
          {outlets.data.map((outlet) => (
            <DropdownMenuItem
              key={outlet.id}
              className={cn(
                'flex items-center justify-between',
                outlet.id === currentOutletId && 'bg-accent'
              )}
              onSelect={() => handleSwitch(outlet.id)}
              disabled={outlet.id === currentOutletId || switchMutation.isPending}
            >
              <span className={outlet.isActive ? '' : 'text-muted-foreground'}>
                {outlet.name}
                {!outlet.isActive && ' (inactive)'}
              </span>
              {outlet.id === currentOutletId && (
                <Check className="h-4 w-4 text-primary" />
              )}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export { OutletSwitcher }
