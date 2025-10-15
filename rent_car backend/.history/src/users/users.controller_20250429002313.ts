import { Controller, Get, InternalServerErrorException, Query, UseGuards, Request } from "@nestjs/common";
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse, ApiQuery } from "@nestjs/swagger";
import { User } from "../users/entities/user.entity";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { UsersService } from "../users/users.service";
import { Role } from "src/roles/roles.enum";

@ApiTags("Users")
@Controller("users")
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @ApiResponse({ status: 200, description: 'User profile', type: User })
  @ApiOperation({ summary: "Get current user profile" })
  @ApiBearerAuth() // Add this to Swagger UI
  @UseGuards(JwtAuthGuard)
  @Get('profile')
  async getProfile(@CurrentUser() user: User) {
    console.log('Getting profile for user:', user.id);
    return user;
  }

  @ApiResponse({ status: 200, description: 'List of users', type: [User] })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiQuery({ name: 'role', required: false, enum: Role })
  @ApiOperation({ summary: "Get all users" })
  @ApiBearerAuth() // Add this to Swagger UI
  @UseGuards(JwtAuthGuard)
  @Get()
  async findAll(@Query('role') role?: string, @Request() req?: any) {
    try {
      console.log('Finding all users');
      console.log('Current user from token:', req.user ? req.user.id : 'unknown');
      
      const users = await this.usersService.getAllUsers(role);
      
      return {
        success: true,
        message: 'Users retrieved successfully',
        data: users
      };
    } catch (error) {
      console.error('Controller error:', error);
      throw new InternalServerErrorException('Failed to retrieve users');
    }
  }
}