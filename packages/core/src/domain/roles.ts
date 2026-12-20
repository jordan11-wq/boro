/**
 * Définition unique des rôles utilisateurs, permissions d'équipe et statuts livreur.
 * Doit rester strictement identique aux énumérations SQL dans backend/.
 */
export const USER_ROLES = ['client', 'livreur', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  client: 'Client',
  livreur: 'Livreur',
  admin: 'Administrateur',
};

export const STAFF_PERMISSIONS = ['super_admin', 'dispatch', 'support', 'comptable'] as const;
export type StaffPermission = (typeof STAFF_PERMISSIONS)[number];

export const STAFF_PERMISSION_LABELS: Record<StaffPermission, string> = {
  super_admin: 'Super-admin',
  dispatch: 'Opérateur dispatch',
  support: 'Agent support',
  comptable: 'Comptable',
};

export const ACCOUNT_TYPES = ['particulier', 'professionnel'] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  particulier: 'Particulier',
  professionnel: 'Professionnel',
};

export const DRIVER_STATUSES = ['en_attente', 'valide', 'refuse', 'suspendu'] as const;
export type DriverStatus = (typeof DRIVER_STATUSES)[number];

export const DRIVER_STATUS_LABELS: Record<DriverStatus, string> = {
  en_attente: 'En attente de validation',
  valide: 'Validé',
  refuse: 'Refusé',
  suspendu: 'Suspendu',
};

export function isUserRole(value: string): value is UserRole {
  return (USER_ROLES as readonly string[]).includes(value);
}

export function isStaffPermission(value: string): value is StaffPermission {
  return (STAFF_PERMISSIONS as readonly string[]).includes(value);
}

export function isDriverStatus(value: string): value is DriverStatus {
  return (DRIVER_STATUSES as readonly string[]).includes(value);
}
