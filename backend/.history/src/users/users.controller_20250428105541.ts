import { Controller, Get, InternalServerErrorException, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { User } from '../users/entities/user.entity';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { UsersService } from '../users/users.service';
import { AuthGuard } from '@nestjs/passport';
import { Role } from 'src/roles/roles.enum';

//@Controller('users')
//@ApiTags('Users')
//@UseGuards(AuthGuard('jwt')) // Protection par JWT
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('users')
@ApiTags('Users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}
  /*
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth() // Ajoute une icône de token dans Swagger
  @Get('profile')
  @ApiOperation({ summary: "Récupérer le profil de l'utilisateur connecté" })
  async getProfile(@CurrentUser() user: User) {
    return user; // Retourne les infos de l'utilisateur connecté
  }
}*/

  @Get('profile')
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get current user profile" })
  @ApiResponse({ status: 200, description: 'User profile', type: User })
  async getProfile(@CurrentUser() user: User) {
    return user;
  }
/*
  @Get()
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get all users" })
  @ApiResponse({ status: 200, description: 'List of users', type: [User] })
  async findAll() {
    return this.usersService.getAllUsers(); // Use the correct service method
  }
}*/
@UseGuards(AuthGuard('jwt'))
@ApiBearerAuth('access-token')
@Get()
@ApiOperation({ summary: "Get all users" })
@ApiQuery({ name: 'role', required: false, enum: Role })
async findAll(@Query('role') role?: string) {
  try {
    return await this.usersService.getAllUsers(role);
  } catch (error) {
    console.error('Controller error:', error);
    throw new InternalServerErrorException('Failed to retrieve users');
  }
}}