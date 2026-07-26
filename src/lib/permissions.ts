import type { Role } from '../types';

/**
 * The framework's non-negotiable controls, encoded once and enforced in both
 * the reducer and the UI. The important line is `payment:confirm` — Sales can
 * upload a receipt but never validate it, and the MD cannot either. Only
 * Accounts can, which is what "separation of duties: Sales ≠ Finance" means.
 */
export type Permission =
  | 'lead:manage'
  | 'client:manage'
  | 'payment:log'
  | 'payment:confirm'
  | 'penalty:apply'
  | 'client:escalate'
  | 'allocation:request'
  | 'approval:decide'
  | 'document:manage'
  | 'message:send'
  | 'audit:view'
  | 'finance:view'
  | 'team:view';

const MATRIX: Record<Permission, Role[]> = {
  'lead:manage': ['realtor', 'admin'],
  'client:manage': ['realtor', 'admin'],
  'payment:log': ['realtor', 'accounts', 'admin'],
  // Deliberately excludes admin — the control is worthless if the MD can override it.
  'payment:confirm': ['accounts'],
  'penalty:apply': ['accounts'],
  'client:escalate': ['accounts', 'admin'],
  'allocation:request': ['realtor', 'admin'],
  'approval:decide': ['admin'],
  'document:manage': ['legal', 'admin'],
  'message:send': ['admin', 'accounts'],
  'audit:view': ['admin', 'accounts', 'legal'],
  'finance:view': ['accounts', 'admin'],
  'team:view': ['admin'],
};

export function can(role: Role, permission: Permission): boolean {
  return MATRIX[permission].includes(role);
}

/** Realtors only ever see their own book; every other role sees the company's. */
export function seesOnlyOwn(role: Role): boolean {
  return role === 'realtor';
}

export const ROLE_LABEL: Record<Role, string> = {
  realtor: 'Sales / Realtor',
  accounts: 'Accounts',
  legal: 'Legal',
  admin: 'Admin / Management',
};

/** Why an action is unavailable, phrased for the person who just tried it. */
export function denialReason(permission: Permission): string {
  switch (permission) {
    case 'payment:confirm':
      return 'Only Accounts can confirm payments and generate receipts.';
    case 'penalty:apply':
      return 'Only Accounts can apply default penalties.';
    case 'approval:decide':
      return 'Only Admin / Management can decide approval requests.';
    case 'document:manage':
      return 'Only Legal can move documents through review.';
    default:
      return 'Your role does not have permission for this action.';
  }
}
