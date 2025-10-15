import { Controller, Get, InternalServerErrorException, Query, UseGuards } from "@nestjs/common"
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse, ApiQuery } from "@nestjs/swagger"
import { User } from "../users/entities/user.entity"
import { CurrentUser } from "../common/decorators/current-user.decorator"
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard"
import type { UsersService } from "../users/users.service"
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
  @ApiQuery({ name: 'role', required: false, enum: Role })
  @ApiOperation({ summary: "Get all users" })
  @Get()
  async findAll(@Query('role') role?: string) {
    try {
      const users = await this.usersService.getAllUsers(role);
      // Format the response to match the expected ListResponseModel structure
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
