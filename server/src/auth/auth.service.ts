import { randomUUID } from 'node:crypto';
import { ConflictException, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service.js';
import type { LoginDto, RegisterDto } from './dto/auth.dto.js';
import type { AuthenticatedUser, SessionPayload } from './interfaces/authuser.interface.js';
import { hashPassword, verifyPassword } from './password.js';

const DEFAULT_JWT_TTL_SECONDS = 8 * 60 * 60;

const userSelect = {
  id: true,
  name: true,
  email: true,
  lapel: true,
  role: true,
  is_resident: true,
  suspended: true,
  reason_suspension: true,
  faculty: true,
} as const;

export interface LoginResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  user: AuthenticatedUser;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register({ name, email, lapel, password }: RegisterDto): Promise<LoginResponse> {
    const existing = await this.prisma.user.findFirst({
      where: { OR: [{ email }, { lapel }] },
      select: { email: true, lapel: true },
    });

    if (existing?.email === email) {
      throw new ConflictException('Este correo ya está en uso');
    }

    if (existing?.lapel === lapel) {
      throw new ConflictException('Ya existe un usuario con ese número de solapín');
    }

    const user = await this.prisma.user.create({
      data: {
        name,
        email,
        lapel,
        password: await hashPassword(password),
      },
      select: userSelect,
    });

    return this.issueSession(user);
  }

  async login({ identifier, password }: LoginDto): Promise<LoginResponse> {
    const normalized = identifier.trim();
    const user = await this.prisma.user.findFirst({
      where: {
        OR: [
          { email: normalized.toLowerCase() },
          { lapel: { equals: normalized, mode: 'insensitive' } },
        ],
      },
      select: { ...userSelect, password: true },
    });

    if (!user || !(await verifyPassword(password, user.password))) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    if (user.suspended) {
      const reason = user.reason_suspension ? `: ${user.reason_suspension}` : '';
      throw new ForbiddenException(`Usuario suspendido${reason}`);
    }

    return this.issueSession(user);
  }

  async logout(sessionId: string): Promise<void> {
    await this.prisma.session.updateMany({
      where: { id: sessionId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async getSessionUser( sessionId: string, userId: string ): Promise<AuthenticatedUser | null> {
    const session = await this.prisma.session.findUnique({
      where: { id: sessionId },
      select: {
        userId: true,
        revokedAt: true,
        expiresAt: true,
        user: { select: userSelect },
      },
    });

    if (
      !session ||
      session.userId !== userId ||
      session.revokedAt ||
      session.expiresAt <= new Date() ||
      session.user.suspended
    ) {
      return null;
    }

    return toAuthenticatedUser(session.user);
  }

  private async issueSession(user: Pick<  AuthenticatedUser,  'id' | 'name' | 'email' | 'lapel' | 'role' | 'is_resident' | 'faculty'>): Promise<LoginResponse> {
    const sessionId = randomUUID();
    const payload: SessionPayload = {
      sub: user.id,
      jti: sessionId,
      email: user.email,
      lapel: user.lapel,
      role: user.role,
    };
    const accessToken = this.jwtService.sign(payload);

    const now = Math.floor(Date.now() / 1000);
    const expiresAtSeconds =
      this.jwtService.decode<{ exp?: number }>(accessToken)?.exp ??
      now + DEFAULT_JWT_TTL_SECONDS;

    await this.prisma.session.create({
      data: {
        id: sessionId,
        userId: user.id,
        expiresAt: new Date(expiresAtSeconds * 1000),
      },
    });

    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: Math.max(0, expiresAtSeconds - now),
      user: toAuthenticatedUser(user),
    };
  }
}

function toAuthenticatedUser(user: { id: string; name: string; email: string; lapel: string; role: AuthenticatedUser['role']; is_resident: boolean; faculty: string;
  }): AuthenticatedUser {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      lapel: user.lapel,
      role: user.role,
      is_resident: user.is_resident,
      faculty: user.faculty,
    };
}
