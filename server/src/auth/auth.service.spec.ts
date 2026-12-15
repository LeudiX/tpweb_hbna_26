import {
  ConflictException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { Role } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthService } from './auth.service.js';
import { hashPassword, verifyPassword } from './password.js';

describe('AuthService', () => {
  let service: AuthService;

  const prisma = {
    user: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
    },
    session: {
      create: vi.fn(),
      updateMany: vi.fn(),
      findUnique: vi.fn(),
    },
  };
  const jwt = {
    sign: vi.fn(() => 'signed-token'),
    decode: vi.fn(() => ({ exp: Math.floor(Date.now() / 1000) + 3600 })),
  };

  const storedUser = {
    id: 'user-1',
    name: 'Pepe Pérez',
    email: 'pepe@uci.cu',
    lapel: 'UCI-24001',
    role: Role.user,
    is_resident: false,
    suspended: false,
    reason_suspension: null,
    faculty: 'Tecnologías Interactivas',
  };

  const registerDto = {
    name: 'Pepe Pérez',
    email: 'pepe@uci.cu',
    lapel: 'UCI-24001',
    password: 'secreto-123',
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    prisma.user.findFirst.mockResolvedValue(null);
    prisma.user.create.mockResolvedValue(storedUser);
    prisma.session.create.mockResolvedValue({});
    prisma.session.updateMany.mockResolvedValue({ count: 1 });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwt },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('registra al usuario con la contraseña hasheada y abre sesión', async () => {
    const result = await service.register(registerDto);

    const createArgs = prisma.user.create.mock.calls[0][0];
    expect(createArgs.data).toMatchObject({
      name: registerDto.name,
      email: registerDto.email,
      lapel: registerDto.lapel,
    });
    expect(createArgs.data.password).not.toBe(registerDto.password);
    await expect(
      verifyPassword(registerDto.password, createArgs.data.password),
    ).resolves.toBe(true);

    expect(jwt.sign).toHaveBeenCalledWith(
      expect.objectContaining({ sub: 'user-1', role: Role.user }),
    );
    expect(prisma.session.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ userId: 'user-1' }),
      }),
    );
    expect(result.accessToken).toBe('signed-token');
    expect(result.tokenType).toBe('Bearer');
    expect(result.user.email).toBe(registerDto.email);
  });

  it('rechaza el registro si el correo ya existe', async () => {
    prisma.user.findFirst.mockResolvedValue({
      email: registerDto.email,
      lapel: 'otro',
    });

    await expect(service.register(registerDto)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(prisma.user.create).not.toHaveBeenCalled();
  });

  it('rechaza el registro si la solapa ya existe', async () => {
    prisma.user.findFirst.mockResolvedValue({
      email: 'otro@uci.cu',
      lapel: registerDto.lapel,
    });

    await expect(service.register(registerDto)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(prisma.user.create).not.toHaveBeenCalled();
  });

  it('rechaza credenciales inválidas sin abrir sesión', async () => {
    prisma.user.findFirst.mockResolvedValue(null);

    await expect(
      service.login({ identifier: 'pepe@uci.cu', password: 'wrong' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(prisma.session.create).not.toHaveBeenCalled();
  });

  it('rechaza a un usuario suspendido', async () => {
    prisma.user.findFirst.mockResolvedValue({
      ...storedUser,
      password: await hashPassword('secreto-123'),
      suspended: true,
      reason_suspension: 'Spam',
    });

    await expect(
      service.login({ identifier: 'pepe@uci.cu', password: 'secreto-123' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.session.create).not.toHaveBeenCalled();
  });

  it('abre sesión con correo o nombre de usuario y contraseña correctos', async () => {
    prisma.user.findFirst.mockResolvedValue({
      ...storedUser,
      password: await hashPassword('secreto-123'),
    });

    const result = await service.login({
      identifier: 'UCI-24001',
      password: 'secreto-123',
    });

    expect(prisma.user.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          OR: [
            { email: 'uci-24001' },
            { lapel: { equals: 'UCI-24001', mode: 'insensitive' } },
          ],
        },
      }),
    );
    expect(result.user.email).toBe(storedUser.email);
    expect(prisma.session.create).toHaveBeenCalled();
  });

  it('revoca la sesión al cerrar sesión', async () => {
    await service.logout('session-1');

    expect(prisma.session.updateMany).toHaveBeenCalledWith({
      where: { id: 'session-1', revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
  });

  it('devuelve el usuario solo si la sesión está vigente', async () => {
    prisma.session.findUnique.mockResolvedValue({
      userId: 'user-1',
      revokedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
      user: storedUser,
    });

    await expect(
      service.getSessionUser('session-1', 'user-1'),
    ).resolves.toEqual({
      id: storedUser.id,
      name: storedUser.name,
      email: storedUser.email,
      lapel: storedUser.lapel,
      role: storedUser.role,
      is_resident: storedUser.is_resident,
      faculty: storedUser.faculty,
    });
  });

  it('rechaza sesiones revocadas, expiradas, suspendidas o de otro usuario', async () => {
    prisma.session.findUnique
      .mockResolvedValueOnce({
        userId: 'user-1',
        revokedAt: new Date(),
        expiresAt: new Date(Date.now() + 60_000),
        user: storedUser,
      })
      .mockResolvedValueOnce({
        userId: 'user-1',
        revokedAt: null,
        expiresAt: new Date(Date.now() - 60_000),
        user: storedUser,
      })
      .mockResolvedValueOnce({
        userId: 'user-2',
        revokedAt: null,
        expiresAt: new Date(Date.now() + 60_000),
        user: storedUser,
      })
      .mockResolvedValueOnce({
        userId: 'user-1',
        revokedAt: null,
        expiresAt: new Date(Date.now() + 60_000),
        user: { ...storedUser, suspended: true },
      })
      .mockResolvedValueOnce(null);

    await expect(service.getSessionUser('s1', 'user-1')).resolves.toBeNull();
    await expect(service.getSessionUser('s2', 'user-1')).resolves.toBeNull();
    await expect(service.getSessionUser('s3', 'user-1')).resolves.toBeNull();
    await expect(service.getSessionUser('s4', 'user-1')).resolves.toBeNull();
    await expect(service.getSessionUser('s5', 'user-1')).resolves.toBeNull();
  });
});
