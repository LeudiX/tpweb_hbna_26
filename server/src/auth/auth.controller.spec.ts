import { UnauthorizedException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import type { AuthUser } from './interfaces/authuser.interface.js';

describe('AuthController', () => {
  let controller: AuthController;

  const authService = {
    register: vi.fn(),
    login: vi.fn(),
    logout: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: authService }],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('delega el registro al servicio', async () => {
    const dto = {
      name: 'Pepe Pérez',
      email: 'pepe@uci.cu',
      lapel: 'UCI-24001',
      password: 'secreto-123',
    };
    const result = { accessToken: 'token', tokenType: 'Bearer' };
    authService.register.mockResolvedValue(result);

    await expect(controller.register(dto)).resolves.toBe(result);
    expect(authService.register).toHaveBeenCalledWith(dto);
  });

  it('delega el login al servicio', async () => {
    const dto = { identifier: 'pepe@uci.cu', password: 'secreto-123' };
    const result = { accessToken: 'token', tokenType: 'Bearer' };
    authService.login.mockResolvedValue(result);

    await expect(controller.login(dto)).resolves.toBe(result);
    expect(authService.login).toHaveBeenCalledWith(dto);
  });

  it('cierra la sesión del token actual', async () => {
    await expect(controller.logout('session-1')).resolves.toEqual({
      message: 'Sesión cerrada',
    });
    expect(authService.logout).toHaveBeenCalledWith('session-1');
  });

  it('rechaza el logout sin sesión autenticada', async () => {
    await expect(controller.logout('')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(authService.logout).not.toHaveBeenCalled();
  });

  it('devuelve el perfil del usuario autenticado', () => {
    const user: AuthUser = {
      id: 'user-1',
      name: 'Pepe Pérez',
      email: 'pepe@uci.cu',
      lapel: 'UCI-24001',
      role: 'user',
      is_resident: false,
      faculty: 'Tecnologías Interactivas',
      sessionId: 'session-1',
    };

    expect(controller.me(user)).toBe(user);
  });
});
