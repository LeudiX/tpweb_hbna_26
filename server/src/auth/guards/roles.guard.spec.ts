import {
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '../../generated/prisma/enums.js';
import { RolesGuard } from './roles.guard.js';

describe('RolesGuard', () => {
  const reflector = { getAllAndOverride: vi.fn() };
  let guard: RolesGuard;

  const context = (user?: { role: Role }) =>
    ({
      getHandler: () => undefined,
      getClass: () => undefined,
      switchToHttp: () => ({
        getRequest: () => ({ user }),
      }),
    }) as unknown as ExecutionContext;

  beforeEach(() => {
    vi.clearAllMocks();
    guard = new RolesGuard(reflector as unknown as Reflector);
  });

  it('permite el acceso cuando la ruta no exige roles', () => {
    reflector.getAllAndOverride.mockReturnValue(undefined);

    expect(guard.canActivate(context())).toBe(true);
  });

  it('permite el acceso al rol exigido', () => {
    reflector.getAllAndOverride.mockReturnValue([Role.manager]);

    expect(guard.canActivate(context({ role: Role.manager }))).toBe(true);
  });

  it('permite el acceso si el usuario tiene uno de los roles exigidos', () => {
    reflector.getAllAndOverride.mockReturnValue([Role.user, Role.manager]);

    expect(guard.canActivate(context({ role: Role.user }))).toBe(true);
  });

  it('rechaza a un usuario sin el rol exigido', () => {
    reflector.getAllAndOverride.mockReturnValue([Role.manager]);

    expect(() => guard.canActivate(context({ role: Role.user }))).toThrow(
      ForbiddenException,
    );
  });

  it('rechaza peticiones no autenticadas', () => {
    reflector.getAllAndOverride.mockReturnValue([Role.user]);

    expect(() => guard.canActivate(context())).toThrow(UnauthorizedException);
  });
});
