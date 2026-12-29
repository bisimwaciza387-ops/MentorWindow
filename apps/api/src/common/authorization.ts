import { ForbiddenException } from '@nestjs/common';

export type UserRole = 'learner' | 'tutor';

export function hasRequiredRole(actual: UserRole, required: UserRole[]): boolean {
  return required.length === 0 || required.includes(actual);
}

export function assertOwnerOrRole(
  actorId: string,
  ownerId: string,
  actorRole: UserRole,
  allowedRoles: UserRole[] = [],
): void {
  if (actorId !== ownerId && !allowedRoles.includes(actorRole)) {
    throw new ForbiddenException('You do not have permission to access this resource');
  }
}
