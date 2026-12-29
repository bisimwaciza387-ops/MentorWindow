import { ForbiddenException } from '@nestjs/common';
import { assertOwnerOrRole, hasRequiredRole } from './authorization';

describe('authorization helpers', () => {
  it('checks required roles', () => {
    expect(hasRequiredRole('tutor', ['tutor'])).toBe(true);
    expect(hasRequiredRole('learner', ['tutor'])).toBe(false);
  });

  it('allows the owner and rejects a different user without an allowed role', () => {
    expect(() => assertOwnerOrRole('u1', 'u1', 'learner')).not.toThrow();
    expect(() => assertOwnerOrRole('u2', 'u1', 'learner')).toThrow(ForbiddenException);
    expect(() => assertOwnerOrRole('u2', 'u1', 'tutor', ['tutor'])).not.toThrow();
  });
});
