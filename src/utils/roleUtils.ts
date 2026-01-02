/**
 * Utility functions for role-based access control in the frontend
 */

export interface User {
  id: string;
  role?: string;
  role_obj?: {
    id: string;
    name: string;
    display_name: string;
  };
  organization_id?: string;
  organization?: {
    id: string;
    name: string;
    slug?: string;
  };
}

/**
 * Check if user is SUPER_ADMIN
 */
export function isSuperAdmin(user: User | null | undefined): boolean {
  if (!user) return false;
  
  // Check new role system first
  if (user.role_obj?.name === 'SUPER_ADMIN') {
    return true;
  }
  
  // Also check legacy role enum
  if (user.role?.toUpperCase() === 'SUPER_ADMIN') {
    return true;
  }
  
  return false;
}

/**
 * Check if user is ORG_ADMIN
 */
export function isOrgAdmin(user: User | null | undefined): boolean {
  if (!user) return false;
  
  // Check new role system first
  if (user.role_obj?.name === 'ORG_ADMIN') {
    return true;
  }
  
  // Also check legacy role enum
  const roleUpper = user.role?.toUpperCase();
  if (roleUpper === 'ORG_ADMIN' || roleUpper === 'ADMIN') {
    return true;
  }
  
  return false;
}

/**
 * Check if user is AGENT
 */
export function isAgent(user: User | null | undefined): boolean {
  if (!user) return false;
  
  // Check new role system first
  if (user.role_obj?.name === 'AGENT') {
    return true;
  }
  
  // Also check legacy role enum
  if (user.role?.toUpperCase() === 'AGENT') {
    return true;
  }
  
  return false;
}

/**
 * Get user's role name (SUPER_ADMIN, ORG_ADMIN, or AGENT)
 */
export function getUserRoleName(user: User | null | undefined): string | null {
  if (!user) return null;
  
  // Check new role system first
  if (user.role_obj?.name) {
    return user.role_obj.name;
  }
  
  // Also check legacy role enum
  if (user.role) {
    return user.role.toUpperCase();
  }
  
  return null;
}

/**
 * Get organization ID for filtering based on user role
 * - SUPER_ADMIN: Returns requested organization_id or null (to show all)
 * - ORG_ADMIN/AGENT: Returns user's organization_id
 */
export function getFilteringOrganizationId(
  user: User | null | undefined,
  requestedOrgId?: string | null
): string | null | undefined {
  if (!user) return null;
  
  if (isSuperAdmin(user)) {
    // Super Admin can optionally filter by organization_id, or see all
    return requestedOrgId || null;
  }
  
  // Org Admin and Agent can only see their organization
  return user.organization_id || null;
}

/**
 * Check if user can access a specific organization
 */
export function canAccessOrganization(
  user: User | null | undefined,
  organizationId: string
): boolean {
  if (!user) return false;
  
  if (isSuperAdmin(user)) {
    return true;
  }
  
  return user.organization_id === organizationId;
}

