import type { Role } from '../../generated/prisma/enums.js';

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  lapel: string;
  role: Role;
  is_resident: boolean;
  faculty: string;
}

export interface AuthUser extends AuthenticatedUser {
  sessionId: string;
}

export interface SessionPayload {
  sub: string;
  jti: string;
  email: string;
  lapel: string;
  role: Role;
  iat?: number;
  exp?: number;
}
