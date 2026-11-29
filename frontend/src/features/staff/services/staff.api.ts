import { api } from '@/lib/apiClient'
import type { StaffAssignment } from '@/store/authStore'

export interface StaffMember {
  id: string
  email: string
  fullName: string
  isActive: boolean
  emailVerifiedAt: string | null
  createdAt: string
  updatedAt: string
  assignments: StaffAssignment[]
}

export interface StaffListResponse {
  data: StaffMember[]
  meta: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface Invitation {
  id: string
  email: string
  role: string
  outletId: string | null
  outletName: string | null
  status: 'pending' | 'accepted' | 'expired' | 'revoked'
  expiresAt: string
  createdAt: string
  invitedBy: {
    id: string
    fullName: string
    email: string
  } | null
}

export interface InvitationsListResponse {
  data: Invitation[]
  meta: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface CreateInvitationInput {
  email: string
  role: 'manager' | 'waiter' | 'kitchen'
  outletId?: string
}

export interface UpdateRoleInput {
  role: 'owner' | 'manager' | 'waiter' | 'kitchen'
}

export interface UpdateAssignmentsInput {
  outletIds: string[]
}

interface BackendStaffAssignment {
  id: string
  role: { id: number; code: string; name: string } | string
  outletId: string | null
  outletName: string | null
  isActive: boolean
}

interface BackendStaffMember {
  id: string
  email: string
  full_name: string
  is_active: boolean
  email_verified_at: string | null
  created_at: string
  updated_at: string
  assignments: BackendStaffAssignment[]
}

function mapStaffMember(s: BackendStaffMember): StaffMember {
  return {
    id: s.id,
    email: s.email,
    fullName: s.full_name,
    isActive: s.is_active,
    emailVerifiedAt: s.email_verified_at,
    createdAt: s.created_at,
    updatedAt: s.updated_at,
    assignments: s.assignments.map((a) => ({
      id: a.id,
      role: typeof a.role === 'object' ? a.role.code : a.role,
      outletId: a.outletId,
      outletName: a.outletName,
      isActive: a.isActive,
    })),
  }
}

export async function fetchStaff(params?: {
  page?: number
  limit?: number
  status?: string
  role?: string
}): Promise<StaffListResponse> {
  const result = await api.get<{ staff: BackendStaffMember[]; meta: { page: number; limit: number; total: number; totalPages: number } }>('/staff', { params })
  if (result.error) throw new Error(result.error.message)
  const data = result.data!
  return {
    data: data.staff.map(mapStaffMember),
    meta: data.meta,
  }
}

// Map backend InvitationResponse to frontend Invitation
interface BackendInvitation {
  id: string
  email: string
  role?: { code: string }
  outlet?: { id: string; name: string } | null
  status: string
  expires_at?: string
  expiresAt?: string
  created_at?: string
  createdAt?: string
  invited_by?: { id: string; full_name: string; email?: string } | null
}

function mapInvitation(inv: BackendInvitation): Invitation {
  return {
    id: inv.id,
    email: inv.email,
    role: inv.role?.code ?? '',
    outletId: inv.outlet?.id ?? null,
    outletName: inv.outlet?.name ?? null,
    status: inv.status as Invitation['status'],
    expiresAt: inv.expires_at ?? inv.expiresAt ?? '',
    createdAt: inv.created_at ?? inv.createdAt ?? '',
    invitedBy: inv.invited_by ? {
      id: inv.invited_by.id,
      fullName: inv.invited_by.full_name,
      email: inv.invited_by.email ?? '',
    } : null,
  }
}

export async function fetchInvitations(params?: {
  page?: number
  limit?: number
  status?: string
}): Promise<InvitationsListResponse> {
  const result = await api.get<{ invitations: BackendInvitation[]; meta: { page: number; limit: number; total: number; totalPages: number } }>('/staff/invitations', { params })
  if (result.error) throw new Error(result.error.message)
  const data = result.data!
  return {
    data: data.invitations.map(mapInvitation),
    meta: data.meta,
  }
}

export async function createInvitation(data: CreateInvitationInput): Promise<Invitation> {
  const result = await api.post<BackendInvitation>('/staff/invitations', data)
  if (result.error) throw new Error(result.error.message)
  return mapInvitation(result.data!)
}

export async function revokeInvitation(id: string): Promise<void> {
  const result = await api.delete(`/staff/invitations/${id}`)
  if (result.error) throw new Error(result.error.message)
}

export async function updateStaffRole(id: string, data: UpdateRoleInput): Promise<StaffMember> {
  const result = await api.patch<StaffMember>(`/staff/${id}/role`, data)
  if (result.error) throw new Error(result.error.message)
  return result.data!
}

export async function updateStaffAssignments(id: string, data: UpdateAssignmentsInput): Promise<StaffMember> {
  const result = await api.put<StaffMember>(`/staff/${id}/assignments`, data)
  if (result.error) throw new Error(result.error.message)
  return result.data!
}

export async function deactivateStaff(id: string): Promise<void> {
  const result = await api.patch(`/staff/${id}/deactivate`)
  if (result.error) throw new Error(result.error.message)
}