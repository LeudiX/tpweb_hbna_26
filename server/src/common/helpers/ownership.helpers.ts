import { ForbiddenException } from '@nestjs/common';
import type { AuthUser } from '../../auth/interfaces/authuser.interface.js';
import { Role } from '../../generated/prisma/enums.js';

/** Datos mínimos del usuario autenticado necesarios para autorizar. */
export type CurrentUser = Pick<AuthUser, 'id' | 'role'>;

/** Un `manager` es el rol administrativo y puede modificar cualquier recurso. */
export function isManager(user: CurrentUser): boolean {
  return user.role === Role.manager;
}

/**
 * Permite la operación al creador del recurso o a un administrador.
 * Lanza `403` para cualquier otro usuario autenticado.
 */
export function assertOwner(
  ownerId: string,
  user: CurrentUser,
  message = 'Solo el creador o un administrador puede modificar este recurso',
): void {
  if (isManager(user) || ownerId === user.id) {
    return;
  }

  throw new ForbiddenException(message);
}
