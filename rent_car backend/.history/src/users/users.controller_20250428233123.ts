import { Controller, Get, InternalServerErrorException, Query, UseGuards } from "@nestjs/common"
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse, ApiQuery } from "@nestjs/swagger"
import { User } from "../users/entities/user.entity"
import { CurrentUser } from "../common/decorators/current-user.decorator"
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard"
import { UsersService } from "../users/users.service"
import { Role } from "src/roles/roles.enum"

@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@ApiTags("Users")
@Controller("users")
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @ApiResponse({ status: 200, description: 'User profile', type: User })
  @ApiOperation({ summary: "Get current user profile" })
  @Get('profile')
  async getProfile(@CurrentUser() user: User) {
    return user;
  }

  @ApiResponse({ status: 200, description: 'List of users', type: [User] })
@ApiResponse({ status: 401, description: 'Unauthorized' })
@ApiQuery({ name: 'role', required: false, enum: Role })
@ApiOperation({ summary: "Get all users" })
@UseGuards(JwtAuthGuard) // Make sure guard is applied to this route
@Get()
async findAll(@Query('role') role?: string, @CurrentUser() currentUser: User) {
  try {
    console.log('Current user:', currentUser); // Debug who's making the request
    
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