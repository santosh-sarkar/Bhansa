'use client'

import { use } from 'react'
import OutletDetailPage from '@/features/outlet/pages/OutletDetailPage'

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  return <OutletDetailPage outletId={id} />
}
