import { Controller, Post, Body, UseGuards, Get, Param, ValidationPipe, UsePipes, Query, BadRequestException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiBody } from '@nestjs/swagger';
import { LoginDto } from './login.dto';
import { RegisterDto } from './register.dto';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { User } from 'src/users/entities/user.entity';
import { Public } from 'src/common/decorators/public.decorator';
import * as nodemailer from 'nodemailer';
import { randomBytes } from 'crypto';
import { ResetPasswordDto, RequestPasswordResetDto, ResetPasswordWithTokenDto } from './reset-password.dto';
import { IsNotEmpty, IsString } from 'class-validator';
import { Role } from 'src/roles/roles.enum';

// DTO pour la confirmation d'email par code
export class ConfirmEmailCodeDto {
  @IsNotEmpty({ message: 'L\'email est requis' })
  @IsString({ message: 'L\'email doit être une chaîne de caractères' })
  email: string;

  @IsNotEmpty({ message: 'Le code est requis' })
  @IsString({ message: 'Le code doit être une chaîne de caractères' })
  code: string;
}

@Controller('auth')
@ApiTags('Authentification')
export class AuthController {
  constructor(private readonly authService: AuthService) { }

  @Post('login')
  @Public()
  @ApiOperation({ summary: 'Login user' })
  @ApiResponse({ status: 200, description: 'User logged in successfully' })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  async login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto.email, loginDto.motDePasse);
  }

  @Post('register')
  @Public()
  @ApiOperation({
    summary: 'Register new user',
    description: 'Register a new user with role client or admin_agence.\n\n' +
      '• For admin_agence: Only basic info required (no agenceId yet - super_admin will assign this later)\n\n' +
      '• For client: Basic info plus driving license info is required'
  })
  @ApiResponse({ status: 201, description: 'User registered successfully' })
  @ApiResponse({ status: 400, description: 'Invalid input or role' })
  @ApiResponse({ status: 409, description: 'Email already in use' })
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  @UseGuards(JwtAuthGuard)
  @Get('profile')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get user profile' })
  @ApiResponse({ status: 200, description: 'Returns user profile' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getProfile(@CurrentUser() user: User) {
    return user;
  }

  @Post('request-password-reset')
  @Public()
  @ApiOperation({ 
    summary: 'Request a password reset link for clients',
    description: 'Sends a password reset link to the client\'s email if the account exists'
  })
  @UsePipes(new ValidationPipe({ whitelist: true }))
  @ApiResponse({ status: 200, description: 'Password reset request processed - email sent if account exists' })
  @ApiResponse({ status: 400, description: 'Invalid email format' })
  async requestPasswordReset(@Body() dto: RequestPasswordResetDto) {
    console.log('Processing client password reset request');
    return this.authService.requestPasswordReset(dto.email, Role.CLIENT);
  }

  @Post('reset-password')
  @Public()
  @ApiOperation({ 
    summary: 'Reset client password using a reset token',
    description: 'Allows a client to reset their password using a valid reset token'
  })
  @UsePipes(new ValidationPipe({ whitelist: true }))
  @ApiResponse({ status: 200, description: 'Password successfully reset' })
  @ApiResponse({ status: 400, description: 'Invalid token or expired token' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  async resetPassword(@Body() dto: ResetPasswordWithTokenDto) {
    console.log('Reset client password request received for token:', dto.token?.slice(0, 10) + '...');
    return this.authService.resetPassword(dto.token, dto.newPassword, Role.CLIENT);
  }

  @Post('admin-agence/request-password-reset')
  @Public()
  @ApiOperation({ 
    summary: 'Request a password reset link for agency admins',
    description: 'Sends a password reset link to the agency admin\'s email if the account exists'
  })
  @UsePipes(new ValidationPipe({ whitelist: true }))
  @ApiResponse({ status: 200, description: 'Password reset request processed - email sent if account exists' })
  @ApiResponse({ status: 400, description: 'Invalid email format or not an agency admin' })
  async requestAgencyAdminPasswordReset(@Body() dto: RequestPasswordResetDto) {
    console.log('Processing agency admin password reset request');
    return this.authService.requestPasswordReset(dto.email, Role.ADMIN_AGENCE);
  }

  @Post('admin-agence/reset-password')
  @Public()
  @ApiOperation({ 
    summary: 'Reset agency admin password using a reset token',
    description: 'Allows an agency admin to reset their password using a valid reset token'
  })
  @UsePipes(new ValidationPipe({ whitelist: true }))
  @ApiResponse({ status: 200, description: 'Password successfully reset' })
  @ApiResponse({ status: 400, description: 'Invalid token or expired token' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  async resetAgencyAdminPassword(@Body() dto: ResetPasswordWithTokenDto) {
    console.log('Reset agency admin password request received for token:', dto.token?.slice(0, 10) + '...');
    return this.authService.resetPassword(dto.token, dto.newPassword, Role.ADMIN_AGENCE);
  }

  @Get('confirm-email')
  @Public()
  @ApiOperation({ summary: 'Confirme l\'email d\'un utilisateur' })
  @ApiResponse({ status: 200, description: 'Email confirmé avec succès.' })
  @ApiResponse({ status: 400, description: 'Token invalide' })
  async confirmEmail(@Query('token') token: string) {
    return this.authService.confirmEmail(token);
  }

  @Post('confirm-email-code')
  @Public()
  @ApiOperation({ summary: 'Confirme l\'email d\'un client par code' })
  @ApiResponse({ status: 200, description: 'Email confirmé avec succès.' })
  @ApiResponse({ status: 400, description: 'Code ou email invalide' })
  @UsePipes(new ValidationPipe({ whitelist: true }))
  async confirmEmailCode(@Body() dto: ConfirmEmailCodeDto) {
    if (!dto || !dto.email || !dto.code) {
      throw new BadRequestException('Email et code sont requis');
    }
    return this.authService.confirmEmailCode(dto.email, dto.code);
  }
}