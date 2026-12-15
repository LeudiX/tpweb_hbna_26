import { Body, Controller, Get, HttpCode, Post, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { CurrentUser } from './decorators/current-user.decorator.js';
import { Public } from './decorators/public.decorator.js';
import { loginSchema, registerSchema, type LoginDto, type RegisterDto } from './dto/auth.dto.js';
import type { AuthUser } from './interfaces/authuser.interface.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  register(@Body({ schema: registerSchema }) registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  login(@Body({ schema: loginSchema }) loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  @Post('logout')
  @HttpCode(200)
  async logout(@CurrentUser('sessionId') sessionId: string) {
    if (!sessionId) {
      throw new UnauthorizedException('Sesión no válida');
    }

    await this.authService.logout(sessionId);
    return { message: 'Sesión cerrada' };
  }

  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return user;
  }
}
